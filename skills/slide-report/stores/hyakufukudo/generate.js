const path = require("path");
const fs = require("fs");
const { SlideRenderer, T, yen, pctFmt, numFmt, pctChange } = require("../../slides-api");
const S = require("../../slides-templates");

const config = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf-8"));

async function generateReport(opts = {}) {
  const targetMonth = opts.targetMonth || "2026-04";
  const data = opts.data;
  const ai = opts.analysis || {};
  const { monthlyData, daily, products, rpp, productBidding, kwHighROAS, kwLowROAS, kwOptimization, skuGroups, mail, line, targets } = data;
  const screenshots = opts.screenshots || [];

  const cur = monthlyData[monthlyData.length - 1];
  const prev = monthlyData.length > 1 ? monthlyData[monthlyData.length - 2] : cur;
  const target = (targets && targets.salesTarget) || config.monthlyTarget;
  const progressPct = cur.sales / target * 100;
  const momPct = (cur.sales / prev.sales - 1) * 100;

  const totalOrders = daily.reduce((s, d) => s + (d.orders || 0), 0);
  const totalNewC = daily.reduce((s, d) => s + (d.newC || 0), 0);
  const totalRepC = daily.reduce((s, d) => s + (d.repC || 0), 0);
  const totalCust = totalNewC + totalRepC;
  const newPct = totalCust > 0 ? totalNewC / totalCust * 100 : 0;
  const repPct = totalCust > 0 ? totalRepC / totalCust * 100 : 0;

  const eventDays = daily.filter(d => d.event);
  const nonEventDays = daily.filter(d => !d.event);
  const eventSales = eventDays.reduce((s, d) => s + d.sales, 0);
  const eventSalesShare = cur.sales > 0 ? (eventSales / cur.sales * 100).toFixed(1) : 0;
  const eventAvgCvr = eventDays.length > 0 ? (eventDays.reduce((s, d) => s + d.cvr, 0) / eventDays.length).toFixed(1) : 0;
  const nonEventAvgCvr = nonEventDays.length > 0 ? (nonEventDays.reduce((s, d) => s + d.cvr, 0) / nonEventDays.length).toFixed(1) : 0;

  const peakDay = [...daily].sort((a, b) => b.sales - a.sales)[0];
  const topProduct = products[0] || {};
  const top3Share = products.slice(0, 3).reduce((s, p) => s + p.share, 0).toFixed(1);
  const tacos = cur.sales > 0 ? (rpp.cost / cur.sales * 100).toFixed(1) : 0;
  const organicPct = cur.sales > 0 ? ((cur.sales - rpp.sales_720h) / cur.sales * 100).toFixed(1) : 0;

  const rmMatch = cur.label.match(/(\d+)年(\d+)月/);
  const rmYear = rmMatch ? `20${rmMatch[1]}` : "2026";
  const rmMonth = rmMatch ? rmMatch[2] : "4";

  const yoyLabels = monthlyData.map(m => m.label);

  const r = new SlideRenderer();
  if (config.slidesFileId) {
    await r.initExisting(config.slidesFileId);
  } else {
    await r.init(config, targetMonth);
  }

  // ── Slide sequence ──

  S.cover(r, { clientName: config.clientName, year: rmYear, month: rmMonth });
  S.agenda(r);

  // 01 売上実績サマリ
  S.section(r, "01", "売上実績サマリ");
  S.monthlyProgress(r, { monthlyData });

  S.yoyBarChart(r, {
    title: "■ アクセス数推移", labels: yoyLabels, values: monthlyData.map(m => m.access),
    summaryText: ai.accessComment || `${rmMonth}月${numFmt(cur.access)}人 / 前月${numFmt(prev.access)}人（${pctChange((cur.access / prev.access - 1) * 100)}）`,
  });

  S.lineChart(r, {
    title: "■ 転換率推移", labels: yoyLabels, values: monthlyData.map(m => m.cvr),
    summaryText: ai.cvrComment || `${rmMonth}月CVR ${cur.cvr.toFixed(2)}% / 前月${prev.cvr.toFixed(2)}%（${pctChange(cur.cvr - prev.cvr)}pt）`,
  });

  S.yoyBarChart(r, {
    title: "■ 客単価推移", labels: yoyLabels, values: monthlyData.map(m => m.unitPrice),
    summaryText: ai.unitPriceComment || `${rmMonth}月客単価${yen(cur.unitPrice)} / 前月${yen(prev.unitPrice)}（${pctChange((cur.unitPrice / prev.unitPrice - 1) * 100)}）`,
    fmt: (v) => numFmt(v) + "円",
  });

  S.kpiSlide(r, {
    cards: [
      { label: "月間目標", value: yen(target), sub: `達成率 ${pctFmt(progressPct)}`, subColor: progressPct < 100 ? T.negative : T.success },
      { label: "月間売上", value: yen(cur.sales), change: pctChange(momPct), sub: "MOM" },
      { label: "受注件数", value: `${numFmt(totalOrders)}件`, change: pctChange((totalOrders / (prev.access > 0 ? prev.access * prev.cvr / 100 : totalOrders) - 1) * 100) },
      { label: "アクセス", value: `${numFmt(cur.access)}人`, change: pctChange((cur.access / prev.access - 1) * 100) },
      { label: "転換率", value: pctFmt(cur.cvr), change: pctChange(cur.cvr - prev.cvr), sub: `前月${prev.cvr}%` },
      { label: "客単価", value: yen(cur.unitPrice), change: pctChange((cur.unitPrice / prev.unitPrice - 1) * 100) },
    ],
    message: ai.kpiMessage || `目標${yen(target)}に対し達成率${pctFmt(progressPct)}で${progressPct >= 100 ? "目標達成" : "目標未達"}。前月比売上${pctChange(momPct)}\n転換率${cur.cvr}%、イベント日CVR平均${eventAvgCvr}%に対し非イベント日${nonEventAvgCvr}%`,
  });

  S.dailyBarChart(r, {
    daily,
    comment: ai.dailyComment || `${peakDay ? peakDay.date : ""}${peakDay && peakDay.event ? `（${peakDay.event}）` : ""}で最高売上${peakDay ? yen(peakDay.sales) : "-"}。イベント日に売上${eventSalesShare}%が集中\nイベント日CVR平均${eventAvgCvr}%に対し非イベント日${nonEventAvgCvr}%。非イベント日の底上げが課題`,
  });

  S.newRepeatCards(r, {
    totalNewC, totalRepC, newPct, repPct,
    details: ai.newRepeatDetails || [
      `新規比率${newPct.toFixed(1)}%（${numFmt(totalNewC)}人）。イベント日に新規が集中。獲得新規のリピート化がLTV最大化の鍵`,
      `リピート${numFmt(totalRepC)}人（${repPct.toFixed(1)}%）。LINE・メルマガでの再購入誘導の継続強化が必要`,
    ],
  });

  // 02 商品別分析
  S.section(r, "02", "商品別分析");
  S.productTable(r, {
    products,
    comment: ai.productComment || `${topProduct.name || ""}が売上${topProduct.share || 0}%で最大。上位3商品で${top3Share}%を占める集中構造\n下位商品のアクセス誘導強化とLP改善でリスク分散を図る方針`,
  });

  // 03 広告分析（RPP）
  S.section(r, "03", "広告分析（RPP）");
  S.rppSummary(r, {
    cards: [
      { label: "広告費合計", value: yen(rpp.cost) },
      { label: "クリック数", value: numFmt(rpp.clicks), sub: `平均CPC ${yen(rpp.avgCpc)}` },
      { label: "ROAS（720h）", value: pctFmt(rpp.roas_720h), sub: `前月${prev.roas > 0 ? pctFmt(prev.roas) : "-"}`, subColor: rpp.roas_720h > prev.roas ? T.success : T.negative },
      { label: "広告経由売上(720h)", value: yen(rpp.sales_720h) },
      { label: "TACOS", value: `${tacos}%`, sub: "広告費÷全体売上" },
      { label: "オーガニック比率", value: `${organicPct}%` },
    ],
    message: ai.rppMessage || `ROAS ${pctFmt(rpp.roas_720h)}、CPC${yen(rpp.avgCpc)}。TACOS ${tacos}%で広告依存度は${parseFloat(tacos) < 10 ? "健全" : "要注視"}\nオーガニック比率${organicPct}%を維持しながら広告で効率的にブースト`,
  });

  const rppTop = rpp.byProduct.filter(p => p.sales_720h > 0).sort((a, b) => b.sales_720h - a.sales_720h).slice(0, 7);
  S.dataTableSlide(r, {
    title: "■ RPP商品別実績（720h売上順）",
    header: ["商品名", "クリック", "広告費", "CPC", "売上(720h)", "ROAS"],
    rows: rppTop.map(p => [p.name, numFmt(p.clicks), yen(p.cost), yen(p.cpc), yen(p.sales_720h), pctFmt(p.roas_720h)]),
    message: ai.rppProductMessage || (rppTop.length > 0 ? `${rppTop[0].name}がROAS ${pctFmt(rppTop[0].roas_720h)}で最高効率` : ""),
  });

  S.dataTableSlide(r, {
    title: "■ RPP商品入札実績（ROAS順）",
    header: ["商品名", "クリック", "広告費", "CPC", "売上(720h)", "ROAS", "判定"],
    rows: productBidding.map(p => [p.name, numFmt(p.clicks), yen(p.cost), yen(p.cpc), yen(p.sales_720h), pctFmt(p.roas_720h), p.judge]),
    message: "ROAS 800%超→CPC引き上げ、400-800%→維持、200-400%→引き下げ、200%未満→除外",
  });

  S.dataTableSlide(r, {
    title: "■ RPP KW分析① CPC引き上げ推奨KW",
    header: ["商品", "キーワード", "CPC", "広告費", "売上", "ROAS", "判定"],
    rows: kwHighROAS.map(k => [k.product, k.kw, yen(k.cpc), yen(k.spend), yen(k.sales), pctFmt(k.roas), k.judge]),
    message: "ROAS 800%超のKWはCPC引き上げでインプレッション拡大を推奨",
  });

  S.dataTableSlide(r, {
    title: "■ RPP KW分析② CPC引き下げ・除外候補",
    header: ["商品", "キーワード", "CPC", "広告費", "売上", "ROAS", "判定"],
    rows: kwLowROAS.map(k => [k.product, k.kw, yen(k.cpc), yen(k.spend), yen(k.sales > 0 ? k.sales : 0), k.roas > 0 ? pctFmt(k.roas) : "0%", k.judge]),
    message: "ROAS=0%のKW（✕除外）は損失発生中。高CPC KWは除外で対応",
  });

  // 04 CRM実績
  S.section(r, "04", "CRM実績");

  const mc = mail.current || {};
  const mp = mail.previous || {};
  S.crmCards(r, {
    title: "■ メルマガ配信実績",
    cards: [
      { label: `配信回数（${rmMonth}月）`, value: `${mc.sentCount || 0}回` },
      { label: "メルマガ売上", value: yen(mc.sales || 0) },
      { label: "開封率", value: `${mc.openRate || 0}%` },
      { label: "転換率", value: `${mc.convRate || 0}%` },
    ],
    header: ["月", "配信回数", "送信数", "開封率", "転換率", "転換数", "売上"],
    rows: [
      [`${rmMonth}月`, `${mc.sentCount || 0}`, numFmt(mc.sent || 0), `${mc.openRate || 0}%`, `${mc.convRate || 0}%`, `${mc.orders || 0}`, yen(mc.sales || 0)],
      ...(mp.sent ? [[`${parseInt(rmMonth) - 1 || 12}月`, `${mp.sentCount || 0}`, numFmt(mp.sent || 0), `${mp.openRate || 0}%`, `${mp.convRate || 0}%`, `${mp.orders || 0}`, yen(mp.sales || 0)]] : []),
    ],
    comment: ai.mailComment || (mc.sent ? `開封率${mc.openRate}%${parseFloat(mc.openRate) > 30 ? "は業界平均を上回る高水準" : ""}。配信回数${mc.sentCount}回で売上${yen(mc.sales)}\n${mp.sent ? `前月比売上${pctChange((mc.sales / mp.sales - 1) * 100)}` : ""}` : "データなし"),
  });

  const lineSends = line.sends || [];
  S.crmCards(r, {
    title: "■ LINE配信実績",
    cards: [
      { label: `配信回数（${rmMonth}月）`, value: `${lineSends.length}回` },
      { label: `LINE売上（${rmMonth}月）`, value: yen(line.totalSales) },
      { label: "友だち数", value: `${numFmt(line.friendCount)}人` },
      { label: "平均開封率", value: `${line.avgOpenRate}%` },
    ],
    header: ["配信日", "タイトル", "配信数", "開封率", "クリック率", "受注", "売上"],
    rows: lineSends.map(s => [s.date, s.title, numFmt(s.sent), `${s.openRate}%`, `${s.clickRate}%`, `${s.conversions}`, yen(s.sales)]),
    comment: ai.lineComment || (lineSends.length > 0
      ? `開封率平均${line.avgOpenRate}%${parseFloat(line.avgOpenRate) > 40 ? "と反応率は高い" : ""}。友だち${numFmt(line.friendCount)}人\n${line.friendCount < 500 ? "友だち母数が課題。購入後サンクスページ・同梱チラシで拡大が優先" : ""}`
      : "配信データなし"),
  });

  // 05 施策検証
  S.section(r, "05", "施策検証");
  const measDays = daily.filter(d => d.event || d.sales > 200000);
  S.dataTableSlide(r, {
    title: "■ 施策検証（イベント日実績）",
    header: ["日付", "施策/イベント", "売上", "受注", "アクセス", "CVR", "効果"],
    rows: measDays.map(d => {
      const judge = d.cvr > 7 ? "◎" : d.cvr > 3 ? "○" : d.cvr > 1 ? "△" : "×";
      return [d.date, d.event || "通常日", yen(d.sales), numFmt(d.orders), numFmt(d.access), pctFmt(d.cvr), judge];
    }),
    message: ai.measuresMessage || `イベント日CVR平均${eventAvgCvr}%、非イベント日${nonEventAvgCvr}%。イベント日に売上${eventSalesShare}%が集中\nイベント設計は成功。課題は非イベント日のCVR改善`,
  });

  // ══════════════════════════════════════════════════════════════
  // 06 改善提案 — テンプレートなし、直接API描画
  // ══════════════════════════════════════════════════════════════
  S.section(r, "06", "改善提案・スケジュール");

  // --- 施策一覧スライド ---
  S.strategyList(r, {
    strategies: ai.strategies || [
      { priority_display: "★★★", name: "RPP KW最適化", target: "広告効率改善", expected_effect: `ROAS ${pctFmt(rpp.roas_720h)}→1,100%+、CPC引き下げでコスト削減` },
      { priority_display: "★★★", name: `${topProduct.name || "主力商品"}LP改善`, target: "購入率改善", expected_effect: "CVR +1.5pt改善で月間売上大幅UP" },
      { priority_display: "★★☆", name: "SKU統合（バリエーション集約）", target: "レビュー集約", expected_effect: "複数SKU→1SKUでレビュー・アクセス集約。検索順位向上" },
      { priority_display: "★★☆", name: "LINE友だち数拡大", target: "CRMリーチ拡大", expected_effect: "友だち母数拡大でCRM売上UP" },
      { priority_display: "★☆☆", name: "低効率RPP停止判断", target: "コスト最適化", expected_effect: "ROAS=0 KW除外で損失削減" },
    ],
    bottleneck: ai.bottleneck || `ボトルネック: ${topProduct.name || "主力商品"}への売上集中（${topProduct.share || 0}%）と非イベント日のCVR低迷（${nonEventAvgCvr}%）。商品ポートフォリオ分散と常時CVR改善が必要`,
  });

  // --- 提案①: KW最適化ダッシュボード ---
  buildKwDashboard(r, { kwOptimization, kwHighROAS, kwLowROAS, rpp, rmMonth });

  // --- 提案②: LP改善提案 ---
  buildLpProposal(r, { topProduct, products, screenshots, ai, cur });

  // --- 提案③: SKU統合ビジュアル ---
  buildSkuVisual(r, { skuGroups, products });

  // --- 提案④: LINE友だち数拡大 ---
  buildLineProposal(r, { line, rmMonth });

  // --- 提案⑤: 低効率RPP停止 ---
  buildRppCleanup(r, { kwOptimization, rpp });

  // --- スケジュール ---
  const nextMonth = parseInt(rmMonth) + 1 > 12 ? 1 : parseInt(rmMonth) + 1;
  S.schedule(r, {
    nextMonth,
    year: parseInt(rmYear),
    tasks: ai.scheduleTasks || [
      { name: "RPP KW最適化", bars: [1, 0, 0, 0] },
      { name: "LP改善", bars: [1, 1, 0, 0] },
      { name: "SKU統合準備", bars: [0, 1, 1, 0] },
      { name: "LINE友だち施策", bars: [1, 1, 1, 1] },
      { name: "マラソン対応", bars: [0, 1, 0, 0] },
    ],
  });

  S.progressStatus(r, {
    items: ai.progressItems || [
      { status: "次回アクション", title: "RPP KW最適化（CPC引き上げ/引き下げ/除外）", description: "高ROAS KWのCPC引き上げ、ROAS=0% KWの除外を実施" },
      { status: "次回アクション", title: `${topProduct.name || "主力商品"}LP・ファーストビュー刷新`, description: "調理シーン画像+USPコピーのオーバーレイ" },
      { status: "予定", title: "SKU統合", description: "バリエーション機能での統合準備" },
      { status: "予定", title: "LINE友だち数拡大施策", description: "購入完了ページ・同梱チラシでのQRコード設置" },
      { status: "進行中", title: "メルマガ週2配信体制", description: "定期配信+イベント前日リマインドの自動化" },
    ],
  });

  const url = await r.execute();
  console.log(`  → ${url}`);
  return url;
}

