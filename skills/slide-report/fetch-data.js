const fs = require("fs");
const path = require("path");
const https = require("https");
const { execSync } = require("child_process");
const { GoogleAuth } = require("google-auth-library");

function httpsGet(url, headers = {}) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers }, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve(data);
        else reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 200)}`));
      });
    }).on("error", reject);
  });
}

const SA_EMAIL = process.env.SA_EMAIL || "github-actions@rakuten-dashboard-bp.iam.gserviceaccount.com";

async function getAccessToken() {
  if (process.env.GOOGLE_ACCESS_TOKEN) return process.env.GOOGLE_ACCESS_TOKEN;
  const auth = new GoogleAuth({
    scopes: [
      "https://www.googleapis.com/auth/spreadsheets.readonly",
      "https://www.googleapis.com/auth/drive.readonly",
    ],
  });
  const client = await auth.getClient();
  const res = await client.getAccessToken();
  return res.token;
}

async function getIdentityToken(functionUrl) {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GITHUB_ACTIONS) {
    const auth = new GoogleAuth();
    const client = await auth.getIdTokenClient(functionUrl);
    const headers = await client.getRequestHeaders();
    return headers.Authorization.replace("Bearer ", "");
  }
  try {
    const list = execSync("gcloud auth list --format=json", { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] });
    const accounts = JSON.parse(list);
    const active = accounts.find(a => a.status === "ACTIVE");
    const accountFlag = active ? ` --account=${active.account}` : "";
    return execSync(
      `gcloud auth print-identity-token --impersonate-service-account=${SA_EMAIL} --audiences="${functionUrl}"${accountFlag}`,
      { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] }
    ).trim();
  } catch {
    return execSync("gcloud auth print-identity-token", { encoding: "utf-8" }).trim();
  }
}

async function fetchDashboardData(functionUrl) {
  const token = await getIdentityToken(functionUrl);
  console.log("Identity token acquired. Fetching dashboard...");
  const html = await httpsGet(`${functionUrl}?mode=dashboard`, { Authorization: `bearer ${token}` });
  const m = html.match(/const D = ({.*?});\s*\n/s);
  if (!m) throw new Error("const D not found in dashboard HTML");
  return JSON.parse(m[1]);
}

// === Spreadsheet direct fetch ===

function parseJpDate(str) {
  if (!str) return null;
  let m = str.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (m) return `${m[1]}-${String(m[2]).padStart(2, "0")}-${String(m[3]).padStart(2, "0")}`;
  m = str.match(/(\d{4})年(\d{1,2})月/);
  if (m) return `${m[1]}-${String(m[2]).padStart(2, "0")}`;
  m = str.match(/(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (m) return `${m[1]}-${String(m[2]).padStart(2, "0")}-${String(m[3]).padStart(2, "0")}`;
  if (/^\d{4}-\d{2}/.test(str)) return str;
  return null;
}

function toMonthKey(dateStr) {
  const parsed = parseJpDate(dateStr);
  return parsed ? parsed.slice(0, 7) : null;
}

function sheetToObjects(rows) {
  if (!rows || rows.length < 2) return [];
  const headers = rows[0];
  return rows.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = row[i] !== undefined ? row[i] : ""; });
    return obj;
  });
}

async function fetchFromSpreadsheet(spreadsheetId) {
  const token = await getAccessToken();
  console.log("Access token acquired. Fetching spreadsheet sheets...");

  const wantedSheets = ["all_raw", "rpp_all_raw", "all_item_raw", "rpp_item_raw", "rpp_kw_raw", "mail_raw", "line_raw", "event_calendar", "商品マスタ", "月次目標"];

  const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`;
  const meta = JSON.parse(await httpsGet(metaUrl, { Authorization: `Bearer ${token}` }));
  const existing = new Set(meta.sheets.map(s => s.properties.title));
  const sheetNames = wantedSheets.filter(s => existing.has(s));
  const skipped = wantedSheets.filter(s => !existing.has(s));
  if (skipped.length) console.log(`  シート不在（スキップ）: ${skipped.join(", ")}`);

  const rangeParams = sheetNames.map(s => `ranges=${encodeURIComponent(s)}`).join("&");
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${rangeParams}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING`;

  const resp = JSON.parse(await httpsGet(url, { Authorization: `Bearer ${token}` }));
  const sheets = {};
  resp.valueRanges.forEach((vr, i) => {
    sheets[sheetNames[i]] = vr.values || [];
  });

  return buildDObject(sheets);
}

function buildDObject(sheets) {
  const D = {};

  // all_raw → allByMonth + months
  const allRows = sheetToObjects(sheets["all_raw"]).filter(r => r["デバイス"] === "すべて");
  D.allByMonth = {};
  allRows.forEach(r => {
    const mk = toMonthKey(r["日付"]);
    if (!mk) return;
    if (!D.allByMonth[mk]) D.allByMonth[mk] = [];
    D.allByMonth[mk].push({
      date: parseJpDate(r["日付"]),
      sales: r["売上金額"],
      orders: r["売上件数"],
      access: r["アクセス人数"],
      newBuyers: r["新規購入者数"],
      repeatBuyers: r["リピート購入者数"],
    });
  });
  D.months = Object.keys(D.allByMonth).sort();

  // rpp_all_raw → rppByMonth
  const rppRows = sheetToObjects(sheets["rpp_all_raw"]);
  D.rppByMonth = {};
  rppRows.forEach(r => {
    const mk = toMonthKey(r["日付"]);
    if (!mk) return;
    if (!D.rppByMonth[mk]) D.rppByMonth[mk] = [];
    D.rppByMonth[mk].push({
      date: parseJpDate(r["日付"]),
      clicks: r["クリック数(合計)"],
      spend: r["実績額(合計)"],
      sales: r["売上金額(合計720時間)"],
      orders: r["売上件数(合計720時間)"],
    });
  });

  // all_item_raw → allItemByMonth
  const itemRows = sheetToObjects(sheets["all_item_raw"]);
  D.allItemByMonth = {};
  itemRows.forEach(r => {
    const mk = toMonthKey(r["取得月"]);
    if (!mk) return;
    if (!D.allItemByMonth[mk]) D.allItemByMonth[mk] = [];
    D.allItemByMonth[mk].push({
      manageNum: r["商品管理番号"],
      name: r["商品名"],
      sales: r["売上"],
      orders: r["売上件数"],
      access: r["アクセス人数"],
    });
  });

  // rpp_item_raw → rppItemByMonth
  const rppItemRows = sheetToObjects(sheets["rpp_item_raw"]);
  D.rppItemByMonth = {};
  rppItemRows.forEach(r => {
    const mk = toMonthKey(r["日付"]);
    if (!mk) return;
    if (!D.rppItemByMonth[mk]) D.rppItemByMonth[mk] = [];
    D.rppItemByMonth[mk].push({
      manageNum: r["商品管理番号"],
      clicks: r["クリック数(合計)"],
      cost: r["実績額(合計)"],
      sales720h: r["売上金額(合計720時間)"],
      orders720h: r["売上件数(合計720時間)"],
    });
  });

  // rpp_kw_raw → rppKwByMonth
  const kwRows = sheetToObjects(sheets["rpp_kw_raw"]);
  D.rppKwByMonth = {};
  kwRows.forEach(r => {
    const mk = toMonthKey(r["日付"]);
    if (!mk) return;
    if (!D.rppKwByMonth[mk]) D.rppKwByMonth[mk] = [];
    D.rppKwByMonth[mk].push({
      manageNum: r["商品管理番号"],
      kw: r["キーワード"],
      clicks: r["クリック数(合計)"],
      spend: r["実績額(合計)"],
      sales720h: r["売上金額(合計720時間)"],
    });
  });

  // mail_raw → mailParsed (aggregate by month, filter 自店舗+全体)
  const mailRows = sheetToObjects(sheets["mail_raw"]).filter(r => r["区分"] === "自店舗" && r["デバイス"] === "全体");
  const mailByMonth = {};
  mailRows.forEach(r => {
    const mk = toMonthKey(r["年月"]);
    if (!mk) return;
    if (!mailByMonth[mk]) mailByMonth[mk] = { sentCount: 0, sent: 0, opened: 0, orders: 0, sales: 0 };
    const m = mailByMonth[mk];
    m.sentCount += pn(r["配信回数"]);
    m.sent += pn(r["送信数"]);
    m.opened += pn(r["開封数"]);
    m.orders += pn(r["転換数"]);
    m.sales += pn(r["売上"]);
  });
  D.mailParsed = Object.entries(mailByMonth).map(([date, m]) => ({
    date,
    sentCount: m.sentCount,
    sent: m.sent,
    openRate: m.sent > 0 ? (m.opened / m.sent * 100).toFixed(1) : "0",
    sales: m.sales,
    orders: m.orders,
    convRate: m.sent > 0 ? (m.orders / m.sent * 100).toFixed(2) : "0",
  }));

  // line_raw → lineByMonth
  const lineRows = sheetToObjects(sheets["line_raw"]);
  D.lineByMonth = {};
  lineRows.forEach(r => {
    const mk = toMonthKey(r["配信日時"]);
    if (!mk) return;
    if (!D.lineByMonth[mk]) D.lineByMonth[mk] = [];
    D.lineByMonth[mk].push({
      date: r["配信日時"],
      title: r["タイトル"],
      sent: r["配信通数"],
      opened: r["開封数"],
      openRate: r["開封率"],
      visitors: r["訪問者数"],
      conversions: r["転換数"],
      sales: r["売上"],
    });
  });

  // event_calendar → rakutenEvents
  const eventRows = sheetToObjects(sheets["event_calendar"]);
  D.rakutenEvents = eventRows.map(r => ({
    name: r["イベント名"],
    start: r["開始日"],
    end: r["終了日"],
  }));

  // 商品マスタ → masterProducts
  const masterRows = sheetToObjects(sheets["商品マスタ"]);
  D.masterProducts = {};
  masterRows.forEach(r => {
    const code = r["商品管理番号"];
    const name = r["商品名"];
    if (code && name) D.masterProducts[code] = name;
  });

  // 月次目標 → monthlyTargets
  const targetRows = sheetToObjects(sheets["月次目標"]);
  D.monthlyTargets = {};
  targetRows.forEach(r => {
    const mk = toMonthKey(r["年月"] || r["月"] || r["date"]);
    if (!mk) return;
    D.monthlyTargets[mk] = {
      salesTarget: pn(r["売上目標"] || r["monthlyTarget"]),
      adBudgetTarget: pn(r["広告予算目標"] || r["adBudgetTarget"]),
      adSalesTarget: pn(r["広告売上目標"] || r["adSalesTarget"]),
      orgSalesTarget: pn(r["自然売上目標"] || r["orgSalesTarget"]),
      roasTarget: pn(r["ROAS目標"] || r["roasTarget"]),
    };
  });

  D.updatedAt = new Date().toISOString();
  return D;
}

function pn(v) {
  if (v === undefined || v === null || v === "" || v === "-") return 0;
  if (typeof v === "number") return v;
  return parseFloat(String(v).replace(/[^0-9.\-]/g, "")) || 0;
}

function n(v) { return parseFloat(String(v).replace(/,/g, "")) || 0; }

function shortLabel(isoMonth) {
  const [y, m] = isoMonth.split("-");
  return `${y.slice(2)}年${parseInt(m)}月`;
}

function shortenName(name) {
  if (!name) return "";
  return name.replace(/【.*?】/g, "").replace(/\s+/g, " ")
    .replace(/(プレゼント|ギフト|贈り物|お歳暮|出産祝い|結婚祝い|新築祝い|お見舞い|送料無料|ポイント消化|楽天|お中元|内祝い|母の日|父の日|敬老の日|ホワイトデー|バレンタイン|クリスマス|冷凍|冷蔵)\s?/g, "")
    .trim().slice(0, 20);
}

function transformData(D, targetMonth, monthsBack = 13) {
  const [tY, tM] = targetMonth.split("-").map(Number);
  const allMonths = D.months || [];

  const startIdx = Math.max(0, allMonths.indexOf(targetMonth) - (monthsBack - 1));
  const endIdx = allMonths.indexOf(targetMonth);
  if (endIdx < 0) throw new Error(`Target month ${targetMonth} not found in data. Available: ${allMonths.slice(-3).join(", ")}`);
  const targetMonths = allMonths.slice(startIdx, endIdx + 1);

  // === monthlyData ===
  const rppByMonth = D.rppByMonth || {};
  const monthlyData = targetMonths.map(mk => {
    const days = (D.allByMonth || {})[mk] || [];
    const sales = days.reduce((s, d) => s + n(d.sales), 0);
    const orders = days.reduce((s, d) => s + n(d.orders), 0);
    const access = days.reduce((s, d) => s + n(d.access), 0);

    const rppDays = rppByMonth[mk] || [];
    const adCost = rppDays.reduce((s, d) => s + n(d.spend), 0);
    const adClicks = rppDays.reduce((s, d) => s + n(d.clicks), 0);
    const adSales = rppDays.reduce((s, d) => s + n(d.sales), 0);

    const cvr = access > 0 ? Math.round(orders / access * 10000) / 100 : 0;
    const unitPrice = orders > 0 ? Math.round(sales / orders) : 0;

    return {
      label: shortLabel(mk), sales, salesOrganic: sales - adSales, salesAd: adSales,
      access, accessOrganic: access - adClicks, accessAd: adClicks,
      cvr, unitPrice, adCost,
      roas: adCost > 0 ? Math.round(adSales / adCost * 1000) / 10 : 0,
      tacos: sales > 0 ? Math.round(adCost / sales * 1000) / 10 : 0,
    };
  });

  // === daily ===
  const dailyRows = (D.allByMonth || {})[targetMonth] || [];
  const daily = dailyRows.map(d => {
    const day = new Date(d.date).getDate();
    const acc = n(d.access);
    const ord = n(d.orders);
    return {
      date: `${tM}/${day}`, sales: n(d.sales), orders: ord, access: acc,
      cvr: acc > 0 ? Math.round(ord / acc * 10000) / 100 : 0,
      newC: n(d.newBuyers), repC: n(d.repeatBuyers),
    };
  }).sort((a, b) => parseInt(a.date.split("/")[1]) - parseInt(b.date.split("/")[1]));

  // === eventMap ===
  const eventMap = {};
  (D.rakutenEvents || []).forEach(e => {
    const start = e.start || e["開始日"];
    const end = e.end || e["終了日"];
    const name = (e.name || e["イベント名"] || "").replace(/【.*?】/g, "").trim();
    if (!start || !end) return;
    let shortName = "イベント";
    if (name.includes("マラソン")) shortName = "マラソン";
    else if (name.includes("スーパーSALE") || name.includes("スーパーセール")) shortName = "スーパーSALE";
    else if (name.includes("大感謝祭")) shortName = "大感謝祭";

    const sd = new Date(start), ed = new Date(end);
    for (let d = new Date(sd); d <= ed; d.setDate(d.getDate() + 1)) {
      if (d.getFullYear() === tY && d.getMonth() === tM - 1) {
        const key = `${tM}/${d.getDate()}`;
        const is5x = (d.getDate() % 5 === 0);
        eventMap[key] = is5x ? `${shortName}+5倍日` : shortName;
      }
    }
  });
  daily.filter(d => parseInt(d.date.split("/")[1]) % 10 === 0 && !eventMap[d.date])
    .forEach(d => { eventMap[d.date] = "0のつく日"; });
  daily.forEach(d => { if (eventMap[d.date]) d.event = eventMap[d.date]; });

  // === products ===
  const itemRows = (D.allItemByMonth || {})[targetMonth] || [];
  const productAgg = {};
  itemRows.forEach(r => {
    const code = r.manageNum || r.code || r.itemCode || r["商品管理番号"];
    if (!code) return;
    if (!productAgg[code]) productAgg[code] = { name: shortenName(r.name || r["商品名"] || code), sales: 0, orders: 0, access: 0 };
    const p = productAgg[code];
    p.sales += n(r.sales || r["売上"]); p.orders += n(r.orders || r["売上件数"]); p.access += n(r.access || r["アクセス人数"]);
  });

  const rppItemRows = (D.rppItemByMonth || {})[targetMonth] || [];
  const rppItemAgg = {};
  rppItemRows.forEach(r => {
    const code = r.manageNum || r.code || r.itemCode || r["商品管理番号"];
    if (!code) return;
    if (!rppItemAgg[code]) rppItemAgg[code] = { clicks: 0, cost: 0, sales720: 0, orders720: 0 };
    const p = rppItemAgg[code];
    p.clicks += n(r.clicks); p.cost += n(r.spend || r.cost);
    p.sales720 += n(r.sales || r.sales720h); p.orders720 += n(r.orders || r.orders720h);
  });

  const totalSales = Object.values(productAgg).reduce((s, p) => s + p.sales, 0);
  const totalAdCost = Object.values(rppItemAgg).reduce((s, p) => s + p.cost, 0);
  const products = Object.entries(productAgg)
    .map(([code, p]) => {
      const ra = rppItemAgg[code] || { cost: 0 };
      return { code, ...p, share: totalSales > 0 ? Math.round(p.sales / totalSales * 1000) / 10 : 0,
        adCost: ra.cost, adCostShare: totalAdCost > 0 ? Math.round(ra.cost / totalAdCost * 1000) / 10 : 0 };
    })
    .sort((a, b) => b.sales - a.sales).slice(0, 10).map((p, i) => ({ rank: i + 1, ...p }));

  // === RPP summary ===
  const rppDays = rppByMonth[targetMonth] || [];
  const rpp = { cost: 0, clicks: 0, sales_720h: 0, orders_720h: 0, daily: [] };
  rppDays.forEach(d => {
    rpp.cost += n(d.spend); rpp.clicks += n(d.clicks);
    rpp.sales_720h += n(d.sales); rpp.orders_720h += n(d.orders);
    const day = new Date(d.date).getDate();
    rpp.daily.push({ date: `${tM}/${day}`, clicks: n(d.clicks), cost: n(d.spend), sales_720h: n(d.sales) });
  });
  rpp.avgCpc = rpp.clicks > 0 ? Math.round(rpp.cost / rpp.clicks) : 0;
  rpp.roas_720h = rpp.cost > 0 ? Math.round(rpp.sales_720h / rpp.cost * 1000) / 10 : 0;
  rpp.cvr_720h = rpp.clicks > 0 ? Math.round(rpp.orders_720h / rpp.clicks * 1000) / 10 : 0;

  rpp.byProduct = Object.entries(rppItemAgg).map(([code, p]) => {
    const masterName = (D.masterProducts || {})[code];
    return { name: shortenName(masterName || code),
      clicks: p.clicks, cost: p.cost, cpc: p.clicks > 0 ? Math.round(p.cost / p.clicks) : 0,
      sales_720h: p.sales720, orders_720h: p.orders720,
      roas_720h: p.cost > 0 ? Math.round(p.sales720 / p.cost * 1000) / 10 : 0 };
  }).sort((a, b) => b.sales_720h - a.sales_720h);

  // === productBidding ===
  const productBidding = rpp.byProduct.filter(p => p.cost > 0).map(p => {
    let judge;
    if (p.roas_720h > 800) judge = "↑ CPC上げ";
    else if (p.roas_720h >= 400) judge = "→ 維持";
    else if (p.roas_720h >= 200) judge = "↓ CPC下げ";
    else judge = "✕ 除外";
    return { ...p, judge };
  }).sort((a, b) => b.roas_720h - a.roas_720h);

  // === KW analysis ===
  const kwRows = (D.rppKwByMonth || {})[targetMonth] || [];
  const kwAgg = {};
  kwRows.forEach(r => {
    const code = r.name || r.manageNum || r.code || r["商品管理番号"];
    const kw = r.kw || r.keyword || r["キーワード"];
    const key = `${code}|||${kw}`;
    if (!kwAgg[key]) kwAgg[key] = { code, kw, clicks: 0, cost: 0, sales720: 0 };
    const a = kwAgg[key];
    a.clicks += n(r.clicks); a.cost += n(r.spend || r.cost);
    a.sales720 += n(r.sales || r.sales720h);
  });

  const kwList = Object.values(kwAgg).filter(k => k.clicks > 0).map(k => {
    const masterName = (D.masterProducts || {})[k.code];
    const roas = k.cost > 0 ? Math.round(k.sales720 / k.cost * 1000) / 10 : 0;
    let judge;
    if (roas > 800) judge = "↑ CPC上げ";
    else if (roas >= 400) judge = "→ 維持";
    else if (roas >= 200) judge = "↓ CPC下げ";
    else if (roas === 0 && k.cost > 300) judge = "✕ 除外";
    else if (roas === 0) judge = "△ 様子見";
    else judge = "↓ CPC下げ";
    return { product: shortenName(masterName || k.code),
      kw: k.kw, clicks: k.clicks, spend: k.cost,
      cpc: k.clicks > 0 ? Math.round(k.cost / k.clicks) : 0,
      sales: k.sales720, roas, judge };
  });

  const kwHighROAS = kwList.filter(k => k.roas >= 600).sort((a, b) => b.roas - a.roas).slice(0, 18);
  const kwLowROAS = kwList.filter(k => k.roas < 600).sort((a, b) => a.roas - b.roas).slice(0, 18);

  // === CRM: メルマガ ===
  const mailParsed = D.mailParsed || [];
  console.log(`CRM mail: ${mailParsed.length}件 (dates: ${mailParsed.map(m => m.date).join(", ") || "なし"})`);
  let mailCurrent = mailParsed.find(m => m.date === targetMonth);
  if (!mailCurrent) {
    const alt = targetMonth.replace("-", "/");
    mailCurrent = mailParsed.find(m => m.date === alt || m.date === tM || m.date === `${tM}月`);
  }
  const prevMonth = allMonths[endIdx - 1];
  const mailPrev = prevMonth ? mailParsed.find(m => m.date === prevMonth || m.date === prevMonth.replace("-", "/")) : null;
  const mail = {
    current: mailCurrent ? {
      sentCount: n(mailCurrent.sentCount), sent: n(mailCurrent.sent),
      openRate: String(mailCurrent.openRate).replace("%", ""), sales: n(mailCurrent.sales),
      orders: n(mailCurrent.orders), convRate: String(mailCurrent.convRate).replace("%", ""),
    } : null,
    previous: mailPrev ? {
      sentCount: n(mailPrev.sentCount), sent: n(mailPrev.sent),
      openRate: String(mailPrev.openRate).replace("%", ""), sales: n(mailPrev.sales),
      orders: n(mailPrev.orders), convRate: String(mailPrev.convRate).replace("%", ""),
    } : null,
  };

  // === CRM: LINE ===
  const lineByMonth = D.lineByMonth || {};
  console.log(`CRM LINE: keys=[${Object.keys(lineByMonth).join(", ") || "なし"}]`);
  let lineRows2 = lineByMonth[targetMonth] || lineByMonth[targetMonth.replace("-", "/")] || lineByMonth[tM] || [];
  const line = {
    sends: lineRows2.map(r => ({
      date: `${tM}/${new Date(r.date).getDate()}`,
      title: (r.title || "").replace(/^'/, "").slice(0, 20).trim(),
      sent: n(r.sent), opened: n(r.opened), openRate: String(r.openRate),
      visitors: n(r.visitors), conversions: n(r.conversions),
      clickRate: n(r.visitors) > 0 && n(r.sent) > 0 ? (n(r.visitors) / n(r.sent) * 100).toFixed(1) : "0",
      sales: n(r.sales),
    })),
    totalSent: lineRows2.reduce((s, r) => s + n(r.sent), 0),
    totalSales: lineRows2.reduce((s, r) => s + n(r.sales), 0),
    avgOpenRate: lineRows2.length > 0 ? (lineRows2.reduce((s, r) => s + n(r.openRate), 0) / lineRows2.length).toFixed(1) : "0",
    friendCount: lineRows2.length > 0 ? n(lineRows2[lineRows2.length - 1].sent) : 0,
  };

  const targets = (D.monthlyTargets || {})[targetMonth] || {};

  // === SKU grouping analysis ===
  const masterEntries = Object.entries(D.masterProducts || {});
  const skuBases = {};
  masterEntries.forEach(([code, name]) => {
    const base = code.replace(/_(ss|medama)$/, "");
    if (!skuBases[base]) skuBases[base] = [];
    skuBases[base].push({ code, name, isSS: /_ss$/.test(code), isMedama: /_medama$/.test(code), isBase: code === base });
  });
  const skuGroups = Object.entries(skuBases)
    .filter(([, variants]) => variants.length > 1)
    .map(([base, variants]) => {
      const productSales = variants.map(v => {
        const p = products.find(pr => pr.code === v.code);
        return { ...v, sales: p ? p.sales : 0, orders: p ? p.orders : 0, access: p ? p.access : 0 };
      });
      const totalSales = productSales.reduce((s, v) => s + v.sales, 0);
      const totalOrders = productSales.reduce((s, v) => s + v.orders, 0);
      const baseName = variants.find(v => v.isBase)?.name || variants[0].name;
      return { base, baseName: shortenName(baseName), variants: productSales, totalSales, totalOrders, variantCount: variants.length };
    })
    .sort((a, b) => b.totalSales - a.totalSales);

  // === KW optimization recommendations ===
  const curMonth = monthlyData[monthlyData.length - 1] || {};
  const kwOptimization = kwList.filter(k => k.clicks >= 3).map(k => {
    const avgUnitPrice = curMonth.unitPrice || 5000;
    const avgCvr = (curMonth.cvr || 3) / 100;
    let recommendedCpc = k.cpc;
    let action = k.judge;
    let reason = "";
    if (k.roas > 800) {
      recommendedCpc = Math.min(Math.round(k.cpc * 1.3), Math.round(avgUnitPrice * avgCvr / 3.5));
      reason = `ROAS ${k.roas}%で引上げ余地あり。CPC ${k.cpc}円→${recommendedCpc}円`;
    } else if (k.roas >= 400) {
      reason = `ROAS ${k.roas}%で適正範囲。現状CPC ${k.cpc}円を維持`;
    } else if (k.roas >= 200) {
      recommendedCpc = Math.max(Math.round(k.cpc * 0.7), 10);
      reason = `ROAS ${k.roas}%で効率低下。CPC ${k.cpc}円→${recommendedCpc}円に引下げ`;
    } else {
      recommendedCpc = 0;
      reason = k.cost > 300 ? `ROAS ${k.roas}%、広告費${k.spend}円消化で除外推奨` : `ROAS ${k.roas}%、少額のため様子見`;
    }
    return { ...k, recommendedCpc, action, reason };
  }).sort((a, b) => b.roas - a.roas);

  return { targetMonth, monthlyData, daily, eventMap, products, rpp, productBidding, kwHighROAS, kwLowROAS, kwOptimization, skuGroups, mail, line, targets };
}

async function refreshData(functionUrl, targetMonth) {
  const token = await getIdentityToken(functionUrl);
  const [y, m] = targetMonth.split("-").map(Number);
  const monthsBack = m === new Date().getMonth() + 1 ? 0 : 1;
  const url = `${functionUrl}?months_back=${monthsBack}&skip_ads=1`;
  console.log(`  → Cloud Function呼出: months_back=${monthsBack}`);
  const resp = await new Promise((resolve, reject) => {
    const req = https.request(url, { method: "GET", headers: { Authorization: `bearer ${token}` }, timeout: 600000 }, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve(data);
        else reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 300)}`));
      });
    });
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("Cloud Function timeout (600s)")); });
    req.end();
  });
  try {
    const result = JSON.parse(resp);
    return result;
  } catch {
    return { raw: resp.slice(0, 200) };
  }
}

