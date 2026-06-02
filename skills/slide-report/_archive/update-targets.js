// 月次売上目標のSpreadsheet書込みツール
// 用途: stores/の各店舗の月次目標シートに売上/広告予算目標を設定
// 実行: node update-targets.js <storeId> <month> <salesTarget> [adBudget] [adSales] [orgSales] [roas]
// 例: node update-targets.js kansaikoso 2026-05 6000000 120000
const https = require("https");
const fs = require("fs");
const path = require("path");

function httpsRequest(url, method, headers, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, { method, headers }, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve(data);
        else reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 300)}`));
      });
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

async function getAccessToken() {
  if (process.env.GOOGLE_ACCESS_TOKEN) return process.env.GOOGLE_ACCESS_TOKEN;
  const { execSync } = require("child_process");
  const SA = "github-actions@rakuten-dashboard-bp.iam.gserviceaccount.com";
  return execSync(
    `gcloud auth print-access-token --impersonate-service-account=${SA} --scopes="https://www.googleapis.com/auth/spreadsheets"`,
    { encoding: "utf-8" }
  ).trim();
}

async function updateTarget(storeId, month, targets) {
  const configPath = path.join(__dirname, "stores", storeId, "config.json");
  if (!fs.existsSync(configPath)) throw new Error(`Store not found: ${storeId}`);
  const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  const spreadsheetId = config.spreadsheetId;
  if (!spreadsheetId) throw new Error(`No spreadsheetId for ${storeId}`);

  const token = await getAccessToken();
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  const getUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/月次目標!A:F?valueRenderOption=FORMATTED_VALUE`;
  let rows;
  try {
    const resp = JSON.parse(await httpsRequest(getUrl, "GET", { Authorization: `Bearer ${token}` }, null));
    rows = resp.values || [];
  } catch (e) {
    if (e.message.includes("Unable to parse range")) {
      throw new Error(`${storeId}: 月次目標シートが存在しません`);
    }
    throw e;
  }

  const headerRow = rows[0] || ["年月", "売上目標", "広告予算目標", "広告売上目標", "自然売上目標", "ROAS目標"];
  let rowIdx = rows.findIndex((r, i) => i > 0 && r[0] === month);

  const newRow = [
    month,
    targets.salesTarget || "",
    targets.adBudgetTarget || "",
    targets.adSalesTarget || "",
    targets.orgSalesTarget || "",
    targets.roasTarget || "",
  ];

  if (rowIdx > 0) {
    const range = `月次目標!A${rowIdx + 1}:F${rowIdx + 1}`;
    const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
    await httpsRequest(updateUrl, "PUT", headers, JSON.stringify({ values: [newRow] }));
    console.log(`${config.clientName}: ${month} 目標更新完了`);
  } else {
    const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/月次目標!A:F:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
    await httpsRequest(appendUrl, "POST", headers, JSON.stringify({ values: [newRow] }));
    console.log(`${config.clientName}: ${month} 目標追加完了`);
  }

  // キャッシュ削除（次回レポート生成時に再取得させる）
  const cachePath = path.join(__dirname, `d-cache-${storeId}.json`);
  if (fs.existsSync(cachePath)) {
    fs.unlinkSync(cachePath);
    console.log(`  → キャッシュ削除: ${cachePath}`);
  }

  return { store: config.clientName, month, targets };
}

function parseTargetMessage(text) {
  const results = [];
  const storeMap = {
    "関西酵素": "kansaikoso", "kansaikoso": "kansaikoso",
    "ベルーナ": "belluna", "belluna": "belluna",
    "百福堂": "hyakufukudo", "hyakufukudo": "hyakufukudo",
    "女性": "joso", "joso": "joso",
    "ヘルツスキン": "herzskin", "herzskin": "herzskin",
    "えぞ": "ezobolic", "ezobolic": "ezobolic",
    "カタン": "katan", "katan": "katan",
    "リポック": "lipoc", "lipoc": "lipoc",
    "ラブクロム": "lovechrome", "lovechrome": "lovechrome",
    "ネルゼ": "nelse", "nelse": "nelse",
    "ユーノウ": "yunow", "yunow": "yunow",
  };

  const monthMatch = text.match(/(\d{1,2})月/);
  const yearMatch = text.match(/(20\d{2})年/) || text.match(/(20\d{2})-/);
  const year = yearMatch ? yearMatch[1] : new Date().getFullYear().toString();
  const month = monthMatch ? `${year}-${monthMatch[1].padStart(2, "0")}` : null;

  for (const [name, id] of Object.entries(storeMap)) {
    const pattern = new RegExp(name + "[：:：\\s]*([\\d,]+)\\s*万?円?", "i");
    const m = text.match(pattern);
    if (m) {
      let value = parseInt(m[1].replace(/,/g, ""));
      if (text.includes("万")) value *= 10000;
      results.push({ storeId: id, month, targets: { salesTarget: value } });
    }
  }

  if (results.length === 0 && month) {
    const salesMatch = text.match(/目標[：:\s]*([0-9,]+)\s*万?円?/);
    if (salesMatch) {
      let value = parseInt(salesMatch[1].replace(/,/g, ""));
      if (text.includes("万")) value *= 10000;
      results.push({ month, targets: { salesTarget: value } });
    }
  }

  return results;
}

module.exports = { updateTarget, parseTargetMessage };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length < 3) {
    console.log("Usage: node update-targets.js <storeId> <month> <salesTarget> [adBudget] [adSales] [orgSales] [roas]");
    console.log("Example: node update-targets.js kansaikoso 2026-05 6000000 120000");
    process.exit(1);
  }
  const [storeId, month, salesTarget, adBudgetTarget, adSalesTarget, orgSalesTarget, roasTarget] = args;
  updateTarget(storeId, month, {
    salesTarget: parseInt(salesTarget),
    adBudgetTarget: adBudgetTarget ? parseInt(adBudgetTarget) : undefined,
    adSalesTarget: adSalesTarget ? parseInt(adSalesTarget) : undefined,
    orgSalesTarget: orgSalesTarget ? parseInt(orgSalesTarget) : undefined,
    roasTarget: roasTarget ? parseInt(roasTarget) : undefined,
  }).catch(console.error);
}