// ══════════════════════════════════════════════════════════════
// 提案①: KW最適化ダッシュボード（2ページ）
// ══════════════════════════════════════════════════════════════
function buildKwDashboard(r, { kwOptimization, kwHighROAS, kwLowROAS, rpp, rmMonth }) {
  const CA = { top: 0.75, bottom: 7.05, left: 0.3, w: 12.733, h: 6.3 };

  // Page 1: サマリ + 引き上げ推奨
  r.pn++;
  const s1 = r.newSlide("kwdash1");
  r.contentSlide(s1, "■ 提案① RPP KW最適化ダッシュボード");

  // Top: 3 KPI cards
  const upKws = (kwOptimization || []).filter(k => k.action.includes("上げ"));
  const downKws = (kwOptimization || []).filter(k => k.action.includes("下げ") || k.action.includes("除外"));
  const savingEst = downKws.reduce((s, k) => s + k.spend, 0);
  const kpis = [
    { label: "引き上げ推奨KW", value: `${upKws.length}件`, color: "197A4B", textColor: T.textWhite },
    { label: "引き下げ/除外候補", value: `${downKws.length}件`, color: "E67C00", textColor: T.textWhite },
    { label: "削減可能広告費（推定）", value: yen(savingEst), color: "FE3939", textColor: T.textWhite },
  ];
  const cardW = (CA.w - 0.3) / 3;
  kpis.forEach((kpi, i) => {
    const cx = CA.left + i * (cardW + 0.15);
    const bgId = r.uid("kc");
    r.roundRect(s1, bgId, cx, CA.top, cardW, 1.1);
    r.fillShape(bgId, kpi.color);
    const lId = r.uid("kcl");
    r.textBox(s1, lId, cx + 0.15, CA.top + 0.08, cardW - 0.3, 0.3);
    r.setText(lId, kpi.label);
    r.styleText(lId, { fontSize: 11, color: kpi.textColor || T.label, bold: true });
    r.alignText(lId, "CENTER");
    const vId = r.uid("kcv");
    r.textBox(s1, vId, cx + 0.15, CA.top + 0.4, cardW - 0.3, 0.6);
    r.setText(vId, kpi.value);
    r.styleText(vId, { fontSize: 28, color: kpi.textColor || T.brand, bold: true });
    r.alignText(vId, "CENTER");
  });

  // Bottom: 引き上げ推奨テーブル
  const tableY = CA.top + 1.35;
  const tableHeader = ["商品", "KW", "現CPC", "推奨CPC", "ROAS", "判定"];
  const tableColW = [2.8, 3.0, 1.3, 1.5, 1.3, 2.833];
  const raiseRows = upKws.slice(0, 8).map(k => {
    const diff = k.recommendedCpc - k.cpc;
    return [k.product, k.kw, `${k.cpc}円`, `${k.recommendedCpc}円(+${diff})`, pctFmt(k.roas), "↑ 引き上げ"];
  });
  if (raiseRows.length > 0) {
    const subId = r.uid("kst");
    r.textBox(s1, subId, CA.left, tableY - 0.03, CA.w, 0.3);
    r.setText(subId, `CPC引き上げ推奨（ROAS 800%超）— ${upKws.length}件中上位${raiseRows.length}件`);
    r.styleText(subId, { fontSize: 12, color: T.success, bold: true });
    r.alignText(subId, "CENTER");
    r.addTextTable(s1, CA.left, tableY + 0.28, CA.w, tableHeader.length, tableHeader, raiseRows, {
      rh: 0.36, headerFontSize: 9, dataFontSize: 8, colWidths: tableColW,
    });
  } else {
    const noId = r.uid("kno");
    r.textBox(s1, noId, CA.left, tableY + 0.5, CA.w, 0.5);
    r.setText(noId, "該当するKWデータなし");
    r.styleText(noId, { fontSize: 14, color: T.label });
    r.alignText(noId, "CENTER");
  }

  // Page 2: 引き下げ/除外候補
  r.pn++;
  const s2 = r.newSlide("kwdash2");
  r.contentSlide(s2, "■ 提案① RPP KW最適化 — 引き下げ・除外候補");

  const excludeKws = (kwOptimization || []).filter(k => k.action.includes("除外"));
  const lowerKws = (kwOptimization || []).filter(k => k.action.includes("下げ"));
  const rh2 = 0.36;
  const exRows = excludeKws.slice(0, 5).map(k => [k.product, k.kw, `${k.cpc}円`, yen(k.spend), `${k.clicks}`, "✕ 除外"]);
  const maxLw = Math.min(lowerKws.length, 5);
  const lwRows = lowerKws.slice(0, maxLw).map(k => {
    const diff = k.recommendedCpc - k.cpc;
    return [k.product, k.kw, `${k.cpc}円`, `${k.recommendedCpc}円(${diff})`, pctFmt(k.roas), "↓ 引き下げ"];
  });

  // Calculate total content height for vertical centering
  let contentH = 0;
  if (exRows.length > 0) contentH += 0.35 + (exRows.length + 1) * rh2 + 0.25;
  if (lwRows.length > 0) contentH += 0.35 + (lwRows.length + 1) * rh2 + 0.25;
  contentH += 0.7; // summary bar
  const startY = CA.top + Math.max(0, (CA.h - contentH) / 2);
  let curY = startY;

  if (exRows.length > 0) {
    const exLabelId = r.uid("exl");
    r.textBox(s2, exLabelId, CA.left, curY, CA.w, 0.3);
    r.setText(exLabelId, `即時除外推奨（ROAS=0%, 広告費${yen(excludeKws.reduce((s, k) => s + k.spend, 0))}が損失）`);
    r.styleText(exLabelId, { fontSize: 12, color: T.negative, bold: true });
    r.alignText(exLabelId, "CENTER");
    curY += 0.35;
    r.addTextTable(s2, CA.left, curY, CA.w, 6, ["商品", "KW", "CPC", "広告費（損失）", "クリック", "アクション"], exRows, {
      rh: rh2, headerFontSize: 10, dataFontSize: 9, colWidths: [2.8, 3.0, 1.2, 1.8, 1.2, 2.733],
    });
    curY += (exRows.length + 1) * rh2 + 0.25;
  }

  if (lwRows.length > 0) {
    const lwLabelId = r.uid("lwl");
    r.textBox(s2, lwLabelId, CA.left, curY, CA.w, 0.3);
    r.setText(lwLabelId, `CPC引き下げ推奨（ROAS 200-400%）— ${lowerKws.length}件`);
    r.styleText(lwLabelId, { fontSize: 12, color: "E67C00", bold: true });
    r.alignText(lwLabelId, "CENTER");
    curY += 0.35;
    r.addTextTable(s2, CA.left, curY, CA.w, 6, ["商品", "KW", "現CPC", "推奨CPC", "ROAS", "アクション"], lwRows, {
      rh: rh2, headerFontSize: 10, dataFontSize: 9, colWidths: [2.8, 3.0, 1.2, 1.5, 1.3, 2.933],
    });
    curY += (lwRows.length + 1) * rh2 + 0.25;
  }

  if (exRows.length === 0 && lwRows.length === 0) {
    const noId = r.uid("kwno");
    r.textBox(s2, noId, CA.left, CA.top + CA.h * 0.4, CA.w, 0.5);
    r.setText(noId, "引き下げ・除外候補の該当KWなし（全KWが良好な状態）");
    r.styleText(noId, { fontSize: 16, color: T.label });
    r.alignText(noId, "CENTER");
  }

  // Summary bar
  const totalWaste = excludeKws.reduce((s, k) => s + k.spend, 0);
  const summId = r.uid("kwsm");
  const summY = Math.min(curY + 0.1, CA.bottom - 0.65);
  const smBgId = r.uid("smbg");
  r.roundRect(s2, smBgId, CA.left, summY, CA.w, 0.55);
  r.fillShape(smBgId, T.brand);
  r.textBox(s2, summId, CA.left + 0.2, summY + 0.08, CA.w - 0.4, 0.4);
  const summText = totalWaste > 0
    ? `除外実施で月間${yen(totalWaste)}の広告費削減見込み。削減分を高ROAS KWへ再配分でROAS改善`
    : "現在のKW構成は概ね効率的。引き続きモニタリングを継続";
  r.setText(summId, summText);
  r.styleText(summId, { fontSize: 14, color: T.textWhite, bold: true });
  r.alignText(summId, "CENTER");
  r.valignText(summId, "MIDDLE");
}

