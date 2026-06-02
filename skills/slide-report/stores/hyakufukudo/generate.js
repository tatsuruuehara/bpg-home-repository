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

  if (kwOptimization && kwOptimization.length > 0) {
    S.kwOptimizationTable(r, {
      kwOptimization,
      title: "■ RPP KW最適化 具体アクション一覧",
      message: ai.kwOptMessage || "ROAS実績に基づくCPC調整提案。800%超は引上げ、200%未満は引下げ/除外で効率改善",
    });
  }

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
    { priority_display: "★★☆", name: "LINE友だち数拡大", target: "CRMリーチ拡大", expected_effect: "友だち母数拡大でCRM売上UP" },
    { priority_display: "★☆☆", name: "低効率RPP停止判断", target: "コスト最適化", expected_effect: "ROAS=0 KW除外で損失削減" },
  ];

  S.strategyList(r, {
    strategies: ai.strategies || defaultStrategies,
    bottleneck: ai.bottleneck || `ボトルネック: ${topProduct.name || "主力商品"}への売上集中（${topProduct.share || 0}%）と非イベント日のCVR低迷（${nonEventAvgCvr}%）。商品ポートフォリオ分散と常時CVR改善が必要`,
  });

  const defaultDetails = [
    { title: "■ 改善提案① RPP KW最適化", priority: "優先度 ★★★", target: "広告効率改善",
      issues: ["低ROAS KWが広告費を圧迫", "ROAS=0%のKWで無駄クリック発生", "高ROAS KWのCPC引き上げ余地あり"],
      actions: ["高ROAS KW（800%超）のCPC引き上げ", "低ROAS KW（200-400%）のCPC引き下げ", "ROAS=0%の高CPC KWを除外設定"],
      kpis: [{ label: "ROAS（現状）", value: pctFmt(rpp.roas_720h) }, { label: "ROAS（目標）", value: "1,100%+" }, { label: "実施期間", value: "即日〜1週間" }],
      comment: "KW単位の実績データに基づく精緻な最適化" },
    { title: `■ 改善提案② ${topProduct.name || "主力商品"}LP改善`, priority: "優先度 ★★★", target: "購入率改善（CVR向上）",
      product: `対象: ${topProduct.name || "主力商品"}（売上構成比${topProduct.share || 0}%）`,
      issues: ["ファーストビューの訴求力不足", "商品説明文が長文テキストのみ", "限定感・緊急性の訴求が不足"],
      actions: ["ヒーロー画像をUSPコピー付きに刷新", "競合比較表を商品説明上部に追加", "「残りわずか」バッジ画像を追加"],
      kpis: [{ label: "CVR（現状）", value: products.length > 0 ? pctFmt(products[0].access > 0 ? products[0].orders / products[0].access * 100 : 0) : "-" }, { label: "CVR（目標）", value: "+1.5pt改善" }, { label: "実施期間", value: "2週間" }],
      comment: `売上構成比${topProduct.share || 0}%の主力商品。CVR改善で大きなインパクト` },
    { title: "■ 改善提案③ SKU統合", priority: "優先度 ★★☆", target: "レビュー・アクセス集約",
      issues: ["主力商品が複数SKUに分散", "SKU分散で検索順位に不利"],
      actions: ["バリエーション機能で1SKUに統合", "統合後の検索順位モニタリング"],
      kpis: [{ label: "レビュー集約効果", value: "検索順位向上" }, { label: "実施期間", value: "3週間" }],
      comment: "SKU統合は楽天SEOの基本施策" },
    { title: "■ 改善提案④ LINE友だち数拡大", priority: "優先度 ★★☆", target: "CRMリーチ拡大",
      issues: ["LINE友だち数が少なくCRM売上が限定的", "新規→リピート転換導線が未整備", "同梱物でのLINE訴求が不足"],
      actions: ["購入後サンクスページにLINE登録導線を設置", "同梱物にQRコード付きLINEクーポンを追加", "LINE限定セール告知でリピート促進"],
      kpis: [{ label: "友だち数（現状）", value: line ? `${line.friends || 0}人` : "-" }, { label: "友だち数（目標）", value: "+30%増" }, { label: "実施期間", value: "1ヶ月" }],
      comment: "CRM母数拡大でリピート売上の底上げを狙う" },
    { title: "■ 改善提案⑤ 低効率RPP停止判断", priority: "優先度 ★☆☆", target: "コスト最適化",
      issues: ["ROAS=0%のKWで広告費が消化されている", "低CPC KWでも蓄積コストが無視できない", "停止判断の基準が不明確"],
      actions: ["ROAS 200%未満かつ30クリック超のKWをリスト化", "ROAS=0%のKWを即時除外設定", "月次で停止判断レビューを実施"],
      kpis: [{ label: "削減対象コスト", value: "低ROAS KW合計" }, { label: "ROAS閾値", value: "200%未満" }, { label: "実施期間", value: "即日" }],
      comment: "無駄な広告費を削減し、高効率KWへの再配分を行う" },
  ];

  (ai.strategyDetails || defaultDetails).forEach(sd => S.strategyDetail(r, sd));

  // SKU統合提案スライド
  if (skuGroups && skuGroups.length > 0) {
    S.skuConsolidation(r, {
      skuGroups,
      title: "■ SKU統合提案 — 統合前後の構成",
      message: `${skuGroups.length}グループ ${skuGroups.reduce((s, g) => s + g.variantCount, 0)}SKU → ${skuGroups.length}SKUに統合可能。レビュー・アクセス集約で検索順位向上`,
    });
  }

  // LP改善スライド
  const ownShots = screenshots.filter(s => !s.isCompetitor);
  const compShots = screenshots.filter(s => s.isCompetitor);
  if (ownShots.length > 0 || compShots.length > 0) {
    S.lpComparison(r, {
      screenshots,
      title: "■ LP改善ポイント（スマホ表示）",
      improvements: ai.lpImprovements || [
        "ファーストビュー: USP（独自の強み）が一目で伝わるコピーを画像に重ねる",
        "商品説明: テキスト→比較表+アイコンで視認性UP（スマホスクロール対策）",
        "緊急性訴求: 「期間限定」「残りわずか」バッジを上部に追加",
        "レビュー訴求: ★評価と件数をファーストビュー内に表示",
      ],
    });
    if (ownShots[0]) {
      S.lpImprovementDetail(r, {
        productName: ownShots[0].name || topProduct.name || "主力商品",
        screenshots,
        issues: ai.lpIssues || [
          "ファーストビューに価格訴求が目立たない",
          "商品説明が長文テキストのみでスマホでは読みにくい",
          "競合と比較した差別化ポイントが不明確",
        ],
        actions: ai.lpActions || [
          "ヒーロー画像にUSPコピー（数値入り）をオーバーレイ",
          "商品説明を比較表+アイコン形式に刷新",
          "「○○ランキング1位」「レビュー★4.5」等の実績バッジを追加",
        ],
      });
    }
  } else {
    S.lpImprovementDetail(r, {
      productName: topProduct.name || "主力商品",
      screenshots: [],
      issues: ai.lpIssues || [
        "ファーストビューに価格訴求が目立たない",
        "商品説明が長文テキストのみでスマホでは読みにくい",
        "競合と比較した差別化ポイントが不明確",
      ],
      actions: ai.lpActions || [
        "ヒーロー画像にUSPコピー（数値入り）をオーバーレイ",
        "商品説明を比較表+アイコン形式に刷新",
        "「○○ランキング1位」「レビュー★4.5」等の実績バッジを追加",
      ],
    });
  }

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
