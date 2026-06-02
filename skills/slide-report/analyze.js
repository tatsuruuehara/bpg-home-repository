const Anthropic = require("@anthropic-ai/sdk");
const fs = require("fs");
const path = require("path");

function loadAgentPrompt(agentName) {
  const candidates = [
    path.join(__dirname, "..", agentName, "system_prompt.md"),
    path.join(__dirname, "agents", agentName, "system_prompt.md"),
    path.join(__dirname, "agents", `${agentName}.md`),
    path.join(__dirname, "..", "..", "agents", `${agentName}.md`),
    path.join(__dirname, "..", "..", "agents", agentName, "system_prompt.md"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return fs.readFileSync(p, "utf-8");
  }
  return "";
}

async function analyzeData({ data, config, targetMonth, brandContext }) {
  const client = new Anthropic();
  const { monthlyData, daily, products, rpp, productBidding, kwHighROAS, kwLowROAS, mail, line } = data;
  const cur = monthlyData[monthlyData.length - 1];
  const prev = monthlyData.length > 1 ? monthlyData[monthlyData.length - 2] : cur;
  const target = config.monthlyTarget;

  const eventDays = daily.filter(d => d.event);
  const nonEventDays = daily.filter(d => !d.event);
  const eventAvgCvr = eventDays.length > 0 ? (eventDays.reduce((s, d) => s + d.cvr, 0) / eventDays.length).toFixed(1) : 0;
  const nonEventAvgCvr = nonEventDays.length > 0 ? (nonEventDays.reduce((s, d) => s + d.cvr, 0) / nonEventDays.length).toFixed(1) : 0;
  const tacos = cur.sales > 0 ? (rpp.cost / cur.sales * 100).toFixed(1) : 0;

  const compact = {
    clientName: config.clientName,
    target,
    cur, prev,
    momPct: ((cur.sales / prev.sales - 1) * 100).toFixed(1),
    progressPct: (cur.sales / target * 100).toFixed(1),
    daily: {
      days: daily.length,
      eventDays: eventDays.map(d => ({ date: d.date, event: d.event, sales: d.sales, cvr: d.cvr, access: d.access })),
      peak: [...daily].sort((a, b) => b.sales - a.sales)[0],
      eventAvgCvr, nonEventAvgCvr,
      eventSalesShare: (eventDays.reduce((s, d) => s + d.sales, 0) / cur.sales * 100).toFixed(1),
      newCustomers: daily.reduce((s, d) => s + (d.newC || 0), 0),
      repeatCustomers: daily.reduce((s, d) => s + (d.repC || 0), 0),
    },
    products: products.slice(0, 10).map(p => ({ name: p.name, sales: p.sales, share: p.share, orders: p.orders, access: p.access })),
    rpp: { cost: rpp.cost, clicks: rpp.clicks, avgCpc: rpp.avgCpc, roas_720h: rpp.roas_720h, sales_720h: rpp.sales_720h, tacos },
    productBidding: productBidding.slice(0, 7).map(p => ({ name: p.name, roas_720h: p.roas_720h, cost: p.cost, judge: p.judge })),
    kwHigh: kwHighROAS.slice(0, 5).map(k => ({ product: k.product, kw: k.kw, roas: k.roas, spend: k.spend })),
    kwLow: kwLowROAS.slice(0, 5).map(k => ({ product: k.product, kw: k.kw, roas: k.roas, spend: k.spend, cpc: k.cpc })),
    mail, line,
  };

  const analysisTeamPrompt = loadAgentPrompt("rakuten-analysis-team");
  const productResearchPrompt = loadAgentPrompt("rakuten-product-research-team");
  const competitorResearchPrompt = loadAgentPrompt("competitor-research-team");
  const strategyTeamPrompt = loadAgentPrompt("rakuten-strategy-team");

  const systemPrompt = [
    analysisTeamPrompt,
    productResearchPrompt ? `\n---\n# 商品リサーチ観点（rakuten-product-research-team）\n${productResearchPrompt}` : "",
    competitorResearchPrompt ? `\n---\n# 競合分析観点（competitor-research-team）\n${competitorResearchPrompt}` : "",
    strategyTeamPrompt ? `\n---\n# 戦略提案観点（rakuten-strategy-team）\n${strategyTeamPrompt}` : "",
    brandContext ? `\n---\n# 店舗コンテキスト（store-agent）\n${JSON.stringify(brandContext)}` : "",
  ].filter(Boolean).join("\n");

  const prompt = `以下のデータを分析し、月次レポート用の分析コメントと施策提案をJSON形式で出力してください。

クライアント: ${config.clientName}
対象月: ${targetMonth}
月間売上目標: ${target}円

データ:
${JSON.stringify(compact)}

以下のJSON構造で出力。各コメントは2行以内（\\nで改行）、データの具体的な数値を引用してください:

{
  "kpiMessage": "KPIサマリコメント（目標達成/未達、前月比、注目ポイント）",
  "dailyComment": "日別売上コメント（ピーク日、イベント効果、非イベント日課題）",
  "newRepeatDetails": ["新規顧客の分析（人数、比率、傾向）", "リピーターの分析（人数、比率、施策方向）"],
  "productComment": "商品別売上コメント（上位集中度、リスク分散の必要性）",
  "rppMessage": "RPP広告全体コメント（ROAS、TACOS、効率性評価）",
  "rppProductMessage": "RPP商品別コメント（最も効率の良い商品、改善余地）",
  "mailComment": "メルマガコメント（開封率、売上貢献、改善点）",
  "lineComment": "LINEコメント（友だち数、開封率、拡大施策）",
  "measuresMessage": "施策検証コメント（イベント効果、CVR差、改善方向）",
  "bottleneck": "最大のボトルネック（具体的データ根拠を含む）",
  "strategies": [
    { "priority": 3, "priority_display": "★★★", "name": "施策名", "target": "改善対象", "expected_effect": "期待効果" }
  ],
  "strategyDetails": [
    {
      "title": "施策タイトル",
      "priority": "優先度 ★★★",
      "target": "改善対象",
      "product": "対象商品（該当時のみ）",
      "issues": ["課題1", "課題2", "課題3"],
      "actions": ["アクション1", "アクション2", "アクション3"],
      "kpis": [
        { "label": "KPI名", "value": "現状値" },
        { "label": "KPI名", "value": "目標値" },
        { "label": "実施期間", "value": "期間" }
      ],
      "comment": "施策の要点"
    }
  ],
  "scheduleTasks": [
    { "name": "タスク名", "bars": [1, 0, 0, 0] }
  ],
  "progressItems": [
    { "status": "次回アクション|予定|進行中", "title": "タイトル", "description": "説明" }
  ]
}

制約:
- strategiesは3-5個、priority降順
- strategyDetailsは全施策（5つ）を詳細展開
- scheduleTasks 5-6個
- progressItems 5個（次回アクション2-3、予定1-2、進行中1）
- 楽天市場固有の施策を優先（RPP最適化、楽天SEO、SKU統合、イベント対応、CRM）
- 数値は必ずデータから引用
- テキストにMarkdown記法（**太字**、##見出し、- リスト等）は一切使わない。プレーンテキストのみ
- JSONのみ出力`;

  const response = await client.messages.create({
    model: process.env.CLAUDE_MODEL || "claude-sonnet-4-6",
    max_tokens: 8192,
    system: systemPrompt,
    messages: [{ role: "user", content: prompt }],
  });

  const text = response.content[0].text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("AI analysis returned no valid JSON");

  const stripMarkdown = (obj) => {
    if (typeof obj === "string") return obj.replace(/\*{1,2}([^*]+)\*{1,2}/g, "$1").replace(/^#+\s*/gm, "").replace(/^[-*]\s+/gm, "");
    if (Array.isArray(obj)) return obj.map(stripMarkdown);
    if (obj && typeof obj === "object") {
      for (const k of Object.keys(obj)) obj[k] = stripMarkdown(obj[k]);
      return obj;
    }
    return obj;
  };

  try {
    return stripMarkdown(JSON.parse(jsonMatch[0]));
  } catch (e) {
    let fixed = jsonMatch[0];
    fixed = fixed.replace(/,\s*([}\]])/g, "$1");
    fixed = fixed.replace(/(["\d\]}])\s*\n\s*"/g, '$1,"');
    try {
      return stripMarkdown(JSON.parse(fixed));
    } catch (e2) {
      const partial = {};
      const fields = ["kpiMessage","dailyComment","productComment","rppMessage","rppProductMessage",
        "mailComment","lineComment","measuresMessage","bottleneck","strategies","strategyDetails",
        "scheduleTasks","progressItems","newRepeatDetails"];
      for (const f of fields) {
        const re = new RegExp(`"${f}"\\s*:\\s*(\\[[\\s\\S]*?\\]|"[^"]*(?:\\\\.[^"]*)*")`);
        const m = text.match(re);
        if (m) {
          try { partial[f] = JSON.parse(m[1]); } catch { partial[f] = m[1].replace(/^"|"$/g, ""); }
        }
      }
      if (Object.keys(partial).length > 3) return stripMarkdown(partial);
      throw new Error(`AI analysis JSON parse failed: ${e.message}`);
    }
  }
}

module.exports = { analyzeData };
