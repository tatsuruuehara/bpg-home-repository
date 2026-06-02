const puppeteer = require("puppeteer");
const fs = require("fs");
const path = require("path");
const https = require("https");

const CACHE_DIR = path.join(require("os").tmpdir(), "slide-report-screenshots");
const VIEWPORT = { width: 1280, height: 900 };
const MOBILE_VIEWPORT = { width: 375, height: 812 };

function httpsRequest(url, options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let data = "";
      res.on("data", c => data += c);
      res.on("end", () => res.statusCode < 300 ? resolve(JSON.parse(data)) : reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 300)}`)));
    });
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });
}

async function getAccessToken() {
  const TOKEN_PATH = path.join(require("os").homedir(), ".config", "report-automation", "oauth_token.json");
  const credsJson = process.env.OAUTH_TOKEN
    || (fs.existsSync(TOKEN_PATH.replace("oauth_token", "brandport_token")) ? fs.readFileSync(TOKEN_PATH.replace("oauth_token", "brandport_token"), "utf-8") : null)
    || (fs.existsSync(TOKEN_PATH) ? fs.readFileSync(TOKEN_PATH, "utf-8") : null);
  if (!credsJson) throw new Error("No OAuth token found");
  const creds = JSON.parse(credsJson);
  const body = new (require("url").URLSearchParams)({
    refresh_token: creds.refresh_token, client_id: creds.client_id,
    client_secret: creds.client_secret, grant_type: "refresh_token",
  }).toString();
  const tokens = await httpsRequest("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }, body);
  return tokens.access_token;
}

async function uploadImageToDrive(filePath, fileName, folderId) {
  const token = await getAccessToken();
  const fileContent = fs.readFileSync(filePath);
  const boundary = "----FormBoundary" + Date.now();
  const metadata = JSON.stringify({
    name: fileName, mimeType: "image/png",
    ...(folderId ? { parents: [folderId] } : {}),
  });
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`),
    Buffer.from(`--${boundary}\r\nContent-Type: image/png\r\n\r\n`),
    fileContent,
    Buffer.from(`\r\n--${boundary}--`),
  ]);
  const result = await new Promise((resolve, reject) => {
    const req = https.request("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webContentLink", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
        "Content-Length": body.length,
      },
    }, res => {
      let data = "";
      res.on("data", c => data += c);
      res.on("end", () => res.statusCode < 300 ? resolve(JSON.parse(data)) : reject(new Error(`Drive upload ${res.statusCode}: ${data.slice(0, 300)}`)));
    });
    req.on("error", reject);
    req.write(body);
    req.end();
  });
  await httpsRequest(`https://www.googleapis.com/drive/v3/files/${result.id}/permissions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  }, JSON.stringify({ role: "reader", type: "anyone" }));
  return { fileId: result.id, url: `https://drive.google.com/uc?id=${result.id}` };
}

async function captureProductPages({ products, shopId, maxProducts = 3, competitors = [] }) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox", "--disable-setuid-sandbox"] });

  const results = [];

  try {
    for (const product of products.slice(0, maxProducts)) {
      const url = `https://item.rakuten.co.jp/${shopId}/${product.code}/`;
      console.log(`    Capturing: ${url}`);
      const page = await browser.newPage();
      await page.setViewport(MOBILE_VIEWPORT);

      try {
        await page.goto(url, { waitUntil: "networkidle2", timeout: 30000 });
        await page.waitForSelector("body", { timeout: 5000 });

        const heroPath = path.join(CACHE_DIR, `${product.code}_hero.png`);
        await page.screenshot({ path: heroPath, clip: { x: 0, y: 0, width: 375, height: 812 } });

        await page.evaluate(() => window.scrollTo(0, 1200));
        await new Promise(r => setTimeout(r, 1000));
        const descPath = path.join(CACHE_DIR, `${product.code}_desc.png`);
        await page.screenshot({ path: descPath, clip: { x: 0, y: 0, width: 375, height: 812 } });

        let heroUrl = null, descUrl = null;
        try {
          const heroUpload = await uploadImageToDrive(heroPath, `${product.code}_hero.png`);
          heroUrl = heroUpload.url;
          const descUpload = await uploadImageToDrive(descPath, `${product.code}_desc.png`);
          descUrl = descUpload.url;
        } catch (e) {
          console.warn(`    Drive upload failed: ${e.message}`);
        }

        results.push({
          code: product.code, name: product.name, productUrl: url,
          heroPath, descPath, heroUrl, descUrl,
        });
      } catch (e) {
        console.warn(`    Screenshot failed for ${product.code}: ${e.message}`);
      } finally {
        await page.close();
      }
    }

    for (const comp of competitors.slice(0, 3)) {
      const url = comp.url;
      if (!url) continue;
      console.log(`    Capturing competitor: ${url}`);
      const page = await browser.newPage();
      await page.setViewport(MOBILE_VIEWPORT);
      try {
        await page.goto(url, { waitUntil: "networkidle2", timeout: 30000 });
        const compPath = path.join(CACHE_DIR, `comp_${comp.name || "unknown"}.png`);
        await page.screenshot({ path: compPath, clip: { x: 0, y: 0, width: 375, height: 812 } });
        let compUrl = null;
        try {
          const upload = await uploadImageToDrive(compPath, `comp_${comp.name || "unknown"}.png`);
          compUrl = upload.url;
        } catch (e) {
          console.warn(`    Drive upload failed: ${e.message}`);
        }
        results.push({ code: `comp_${comp.name}`, name: comp.name, productUrl: url, heroPath: compPath, heroUrl: compUrl, isCompetitor: true });
      } catch (e) {
        console.warn(`    Competitor screenshot failed: ${e.message}`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }

  return results;
}

module.exports = { captureProductPages, uploadImageToDrive, CACHE_DIR };