// ══════════════════════════════════════════════════════════════
// 提案②: LP改善提案
// ══════════════════════════════════════════════════════════════
function buildLpProposal(r, { topProduct, products, screenshots, ai, cur }) {
  const CA = { top: 0.75, bottom: 7.05, left: 0.3, w: 12.733, h: 6.3 };

  r.pn++;
  const sid = r.newSlide("lpprop");
  r.contentSlide(sid, `■ 提案② LP改善 — ${topProduct.name ? topProduct.name.slice(0, 20) : "主力商品"}`);

  // Left: Product info card
  const cardW = 5.8;
  const bgId = r.uid("lpbg");
  r.roundRect(sid, bgId, CA.left, CA.top, cardW, 2.8);
  r.fillShape(bgId, "F5F6FA");

  const nameId = r.uid("lpn");
  r.textBox(sid, nameId, CA.left + 0.2, CA.top + 0.12, cardW - 0.4, 0.5);
  r.setText(nameId, topProduct.name ? topProduct.name.slice(0, 40) : "主力商品");
  r.styleText(nameId, { fontSize: 13, color: T.brand, bold: true });

  const topCvr = topProduct.access > 0 ? (topProduct.orders / topProduct.access * 100) : 0;
  const statsText = [
    `売上: ${yen(topProduct.sales || 0)}（構成比 ${topProduct.share || 0}%）`,
    `アクセス: ${numFmt(topProduct.access || 0)} / 受注: ${topProduct.orders || 0}件`,
    `CVR: ${topCvr.toFixed(2)}%（全体平均 ${cur.cvr.toFixed(2)}%）`,
    `広告費: ${yen(topProduct.adCost || 0)}`,
  ].join("\n");
  const stId = r.uid("lps");
  r.textBox(sid, stId, CA.left + 0.2, CA.top + 0.65, cardW - 0.4, 1.4);
  r.setText(stId, statsText);
  r.styleText(stId, { fontSize: 12, color: T.textBlack });

  const cvrDiff = topCvr - cur.cvr;
  const verdictId = r.uid("lpv");
  r.textBox(sid, verdictId, CA.left + 0.2, CA.top + 2.1, cardW - 0.4, 0.55);
  const verdict = cvrDiff >= 0
    ? `CVRは全体平均を${cvrDiff.toFixed(1)}pt上回る。維持しつつ客単価改善を検討`
    : `CVRが全体平均を${Math.abs(cvrDiff).toFixed(1)}pt下回る。LP改善で+1.5ptの伸びしろ`;
  r.setText(verdictId, verdict);
  r.styleText(verdictId, { fontSize: 12, color: cvrDiff >= 0 ? T.success : T.negative, bold: true });
  r.alignText(verdictId, "CENTER");

  // Right: Improvement points (3 cards)
  const rightX = CA.left + cardW + 0.25;
  const rightW = CA.w - cardW - 0.25;
  const improvements = [
    { icon: "01", title: "ファーストビュー刷新", desc: "USPコピー+調理シーン画像のオーバーレイ。離脱率低下を狙う", effect: "CVR +0.5pt" },
    { icon: "02", title: "商品説明の視覚化", desc: "テキスト→比較表+アイコン形式に変更。スマホスクロール離脱を防止", effect: "CVR +0.5pt" },
    { icon: "03", title: "緊急性・実績訴求の追加", desc: "「残りわずか」バッジ・ランキング1位表示・レビュー数をFV内に配置", effect: "CVR +0.5pt" },
  ];
  improvements.forEach((imp, i) => {
    const iy = CA.top + i * 0.95;
    const ibg = r.uid("impbg");
    r.roundRect(sid, ibg, rightX, iy, rightW, 0.85);
    r.fillShape(ibg, "FFFFFF");
    r.applyShadow(sid, ibg, rightX, iy, rightW, 0.85);

    const iconId = r.uid("ic");
    r.roundRect(sid, iconId, rightX + 0.1, iy + 0.18, 0.5, 0.5);
    r.fillShape(iconId, T.brand);
    const icTxt = r.uid("ict");
    r.textBox(sid, icTxt, rightX + 0.1, iy + 0.22, 0.5, 0.45);
    r.setText(icTxt, imp.icon);
    r.styleText(icTxt, { fontSize: 16, color: T.textWhite, bold: true });
    r.alignText(icTxt, "CENTER");

    const ttId = r.uid("it");
    r.textBox(sid, ttId, rightX + 0.7, iy + 0.08, rightW - 1.0, 0.3);
    r.setText(ttId, imp.title);
    r.styleText(ttId, { fontSize: 11, color: T.brand, bold: true });

    const ddId = r.uid("id");
    r.textBox(sid, ddId, rightX + 0.7, iy + 0.35, rightW - 1.0, 0.4);
    r.setText(ddId, imp.desc);
    r.styleText(ddId, { fontSize: 10, color: T.label });

    const efId = r.uid("ef");
    r.textBox(sid, efId, rightX + rightW - 1.4, iy + 0.08, 1.2, 0.25);
    r.setText(efId, imp.effect);
    r.styleText(efId, { fontSize: 11, color: T.success, bold: true });
    r.alignText(efId, "END");
  });

  // Bottom: Impact summary bar
  const barY = CA.top + 3.2;
  const barBg = r.uid("bar");
  r.roundRect(sid, barBg, CA.left, barY, CA.w, 0.65);
  r.fillShape(barBg, T.brand);
  const barTxt = r.uid("bart");
  r.textBox(sid, barTxt, CA.left + 0.3, barY + 0.08, CA.w - 0.6, 0.5);
  const impactSales = Math.round(cur.sales * 0.015 / (cur.cvr / 100));
  r.setText(barTxt, `LP改善による想定インパクト: CVR +1.5pt → 月間売上 +${yen(impactSales)}（現状${yen(cur.sales)}の${(impactSales / cur.sales * 100).toFixed(0)}%増）`);
  r.styleText(barTxt, { fontSize: 13, color: T.textWhite, bold: true });
  r.alignText(barTxt, "CENTER");

  // Bottom half: Before/After visualization
  const vizY = barY + 0.9;
  const halfW = (CA.w - 0.4) / 2;
  const vizH = Math.min(2.6, CA.bottom - vizY - 0.1);

  // Before
  const bfBg = r.uid("bfbg");
  r.roundRect(sid, bfBg, CA.left, vizY, halfW, vizH);
  r.fillShape(bfBg, "FFF3E0");

  const bfLabel = r.uid("bfl");
  r.textBox(sid, bfLabel, CA.left + 0.15, vizY + 0.08, halfW - 0.3, 0.3);
  r.setText(bfLabel, "BEFORE（現状の課題）");
  r.styleText(bfLabel, { fontSize: 11, color: T.negative, bold: true });

  const beforeItems = [
    "- ファーストビューに商品の強み（USP）が不明確",
    "- 商品説明が長文テキストのみ（スマホで読まれない）",
    "- 限定感・緊急性の訴求が不足",
    "- 競合との差別化ポイントが伝わらない",
    "- レビュー・ランキング実績が目立たない位置",
  ];
  const bfTxt = r.uid("bft");
  r.textBox(sid, bfTxt, CA.left + 0.15, vizY + 0.42, halfW - 0.3, vizH - 0.5);
  r.setText(bfTxt, beforeItems.join("\n"));
  r.styleText(bfTxt, { fontSize: 11, color: T.textBlack });

  // Arrow
  const arrId = r.uid("arr");
  r.textBox(sid, arrId, CA.left + halfW, vizY + vizH * 0.3, 0.4, 0.8);
  r.setText(arrId, "→");
  r.styleText(arrId, { fontSize: 24, color: T.brand, bold: true });
  r.alignText(arrId, "CENTER");

  // After
  const afX = CA.left + halfW + 0.4;
  const afBg = r.uid("afbg");
  r.roundRect(sid, afBg, afX, vizY, halfW, vizH);
  r.fillShape(afBg, "E8F5E9");

  const afLabel = r.uid("afl");
  r.textBox(sid, afLabel, afX + 0.15, vizY + 0.08, halfW - 0.3, 0.3);
  r.setText(afLabel, "AFTER（改善後イメージ）");
  r.styleText(afLabel, { fontSize: 11, color: T.success, bold: true });

  const afterItems = [
    "- ヒーロー画像にUSPコピー重ね（「○○ランキング1位」）",
    "- 比較表+アイコンで商品説明を視覚化",
    "- 「残りわずか」「期間限定」バッジを上部に配置",
    "- 競合比較チャートで優位性を明示",
    "- レビュー★4.5・件数をファーストビュー内に表示",
  ];
  const afTxt = r.uid("aft");
  r.textBox(sid, afTxt, afX + 0.15, vizY + 0.42, halfW - 0.3, vizH - 0.5);
  r.setText(afTxt, afterItems.join("\n"));
  r.styleText(afTxt, { fontSize: 11, color: T.textBlack });
}

