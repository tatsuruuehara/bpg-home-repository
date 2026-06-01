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

function _drawStrategyCards(r, sid, strategies, activeIndex) {
  const marginX = cx(CA.w);
  const n = strategies.length;
  const gap = n <= 3 ? 0.35 : 0.25;
  const cardW = (CA.w - gap * (n - 1)) / n;
  const cardH = Math.min(4.8, CA.h - 0.2);
  const startY = cy(cardH);

  strategies.forEach((st, i) => {
    const isActive = i === activeIndex;
    const x = marginX + i * (cardW + gap);
    const cardColor = isActive ? "FE3939" : T.brand;

    r.addShadow(sid, x, startY, cardW, cardH);
    const bg = r.uid("bg");
    r.roundRect(sid, bg, x, startY, cardW, cardH);
    r.fillShape(bg, cardColor);

    const circSize = 0.65;
    const circX = x + (cardW - circSize) / 2;
    const circ = r.uid("ci");
    r.ellipse(sid, circ, circX, startY + 0.35, circSize, circSize);
    r.fillShape(circ, isActive ? T.textWhite : T.orange);
    const cn = r.uid("cn");
    r.textBox(sid, cn, circX, startY + 0.35, circSize, circSize);
    r.setText(cn, String(i + 1));
    r.styleText(cn, { fontSize: 24, color: isActive ? "FE3939" : T.textWhite, bold: true });
    r.alignText(cn, "CENTER");
    r.valignText(cn, "MIDDLE");

    const tt = r.uid("tt");
    r.textBox(sid, tt, x + 0.2, startY + 1.2, cardW - 0.4, 0.7);
    r.setText(tt, st.name);
    r.styleText(tt, { fontSize: cardW < 3 ? 12 : 14, color: T.textWhite, bold: true });
    r.alignText(tt, "CENTER");
    r.valignText(tt, "MIDDLE");

    const desc = st.description || st.expected_effect || "";
    const points = Array.isArray(desc) ? desc : desc.split(/[、。\n]/).filter(s => s.trim());
    const bodyTop = startY + 2.1;
    const bodyH = cardH - 2.3;
    const lineH = points.length > 0 ? Math.min(0.65, bodyH / points.length) : bodyH;
    points.forEach((pt, j) => {
      const py = bodyTop + j * lineH;
      const dot = r.uid("dot");
      r.ellipse(sid, dot, x + 0.25, py + (lineH - 0.12) / 2, 0.12, 0.12);
      r.fillShape(dot, isActive ? "FFB0B0" : T.orange);
      const tx = r.uid("tx");
      r.textBox(sid, tx, x + 0.5, py, cardW - 0.7, lineH);
      r.setText(tx, pt.trim());
      r.styleText(tx, { fontSize: 10, color: isActive ? "FFD0D0" : "C0C8D8" });
      r.valignText(tx, "MIDDLE");
    });
  });
}

function proposalOverview(r, { strategies, title }) {
  r.pn++;
  const sid = r.newSlide("propovw");
  r.contentSlide(sid, title || "■ 改善施策");
  _drawStrategyCards(r, sid, strategies, -1);
}

function proposalHighlight(r, { strategies, activeIndex, title }) {
  r.pn++;
  const sid = r.newSlide("prophi");
  const st = strategies[activeIndex];
  r.contentSlide(sid, title || `■ 改善提案${activeIndex + 1} — ${st.name}`);
  _drawStrategyCards(r, sid, strategies, activeIndex);
}

