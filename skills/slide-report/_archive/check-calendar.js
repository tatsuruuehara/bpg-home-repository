// カレンダー連動レポートトリガー — 翌日のMTG予定を検出し対象店舗を出力
// 用途: cron/GitHub Actionsから呼出し、MTG前日にレポート自動生成をトリガー
// 実行: node check-calendar.js [calendarId]
// 出力: マッチした店舗IDをスペース区切りでstdout
const https = require("https");
const path = require("path");
const fs = require("fs");
const { execSync } = require("child_process");
const { GoogleAuth } = require("google-auth-library");

const SA_EMAIL = process.env.SA_EMAIL || "github-actions@rakuten-dashboard-bp.iam.gserviceaccount.com";
const TOKEN_PATH = path.join(require("os").homedir(), ".config", "report-automation", "oauth_token.json");

function httpsRequest(url, options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(JSON.parse(data));
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 500)}`));
        }
      });
    });
    req.on("error", reject);
    if (body) req.write(typeof body === "string" ? body : JSON.stringify(body));
    req.end();
  });
}

async function getCalendarToken() {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GITHUB_ACTIONS) {
    const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/calendar.readonly"] });
    const client = await auth.getClient();
    const res = await client.getAccessToken();
    return res.token;
  }
  const list = execSync("gcloud auth list --format=json", { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] });
  const accounts = JSON.parse(list);
  const active = accounts.find(a => a.status === "ACTIVE");
  const accountFlag = active ? ` --account=${active.account}` : "";
  return execSync(
    `gcloud auth print-access-token --impersonate-service-account=${SA_EMAIL}${accountFlag}`,
    { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] }
  ).trim();
}

async function getTomorrowEvents(token, calendarId = "primary") {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dayAfter = new Date(tomorrow);
  dayAfter.setDate(dayAfter.getDate() + 1);

  const timeMin = `${tomorrow.toISOString().split("T")[0]}T00:00:00+09:00`;
  const timeMax = `${dayAfter.toISOString().split("T")[0]}T00:00:00+09:00`;

  const params = new URLSearchParams({
    timeMin, timeMax, singleEvents: "true", orderBy: "startTime",
  });

  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params}`;
  const result = await httpsRequest(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  return result.items || [];
}

function matchStoresToEvents(events, storesDir) {
  const storeDirs = fs.readdirSync(storesDir).filter(d => {
    const cp = path.join(storesDir, d, "config.json");
    return fs.existsSync(cp);
  });

  const matched = [];
  for (const storeId of storeDirs) {
    const config = JSON.parse(fs.readFileSync(path.join(storesDir, storeId, "config.json"), "utf-8"));
    if (!config.functionUrl) continue;

    const keywords = config.calendarKeywords || [config.clientName];
    const eventTexts = events.map(e => `${e.summary || ""} ${e.description || ""}`);

    const found = keywords.some(kw =>
      eventTexts.some(t => t.includes(kw))
    );

    if (found) {
      const matchedEvent = events.find(e =>
        keywords.some(kw => `${e.summary || ""} ${e.description || ""}`.includes(kw))
      );
      matched.push({ storeId, clientName: config.clientName, event: matchedEvent?.summary });
    }
  }
  return matched;
}

async function main() {
  const calendarId = process.argv[2] || "primary";
  const token = await getCalendarToken();

  const events = await getTomorrowEvents(token, calendarId);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = tomorrow.toISOString().split("T")[0];

  console.error(`Calendar: ${dateStr} に ${events.length} 件のイベント`);
  events.forEach(e => console.error(`  - ${e.summary}`));

  const storesDir = path.join(__dirname, "stores");
  const matched = matchStoresToEvents(events, storesDir);

  if (matched.length === 0) {
    console.error("マッチする店舗なし → レポート生成スキップ");
    console.log("");
  } else {
    matched.forEach(m => console.error(`  ✓ ${m.clientName} (${m.storeId}) ← "${m.event}"`));
    console.log(matched.map(m => m.storeId).join(" "));
  }
}

main().catch(err => {
  console.error("Calendar check failed:", err.message);
  console.log("");
  process.exit(0);
});