// ══════════════════════════════════════════════════════════════
// 提案③: SKU統合ビジュアル
// ══════════════════════════════════════════════════════════════
function buildSkuVisual(r, { skuGroups, products }) {
  if (!skuGroups || skuGroups.length === 0) return;
  const CA = { top: 0.75, bottom: 7.05, left: 0.3, w: 12.733, h: 6.3 };

  r.pn++;
  const sid = r.newSlide("skuprop");
  r.contentSlide(sid, "■ 提案③ SKU統合 — 統合前後の構成");

  // Header stats
  const totalVariants = skuGroups.reduce((s, g) => s + g.variantCount, 0);
  const statsId = r.uid("sks");
  r.textBox(sid, statsId, CA.left, CA.top, CA.w, 0.35);
  r.setText(statsId, `${skuGroups.length}グループ / ${totalVariants}SKU → 統合後 ${skuGroups.length}SKU（${totalVariants - skuGroups.length}SKU削減）`);
  r.styleText(statsId, { fontSize: 13, color: T.brand, bold: true });
  r.alignText(statsId, "CENTER");

  const groups = skuGroups.slice(0, 4);
  const rowH = Math.min(1.25, (CA.h - 0.8) / Math.max(groups.length, 1));
  const beforeW = 5.5;
  const arrowW = 0.7;
  const afterW = CA.w - beforeW - arrowW - 0.2;

  groups.forEach((g, i) => {
    const gy = CA.top + 0.45 + i * (rowH + 0.1);

    // Before card
    const bfBg = r.uid("skbf");
    r.roundRect(sid, bfBg, CA.left, gy, beforeW, rowH);
    r.fillShape(bfBg, "FFF8E1");

    const bfTitle = r.uid("skbt");
    r.textBox(sid, bfTitle, CA.left + 0.12, gy + 0.06, beforeW - 0.24, 0.25);
    r.setText(bfTitle, `統合前: ${g.variantCount}SKU`);
    r.styleText(bfTitle, { fontSize: 11, color: T.negative, bold: true });

    const variantLines = g.variants.map(v => {
      const tag = v.isSS ? "[SS]" : v.isMedama ? "[目玉]" : "[通常]";
      const name = (v.name || v.code).slice(0, 25);
      return `${tag} ${name}  売上${yen(v.sales)}`;
    });
    const bfBody = r.uid("skbb");
    r.textBox(sid, bfBody, CA.left + 0.12, gy + 0.32, beforeW - 0.24, rowH - 0.38);
    r.setText(bfBody, variantLines.join("\n"));
    r.styleText(bfBody, { fontSize: 10, color: T.textBlack });

    // Arrow
    const arrId = r.uid("ska");
    r.textBox(sid, arrId, CA.left + beforeW + 0.05, gy + rowH * 0.25, arrowW, rowH * 0.5);
    r.setText(arrId, "→");
    r.styleText(arrId, { fontSize: 22, color: T.brand, bold: true });
    r.alignText(arrId, "CENTER");

    // After card
    const afX = CA.left + beforeW + arrowW + 0.15;
    const afBg = r.uid("skaf");
    r.roundRect(sid, afBg, afX, gy, afterW, rowH);
    r.fillShape(afBg, "E8F5E9");

    const afTitle = r.uid("skat");
    r.textBox(sid, afTitle, afX + 0.12, gy + 0.06, afterW - 0.24, 0.25);
    r.setText(afTitle, "統合後: 1SKU");
    r.styleText(afTitle, { fontSize: 11, color: T.success, bold: true });

    const baseName = (g.baseName || g.base).slice(0, 25);
    const totalSales = g.variants.reduce((s, v) => s + (v.sales || 0), 0);
    const totalOrders = g.variants.reduce((s, v) => s + (v.orders || 0), 0);
    const afterLines = [
      `${baseName}`,
      `売上合計: ${yen(totalSales)}`,
      `受注合計: ${totalOrders}件`,
      `レビュー・アクセスが1SKUに集約`,
    ];
    const afBody = r.uid("skab");
    r.textBox(sid, afBody, afX + 0.12, gy + 0.32, afterW - 0.24, rowH - 0.38);
    r.setText(afBody, afterLines.join("\n"));
    r.styleText(afBody, { fontSize: 10, color: T.textBlack });
  });

  // Bottom message
  const msgY = CA.top + 0.45 + groups.length * (rowH + 0.1) + 0.1;
  if (msgY < CA.bottom - 0.5) {
    const msgId = r.uid("skm");
    r.textBox(sid, msgId, CA.left + 0.2, msgY, CA.w - 0.4, 0.45);
    r.setText(msgId, "SKU統合により、分散していたレビュー・アクセスを1商品に集約。楽天SEO評価向上と検索順位改善が期待できます");
    r.styleText(msgId, { fontSize: 13, color: T.brand, bold: true });
    r.alignText(msgId, "CENTER");
  }
}