function proposalDetailWac(r, sd) {
  r.pn++;
  const sid = r.newSlide("propdet");
  r.contentSlide(sid, sd.title);
  const marginX = cx(CA.w);

  const thesisH = 0.9;
  const thesisGap = 0.2;
  const impactH = 0.9;
  const impactGap = 0.2;
  const hasComment = !!(sd.comment && sd.impact);
  const commentH = hasComment ? 0.6 : 0;
  const commentGap = hasComment ? 0.15 : 0;
  const evidenceH = CA.h - thesisH - thesisGap - impactH - impactGap - commentH - commentGap;
  let curY = CA.top;

  const thBg = r.uid("thbg");
  r.roundRect(sid, thBg, marginX, curY, CA.w, thesisH);
  r.fillShape(thBg, "F0F1F5");
  const accentBar = r.uid("acc");
  r.rect(sid, accentBar, marginX, curY, 0.08, thesisH);
  r.fillShape(accentBar, T.orange);
  const thTxt = r.uid("th");
  r.textBox(sid, thTxt, marginX + 0.3, curY + 0.05, CA.w - 0.6, thesisH - 0.1);
  r.setText(thTxt, sd.thesis || sd.target || "");
  r.styleText(thTxt, { fontSize: 20, color: T.brand, bold: true });
  r.valignText(thTxt, "MIDDLE");
  curY += thesisH + thesisGap;

  if (sd.evidence && sd.evidence.length > 0) {
    const evN = sd.evidence.length;
    const evGap = 0.2;
    const evCardW = (CA.w - evGap * (evN - 1)) / evN;
    sd.evidence.forEach((ev, i) => {
      const ex = marginX + i * (evCardW + evGap);
      r.addShadow(sid, ex, curY, evCardW, evidenceH);
      const evBg = r.uid("evbg");
      r.roundRect(sid, evBg, ex, curY, evCardW, evidenceH);
      r.fillShape(evBg, T.white);
      const evL = r.uid("evl");
      r.textBox(sid, evL, ex + 0.15, curY + 0.12, evCardW - 0.3, 0.3);
      r.setText(evL, ev.label);
      r.styleText(evL, { fontSize: 11, color: T.label, bold: true });
      r.alignText(evL, "CENTER");
      const evV = r.uid("evv");
      r.textBox(sid, evV, ex + 0.15, curY + 0.45, evCardW - 0.3, evidenceH - 0.6);
      r.setText(evV, String(ev.value));
      r.styleText(evV, { fontSize: 22, color: T.brand, bold: true });
      r.alignText(evV, "CENTER");
      r.valignText(evV, "MIDDLE");
    });
  } else if (sd.issues && sd.actions) {
    const halfW = (CA.w - 0.4) / 2;
    r.addShadow(sid, marginX, curY, halfW, evidenceH);
    const ibg = r.uid("ibg");
    r.roundRect(sid, ibg, marginX, curY, halfW, evidenceH);
    r.fillShape(ibg, T.white);
    const ih = r.uid("ih");
    r.rect(sid, ih, marginX, curY, halfW, 0.38);
    r.fillShape(ih, T.brand);
    const iht = r.uid("iht");
    r.textBox(sid, iht, marginX + 0.15, curY, halfW - 0.3, 0.38);
    r.setText(iht, "現状の課題");
    r.styleText(iht, { fontSize: 12, color: T.textWhite, bold: true });
    const issueTop = curY + 0.46;
    const issueLh = Math.min(0.55, (evidenceH - 0.55) / sd.issues.length);
    sd.issues.forEach((issue, i) => {
      const py = issueTop + i * issueLh;
      const dot = r.uid("dot");
      r.ellipse(sid, dot, marginX + 0.22, py + (issueLh - 0.12) / 2, 0.12, 0.12);
      r.fillShape(dot, T.orange);
      const tx = r.uid("tx");
      r.textBox(sid, tx, marginX + 0.45, py, halfW - 0.65, issueLh);
      r.setText(tx, issue);
      r.styleText(tx, { fontSize: 11, color: T.textBlack });
      r.valignText(tx, "MIDDLE");
    });
    const rightX = marginX + halfW + 0.4;
    r.addShadow(sid, rightX, curY, halfW, evidenceH);
    const abg = r.uid("abg");
    r.roundRect(sid, abg, rightX, curY, halfW, evidenceH);
    r.fillShape(abg, T.white);
    const ah = r.uid("ah");
    r.rect(sid, ah, rightX, curY, halfW, 0.38);
    r.fillShape(ah, "197A4B");
    const aht = r.uid("aht");
    r.textBox(sid, aht, rightX + 0.15, curY, halfW - 0.3, 0.38);
    r.setText(aht, "改善アクション");
    r.styleText(aht, { fontSize: 12, color: T.textWhite, bold: true });
    const actTop = curY + 0.46;
    const actLh = Math.min(0.55, (evidenceH - 0.55) / sd.actions.length);
    sd.actions.forEach((act, i) => {
      const py = actTop + i * actLh;
      const nb = r.uid("nb");
      r.rect(sid, nb, rightX + 0.18, py + (actLh - 0.26) / 2, 0.26, 0.26);
      r.fillShape(nb, T.orange);
      const nbt = r.uid("nbt");
      r.textBox(sid, nbt, rightX + 0.18, py + (actLh - 0.26) / 2, 0.26, 0.26);
      r.setText(nbt, String(i + 1));
      r.styleText(nbt, { fontSize: 10, color: T.textWhite, bold: true });
      r.alignText(nbt, "CENTER");
      r.valignText(nbt, "MIDDLE");
      const tx = r.uid("tx");
      r.textBox(sid, tx, rightX + 0.55, py, halfW - 0.75, actLh);
      r.setText(tx, act);
      r.styleText(tx, { fontSize: 11, color: T.textBlack });
      r.valignText(tx, "MIDDLE");
    });
  }
  curY += evidenceH + impactGap;

  const impBg = r.uid("imp");
  r.roundRect(sid, impBg, marginX, curY, CA.w, impactH);
  r.fillShape(impBg, "FE3939");
  const impIcon = r.uid("impi");
  r.textBox(sid, impIcon, marginX + 0.3, curY, 0.5, impactH);
  r.setText(impIcon, "▲");
  r.styleText(impIcon, { fontSize: 18, color: T.textWhite, bold: true });
  r.valignText(impIcon, "MIDDLE");
  const impTxt = r.uid("impt");
  r.textBox(sid, impTxt, marginX + 0.75, curY, CA.w - 1.05, impactH);
  r.setText(impTxt, sd.impact || sd.expected_effect || sd.comment || "");
  r.styleText(impTxt, { fontSize: 16, color: T.textWhite, bold: true });
  r.valignText(impTxt, "MIDDLE");
  curY += impactH + commentGap;

  if (hasComment) {
    const remainH = CA.bottom - curY;
    if (remainH > 0.2) r.addMessage(sid, sd.comment, marginX + 0.2, curY, CA.w - 0.4, Math.min(commentH, remainH), { fontSize: msgFontSize(sd.comment) });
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

module.exports = {
  cover, agenda, section, monthlyProgress,
  yoyBarChart, lineChart, kpiSlide, dailyBarChart,
  newRepeatCards, productTable, rppSummary, dataTableSlide,
  crmCards, strategyList, strategyDetail, schedule, progressStatus,
  proposalOverview, proposalHighlight, proposalDetailWac,
};
