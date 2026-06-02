// Google OAuth認証ヘルパー — Calendar/Sheets/Drive/Slidesスコープ取得
// 用途: ローカルでOAuthトークンを取得し ~/.config/report-automation/oauth_token.json に保存
// 実行: GOOGLE_OAUTH_CLIENT_ID=xxx GOOGLE_OAUTH_CLIENT_SECRET=yyy node auth-calendar.js
const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const CLIENT_ID = process.env.GOOGLE_OAUTH_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
const SCOPES = [
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/spreadsheets.readonly",
  "https://www.googleapis.com/auth/drive",
  "https://www.googleapis.com/auth/presentations",
];
const REDIRECT_PORT = 8844;
const REDIRECT_URI = `http://localhost:${REDIRECT_PORT}/callback`;
const TOKEN_PATH = path.join(require("os").homedir(), ".config", "report-automation", "oauth_token.json");

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET are required.");
  process.exit(1);
}

const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=${encodeURIComponent(SCOPES.join(" "))}&access_type=offline&prompt=consent`;

console.log("\n=== Google OAuth 認証 ===");
console.log(`以下のURLをブラウザで開いてください:\n\n${authUrl}\n`);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${REDIRECT_PORT}`);
  if (url.pathname !== "/callback") {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const code = url.searchParams.get("code");
  if (!code) {
    res.writeHead(400);
    res.end("No code");
    return;
  }

  const body = new URLSearchParams({
    code, client_id: CLIENT_ID, client_secret: CLIENT_SECRET,
    redirect_uri: REDIRECT_URI, grant_type: "authorization_code",
  }).toString();

  const tokenRes = await new Promise((resolve, reject) => {
    const r = https.request("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    }, (resp) => {
      let d = "";
      resp.on("data", c => d += c);
      resp.on("end", () => resolve(JSON.parse(d)));
    });
    r.on("error", reject);
    r.write(body);
    r.end();
  });

  if (!tokenRes.refresh_token) {
    res.writeHead(500);
    res.end("No refresh_token returned. Try again with prompt=consent.");
    console.error("Error:", tokenRes);
    server.close();
    return;
  }

  const tokenData = {
    refresh_token: tokenRes.refresh_token,
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    account: process.env.GOOGLE_ACCOUNT || "tatsuru.uehara@brandport.jp",
  };

  fs.mkdirSync(path.dirname(TOKEN_PATH), { recursive: true });
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokenData, null, 2), { mode: 0o600 });
  console.log(`\nトークン保存: ${TOKEN_PATH}`);
  console.log("\nGitHub Secretsに登録するコマンド:");
  console.log(`  cat ${TOKEN_PATH} | gh secret set OAUTH_TOKEN --repo brand-port/bpg-home-repository\n`);

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end("<h1>認証成功！</h1><p>このタブを閉じてください。</p>");
  server.close();
});

server.listen(REDIRECT_PORT, () => {
  console.log(`コールバック待機中: http://localhost:${REDIRECT_PORT}/callback\n`);
  require("child_process").exec(`open "${authUrl}"`);
});