// ══════════════════════════════════════════════════════════════
// 提案④: LINE友だち数拡大
// ══════════════════════════════════════════════════════════════
function buildLineProposal(r, { line, rmMonth }) {
  const CA = { top: 0.75, bottom: 7.05, left: 0.3, w: 12.733, h: 6.3 };

  r.pn++;
  const sid = r.newSlide("lineprop");
  r.contentSlide(sid, "■ 提案④ LINE友だち数拡大 — CRMリーチ強化");

  // Layout: cards(1.0) + gap(0.2) + steps(2.6) + gap(0.2) + kpi(0.6) = 4.6
  const cardH = 1.0;
  const stepH = 2.6;
  const kpiH = 0.6;
  const gap = 0.2;
  const totalH = cardH + gap + stepH + gap + kpiH;
  const baseY = CA.top + Math.max(0, (CA.h - totalH) / 2);

  // Current status cards (2 cards)
  const cw = (CA.w - 0.2) / 2;
  const cards = [
    { label: "現在の友だち数", value: `${numFmt(line.friendCount)}人`, sub: line.friendCount < 500 ? "母数不足 — 拡大が最優先" : "一定規模到達", color: line.friendCount < 500 ? T.brand : "197A4B" },
    { label: `${rmMonth}月 LINE経由売上`, value: yen(line.totalSales), sub: `開封率 ${line.avgOpenRate}%`, color: T.brand },
  ];
  cards.forEach((c, i) => {
    const cx = CA.left + i * (cw + 0.2);
    const bgId = r.uid("lnc");
    r.roundRect(sid, bgId, cx, baseY, cw, cardH);
    r.fillShape(bgId, c.color);
    const lId = r.uid("lnl");
    r.textBox(sid, lId, cx + 0.15, baseY + 0.06, cw - 0.3, 0.25);
    r.setText(lId, c.label);
    r.styleText(lId, { fontSize: 11, color: T.textWhite, bold: true });
    r.alignText(lId, "CENTER");
    const vId = r.uid("lnv");
    r.textBox(sid, vId, cx + 0.15, baseY + 0.32, cw - 0.3, 0.4);
    r.setText(vId, c.value);
    r.styleText(vId, { fontSize: 26, color: T.textWhite, bold: true });
    r.alignText(vId, "CENTER");
    const sId = r.uid("lns");
    r.textBox(sid, sId, cx + 0.15, baseY + 0.72, cw - 0.3, 0.22);
    r.setText(sId, c.sub);
    r.styleText(sId, { fontSize: 11, color: T.textWhite });
    r.alignText(sId, "CENTER");
  });

  // 3-step funnel
  const funnelY = baseY + cardH + gap;
  const steps = [
    { num: "STEP 1", title: "購入完了ページ", desc: "サンクスページにLINE友だち登録バナーを設置。\n購入直後の高エンゲージメントを活用", timing: "即日実施可", color: "E3F2FD" },
    { num: "STEP 2", title: "同梱チラシ QRコード", desc: "商品発送時にLINEクーポン付きQRチラシを同梱。\n「次回500円OFF」で友だち追加を促進", timing: "1週間で準備", color: "E8F5E9" },
    { num: "STEP 3", title: "LINE限定セール告知", desc: "友だち限定の先行セール・クーポン配布で\nリピート購入を促進。開封率60%超の到達力を活用", timing: "月2回配信", color: "FFF3E0" },
  ];
  const stepW = (CA.w - 0.3) / 3;
  steps.forEach((s, i) => {
    const sx = CA.left + i * (stepW + 0.15);
    const sbg = r.uid("stbg");
    r.roundRect(sid, sbg, sx, funnelY, stepW, stepH);
    r.fillShape(sbg, s.color);

    const numId = r.uid("stn");
    r.textBox(sid, numId, sx + 0.15, funnelY + 0.12, stepW - 0.3, 0.25);
    r.setText(numId, s.num);
    r.styleText(numId, { fontSize: 11, color: T.brand, bold: true });
    r.alignText(numId, "CENTER");

    const ttId = r.uid("stt");
    r.textBox(sid, ttId, sx + 0.15, funnelY + 0.42, stepW - 0.3, 0.35);
    r.setText(ttId, s.title);
    r.styleText(ttId, { fontSize: 14, color: T.brand, bold: true });
    r.alignText(ttId, "CENTER");

    const ddId = r.uid("std");
    r.textBox(sid, ddId, sx + 0.15, funnelY + 0.85, stepW - 0.3, 1.1);
    r.setText(ddId, s.desc);
    r.styleText(ddId, { fontSize: 11, color: T.textBlack });
    r.alignText(ddId, "CENTER");

    const tmId = r.uid("stm");
    r.textBox(sid, tmId, sx + 0.15, funnelY + stepH - 0.4, stepW - 0.3, 0.3);
    r.setText(tmId, s.timing);
    r.styleText(tmId, { fontSize: 12, color: T.success, bold: true });
    r.alignText(tmId, "CENTER");
  });

  // Bottom: KPI targets bar
  const kpiY = funnelY + stepH + gap;
  const kpiBg = r.uid("lnkb");
  r.roundRect(sid, kpiBg, CA.left, kpiY, CA.w, kpiH);
  r.fillShape(kpiBg, T.brand);
  const targetFriends = Math.max(Math.round(line.friendCount * 1.3), line.friendCount + 100);
  const kpiTxt = r.uid("lnkt");
  r.textBox(sid, kpiTxt, CA.left + 0.3, kpiY + 0.1, CA.w - 0.6, kpiH - 0.2);
  r.setText(kpiTxt, `目標: 友だち数 ${numFmt(line.friendCount)}人 → ${numFmt(targetFriends)}人（+30%） / LINE経由売上 +50% / 実施期間: 1ヶ月`);
  r.styleText(kpiTxt, { fontSize: 14, color: T.textWhite, bold: true });
  r.alignText(kpiTxt, "CENTER");
}

