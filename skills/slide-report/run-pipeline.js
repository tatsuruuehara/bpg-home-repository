const path = require("path");
const fs = require("fs");
const { fetchReportData } = require("./fetch-data");
const { analyzeData } = require("./analyze");
const { checkQuality } = require("./check-quality");

const store = process.argv[2] || "hyakufukudo";
const targetMonth = process.argv[3] || new Date().toISOString().slice(0, 7);
const QA_MAX_RETRIES = 2;

function loadAgentPrompt(agentName) {
  const p = path.join(__dirname, "agents", agentName, "system_prompt.md");
  if (fs.existsSync(p)) return fs.readFileSync(p, "utf-8");
  const alt = path.join(__dirname, "agents", `${agentName}.md`);
  return fs.existsSync(alt) ? fs.readFileSync(alt, "utf-8") : "";
}

async function generateBrandContext(config, storeAgentPrompt) {
  if (!process.env.ANTHROPIC_API_KEY || !storeAgentPrompt) return null;
  const Anthropic = require("@anthropic-ai/sdk");
  const client = new Anthropic();
  const resp = await client.messages.create({
    model: process.env.CLAUDE_MODEL || "claude-sonnet-4-6",
    max_tokens: 1024,
    system: storeAgentPrompt,
    messages: [{
      role: "user",
      content: `以下の店舗設定からブランドコンテキストを生成してください。\n\n${JSON.stringify(config, null, 2)}\n\nJSON形式で出力（brandName, tone, keyProducts, clientDirectives, reportTone を含む）:`
    }],
  });
  const text = resp.content[0].text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  return JSON.parse(jsonMatch[0]);
}

function validateData(data, dataCollectorPrompt) {
  const required = ["monthlyData", "daily", "products", "rpp"];
  const missing = required.filter(k => !data[k] || (Array.isArray(data[k]) && data[k].length === 0));
  if (missing.length > 0) {
    console.warn(`  ⚠️ data-collector検証: 不足データ → ${missing.join(", ")}`);
  }
  if (!data.mail) data.mail = { current: {}, previous: {} };
  if (!data.line) data.line = { current: {}, previous: {} };
  if (data.monthlyData?.length > 0) {
    const cur = data.monthlyData[data.monthlyData.length - 1];
    if (cur.sales === 0 || cur.sales === undefined) {
      console.warn("  ⚠️ data-collector検証: 当月売上が0またはundefined");
    }
    if (cur.access === 0 || cur.access === undefined) {
      console.warn("  ⚠️ data-collector検証: 当月アクセスが0またはundefined");
    }
  }
  const badValues = [];
  JSON.stringify(data, (k, v) => {
    if (v === undefined || (typeof v === "number" && isNaN(v))) badValues.push(k);
    return v;
  });
  if (badValues.length > 0) {
    console.warn(`  ⚠️ data-collector検証: 不正値検出 → ${badValues.slice(0, 5).join(", ")}`);
  }
  return missing.length === 0;
}

