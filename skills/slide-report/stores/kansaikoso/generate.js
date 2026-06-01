const path = require("path");
const fs = require("fs");
const { SlideRenderer, T, yen, pctFmt, numFmt, pctChange } = require("../../slides-api");
const S = require("../../slides-templates");

const config = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf-8"));

async function generateReport(opts = {}) {
  const targetMonth = opts.targetMonth || "2026-04";
  const data = opts.data;
  const ai = opts.analysis || {};
  const { monthlyData, daily, products, rpp, productBidding, kwHighROAS, kwLowROAS, mail, line, targets } = data;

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

  // ── Init renderer ──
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

  // 06 改善提案・スケジュール
  S.section(r, "06", "改善提案・スケジュール");

  const defaultStrategies = [
    { priority_display: "★★★", name: "RPP KW最適化", target: "広告効率改善", expected_effect: `ROAS ${pctFmt(rpp.roas_720h)}→1,100%+、CPC引き下げでコスト削減` },
    { priority_display: "★★★", name: `${topProduct.name || "主力商品"}LP・クリエイティブ改善`, target: "購入率改善", expected_effect: "CVR +1.5pt改善で月間売上大幅UP" },
    { priority_display: "★★☆", name: "SKU統合（バリエーション集約）", target: "レビュー集約", expected_effect: "複数SKU→1SKUでレビュー・アクセス集約。検索順位向上" },
  ];
  const strategies = ai.strategies || defaultStrategies;

  const sectionNum = "6";

  // RPP KW詳細: 実データテーブル（商品別ROAS）
  const rppTableRows = productBidding.slice(0, 8).map(p => [
    p.name, yen(p.cost), numFmt(p.clicks), yen(p.cpc), yen(p.sales_720h), pctFmt(p.roas_720h), p.judge,
  ]);

  // 商品改善詳細: 実データテーブル（商品別CVR・アクセス）
  const prodTableRows = products.slice(0, 8).map(p => [
    p.name, yen(p.sales), numFmt(p.orders), numFmt(p.access),
    p.access > 0 ? pctFmt(p.orders / p.access * 100) : "-", `${p.share}%`,
  ]);

  const defaultDetails = [
    { title: `${sectionNum}. 具体的な改善内容 - RPP KW最適化`,
      thesis: `広告ROAS ${pctFmt(rpp.roas_720h)}を1,100%+に改善\nKW単位の精緻な入札最適化で広告費あたり売上を最大化`,
      table: {
        header: ["商品名", "広告費", "クリック", "CPC", "売上(720h)", "ROAS", "判定"],
        rows: rppTableRows,
      },
      impact: `ROAS 1,100%+達成で広告効率が大幅向上。即日着手可能` },
    { title: `${sectionNum}. 具体的な改善内容 - ${topProduct.name || "主力商品"}LP改善`,
      thesis: `売上構成比${topProduct.share || 0}%の主力商品CVRを+1.5pt改善\nファーストビュー刷新と競合比較表で購入率を最大化`,
      table: {
        header: ["商品名", "売上", "受注", "アクセス", "CVR", "構成比"],
        rows: prodTableRows,
      },
      impact: `CVR +1.5pt改善で月間売上 大幅UP。構成比${topProduct.share || 0}%のため波及効果大` },
    { title: `${sectionNum}. 具体的な改善内容 - SKU統合`,
      thesis: "複数SKUに分散したレビュー・アクセスを1SKUに集約\nバリエーション統合で検索順位を向上させ自然流入を最大化",
      issues: ["主力商品が複数SKUに分散", "SKU分散でレビュー・検索順位に不利", "同一商品が別SKUでカニバリ発生"],
      actions: ["バリエーション機能で1SKUに統合", "統合後の検索順位モニタリング", "レビュー集約で評価数を最大化"],
      impact: "SKU統合→レビュー集約→検索順位向上→自然検索UPの好循環" },
  ];
  const details = ai.strategyDetails || defaultDetails;

  const overviewThesis = ai.overviewThesis || `ボトルネック施策を集中的に実行し\n次月のイベント期間で売上最大化を目指す`;

  // Progressive Disclosure: Overview → (Highlight → Detail) × N
  S.proposalOverview(r, { strategies, thesis: overviewThesis });
  details.forEach((sd, i) => {
    S.proposalHighlight(r, { strategies, activeIndex: i });
    S.proposalDetailWac(r, sd);
  });

  const nextMonth = parseInt(rmMonth) + 1 > 12 ? 1 : parseInt(rmMonth) + 1;
  S.schedule(r, {
    nextMonth,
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

  // ── Execute ──
  const url = await r.execute();
  console.log(`  → ${url}`);
  return url;
}

module.exports = { generateReport };

if (require.main === module) {
  const { fetchReportData } = require("../../fetch-data");
  const targetMonth = process.argv[2] || "2026-04";
  fetchReportData({ functionUrl: config.functionUrl, targetMonth }).then(data => {
    generateReport({ data, targetMonth }).catch(console.error);
  }).catch(console.error);
}