// ══════════════════════════════════════════════════════════════
// 提案⑤: 低効率RPP停止
// ══════════════════════════════════════════════════════════════
function buildRppCleanup(r, { kwOptimization, rpp }) {
  const CA = { top: 0.75, bottom: 7.05, left: 0.3, w: 12.733, h: 6.3 };

  r.pn++;
  const sid = r.newSlide("rppclean");
  r.contentSlide(sid, "■ 提案⑤ 低効率RPP停止判断 — コスト最適化");

  const excludeKws = (kwOptimization || []).filter(k => k.action.includes("除外"));
  const totalWaste = excludeKws.reduce((s, k) => s + k.spend, 0);
  const totalClicks = excludeKws.reduce((s, k) => s + k.clicks, 0);

  // Summary cards
  const cardData = [
    { label: "除外候補KW", value: `${excludeKws.length}件`, color: "FE3939", tc: T.textWhite },
    { label: "無駄な広告費", value: yen(totalWaste), color: "FE3939", tc: T.textWhite },
    { label: "無駄クリック", value: `${numFmt(totalClicks)}回`, color: "E67C00", tc: T.textWhite },
    { label: "現在ROAS", value: pctFmt(rpp.roas_720h), color: T.brand, tc: T.textWhite },
  ];
  const ccw = (CA.w - 0.45) / 4;
  cardData.forEach((c, i) => {
    const cx = CA.left + i * (ccw + 0.15);
    const bgId = r.uid("rc");
    r.roundRect(sid, bgId, cx, CA.top, ccw, 0.85);
    r.fillShape(bgId, c.color);
    const lId = r.uid("rcl");
    r.textBox(sid, lId, cx + 0.1, CA.top + 0.06, ccw - 0.2, 0.22);
    r.setText(lId, c.label);
    r.styleText(lId, { fontSize: 11, color: c.tc || T.label, bold: true });
    r.alignText(lId, "CENTER");
    const vId = r.uid("rcv");
    r.textBox(sid, vId, cx + 0.1, CA.top + 0.3, ccw - 0.2, 0.45);
    r.setText(vId, c.value);
    r.styleText(vId, { fontSize: 22, color: c.tc || T.brand, bold: true });
    r.alignText(vId, "CENTER");
  });

  // Table: Top waste KWs
  const tableY = CA.top + 1.1;
  const header = ["商品", "KW", "CPC", "広告費（損失）", "クリック", "売上", "ROAS"];
  const colW = [2.5, 2.5, 0.9, 1.5, 1.0, 1.2, 1.0];
  const maxRows = Math.min(excludeKws.length, Math.floor((CA.bottom - tableY - 1.2) / 0.34) - 1);
  const rows = excludeKws.slice(0, Math.max(maxRows, 0)).map(k =>
    [k.product, k.kw, `${k.cpc}円`, yen(k.spend), `${k.clicks}`, yen(k.sales), k.roas > 0 ? pctFmt(k.roas) : "0%"]
  );

  if (rows.length > 0) {
    const lblId = r.uid("rcth");
    r.textBox(sid, lblId, CA.left, tableY - 0.03, CA.w, 0.25);
    r.setText(lblId, `ROAS=0% KW一覧 — 即時除外で月間${yen(totalWaste)}の広告費削減`);
    r.styleText(lblId, { fontSize: 12, color: T.negative, bold: true });
    r.alignText(lblId, "CENTER");
    r.addTextTable(sid, CA.left, tableY + 0.25, CA.w, header.length, header, rows, {
      rh: 0.34, headerFontSize: 9, dataFontSize: 8, colWidths: colW,
    });
  } else {
    const noId = r.uid("rcno");
    r.textBox(sid, noId, CA.left, tableY + 0.5, CA.w, 0.5);
    r.setText(noId, "現時点で除外候補のKWはありません（全KWが収益貢献中）");
    r.styleText(noId, { fontSize: 12, color: T.success });
    r.alignText(noId, "CENTER");
  }

  // Bottom: Action items
  const actY = CA.bottom - 1.0;
  const actBg = r.uid("rab");
  r.roundRect(sid, actBg, CA.left, actY, CA.w, 0.85);
  r.fillShape(actBg, "F5F6FA");
  const actTitle = r.uid("rat");
  r.textBox(sid, actTitle, CA.left + 0.15, actY + 0.06, CA.w - 0.3, 0.22);
  r.setText(actTitle, "アクションプラン");
  r.styleText(actTitle, { fontSize: 12, color: T.brand, bold: true });
  r.alignText(actTitle, "CENTER");
  const actItems = [
    `1. ROAS=0% KW（${excludeKws.length}件）を即時除外設定`,
    `2. 削減分${yen(totalWaste)}を高ROAS KWのCPC引き上げに再配分`,
    "3. 月次でKW効率レビューを実施し、ROAS 200%未満を継続監視",
  ];
  const actTxt = r.uid("ract");
  r.textBox(sid, actTxt, CA.left + 0.15, actY + 0.3, CA.w - 0.3, 0.5);
  r.setText(actTxt, actItems.join("\n"));
  r.styleText(actTxt, { fontSize: 11, color: T.textBlack });
}

module.exports = { generateReport };

if (require.main === module) {
  const { fetchReportData } = require("../../fetch-data");
  const targetMonth = process.argv[2] || "2026-05";
  fetchReportData({ storeId: "hyakufukudo", spreadsheetId: config.spreadsheetId, targetMonth }).then(data => {
    generateReport({ data, targetMonth }).catch(console.error);
  }).catch(console.error);
}
