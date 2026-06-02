const path = require("path");
const fs = require("fs");
const { T, W, CA, cy, cx, yen, pctFmt, numFmt, pctChange, msgFontSize } = require("./slides-api");

const ASSETS_PATH = path.join(__dirname, "assets", "drive-urls.json");
let ASSETS = {};
try { ASSETS = JSON.parse(fs.readFileSync(ASSETS_PATH, "utf-8")); } catch {}

// Google Slides minimum effective row height (~0.3")
const MIN_ROW_H = 0.3;

// Safe table+comment layout helper
// Returns { tableY, commentY, rh, visibleRows, omitted, totalRows }
function safeTableLayout(rows, { commentH = 0.5, gap = 0.3 } = {}) {
  const reserveForComment = commentH > 0 ? commentH + gap : 0;
  const maxAreaH = CA.h - reserveForComment;
  const maxTotalRows = Math.floor(maxAreaH / MIN_ROW_H);
  let totalRows = rows.length + 1;
  let visibleRows = rows;
  let omitted = 0;
  if (totalRows > maxTotalRows) {
    visibleRows = rows.slice(0, maxTotalRows - 1);
    omitted = rows.length - visibleRows.length;
    totalRows = visibleRows.length + 1;
  }
  const rh = Math.min(0.5, maxAreaH / totalRows);
  const tableH = totalRows * rh;
  const blockH = tableH + reserveForComment;
  const tableY = CA.top + Math.max(0, (CA.h - blockH) / 2);
  const commentY = tableY + tableH + gap;
  return { tableY, commentY, rh, visibleRows, omitted, totalRows, tableH };
}

function cover(r, { clientName, year, month }) {
  const sid = r.newSlide("cover");
  r.setBg(sid);
  if (ASSETS["bg_cover.png"]) {
    const bgId = r.uid("bgimg");
    r.addImage(sid, bgId, ASSETS["bg_cover.png"].url, 0, 0, W, 7.5);
  }
  r.addFooter(sid, 0);

  let tid = r.uid("txt");
  r.textBox(sid, tid, 0.8, 1.8, 11.0, 0.6);
  r.setText(tid, `${clientName} 御中`);
  r.styleText(tid, { fontSize: 22, color: T.label, bold: true });

  tid = r.uid("txt");
  r.textBox(sid, tid, 0.8, 2.5, 11.0, 2.0);
  r.setText(tid, "楽天EC\n月次レポート");
  r.styleText(tid, { fontSize: 52, color: T.brand, bold: true });

  tid = r.uid("txt");
  r.textBox(sid, tid, 0.8, 4.6, 10.0, 0.6);
  r.setText(tid, `${year}年${month}月度`);
  r.styleText(tid, { fontSize: 24, color: T.brand, bold: true });

  if (ASSETS["cards_logo.png"]) {
    const logoId = r.uid("logo");
    r.addImage(sid, logoId, ASSETS["cards_logo.png"].url, W - 3.0, 6.2, 2.5, 0.6);
  }
}

function agenda(r) {
  r.pn++;
  const sid = r.newSlide("agenda");
  r.setBg(sid);

  if (ASSETS["cards_logo.png"]) {
    r._logoUrl = ASSETS["cards_logo.png"].url;
  }
  if (ASSETS["bg_content.png"]) {
    r._bgContentUrl = ASSETS["bg_content.png"].url;
    const bgId = r.uid("bgimg");
    r.addImage(sid, bgId, r._bgContentUrl, 0, 0, W, 7.5);
  }

  r.headerLine(sid);
  r.addFooter(sid, r.pn);
  if (r._logoUrl) {
    const logoId = r.uid("logo");
    r.addImage(sid, logoId, r._logoUrl, W - 2.2, 0.08, 1.8, 0.42);
  }

  const panelW = 3.6, panelH = 5.2;
  const contentTop = 0.75, contentBottom = 7.1;
  const contentH = contentBottom - contentTop;
  const panelY = contentTop + (contentH - panelH) / 2;

  r.addShadow(sid, 0.3, panelY, panelW, panelH);
  const panelId = r.uid("panel");
  r.rect(sid, panelId, 0.3, panelY, panelW, panelH);
  r.fillShape(panelId, T.brand);

  let tid = r.uid("txt");
  r.textBox(sid, tid, 0.3, panelY + panelH * 0.25, panelW, 0.8);
  r.setText(tid, "Agenda");
  r.styleText(tid, { fontSize: 40, color: T.textWhite, bold: true });
  r.alignText(tid, "CENTER");

  tid = r.uid("txt");
  r.textBox(sid, tid, 0.3, panelY + panelH * 0.45, panelW, 0.5);
  r.setText(tid, "本日の内容");
  r.styleText(tid, { fontSize: 14, color: T.textWhite, bold: true });
  r.alignText(tid, "CENTER");

  const items = [
    "売上実績サマリ", "商品別分析", "広告分析（RPP）",
    "CRM実績（メルマガ / LINE）", "施策検証", "改善提案・スケジュール",
  ];
  const rightX = panelW + 0.8;
  const rightW = W - rightX - 0.3;
  const itemH = 0.82;
  const totalItemsH = items.length * itemH;
  const itemsStartY = contentTop + (contentH - totalItemsH) / 2;

  items.forEach((item, i) => {
    const iy = itemsStartY + i * itemH;
    tid = r.uid("num");
    r.textBox(sid, tid, rightX, iy, 0.85, itemH);
    r.setText(tid, `0${i + 1}`);
    r.styleText(tid, { fontSize: 30, color: T.brand, bold: true });

    tid = r.uid("itm");
    r.textBox(sid, tid, rightX + 0.85, iy + 0.12, rightW - 1.0, itemH - 0.24);
    r.setText(tid, item);
    r.styleText(tid, { fontSize: 18, color: T.brand, bold: true });

    if (i < items.length - 1) {
      const divId = r.uid("div");
      r.rect(sid, divId, rightX, iy + itemH - 0.02, rightW, 0.005);
      r.fillShape(divId, T.divider);
    }
  });
}

function section(r, num, title) {
  r.pn++;
  const sid = r.newSlide("sec");
  r.contentSlide(sid, "");

  const blockH = 2.8;
  const startY = cy(blockH);

  const accentId = r.uid("acc");
  r.rect(sid, accentId, 0.5, startY + 1.35, 0.12, 1.1);
  r.fillShape(accentId, T.orange);

  const numId = r.uid("num");
  r.textBox(sid, numId, 0.9, startY, 3.0, 1.2);
  r.setText(numId, num);
  r.styleText(numId, { fontSize: 56, color: T.brand, bold: true });

  const tid = r.uid("sec");
  r.textBox(sid, tid, 0.9, startY + 1.3, 10.0, 1.2);
  r.setText(tid, title);
  r.styleText(tid, { fontSize: 36, color: T.brand, bold: true });
}

