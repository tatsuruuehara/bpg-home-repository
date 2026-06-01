const https = require("https");
const fs = require("fs");
const path = require("path");
const { GoogleAuth } = require("google-auth-library");
const { execSync } = require("child_process");

const SA_EMAIL = process.env.SA_EMAIL || "github-actions@rakuten-dashboard-bp.iam.gserviceaccount.com";
const EMU = 914400;

function loadAgentPrompt(agentName) {
  const p = path.join(__dirname, "agents", agentName, "system_prompt.md");
  return fs.existsSync(p) ? fs.readFileSync(p, "utf-8") : "";
}

async function getAccessToken() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GITHUB_ACTIONS) {
    const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/presentations"] });
    const client = await auth.getClient();
    const res = await client.getAccessToken();
    return res.token;
  }
  const list = execSync("gcloud auth list --format=json", { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] });
  const accounts = JSON.parse(list);
  const active = accounts.find(a => a.status === "ACTIVE");
  const accountFlag = active ? ` --account=${active.account}` : "";
  return execSync(
    `gcloud auth print-access-token --impersonate-service-account=${SA_EMAIL}${accountFlag} --scopes="https://www.googleapis.com/auth/presentations"`,
    { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] }
  ).trim();
}

function httpsGet(url, headers) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers }, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve(JSON.parse(data));
        else reject(new Error(`HTTP ${res.statusCode}`));
      });
    }).on("error", reject);
  });
}