async function fetchReportData({ functionUrl, spreadsheetId, storeId, targetMonth, monthsBack, refreshFirst }) {
  let D;
  const cachePath = storeId ? path.join(__dirname, `d-cache-${storeId}.json`) : null;

  if (refreshFirst && functionUrl) {
    console.log("  データ更新中（rakuten-dashboard Cloud Function）...");
    try {
      const result = await refreshData(functionUrl, targetMonth);
      console.log(`  → 更新完了: ${JSON.stringify(result).slice(0, 200)}`);
      if (cachePath && fs.existsSync(cachePath)) {
        fs.unlinkSync(cachePath);
        console.log(`  → キャッシュ削除: ${cachePath}`);
      }
    } catch (err) {
      console.warn(`  → データ更新スキップ: ${err.message}`);
    }
  }

  if (cachePath && fs.existsSync(cachePath) && !refreshFirst) {
    D = JSON.parse(fs.readFileSync(cachePath, "utf-8"));
    console.log(`Cache loaded: ${cachePath} (${D.months.length} months, mail: ${(D.mailParsed||[]).length}件)`);
  } else if (spreadsheetId) {
    D = await fetchFromSpreadsheet(spreadsheetId);
    console.log(`Spreadsheet loaded (${D.months.length} months, mail: ${D.mailParsed.length}件, LINE: ${Object.keys(D.lineByMonth).length}月)`);
    if (cachePath) {
      fs.writeFileSync(cachePath, JSON.stringify(D));
      console.log(`  → Cached: ${cachePath}`);
    }
  } else if (functionUrl) {
    D = await fetchDashboardData(functionUrl);
    console.log(`Dashboard loaded (updated: ${D.updatedAt}, ${D.months.length} months)`);
  } else {
    throw new Error("spreadsheetId, functionUrl, or cache file required");
  }
  return transformData(D, targetMonth, monthsBack);
}

if (require.main === module) {
  const arg1 = process.argv[2] || "";
  const targetMonth = process.argv[3] || "2026-04";
  const opts = arg1.startsWith("http")
    ? { functionUrl: arg1, targetMonth }
    : { spreadsheetId: arg1, targetMonth };
  fetchReportData(opts).then(data => {
    const outPath = path.join(__dirname, "report-data.json");
    fs.writeFileSync(outPath, JSON.stringify(data, null, 2));
    console.log(`Saved: ${outPath} (${data.monthlyData.length} months, ${data.daily.length} days, ${data.products.length} products)`);
  }).catch(console.error);
}

module.exports = { fetchReportData, fetchDashboardData, fetchFromSpreadsheet, transformData, refreshData };