async function run() {
  const configPath = path.join(__dirname, "stores", store, "config.json");
  if (!fs.existsSync(configPath)) {
    console.error(`Store config not found: ${configPath}`);
    console.error(`Available stores: ${fs.readdirSync(path.join(__dirname, "stores")).join(", ")}`);
    process.exit(1);
  }
  const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));

  const orchestratorPrompt = loadAgentPrompt("orchestrator");
  console.log(`\n=== ${config.clientName} ${targetMonth} レポート生成 ===`);
  console.log(`オーケストレーター: ${orchestratorPrompt ? "loaded" : "not found"}（QAリトライ最大${QA_MAX_RETRIES}回）`);

  // Step 0: Store agent — brand context generation via Claude API
  const storeAgentPrompt = loadAgentPrompt("store-agent");
  let brandContext = null;
  const brandContextPath = path.join("/tmp", `${store}_brand_context.json`);
  if (fs.existsSync(brandContextPath)) {
    brandContext = JSON.parse(fs.readFileSync(brandContextPath, "utf-8"));
    console.log(`[0/4] 店舗エージェント: キャッシュ読込 → ${brandContext.brandName || store}`);
  } else if (storeAgentPrompt) {
    console.log("[0/4] 店舗エージェント: ブランドコンテキスト生成中...");
    try {
      brandContext = await generateBrandContext(config, storeAgentPrompt);
      if (brandContext) {
        fs.writeFileSync(brandContextPath, JSON.stringify(brandContext, null, 2));
        console.log(`  → 生成完了: ${brandContext.brandName || store}（tone: ${brandContext.reportTone || "default"}）`);
      } else {
        console.warn("  → ブランドコンテキスト生成失敗（JSON解析不可）");
      }
    } catch (err) {
      console.warn(`  → 店舗エージェントスキップ: ${err.message}`);
    }
  } else {
    console.log("[0/4] 店舗エージェント: プロンプト未設定（スキップ）");
  }

  // Step 1: Fetch data (with optional Cloud Function refresh) + data-collector validation
  const dataCollectorPrompt = loadAgentPrompt("data-collector");
  const refreshFirst = process.env.REFRESH_DATA === "1" || process.env.REFRESH_DATA === "true";
  if (refreshFirst) {
    console.log(`\n[1/5] データ更新+取得中（rakuten-dashboard → Sheets → data-collector）...`);
  } else {
    console.log(`\n[1/4] データ取得中（data-collector: ${dataCollectorPrompt ? "loaded" : "not found"}）...`);
  }
  const data = await fetchReportData({
    storeId: store,
    spreadsheetId: config.spreadsheetId,
    functionUrl: config.functionUrl,
    targetMonth,
    refreshFirst,
  });
  console.log(`  → ${data.monthlyData.length}ヶ月, ${data.daily.length}日, ${data.products.length}商品`);
  const dataValid = validateData(data, dataCollectorPrompt);
  console.log(`  → data-collector検証: ${dataValid ? "✅ PASS" : "⚠️ 一部不足（続行）"}\n`);

  // Step 2: AI Analysis (rakuten-analysis-team + rakuten-product-research-team + competitor-research-team + rakuten-strategy-team)
  let analysis = null;
  if (process.env.ANTHROPIC_API_KEY) {
    console.log("[2/4] AI分析・施策立案中（rakuten-analysis-team + product-research + competitor-research + strategy）...");
    try {
      analysis = await analyzeData({ data, config, targetMonth, brandContext });
      console.log(`  → 施策${analysis.strategies?.length || 0}件, 詳細提案${analysis.strategyDetails?.length || 0}件\n`);
    } catch (err) {
      console.warn(`  → AI分析スキップ: ${err.message}\n`);
    }
  } else {
    console.log("[2/4] ANTHROPIC_API_KEY未設定 — AI分析スキップ（テンプレート使用）\n");
  }

  // Step 2.5: LP Screenshot capture (optional)
  let screenshots = [];
  if (process.env.CAPTURE_LP !== "0" && data.products && data.products.length > 0) {
    console.log("[2.5] LP スクリーンショット取得中...");
    try {
      const { captureProductPages } = require("./capture-pages");
      const shopId = config.rakutenShopId || config.storeId;
      screenshots = await captureProductPages({
        products: data.products.slice(0, 2),
        shopId,
        maxProducts: 2,
      });
      console.log(`  → ${screenshots.length}ページ取得完了\n`);
    } catch (err) {
      console.warn(`  → LPスクショスキップ: ${err.message}\n`);
    }
  }

  // Step 3→4: Generate slides + QA with orchestrator retry loop
  const { generateReport } = require(`./stores/${store}/generate`);
  let url = null;
  let qcResult = null;

  for (let attempt = 0; attempt <= QA_MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      console.log(`\n⚠️ オーケストレーター: QA不合格 → スライド再生成（リトライ ${attempt}/${QA_MAX_RETRIES}）`);
    }

    // Step 3: Generate slides
    console.log(`[3/4] Google Slides生成中...`);
    url = await generateReport({ data, targetMonth, analysis, screenshots });

    // Step 4: Quality check (quality-checker + slide-designer)
    const presId = url.match(/\/d\/([^/]+)/)?.[1];
    if (!presId) break;

    console.log(`\n[4/4] 品質チェック中（quality-checker + slide-designer）...`);
    try {
      qcResult = await checkQuality({ presId, expectedSlides: 30, config, data });
      console.log(`  → ${qcResult.verdict}（${qcResult.slideCount}枚, エラー${qcResult.errors}, 警告${qcResult.warnings}）`);
      qcResult.issues.forEach(i => console.log(`    ${i.severity === "error" ? "❌" : "⚠️"} ${i.message}`));

      if (qcResult.passed) break;
      if (attempt === QA_MAX_RETRIES) {
        console.error(`\n❌ オーケストレーター: QA ${QA_MAX_RETRIES}回リトライ後も不合格 → 手動レビューにエスカレーション`);
      }
    } catch (err) {
      console.warn(`  → 品質チェックスキップ: ${err.message}`);
      break;
    }
  }

  // Step 5: Organize in shared drive
  let organizedUrl = url;
  if (config.driveFolderId) {
    console.log("\n[5/5] 共有ドライブに格納中...");
    try {
      const { organizeReport } = require("./drive-organize");
      const presId = url.match(/\/d\/([^/]+)/)?.[1];
      if (presId) {
        const result = await organizeReport({
          fileId: presId,
          parentFolderId: config.driveFolderId,
          clientName: config.clientName,
          targetMonth,
        });
        organizedUrl = result.url;
        fs.writeFileSync(path.join("/tmp", `${store}_report_url.txt`), organizedUrl);
      }
    } catch (err) {
      console.warn(`  → ドライブ格納スキップ: ${err.message}`);
    }
  }

  console.log(`\n=== パイプライン完了 ===`);
  console.log(`URL: ${organizedUrl}`);
  console.log(`使用エージェント: orchestrator, store-agent, data-collector, rakuten-analysis-team, rakuten-product-research-team, competitor-research-team, rakuten-strategy-team, report-generator, quality-checker`);
}

run().catch(err => {
  console.error("Pipeline failed:", err.message);
  process.exit(1);
});