function monthlyProgress(r, { monthlyData }) {
  r.pn++;
  const sid = r.newSlide("monthly");
  r.contentSlide(sid, "■ 売上実績（月次推移）");

  const months = monthlyData;
  const dataRowCount = 11;
  const totalRowCount = dataRowCount + 1;
  const rh = MIN_ROW_H;
  const tableH = totalRowCount * rh;
  const chartGap = 0.08;
  const chartH = CA.h - tableH - chartGap;
  const baseY = CA.top;

  const chartX = 1.3, chartY = baseY, chartW = 11.7;
  const maxSales = Math.max(...months.map(m => m.sales)) * 1.15;
  const barW = chartW / months.length;
  const valFs = 8;

  for (let gi = 1; gi <= 4; gi++) {
    const ly = chartY + chartH - 0.2 - (chartH - 0.35) * (gi / 4);
    const v = Math.round(maxSales * gi / 4);
    const yLabel = v >= 10000 ? Math.round(v / 10000) + "万" : numFmt(v);
    const ylId = r.uid("yl");
    r.textBox(sid, ylId, 0, ly - 0.1, 1.25, 0.2);
    r.setText(ylId, yLabel);
    r.styleText(ylId, { fontSize: 7, color: T.label, bold: true });
    r.alignText(ylId, "END");

    const glId = r.uid("gl");
    r.rect(sid, glId, chartX, ly, chartW, 0.002);
    r.fillShape(glId, T.divider);
  }

  months.forEach((m, i) => {
    const bH = Math.max(0.02, (m.sales / maxSales) * (chartH - 0.35));
    const bx = chartX + i * barW + barW * 0.15;
    const by = chartY + chartH - 0.2 - bH;
    const isCur = i === months.length - 1;
    const barId = r.uid("bar");
    r.rect(sid, barId, bx, by, barW * 0.7, bH);
    r.fillShape(barId, isCur ? T.orange : T.brand);

    const saleFmt = m.sales >= 10000000 ? Math.round(m.sales / 10000).toLocaleString() + "万" : yen(m.sales);
    const vlId = r.uid("vl");
    r.textBox(sid, vlId, chartX + i * barW, by - 0.28, barW, 0.22);
    r.setText(vlId, saleFmt);
    r.styleText(vlId, { fontSize: valFs, color: isCur ? T.orange : T.brand, bold: true });
    r.alignText(vlId, "CENTER");

    const mlId = r.uid("ml");
    r.textBox(sid, mlId, chartX + i * barW, chartY + chartH - 0.18, barW, 0.18);
    r.setText(mlId, m.label);
    r.styleText(mlId, { fontSize: 7, color: T.label, bold: true });
    r.alignText(mlId, "CENTER");
  });

  const tableY = baseY + chartH + chartGap;
  const totalCols = months.length + 1;
  const rowLabels = ["売上", "広告以外", "広告経由", "アクセス", "広告以外", "広告経由", "転換率", "客単価", "広告費", "ROAS", "TACOS"];
  const rowVals = [
    months.map(m => yen(m.sales)), months.map(m => yen(m.salesOrganic)), months.map(m => yen(m.salesAd)),
    months.map(m => numFmt(m.access)), months.map(m => numFmt(m.accessOrganic)), months.map(m => numFmt(m.accessAd)),
    months.map(m => pctFmt(m.cvr)), months.map(m => yen(m.unitPrice)), months.map(m => yen(m.adCost)),
    months.map(m => m.roas ? pctFmt(m.roas) : "-"), months.map(m => pctFmt(m.tacos)),
  ];
  const headerRow = ["", ...months.map(m => m.label)];
  const tableDataRows = rowLabels.map((label, ri) => [label, ...rowVals[ri]]);
  r.addTextTable(sid, 0.3, tableY, 12.7, totalCols, headerRow, tableDataRows, { rh, headerFontSize: 7, dataFontSize: 7 });
}

function yoyBarChart(r, { title, labels, values, summaryText, fmt }) {
  r.pn++;
  const sid = r.newSlide("yoy");
  r.contentSlide(sid, title);
  fmt = fmt || numFmt;

  const tableRh = 0.32;
  const tableH = 2 * tableRh;
  const chartGap = 0.1;
  const chartH = CA.h - tableH - chartGap;
  const curY = CA.top;

  const marginX = cx(CA.w);
  const yAW = 0.9, cX = marginX + yAW, cW = CA.w - yAW;
  const pT = 0.15, pB = 0.25;
  const dTop = curY + pT, dBot = curY + chartH - pB, dH = dBot - dTop;
  const maxV = Math.max(...values) * 1.15;

  for (let gi = 0; gi <= 4; gi++) {
    const gv = maxV * gi / 4, ly = dBot - dH * gi / 4;
    if (gi > 0) {
      const glId = r.uid("gl");
      r.rect(sid, glId, cX, ly, cW, 0.002);
      r.fillShape(glId, T.divider);
    }
    const ylId = r.uid("yl");
    r.textBox(sid, ylId, marginX, ly - 0.08, yAW - 0.05, 0.16);
    r.setText(ylId, gv === 0 ? "0" : fmt(Math.round(gv)));
    r.styleText(ylId, { fontSize: 9, color: T.label });
    r.alignText(ylId, "END");
  }

  const bCW = cW / labels.length;
  labels.forEach((lbl, i) => {
    const colX = cX + i * bCW, bw = bCW * 0.7;
    const cH_v = Math.max(0.01, ((values[i] || 0) / maxV) * dH);
    const isCurrent = i === labels.length - 1;
    const barId = r.uid("bar");
    r.rect(sid, barId, colX + bCW * 0.15, dBot - cH_v, bw, cH_v);
    r.fillShape(barId, isCurrent ? T.orange : T.brand);

    const vlId = r.uid("vl");
    r.textBox(sid, vlId, colX, dBot - cH_v - 0.30, bCW, 0.22);
    r.setText(vlId, fmt(values[i]));
    r.styleText(vlId, { fontSize: 9, color: isCurrent ? T.orange : T.brand, bold: true });
    r.alignText(vlId, "CENTER");

    const mlId = r.uid("ml");
    r.textBox(sid, mlId, colX, dBot, bCW, pB);
    r.setText(mlId, lbl);
    r.styleText(mlId, { fontSize: 9, color: T.label, bold: true });
    r.alignText(mlId, "CENTER");
  });

  const tableY = curY + chartH + chartGap;
  r.addTextTable(sid, marginX, tableY, CA.w, labels.length + 1,
    ["", ...labels], [["今年", ...values.map(v => fmt(v))]],
    { rh: tableRh, headerFontSize: 9, dataFontSize: 9 });
}

function lineChart(r, { title, labels, values, summaryText }) {
  r.pn++;
  const sid = r.newSlide("cvr");
  r.contentSlide(sid, title);

  const tableRh = 0.32;
  const tableH = 2 * tableRh;
  const chartGap = 0.1;
  const chartH = CA.h - tableH - chartGap;
  const curY = CA.top;

  const marginX = cx(CA.w);
  const yAW = 0.9, cX = marginX + yAW, cW = CA.w - yAW;
  const pT = 0.25, pB = 0.25;
  const dTop = curY + pT, dBot = curY + chartH - pB, dH = dBot - dTop;
  const dMin = Math.min(...values), dMax = Math.max(...values);
  const dp = (dMax - dMin) * 0.25 || 0.5;
  const yMin = Math.max(0, Math.floor((dMin - dp) * 10) / 10);
  const yMax = Math.ceil((dMax + dp) * 10) / 10;
  const yR = yMax - yMin || 1;
  const getY = (v) => dBot - ((v - yMin) / yR) * dH;

  for (let gi = 0; gi <= 4; gi++) {
    const gv = yMin + yR * gi / 4;
    const ly = dBot - dH * gi / 4;
    const glId = r.uid("gl");
    r.rect(sid, glId, cX, ly, cW, 0.002);
    r.fillShape(glId, T.divider);

    const ylId = r.uid("yl");
    r.textBox(sid, ylId, marginX, ly - 0.08, yAW - 0.05, 0.16);
    r.setText(ylId, gv.toFixed(1) + "%");
    r.styleText(ylId, { fontSize: 9, color: T.label });
    r.alignText(ylId, "END");
  }

  const lCW = cW / labels.length;

  values.forEach((val, i) => {
    if (i < values.length - 1) {
      const x1 = cX + i * lCW + lCW / 2;
      const y1 = getY(val);
      const x2 = cX + (i + 1) * lCW + lCW / 2;
      const y2 = getY(values[i + 1]);
      const lineId = r.uid("ln");
      r.line(sid, lineId, x1, y1, x2, y2, T.brand, 2.5);
    }
  });

  values.forEach((val, i) => {
    const px = cX + i * lCW + lCW / 2;
    const py = getY(val);
    const dotId = r.uid("dot");
    r.rect(sid, dotId, px - 0.06, py - 0.06, 0.12, 0.12);
    r.fillShape(dotId, i === values.length - 1 ? T.orange : T.brand);

    const prevVal = i > 0 ? values[i - 1] : Infinity;
    const nextVal = i < values.length - 1 ? values[i + 1] : Infinity;
    const isValley = val <= prevVal && val <= nextVal && (val < prevVal || val < nextVal);
    const vlId = r.uid("vl");
    const labelY = isValley ? py + 0.18 : py - 0.44;
    r.textBox(sid, vlId, px - lCW * 0.4, labelY, lCW * 0.8, 0.26);
    r.setText(vlId, val.toFixed(1) + "%");
    r.styleText(vlId, { fontSize: 9, color: T.brand, bold: true });
    r.alignText(vlId, "CENTER");
  });

  labels.forEach((lbl, i) => {
    const mlId = r.uid("ml");
    r.textBox(sid, mlId, cX + i * lCW, dBot, lCW, pB);
    r.setText(mlId, lbl);
    r.styleText(mlId, { fontSize: 9, color: T.label, bold: true });
    r.alignText(mlId, "CENTER");
  });

  const tableY = curY + chartH + chartGap;
  r.addTextTable(sid, marginX, tableY, CA.w, labels.length + 1,
    ["", ...labels], [["今年", ...values.map(v => v.toFixed(2) + "%")]],
    { rh: tableRh, headerFontSize: 9, dataFontSize: 9 });
}