async function checkQuality({ presId, expectedSlides, config, data }) {
  const qaPrompt = loadAgentPrompt("quality-checker");
  console.log(`  QAエージェント: ${qaPrompt ? "loaded" : "not found"}`);

  const token = await getAccessToken();
  const pres = await httpsGet(
    `https://slides.googleapis.com/v1/presentations/${presId}`,
    { Authorization: `Bearer ${token}` }
  );

  const issues = [];
  const slides = pres.slides || [];

  // 1. Slide count check
  if (expectedSlides && slides.length !== expectedSlides) {
    issues.push({
      severity: "error",
      check: "slide_count",
      message: `スライド数: 期待${expectedSlides}枚 → 実際${slides.length}枚`,
    });
  }

  // 2. Empty slide check
  slides.forEach((slide, i) => {
    const elements = slide.pageElements || [];
    if (elements.length < 3) {
      issues.push({
        severity: "warning",
        check: "empty_slide",
        message: `スライド${i + 1}: 要素数${elements.length}（空の可能性）`,
      });
    }
  });

  // 3. Text content check (look for undefined/NaN/null in text)
  const badPatterns = ["undefined", "NaN", "null", "Infinity"];
  slides.forEach((slide, i) => {
    (slide.pageElements || []).forEach(el => {
      const texts = [];
      if (el.shape && el.shape.text) {
        el.shape.text.textElements?.forEach(te => {
          if (te.textRun) texts.push(te.textRun.content);
        });
      }
      if (el.table) {
        el.table.tableRows?.forEach(row => {
          row.tableCells?.forEach(cell => {
            cell.text?.textElements?.forEach(te => {
              if (te.textRun) texts.push(te.textRun.content);
            });
          });
        });
      }
      texts.forEach(t => {
        badPatterns.forEach(pat => {
          if (t.includes(pat)) {
            issues.push({
              severity: "error",
              check: "bad_data",
              message: `スライド${i + 1}: "${pat}" を検出 → データ欠損の可能性`,
            });
          }
        });
      });
    });
  });

  // 4. Table data completeness
  slides.forEach((slide, i) => {
    (slide.pageElements || []).forEach(el => {
      if (!el.table) return;
      const rows = el.table.tableRows || [];
      let emptyCells = 0;
      rows.forEach(row => {
        (row.tableCells || []).forEach(cell => {
          const text = cell.text?.textElements?.map(te => te.textRun?.content || "").join("").trim();
          if (!text) emptyCells++;
        });
      });
      if (emptyCells > 3) {
        issues.push({
          severity: "warning",
          check: "empty_cells",
          message: `スライド${i + 1}: テーブルに空セル${emptyCells}個`,
        });
      }
    });
  });

  // 5. Element overlap check (quality-checker agent rule: CA boundary enforcement)
  const CA_TOP = 0.75;
  const CA_BOTTOM = 7.05;
  slides.forEach((slide, i) => {
    (slide.pageElements || []).forEach(el => {
      if (!el.transform) return;
      const yInches = (el.transform.translateY || 0) / EMU;
      const wInches = el.size ? (el.size.width?.magnitude || 0) / EMU : 0;
      const hInches = el.size ? (el.size.height?.magnitude || 0) / EMU : 0;
      if (yInches < 0.1 && hInches > 7.0 && wInches > 12.0) return;
      const bottomEdge = yInches + hInches;
      if (bottomEdge > CA_BOTTOM + 0.15 && yInches < CA_BOTTOM) {
        const elType = el.shape ? el.shape.shapeType : el.table ? "TABLE" : el.image ? "IMAGE" : "OTHER";
        issues.push({
          severity: "warning",
          check: "overflow",
          message: `スライド${i + 1}: ${elType} y=${yInches.toFixed(2)} h=${hInches.toFixed(2)} bottom=${bottomEdge.toFixed(2)}"`,
        });
      }
    });
  });

  // 6. AI-powered quality check (quality-checker + slide-designer)
  if (process.env.ANTHROPIC_API_KEY && qaPrompt && data) {
    try {
      const Anthropic = require("@anthropic-ai/sdk");
      const client = new Anthropic();
      const designerPrompt = loadAgentPrompt("slide-designer");

      const combinedQaPrompt = [
        qaPrompt,
        designerPrompt ? `\n---\n# デザイン検証（slide-designer）\n以下のデザイン基準でレイアウト品質も検証すること:\n- コンテンツ領域: y:0.75〜7.05（ヘッダー・フッター侵食NG）\n- 左右マージン: 0.3"以上\n- 1スライド1メッセージ、情報過多NG\n- Z字パターンの視線誘導（左上KPI→右上チャート→左下テーブル→右下コメント）\n- 同じレイアウトパターンの連続は3枚まで\n- チャート種別: 時間変化→折れ線、数量比較→棒、構成比→円/ドーナツ\n- テーブル: ヘッダー行=brand背景+白文字、数値列=右揃え` : "",
      ].filter(Boolean).join("\n");

      const slideTexts = slides.map((slide, i) => {
        const texts = [];
        (slide.pageElements || []).forEach(el => {
          if (el.shape?.text) el.shape.text.textElements?.forEach(te => { if (te.textRun) texts.push(te.textRun.content); });
          if (el.table) el.table.tableRows?.forEach(row => row.tableCells?.forEach(cell => cell.text?.textElements?.forEach(te => { if (te.textRun) texts.push(te.textRun.content); })));
        });
        return `[Slide ${i + 1}] ${texts.join(" | ")}`;
      }).join("\n");

      const slideLayout = slides.map((slide, i) => {
        const elements = (slide.pageElements || []).map(el => {
          const x = el.transform ? (el.transform.translateX || 0) / EMU : 0;
          const y = el.transform ? (el.transform.translateY || 0) / EMU : 0;
          const w = el.size ? (el.size.width?.magnitude || 0) / EMU : 0;
          const h = el.size ? (el.size.height?.magnitude || 0) / EMU : 0;
          const type = el.table ? "table" : el.shape ? "shape" : "other";
          return `${type}(${x.toFixed(1)},${y.toFixed(1)} ${w.toFixed(1)}x${h.toFixed(1)})`;
        });
        return `[Slide ${i + 1}] ${elements.join(", ")}`;
      }).join("\n");

      const resp = await client.messages.create({
        model: process.env.CLAUDE_MODEL || "claude-sonnet-4-6",
        max_tokens: 2048,
        system: combinedQaPrompt,
        messages: [{ role: "user", content: `スライドの品質チェック（コンテンツ＋デザイン）を実施してください。\n\n■ コンテンツチェック: 数値整合性・コメント品質・表現の統一性\n■ デザインチェック: レイアウト・マージン・フッター侵食・情報過多\n\n元データ売上: ${data.monthlyData?.[data.monthlyData.length - 1]?.sales || "不明"}円\n\n--- テキスト内容 ---\n${slideTexts}\n\n--- レイアウト情報 ---\n${slideLayout}\n\n問題があればJSON配列で返してください。問題なければ空配列[]。\n形式: [{"severity":"error|warning","check":"content|design","message":"内容"}]` }],
      });
      const aiText = resp.content[0].text;
      const aiMatch = aiText.match(/\[[\s\S]*\]/);
      if (aiMatch) {
        const aiIssues = JSON.parse(aiMatch[0]);
        aiIssues.forEach(ai => issues.push({ ...ai, check: ai.check || "ai_qa" }));
      }
    } catch (err) {
      console.warn(`  AI QAスキップ: ${err.message}`);
    }
  }

  const errors = issues.filter(i => i.severity === "error");
  const warnings = issues.filter(i => i.severity === "warning");
  const passed = errors.length === 0;

  return {
    passed,
    slideCount: slides.length,
    errors: errors.length,
    warnings: warnings.length,
    issues,
    verdict: passed
      ? (warnings.length > 0 ? "⚠️ PASS（警告あり）" : "✅ PASS")
      : "❌ FAIL",
  };
}

module.exports = { checkQuality };