function kpiSlide(r, { cards, message }) {
  r.pn++;
  const sid = r.newSlide("kpi");
  r.contentSlide(sid, "■ KPI数値");

  const cardH = 2.4, msgH = 2.6;
  const blockH = cardH + 0.2 + msgH;
  const startY = cy(blockH);
  const cw = CA.w, marginX = cx(cw);

  r.addKpiCards(sid, cards, startY, { cw, marginX, cardH });
  const kpiMsgY = startY + cardH + 0.2;
  const kpiMsgRemain = CA.bottom - kpiMsgY;
  if (kpiMsgRemain > 0.3) {
    r.addBulletMessage(sid, message, marginX, kpiMsgY, cw, Math.min(msgH, kpiMsgRemain));
  }
}

function dailyBarChart(r, { daily, comment }) {
  r.pn++;
  const sid = r.newSlide("daily");
  r.contentSlide(sid, "■ 日別売上推移");

  const maxSales = Math.max(...daily.map(d => d.sales));
  const commentH = 1.0;
  const commentGap = 0.15;
  const commentY = CA.bottom - commentH;
  const legendH = 0.25;
  const chartH = commentY - commentGap - CA.top - legendH;
  const chartW = 12.3;
  const baseY = CA.top;
  const chartX = 0.5, chartY = baseY + legendH;
  const barW = (chartW - 0.5) / daily.length;
  const labelInterval = daily.length > 20 ? 2 : 1;

  let evStart = -1;
  const chartBottom = chartY + chartH - 0.3;
  const chartTop = chartY + 0.3;
  for (let i = 0; i <= daily.length; i++) {
    if (i < daily.length && daily[i].event) {
      if (evStart === -1) evStart = i;
    } else if (evStart !== -1) {
      const sx = chartX + 0.25 + evStart * barW - barW * 0.1;
      const sw = (i - evStart) * barW + barW * 0.2;
      const sh = chartBottom - chartTop;
      const evBgId = r.uid("evbg");
      r.rect(sid, evBgId, sx, chartTop, sw, sh);
      r.fillShape(evBgId, "FEF0E4");
      const hatchGap = 0.18;
      const hatchColor = "F0C8A0";
      for (let d = hatchGap; d < sw; d += hatchGap) {
        const travel = Math.min(sw - d, sh);
        if (travel > 0.05) r.line(sid, r.uid("hl"), sx + d, chartTop, sx + d + travel, chartTop + travel, hatchColor, 0.5);
      }
      for (let d = hatchGap; d < sh; d += hatchGap) {
        const travel = Math.min(sw, sh - d);
        if (travel > 0.05) r.line(sid, r.uid("hl"), sx, chartTop + d, sx + travel, chartTop + d + travel, hatchColor, 0.5);
      }
      const evLabel = daily[evStart].event;
      const evLblId = r.uid("evlbl");
      r.textBox(sid, evLblId, sx, chartTop - 0.18, sw, 0.18);
      r.setText(evLblId, evLabel);
      r.styleText(evLblId, { fontSize: 9, color: T.orange, bold: true });
      r.alignText(evLblId, "CENTER");
      evStart = -1;
    }
  }

  for (let gi = 1; gi <= 4; gi++) {
    const ly = chartY + chartH - 0.3 - (chartH - 0.6) * (gi / 4);
    const glId = r.uid("gl");
    r.rect(sid, glId, chartX + 0.2, ly, chartW - 0.3, 0.002);
    r.fillShape(glId, T.divider);
    const val = Math.round(maxSales * gi / 4);
    const yLabel = val >= 10000 ? Math.round(val / 10000) + "万" : numFmt(val);
    const ylId = r.uid("yl");
    r.textBox(sid, ylId, 0, ly - 0.1, 0.5, 0.2);
    r.setText(ylId, yLabel);
    r.styleText(ylId, { fontSize: 9, color: T.label });
    r.alignText(ylId, "END");
  }

  daily.forEach((d, i) => {
    const bH = Math.max(0.02, (d.sales / maxSales) * (chartH - 0.6));
    const bx = chartX + 0.25 + i * barW;
    const by = chartY + chartH - 0.3 - bH;
    const barId = r.uid("bar");
    r.rect(sid, barId, bx, by, barW * 0.75, bH);
    r.fillShape(barId, d.event ? T.orange : T.brand);

    if (i % labelInterval === 0) {
      const dlId = r.uid("dl");
      r.textBox(sid, dlId, bx - barW * 0.2, chartY + chartH - 0.3, barW * 1.2, 0.3);
      r.setText(dlId, d.date.replace(/^\d+\//, ""));
      r.styleText(dlId, { fontSize: 8, color: T.label });
      r.alignText(dlId, "CENTER");
    }
  });

  const legY = baseY;
  const legX = chartX + chartW - 5.5;
  let legendId = r.uid("leg");
  r.rect(sid, legendId, legX, legY, 0.2, 0.2);
  r.fillShape(legendId, T.brand);
  let legTxt = r.uid("lt");
  r.textBox(sid, legTxt, legX + 0.25, legY, 0.8, 0.2);
  r.setText(legTxt, "通常日");
  r.styleText(legTxt, { fontSize: 10, color: T.label, bold: true });

  legendId = r.uid("leg");
  r.rect(sid, legendId, legX + 1.3, legY, 0.2, 0.2);
  r.fillShape(legendId, T.orange);
  legTxt = r.uid("lt");
  r.textBox(sid, legTxt, legX + 1.55, legY, 1.0, 0.2);
  r.setText(legTxt, "イベント日");
  r.styleText(legTxt, { fontSize: 10, color: T.label, bold: true });

  const clampedCommentH = Math.min(commentH, CA.bottom - commentY);
  if (clampedCommentH > 0.2) {
    r.addMessage(sid, comment, 0.5, commentY, 12.3, clampedCommentH, { fontSize: msgFontSize(comment) });
  }
}

function newRepeatCards(r, { totalNewC, totalRepC, newPct, repPct, details }) {
  r.pn++;
  const sid = r.newSlide("newrepeat");
  r.contentSlide(sid, "■ 新規・リピート比率");

  const marginX = cx(CA.w);
  const chartSize = 4.5;
  const chartX = marginX;
  const chartY = CA.top + (CA.h - chartSize) / 2;
  const rightX = chartX + chartSize + 0.5;
  const rightW = W - rightX - 0.3;

  const chartCfg = `{type:'doughnut',data:{labels:['新規','リピート'],datasets:[{data:[${totalNewC},${totalRepC}],backgroundColor:['#1F2D4A','#F28C47'],borderWidth:0}]},options:{cutoutPercentage:45,legend:{position:'bottom',labels:{fontSize:16,fontColor:'#1A1A1A'}},plugins:{datalabels:{display:true,color:'#fff',font:{size:20,weight:'bold'},formatter:(v,ctx)=>{const t=ctx.dataset.data.reduce((a,b)=>a+b,0);return(v/t*100).toFixed(1)+'%'}}}}}`;
  const chartUrl = `https://quickchart.io/chart?c=${encodeURIComponent(chartCfg)}&w=600&h=600&bkg=%23F8F8FB&devicePixelRatio=2`;
  const cId = r.uid("chart");
  r.addImage(sid, cId, chartUrl, chartX, chartY, chartSize, chartSize);

  const cardH = 2.3, cardGap = 0.3;
  const cardsBlockH = cardH * 2 + cardGap;
  const cardsStartY = CA.top + (CA.h - cardsBlockH) / 2;
  const segments = [
    { label: "新規顧客", value: `${numFmt(totalNewC)}人`, pct: pctFmt(newPct), color: T.brand, detail: details ? details[0] : "" },
    { label: "リピート顧客", value: `${numFmt(totalRepC)}人`, pct: pctFmt(repPct), color: T.orange, detail: details ? details[1] : "" },
  ];

  segments.forEach((s, i) => {
    const cardY = cardsStartY + i * (cardH + cardGap);
    r.addShadow(sid, rightX, cardY, rightW, cardH);
    const bgId = r.uid("bg");
    r.rect(sid, bgId, rightX, cardY, rightW, cardH);
    r.fillShape(bgId, T.white);

    const accentId = r.uid("acc");
    r.rect(sid, accentId, rightX, cardY, 0.12, cardH);
    r.fillShape(accentId, s.color);

    const lId = r.uid("l");
    r.textBox(sid, lId, rightX + 0.4, cardY + 0.2, rightW - 0.6, 0.3);
    r.setText(lId, s.label);
    r.styleText(lId, { fontSize: 14, color: T.label, bold: true });

    const vId = r.uid("v");
    r.textBox(sid, vId, rightX + 0.4, cardY + 0.6, 3.5, 0.6);
    r.setText(vId, s.value);
    r.styleText(vId, { fontSize: 30, color: s.color, bold: true });

    const pId = r.uid("p");
    r.textBox(sid, pId, rightX + rightW - 2.5, cardY + 0.6, 2.2, 0.6);
    r.setText(pId, s.pct);
    r.styleText(pId, { fontSize: 24, color: s.color, bold: true });
    r.alignText(pId, "END");

    if (s.detail) {
      const dId = r.uid("d");
      r.textBox(sid, dId, rightX + 0.4, cardY + 1.3, rightW - 0.8, cardH - 1.5);
      r.setText(dId, s.detail);
      r.styleText(dId, { fontSize: 12, color: T.textBlack });
    }
  });
}

function productTable(r, { products, comment }) {
  r.pn++;
  const sid = r.newSlide("products");
  r.contentSlide(sid, "■ 商品別売上ランキング（TOP10）");

  const hasAd = products[0] && products[0].adCost != null;
  const header = hasAd
    ? ["#", "商品名", "売上", "構成比", "アクセス", "CVR", "消化予算", "予算比率"]
    : ["#", "商品名", "売上", "構成比", "アクセス", "CVR"];

  const rows = products.map((p, i) => {
    const cvr = p.access > 0 ? ((p.orders / p.access) * 100).toFixed(1) + "%" : "-";
    const base = [String(p.rank || i + 1), p.name, yen(p.sales), pctFmt(p.share), numFmt(p.access), cvr];
    if (hasAd) { base.push(yen(p.adCost)); base.push(pctFmt(p.adCostShare)); }
    return base;
  });

  const marginX = cx(CA.w);
  const layout = safeTableLayout(rows, { commentH: 0.9, gap: 0.2 });
  const dense = layout.totalRows > 8;

  r.addTextTable(sid, marginX, layout.tableY, CA.w, header.length, header, layout.visibleRows,
    { rh: layout.rh, headerFontSize: dense ? 8 : 10, dataFontSize: dense ? 7 : 9 });
  const msg = layout.omitted > 0 ? `${comment}（他${layout.omitted}件省略）` : comment;
  const prodMsgRemain = CA.bottom - layout.commentY;
  if (prodMsgRemain > 0.3) {
    r.addMessage(sid, msg, marginX + 0.2, layout.commentY, CA.w - 0.4, Math.min(0.9, prodMsgRemain), { fontSize: msgFontSize(msg) });
  }
}

function rppSummary(r, { cards, message }) {
  r.pn++;
  const sid = r.newSlide("rppsummary");
  r.contentSlide(sid, "■ RPP広告 全体サマリ");

  const cardH = 2.4, msgH = 2.6;
  const blockH = cardH + 0.2 + msgH;
  const startY = cy(blockH);
  const cw = CA.w, marginX = cx(cw);

  r.addKpiCards(sid, cards, startY, { cw, marginX, cardH, labelFs: 12 });
  const rppMsgY = startY + cardH + 0.2;
  const rppMsgRemain = CA.bottom - rppMsgY;
  if (rppMsgRemain > 0.3) {
    r.addBulletMessage(sid, message, marginX, rppMsgY, cw, Math.min(msgH, rppMsgRemain));
  }
}

function dataTableSlide(r, { title, header, rows, message }) {
  r.pn++;
  const sid = r.newSlide("dt");
  r.contentSlide(sid, title);

  const marginX = cx(CA.w);
  const hasMsg = !!message;
  const layout = safeTableLayout(rows, { commentH: hasMsg ? 0.9 : 0, gap: hasMsg ? 0.2 : 0 });
  const n = layout.totalRows;
  const headerFs = n > 12 ? 9 : n > 8 ? 12 : 14;
  const dataFs = n > 12 ? 8 : n > 8 ? 11 : 13;

  r.addTextTable(sid, marginX, layout.tableY, CA.w, header.length, header, layout.visibleRows,
    { rh: layout.rh, headerFontSize: headerFs, dataFontSize: dataFs });

  if (hasMsg) {
    const displayMsg = layout.omitted > 0 ? `${message}（他${layout.omitted}件省略）` : message;
    const msgRemain = CA.bottom - layout.commentY;
    if (msgRemain > 0.3) {
      r.addMessage(sid, displayMsg, marginX + 0.2, layout.commentY, CA.w - 0.4, Math.min(0.9, msgRemain), { fontSize: msgFontSize(displayMsg) });
    }
  }
}

function crmCards(r, { title, cards, header, rows, comment }) {
  r.pn++;
  const sid = r.newSlide("crm");
  r.contentSlide(sid, title);

  const marginX = cx(CA.w);
  const cardH = 0.85, cardGap = 0.35;
  const totalRows = rows.length + 1;
  const commentH = 0.9;
  const commentGap = 0.2;
  const availForTable = CA.h - cardH - cardGap - commentGap - commentH - 0.12;
  const tableRh = Math.min(0.45, Math.max(MIN_ROW_H, availForTable / totalRows));
  const tableH = totalRows * tableRh;
  const tableGap = 0.15;
  const blockH = cardH + cardGap + tableH + commentGap + commentH;
  let curY = CA.top + Math.max(0, (CA.h - blockH) / 2);

  const gap = 0.15;
  const cardW = (CA.w - gap * (cards.length - 1)) / cards.length;
  cards.forEach((c, i) => {
    const cardX = marginX + i * (cardW + gap);
    r.addShadow(sid, cardX, curY, cardW, cardH);
    const bgId = r.uid("bg");
    r.roundRect(sid, bgId, cardX, curY, cardW, cardH);
    r.fillShape(bgId, T.white);
    const lId = r.uid("l");
    r.textBox(sid, lId, cardX + 0.1, curY + 0.05, cardW - 0.2, 0.22);
    r.setText(lId, c.label);
    r.styleText(lId, { fontSize: 10, color: T.label, bold: true });
    const vId = r.uid("v");
    r.textBox(sid, vId, cardX + 0.1, curY + 0.28, cardW - 0.2, 0.45);
    r.setText(vId, c.value);
    r.styleText(vId, { fontSize: 18, color: T.brand, bold: true });
  });
  curY += cardH + cardGap;

  if (rows.length > 0) {
    r.addTextTable(sid, marginX, curY, CA.w, header.length, header, rows, { rh: tableRh, headerFontSize: 11, dataFontSize: 10 });
    curY += tableH;
  }
  curY += commentGap;
  const remainH = CA.bottom - curY;
  if (remainH > 0.3) {
    r.addMessage(sid, comment, marginX + 0.2, curY, CA.w - 0.4, Math.min(commentH, remainH), { fontSize: msgFontSize(comment) });
  }
}

function strategyList(r, { strategies, bottleneck }) {
  r.pn++;
  const sid = r.newSlide("stratlist");
  r.contentSlide(sid, "■ 改善施策");

  const marginX = cx(CA.w);
  const header = ["優先度", "施策名", "ターゲット", "期待効果"];
  const rows = strategies.map(st => [st.priority_display, st.name, st.target, st.expected_effect]);

  const layout = safeTableLayout(rows, { commentH: 0.9, gap: 0.2 });
  const stratRh = Math.min(0.65, layout.rh);
  r.addTextTable(sid, marginX, layout.tableY, CA.w, header.length, header, layout.visibleRows, { rh: stratRh, headerFontSize: 12, dataFontSize: 11 });
  const stratMsgRemain = CA.bottom - layout.commentY;
  if (stratMsgRemain > 0.3) {
    r.addMessage(sid, bottleneck, marginX + 0.2, layout.commentY, CA.w - 0.4, Math.min(0.9, stratMsgRemain), { fontSize: msgFontSize(bottleneck) });
  }
}

function strategyDetail(r, sd) {
  r.pn++;
  const sid = r.newSlide("stratdetail");
  r.contentSlide(sid, sd.title);

  const marginX = cx(CA.w);

  const badgeH = 0.45;
  const badgeGap = 0.15;
  const kpiH = (sd.kpis && sd.kpis.length > 0) ? 1.1 : 0;
  const kpiGap = kpiH > 0 ? 0.2 : 0;
  const halfW = (CA.w - 0.4) / 2;
  const textW = halfW - 1.0;
  const charsPerLine = Math.floor(textW / (12 / 72));
  const estimateLines = (text) => Math.max(1, Math.ceil(text.length / charsPerLine));
  const issueHeights = sd.issues.map(t => Math.max(0.45, estimateLines(t) * 0.28 + 0.08));
  const actionHeights = sd.actions.map(t => Math.max(0.45, estimateLines(t) * 0.28 + 0.08));
  const issuesBodyH = issueHeights.reduce((s, h) => s + h, 0);
  const actionsBodyH = actionHeights.reduce((s, h) => s + h, 0);
  const maxBodyH = Math.max(issuesBodyH, actionsBodyH);
  const panelH = Math.min(0.45 + maxBodyH + 0.15, CA.h - badgeH - badgeGap - kpiH - kpiGap);
  const totalBlockH = badgeH + badgeGap + panelH + kpiGap + kpiH;
  let curY = CA.top + Math.max(0, (CA.h - totalBlockH) / 2);

  const badgeId = r.uid("badge");
  r.rect(sid, badgeId, marginX, curY, 1.8, badgeH);
  r.fillShape(badgeId, T.orange);
  const bTxt = r.uid("bt");
  r.textBox(sid, bTxt, marginX, curY, 1.8, badgeH);
  r.setText(bTxt, sd.priority);
  r.styleText(bTxt, { fontSize: 13, color: T.textWhite, bold: true });
  r.alignText(bTxt, "CENTER");

  if (sd.target) {
    const tgt = r.uid("tgt");
    r.textBox(sid, tgt, marginX + 2.0, curY, 6.0, badgeH);
    r.setText(tgt, sd.target);
    r.styleText(tgt, { fontSize: 14, color: T.brand, bold: true });
  }
  curY += badgeH + badgeGap;

  r.addShadow(sid, marginX, curY, halfW, panelH);
  const issuesBg = r.uid("ibg");
  r.rect(sid, issuesBg, marginX, curY, halfW, panelH);
  r.fillShape(issuesBg, T.white);
  const issuesHeader = r.uid("ih");
  r.rect(sid, issuesHeader, marginX, curY, halfW, 0.4);
  r.fillShape(issuesHeader, T.brand);
  const ihTxt = r.uid("iht");
  r.textBox(sid, ihTxt, marginX + 0.15, curY, halfW - 0.3, 0.4);
  r.setText(ihTxt, "現状の課題");
  r.styleText(ihTxt, { fontSize: 13, color: T.textWhite, bold: true });

  let issueY = curY + 0.5;
  sd.issues.forEach((issue, i) => {
    const ih = issueHeights[i];
    const dotId = r.uid("dot");
    r.rect(sid, dotId, marginX + 0.25, issueY + 0.12, 0.16, 0.16);
    r.fillShape(dotId, T.orange);
    const itxt = r.uid("itxt");
    r.textBox(sid, itxt, marginX + 0.55, issueY + 0.02, textW, ih - 0.04);
    r.setText(itxt, issue);
    r.styleText(itxt, { fontSize: 12, color: T.textBlack });
    issueY += ih;
  });

  const rightX = marginX + halfW + 0.4;
  r.addShadow(sid, rightX, curY, halfW, panelH);
  const actionsBg = r.uid("abg");
  r.rect(sid, actionsBg, rightX, curY, halfW, panelH);
  r.fillShape(actionsBg, T.white);
  const actionsHeader = r.uid("ah");
  r.rect(sid, actionsHeader, rightX, curY, halfW, 0.4);
  r.fillShape(actionsHeader, "197A4B");
  const ahTxt = r.uid("aht");
  r.textBox(sid, ahTxt, rightX + 0.15, curY, halfW - 0.3, 0.4);
  r.setText(ahTxt, "改善アクション");
  r.styleText(ahTxt, { fontSize: 13, color: T.textWhite, bold: true });

  let actionY = curY + 0.5;
  sd.actions.forEach((act, i) => {
    const ah = actionHeights[i];
    const nbId = r.uid("nb");
    r.rect(sid, nbId, rightX + 0.2, actionY + 0.08, 0.3, 0.3);
    r.fillShape(nbId, T.orange);
    const nbTxt = r.uid("nbt");
    r.textBox(sid, nbTxt, rightX + 0.2, actionY + 0.08, 0.3, 0.3);
    r.setText(nbTxt, String(i + 1));
    r.styleText(nbTxt, { fontSize: 11, color: T.textWhite, bold: true });
    r.alignText(nbTxt, "CENTER");
    const atxt = r.uid("atxt");
    r.textBox(sid, atxt, rightX + 0.65, actionY + 0.02, textW, ah - 0.04);
    r.setText(atxt, act);
    r.styleText(atxt, { fontSize: 12, color: T.textBlack });
    actionY += ah;
  });

  curY += panelH + kpiGap;

  if (sd.kpis && sd.kpis.length > 0) {
    const actualKpiH = Math.min(kpiH, CA.bottom - curY);
    if (actualKpiH > 0.3) {
      const kpiW = CA.w / sd.kpis.length;
      sd.kpis.forEach((k, i) => {
        const kx = marginX + i * kpiW;
        r.addShadow(sid, kx + 0.05, curY, kpiW - 0.1, actualKpiH);
        const kBg = r.uid("kbg");
        r.rect(sid, kBg, kx + 0.05, curY, kpiW - 0.1, actualKpiH);
        r.fillShape(kBg, T.white);
        const klId = r.uid("kl");
        r.textBox(sid, klId, kx + 0.1, curY + 0.05, kpiW - 0.2, 0.3);
        r.setText(klId, k.label);
        r.styleText(klId, { fontSize: 11, color: T.label, bold: true });
        r.alignText(klId, "CENTER");
        const kvId = r.uid("kv");
        const kvAvailW = kpiW - 0.2;
        r.textBox(sid, kvId, kx + 0.1, curY + 0.35, kvAvailW, Math.min(0.65, actualKpiH - 0.4));
        const fwC = [...k.value].filter(c => c.charCodeAt(0) > 0x7F).length;
        const hwC = k.value.length - fwC;
        const effC = (fwC + hwC * 0.55) * 1.15;
        const kvFs = Math.max(11, Math.min(22, Math.floor(kvAvailW * 72 / effC)));
        r.setText(kvId, k.value);
        r.styleText(kvId, { fontSize: kvFs, color: T.brand, bold: true });
        r.alignText(kvId, "CENTER");
      });
    }
  }
}

// ── Progressive Disclosure（Wacworks型） ──
// Overview/Highlight: 縦並びフルワイド行（左に番号丸、右にタイトル+概要）
// Detail: テーゼ見出し + データ根拠(左) & インパクト赤ボックス(右)横並び

function _drawStrategyRows(r, sid, strategies, activeIndex, forceStartY) {
  const marginX = cx(CA.w);
  const n = strategies.length;
  const gap = 0.15;
  const availH = forceStartY ? (CA.bottom - forceStartY) : CA.h;
  const rowH = Math.min(1.3, (availH - gap * (n - 1)) / n);
  const blockH = n * rowH + (n - 1) * gap;
  const startY = forceStartY || cy(blockH);
  const circSize = 0.55;
  const textX = marginX + circSize + 0.5;
  const textW = CA.w - circSize - 0.7;

  strategies.forEach((st, i) => {
    const isActive = i === activeIndex;
    const rowY = startY + i * (rowH + gap);
    const cardColor = isActive ? "FE3939" : T.brand;

    r.addShadow(sid, marginX, rowY, CA.w, rowH);
    const bg = r.uid("bg");
    r.roundRect(sid, bg, marginX, rowY, CA.w, rowH);
    r.fillShape(bg, cardColor);

    const circY = rowY + (rowH - circSize) / 2;
    const circ = r.uid("ci");
    r.ellipse(sid, circ, marginX + 0.25, circY, circSize, circSize);
    r.fillShape(circ, isActive ? T.textWhite : T.orange);
    const cn = r.uid("cn");
    r.textBox(sid, cn, marginX + 0.25, circY, circSize, circSize);
    r.setText(cn, String(i + 1));
    r.styleText(cn, { fontSize: 20, color: isActive ? "FE3939" : T.textWhite, bold: true });
    r.alignText(cn, "CENTER");
    r.valignText(cn, "MIDDLE");

    const tt = r.uid("tt");
    r.textBox(sid, tt, textX, rowY + 0.1, textW, 0.4);
    r.setText(tt, st.name);
    r.styleText(tt, { fontSize: 15, color: T.textWhite, bold: true });
    r.valignText(tt, "MIDDLE");

    const desc = st.description || st.expected_effect || "";
    const descText = Array.isArray(desc) ? desc.join("　") : desc;
    if (descText && rowH > 0.7) {
      const dt = r.uid("dt");
      r.textBox(sid, dt, textX, rowY + 0.5, textW, rowH - 0.6);
      r.setText(dt, descText);
      r.styleText(dt, { fontSize: 11, color: isActive ? "FFD0D0" : "C0C8D8" });
      r.valignText(dt, "TOP");
    }
  });
}

function proposalOverview(r, { strategies, title, thesis }) {
  r.pn++;
  const sid = r.newSlide("propovw");
  r.contentSlide(sid, title || "■ 具体的な改善内容");
  const marginX = cx(CA.w);
  if (thesis) {
    const thH = 0.7;
    const thTxt = r.uid("ovth");
    r.textBox(sid, thTxt, marginX + 0.1, CA.top, CA.w - 0.2, thH);
    r.setText(thTxt, thesis);
    r.styleText(thTxt, { fontSize: 15, color: T.brand, bold: true });
    r.valignText(thTxt, "MIDDLE");
    _drawStrategyRows(r, sid, strategies, -1, CA.top + thH + 0.1);
  } else {
    _drawStrategyRows(r, sid, strategies, -1);
  }
}

function proposalHighlight(r, { strategies, activeIndex, title }) {
  r.pn++;
  const sid = r.newSlide("prophi");
  const st = strategies[activeIndex];
  r.contentSlide(sid, title || `■ 改善提案${activeIndex + 1} — ${st.name}`);
  _drawStrategyRows(r, sid, strategies, activeIndex);
}

function proposalDetailWac(r, sd) {
  r.pn++;
  const sid = r.newSlide("propdet");
  r.contentSlide(sid, sd.title);
  const marginX = cx(CA.w);

  const thesisH = 0.75;
  const thesisGap = 0.15;
  let curY = CA.top;

  // Thesis（太字テーゼ、中央揃え）
  const thTxt = r.uid("th");
  r.textBox(sid, thTxt, marginX + 0.1, curY, CA.w - 0.2, thesisH);
  r.setText(thTxt, sd.thesis || sd.target || "");
  r.styleText(thTxt, { fontSize: 18, color: T.textBlack, bold: true });
  r.alignText(thTxt, "CENTER");
  r.valignText(thTxt, "MIDDLE");
  curY += thesisH + thesisGap;

  const bodyH = CA.bottom - curY;

  // データテーブル（sd.table があれば優先）
  if (sd.table && sd.table.header && sd.table.rows) {
    const tblRows = sd.table.rows;
    const totalRows = tblRows.length + 1;
    const rh = Math.min(0.42, (bodyH - 0.1) / totalRows);
    r.addTextTable(sid, marginX, curY, CA.w, sd.table.header.length, sd.table.header, tblRows, {
      rh, headerFontSize: 10, dataFontSize: 9,
    });
    // インパクト赤ボックス（右下に重ねて配置）
    if (sd.impact) {
      const impW = 4.5;
      const impH = 0.7;
      const impX = marginX + CA.w - impW;
      const impY = CA.bottom - impH;
      const impBg = r.uid("imp");
      r.roundRect(sid, impBg, impX, impY, impW, impH);
      r.fillShape(impBg, "FE3939");
      const impTxt = r.uid("impt");
      r.textBox(sid, impTxt, impX + 0.15, impY, impW - 0.3, impH);
      r.setText(impTxt, sd.impact);
      r.styleText(impTxt, { fontSize: 14, color: T.textWhite, bold: true });
      r.alignText(impTxt, "CENTER");
      r.valignText(impTxt, "MIDDLE");
    }
  } else if (sd.issues && sd.actions) {
    // 課題/アクション2パネル（フル幅）+ 右下にインパクトボックス
    const impH = sd.impact ? 0.8 : 0;
    const impGap = sd.impact ? 0.15 : 0;
    const panelH = bodyH - impH - impGap;
    const halfW = (CA.w - 0.3) / 2;
    // 課題パネル
    r.addShadow(sid, marginX, curY, halfW, panelH);
    const ibg = r.uid("ibg");
    r.roundRect(sid, ibg, marginX, curY, halfW, panelH);
    r.fillShape(ibg, T.white);
    const ih = r.uid("ih");
    r.rect(sid, ih, marginX, curY, halfW, 0.38);
    r.fillShape(ih, T.brand);
    const iht = r.uid("iht");
    r.textBox(sid, iht, marginX + 0.15, curY, halfW - 0.3, 0.38);
    r.setText(iht, "現状の課題");
    r.styleText(iht, { fontSize: 12, color: T.textWhite, bold: true });
    const issueTop = curY + 0.46;
    const issueLh = Math.min(0.6, (panelH - 0.55) / sd.issues.length);
    sd.issues.forEach((issue, idx) => {
      const py = issueTop + idx * issueLh;
      const dot = r.uid("dot");
      r.ellipse(sid, dot, marginX + 0.2, py + (issueLh - 0.14) / 2, 0.14, 0.14);
      r.fillShape(dot, T.orange);
      const tx = r.uid("tx");
      r.textBox(sid, tx, marginX + 0.45, py, halfW - 0.65, issueLh);
      r.setText(tx, issue);
      r.styleText(tx, { fontSize: 11, color: T.textBlack });
      r.valignText(tx, "MIDDLE");
    });
    // アクションパネル
    const actX = marginX + halfW + 0.3;
    r.addShadow(sid, actX, curY, halfW, panelH);
    const abg = r.uid("abg");
    r.roundRect(sid, abg, actX, curY, halfW, panelH);
    r.fillShape(abg, T.white);
    const ah = r.uid("ah");
    r.rect(sid, ah, actX, curY, halfW, 0.38);
    r.fillShape(ah, "197A4B");
    const aht = r.uid("aht");
    r.textBox(sid, aht, actX + 0.15, curY, halfW - 0.3, 0.38);
    r.setText(aht, "改善アクション");
    r.styleText(aht, { fontSize: 12, color: T.textWhite, bold: true });
    const actTop = curY + 0.46;
    const actLh = Math.min(0.6, (panelH - 0.55) / sd.actions.length);
    sd.actions.forEach((act, idx) => {
      const py = actTop + idx * actLh;
      const nb = r.uid("nb");
      r.rect(sid, nb, actX + 0.18, py + (actLh - 0.26) / 2, 0.26, 0.26);
      r.fillShape(nb, T.orange);
      const nbt = r.uid("nbt");
      r.textBox(sid, nbt, actX + 0.18, py + (actLh - 0.26) / 2, 0.26, 0.26);
      r.setText(nbt, String(idx + 1));
      r.styleText(nbt, { fontSize: 10, color: T.textWhite, bold: true });
      r.alignText(nbt, "CENTER");
      r.valignText(nbt, "MIDDLE");
      const tx = r.uid("tx");
      r.textBox(sid, tx, actX + 0.55, py, halfW - 0.75, actLh);
      r.setText(tx, act);
      r.styleText(tx, { fontSize: 11, color: T.textBlack });
      r.valignText(tx, "MIDDLE");
    });
    // インパクト赤ボックス（下部フル幅）
    if (sd.impact) {
      const impY = curY + panelH + impGap;
      const impBg = r.uid("imp");
      r.roundRect(sid, impBg, marginX, impY, CA.w, impH);
      r.fillShape(impBg, "FE3939");
      const impTxt = r.uid("impt");
      r.textBox(sid, impTxt, marginX + 0.3, impY, CA.w - 0.6, impH);
      r.setText(impTxt, sd.impact);
      r.styleText(impTxt, { fontSize: 15, color: T.textWhite, bold: true });
      r.alignText(impTxt, "CENTER");
      r.valignText(impTxt, "MIDDLE");
    }
  }
}

function schedule(r, { tasks, nextMonth, year }) {
  r.pn++;
  const sid = r.newSlide("schedule");
  r.contentSlide(sid, `■ ${nextMonth}月施策スケジュール`);

  const yr = year || 2026;
  const m = nextMonth - 1;
  const weeks = [];
  for (let w = 0; w < 4; w++) {
    const s = new Date(yr, m, 1 + w * 7);
    const e = w < 3 ? new Date(yr, m, 7 + w * 7) : new Date(yr, m + 1, 0);
    weeks.push(`${s.getMonth() + 1}/${s.getDate()}〜${e.getMonth() + 1}/${e.getDate()}`);
  }
  const colors = [T.brand, T.orange, T.orange, "197A4B", T.brand, "197A4B"];
  const colW = (12.7 - 2.5) / weeks.length;
  const taskStartX = 2.8;
  const headerH = 0.45;
  const shadowMargin = 0.12;
  const rowH = Math.min(1.0, (CA.h - headerH - shadowMargin) / tasks.length);
  const barH = Math.min(0.4, rowH * 0.55);
  const blockH = headerH + tasks.length * rowH;
  const ganttY = cy(blockH);

  weeks.forEach((w, i) => {
    const wId = r.uid("wh");
    r.textBox(sid, wId, taskStartX + i * colW, ganttY, colW, 0.35);
    r.setText(wId, w);
    r.styleText(wId, { fontSize: 10, color: T.label, bold: true });
    r.alignText(wId, "CENTER");
  });

  const divId = r.uid("div");
  r.rect(sid, divId, taskStartX, ganttY + 0.37, weeks.length * colW, 0.004);
  r.fillShape(divId, T.divider);

  tasks.forEach((t, ti) => {
    const ty = ganttY + headerH + ti * rowH;
    const barY = ty + (rowH - barH) / 2;
    const tnId = r.uid("tn");
    r.textBox(sid, tnId, 0.3, barY, 2.3, barH);
    r.setText(tnId, t.name);
    r.styleText(tnId, { fontSize: rowH < 0.7 ? 9 : 11, color: T.brand, bold: true });

    const color = colors[ti % colors.length];
    let barStart = -1, barEnd = -1;
    for (let bi = 0; bi <= t.bars.length; bi++) {
      if (bi < t.bars.length && t.bars[bi]) {
        if (barStart === -1) barStart = bi;
        barEnd = bi;
      } else if (barStart !== -1) {
        const bx = taskStartX + barStart * colW + 0.05;
        const bw = (barEnd - barStart + 1) * colW - 0.1;
        r.addShadow(sid, bx, barY, bw, barH);
        const barRectId = r.uid("gbar");
        r.rect(sid, barRectId, bx, barY, bw, barH);
        r.fillShape(barRectId, color);
        barStart = -1;
        barEnd = -1;
      }
    }
  });
}

function progressStatus(r, { items }) {
  r.pn++;
  const sid = r.newSlide("progress");
  r.contentSlide(sid, "■ 進捗ステータス");

  const statusColors = { "完了": "197A4B", "進行中": T.brand, "予定": T.label, "次回アクション": T.orange, "制作中": T.brand };
  const gap = 0.08;
  const shadowMargin = 0.12;
  const rowH = Math.min(1.0, (CA.h - gap * (items.length - 1) - shadowMargin) / items.length);
  const blockH = items.length * rowH + (items.length - 1) * gap;
  const startY = cy(blockH);
  const titleFs = rowH < 0.8 ? 13 : 14;
  const descFs = rowH < 0.8 ? 10 : 11;
  const badgeH = Math.min(0.4, rowH * 0.45);

  items.forEach((p, i) => {
    const py = startY + i * (rowH + gap);
    r.addShadow(sid, 0.3, py, 12.7, rowH);
    const bgId = r.uid("bg");
    r.roundRect(sid, bgId, 0.3, py, 12.7, rowH);
    r.fillShape(bgId, T.white);

    const sc = statusColors[p.status] || T.label;
    const badgeY = py + (rowH - badgeH) / 2;
    const sbId = r.uid("sb");
    r.rect(sid, sbId, 0.5, badgeY, 1.4, badgeH);
    r.fillShape(sbId, sc);
    const stId = r.uid("st");
    r.textBox(sid, stId, 0.5, badgeY, 1.4, badgeH);
    r.setText(stId, p.status);
    r.styleText(stId, { fontSize: 11, color: T.textWhite, bold: true });
    r.alignText(stId, "CENTER");

    const ttId = r.uid("tt");
    r.textBox(sid, ttId, 2.1, py + rowH * 0.08, 10.5, rowH * 0.45);
    r.setText(ttId, p.title);
    r.styleText(ttId, { fontSize: titleFs, color: T.brand, bold: true });

    const ddId = r.uid("dd");
    r.textBox(sid, ddId, 2.1, py + rowH * 0.5, 10.5, rowH * 0.42);
    r.setText(ddId, p.description);
    r.styleText(ddId, { fontSize: descFs, color: T.textBlack });
  });
}

// === KW Optimization Table ===
function kwOptimizationTable(r, { kwOptimization = [], title = "■ RPP KW最適化 具体アクション", message = "" }) {
  r.pn++;
  const sid = r.newSlide("kw_opt");
  r.contentSlide(sid, title);
  const upKws = kwOptimization.filter(k => k.roas > 800).slice(0, 5);
  const downKws = kwOptimization.filter(k => k.roas > 0 && k.roas < 400).slice(0, 5);
  const removeKws = kwOptimization.filter(k => k.roas === 0 && k.spend > 300).slice(0, 3);
  const allKws = [...upKws, ...downKws, ...removeKws];
  const commentH = message ? 0.9 : 0;
  const layout = safeTableLayout(allKws, { commentH, gap: 0.15 });
  const header = ["商品", "KW", "現CPC", "推奨CPC", "広告費", "ROAS", "判定"];
  const colW = [2.5, 2.8, 1.2, 1.2, 1.3, 1.2, 2.533];
  const rows = allKws.map(k => {
    const cpcDiff = k.recommendedCpc - k.cpc;
    const cpcArrow = cpcDiff > 0 ? `${k.recommendedCpc}円(+${cpcDiff})` : cpcDiff < 0 ? `${k.recommendedCpc}円(${cpcDiff})` : "除外";
    return [k.product, k.kw, `${k.cpc}円`, cpcArrow, yen(k.spend), k.roas > 0 ? pctFmt(k.roas) : "0%", k.judge];
  });
  const hFs = rows.length > 10 ? 8 : 9;
  const dFs = rows.length > 10 ? 7 : 8;
  const visibleRows = layout.visibleRows.length > 0 ? rows.slice(0, layout.visibleRows.length) : rows;
  r.addTextTable(sid, CA.left, layout.tableY, CA.w, header.length, header, visibleRows, {
    rh: layout.rh, headerFontSize: hFs, dataFontSize: dFs,
    colWidths: colW,
    colAlign: ["left", "left", "CENTER", "CENTER", "CENTER", "CENTER", "CENTER"],
    cellColor: (ri, ci, val) => {
      if (ci === 6) {
        if (val.includes("↑")) return "E8F5E9";
        if (val.includes("✕")) return "FFEBEE";
        if (val.includes("↓")) return "FFF3E0";
      }
      return null;
    },
  });
  if (message) r.addMessage(sid, message, CA.left + 0.2, layout.commentY, CA.w - 0.4, commentH);
}

// === SKU Consolidation Slide ===
function skuConsolidation(r, { skuGroups = [], title = "■ SKU統合提案", message = "" }) {
  r.pn++;
  const sid = r.newSlide("sku");
  r.contentSlide(sid, title);
  const groups = skuGroups.slice(0, 6);
  const commentH = message ? 0.9 : 0;
  const gap = 0.15;
  const availH = CA.h - (commentH > 0 ? commentH + gap : 0);
  const cardH = Math.min(0.9, availH / Math.max(groups.length, 1) - 0.1);
  const startY = CA.top + Math.max(0, (availH - groups.length * (cardH + 0.1)) / 2);

  groups.forEach((g, i) => {
    const py = startY + i * (cardH + 0.1);
    const bgId = r.uid("skubg");
    r.roundRect(sid, bgId, CA.left, py, CA.w, cardH, 0.08);
    r.fillShape(bgId, "F8F9FC");

    const beforeText = g.variants.map(v => {
      const suffix = v.isSS ? "[SS]" : v.isMedama ? "[目玉]" : "[通常]";
      return `${suffix} ${v.name || v.code}（売上${yen(v.sales)}）`;
    }).join("\n");

    const bId = r.uid("skub");
    r.textBox(sid, bId, CA.left + 0.15, py + 0.05, 5.5, cardH - 0.1);
    r.setText(bId, `統合前: ${g.variantCount}SKU\n${beforeText}`);
    r.styleText(bId, { fontSize: 8, color: T.label });

    const arrowId = r.uid("arr");
    r.textBox(sid, arrowId, 6.0, py + cardH * 0.2, 0.8, cardH * 0.6);
    r.setText(arrowId, "→");
    r.styleText(arrowId, { fontSize: 20, color: T.orange, bold: true });
    r.alignText(arrowId, "CENTER");

    const aId = r.uid("skua");
    r.textBox(sid, aId, 7.0, py + 0.05, 5.9, cardH - 0.1);
    r.setText(aId, `統合後: 1SKU\n${g.baseName}\n合計売上: ${yen(g.totalSales)} / 注文: ${numFmt(g.totalOrders)}件\nレビュー集約でSEO効果UP`);
    r.styleText(aId, { fontSize: 8, color: T.brand, bold: false });
  });

  if (message) {
    const commentY = startY + groups.length * (cardH + 0.1) + gap;
    r.addMessage(sid, message, CA.left + 0.2, commentY, CA.w - 0.4, commentH);
  }
}

// === LP Comparison Slide ===
function lpComparison(r, { screenshots = [], title = "■ LP改善ポイント", improvements = [] }) {
  r.pn++;
  const sid = r.newSlide("lp");
  r.contentSlide(sid, title);
  const ownShots = screenshots.filter(s => !s.isCompetitor).slice(0, 2);
  const compShots = screenshots.filter(s => s.isCompetitor).slice(0, 1);
  const allShots = [...ownShots, ...compShots];
  const imgW = allShots.length > 0 ? Math.min(3.5, (CA.w - 0.5) / allShots.length) : 3.5;
  const imgH = 4.0;
  const startX = CA.left + (CA.w - allShots.length * (imgW + 0.2)) / 2;

  allShots.forEach((shot, i) => {
    const px = startX + i * (imgW + 0.2);
    if (shot.heroUrl) {
      const imgId = r.uid("lpimg");
      r.addImage(sid, imgId, shot.heroUrl, px, CA.top, imgW, imgH);
    } else {
      const phId = r.uid("lpph");
      r.roundRect(sid, phId, px, CA.top, imgW, imgH, 0.1);
      r.fillShape(phId, "F0F0F0");
      const phTxt = r.uid("lptxt");
      r.textBox(sid, phTxt, px, CA.top + imgH * 0.4, imgW, 0.5);
      r.setText(phTxt, shot.isCompetitor ? `競合: ${shot.name}` : shot.name || shot.code);
      r.styleText(phTxt, { fontSize: 10, color: T.label });
      r.alignText(phTxt, "CENTER");
    }
    const capId = r.uid("cap");
    r.textBox(sid, capId, px, CA.top + imgH + 0.05, imgW, 0.3);
    r.setText(capId, shot.isCompetitor ? `競合参考: ${shot.name}` : `自社: ${shot.name || shot.code}`);
    r.styleText(capId, { fontSize: 8, color: T.label });
    r.alignText(capId, "CENTER");
  });

  if (improvements.length > 0) {
    const bulletY = CA.top + imgH + 0.5;
    const bulletH = CA.bottom - bulletY - 0.2;
    const text = improvements.map((imp, i) => `${i + 1}. ${imp}`).join("\n");
    const bId = r.uid("lpimp");
    r.textBox(sid, bId, CA.left, bulletY, CA.w, bulletH);
    r.setText(bId, text);
    r.styleText(bId, { fontSize: 10, color: T.textBlack });
  }
}

// === LP Improvement Detail ===
function lpImprovementDetail(r, { productName, issues = [], actions = [], screenshots = [] }) {
  r.pn++;
  const sid = r.newSlide("lpdet");
  r.contentSlide(sid, `■ LP改善詳細: ${productName}`);
  const shot = screenshots.find(s => !s.isCompetitor);
  const compShot = screenshots.find(s => s.isCompetitor);
  const hasImages = shot?.heroUrl || compShot?.heroUrl;

  if (hasImages) {
    const imgW = 3.0;
    const imgH = 3.8;
    if (shot?.heroUrl) {
      const imgId = r.uid("lpdimg");
      r.addImage(sid, imgId, shot.heroUrl, CA.left, CA.top, imgW, imgH);
      const capId = r.uid("lpdcap");
      r.textBox(sid, capId, CA.left, CA.top + imgH + 0.05, imgW, 0.25);
      r.setText(capId, "現状LP（スマホ）");
      r.styleText(capId, { fontSize: 8, color: T.label });
      r.alignText(capId, "CENTER");
    }
    if (compShot?.heroUrl) {
      const cImgId = r.uid("lpcimg");
      r.addImage(sid, cImgId, compShot.heroUrl, CA.left + 3.3, CA.top, imgW, imgH);
      const cCapId = r.uid("lpccap");
      r.textBox(sid, cCapId, CA.left + 3.3, CA.top + imgH + 0.05, imgW, 0.25);
      r.setText(cCapId, "競合参考LP");
      r.styleText(cCapId, { fontSize: 8, color: T.label });
      r.alignText(cCapId, "CENTER");
    }
    const textX = hasImages ? 6.8 : CA.left;
    const textW = CA.w - (hasImages ? 6.5 : 0);
    const issueText = issues.map((is, i) => `${i + 1}. ${is}`).join("\n");
    const isId = r.uid("lpdis");
    r.textBox(sid, isId, textX, CA.top, textW, 2.0);
    r.setText(isId, `課題:\n${issueText}`);
    r.styleText(isId, { fontSize: 9, color: T.negative });

    const actionText = actions.map((ac, i) => `${i + 1}. ${ac}`).join("\n");
    const acId = r.uid("lpdac");
    r.textBox(sid, acId, textX, CA.top + 2.2, textW, 2.5);
    r.setText(acId, `改善アクション:\n${actionText}`);
    r.styleText(acId, { fontSize: 9, color: T.brand });
  } else {
    const issueText = issues.map((is, i) => `${i + 1}. ${is}`).join("\n");
    const actionText = actions.map((ac, i) => `${i + 1}. ${ac}`).join("\n");
    const allText = `課題:\n${issueText}\n\n改善アクション:\n${actionText}`;
    const tId = r.uid("lpdall");
    r.textBox(sid, tId, CA.left, CA.top + 0.3, CA.w, CA.h - 0.6);
    r.setText(tId, allText);
    r.styleText(tId, { fontSize: 11, color: T.textBlack });
  }
}

module.exports = {
  cover, agenda, section, monthlyProgress,
  yoyBarChart, lineChart, kpiSlide, dailyBarChart,
  newRepeatCards, productTable, rppSummary, dataTableSlide,
  crmCards, strategyList, strategyDetail, schedule, progressStatus,
  proposalOverview, proposalHighlight, proposalDetailWac,
  kwOptimizationTable, skuConsolidation, lpComparison, lpImprovementDetail,
};
