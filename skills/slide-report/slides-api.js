const https = require("https");
const path = require("path");
const fs = require("fs");
const { execSync } = require("child_process");
const { GoogleAuth } = require("google-auth-library");

const EMU = 914400;

const T = {
  brand: "1F2D4A", brandLight: "2A3D5C", blue: "3460FB", orange: "F28C47",
  label: "626264", positive: "3460FB", negative: "FE3939", success: "197A4B",
  textBlack: "1A1A1A", textWhite: "FFFFFF", white: "FFFFFF", offWhite: "F5F6FA",
  divider: "E0E0E0", bgStandard: "F8F8FB", tableLabelBg: "1F2D4A",
};

const W = 13.333;
const F = "Noto Sans JP";
const CA = { top: 0.75, bottom: 7.05, left: 0.3 };
CA.h = CA.bottom - CA.top;
CA.w = W - CA.left * 2;

function hexToRgb(hex) {
  return {
    red: parseInt(hex.slice(0, 2), 16) / 255,
    green: parseInt(hex.slice(2, 4), 16) / 255,
    blue: parseInt(hex.slice(4, 6), 16) / 255,
  };
}
function rgb(hex) { return { opaqueColor: { rgbColor: hexToRgb(hex) } }; }
function solidFill(hex) { return { solidFill: { color: { rgbColor: hexToRgb(hex) } } }; }

const yen = (v) => `${Number(v).toLocaleString()}円`;
const pctFmt = (v) => `${Number(v).toFixed(1)}%`;
const numFmt = (v) => Number(v).toLocaleString();
const pctChange = (v) => { const n = Number(v); return (n >= 0 ? "+" : "") + n.toFixed(1) + "%"; };

function msgFontSize(text, min = 16, max = 24) {
  if (!text) return max;
  const lines = text.split("\n");
  const maxLineLen = Math.max(...lines.map(l => l.length));
  if (lines.length >= 4) return min;
  if (lines.length >= 3) return Math.round(min + (max - min) * 0.15);
  if (lines.length === 2) {
    if (maxLineLen > 50) return min;
    if (maxLineLen > 35) return Math.round(min + (max - min) * 0.25);
    return Math.round(min + (max - min) * 0.5);
  }
  const len = text.length;
  if (len < 30) return max;
  if (len < 50) return Math.round(max - (max - min) * 0.2);
  if (len < 80) return Math.round(max - (max - min) * 0.5);
  if (len < 110) return Math.round(max - (max - min) * 0.75);
  return min;
}

function cy(blockH) { return CA.top + Math.max(0, CA.h - blockH) / 2; }
function cx(blockW) { return (W - blockW) / 2; }

function httpsRequest(url, options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(JSON.parse(data));
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 1200)}`));
        }
      });
    });
    req.on("error", reject);
    if (body) req.write(typeof body === "string" ? body : JSON.stringify(body));
    req.end();
  });
}

const SA_EMAIL = process.env.SA_EMAIL || "github-actions@rakuten-dashboard-bp.iam.gserviceaccount.com";
const SHARE_DOMAIN = "brandport.jp";
const TOKEN_PATH = path.join(require("os").homedir(), ".config", "report-automation", "oauth_token.json");

class SlideRenderer {
  constructor() {
    this.reqs = [];
    this._id = 0;
    this._slideIdx = 0;
    this.pn = 0;
    this.SX = 1;
    this.SY = 1;
    this.presId = null;
    this.token = null;
    this.url = null;
  }

  async init(config, targetMonth) {
    const [, y, m] = targetMonth.match(/(\d{4})-(\d{2})/) || [];
    const title = `${config.clientName} ${y}年${parseInt(m)}月度 月次レポート`;

    // Get OAuth token for file creation (SA has 0 Drive quota)
    let userToken;
    const credsJson = process.env.OAUTH_TOKEN || (fs.existsSync(TOKEN_PATH) ? fs.readFileSync(TOKEN_PATH, "utf-8") : null);
    if (credsJson) {
      const creds = JSON.parse(credsJson);
      const tokenBody = new (require("url").URLSearchParams)({
        refresh_token: creds.refresh_token, client_id: creds.client_id,
        client_secret: creds.client_secret, grant_type: "refresh_token",
      }).toString();
      const tokens = await httpsRequest("https://oauth2.googleapis.com/token", {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      }, tokenBody);
      userToken = tokens.access_token;
    } else {
      userToken = await this._getAccessToken();
    }

    // Create presentation
    const presData = await httpsRequest("https://slides.googleapis.com/v1/presentations", {
      method: "POST",
      headers: { Authorization: `Bearer ${userToken}`, "Content-Type": "application/json" },
    }, JSON.stringify({
      title,
      pageSize: {
        width: { magnitude: Math.round(W * EMU), unit: "EMU" },
        height: { magnitude: Math.round(7.5 * EMU), unit: "EMU" },
      },
    }));
    this.presId = presData.presentationId;

    // Share with SA and domain
    const shareUrl = `https://www.googleapis.com/drive/v3/files/${this.presId}/permissions`;
    const shareHeaders = { Authorization: `Bearer ${userToken}`, "Content-Type": "application/json" };
    await httpsRequest(shareUrl, { method: "POST", headers: shareHeaders },
      JSON.stringify({ role: "writer", type: "user", emailAddress: SA_EMAIL }));
    await httpsRequest(shareUrl, { method: "POST", headers: shareHeaders },
      JSON.stringify({ role: "writer", type: "domain", domain: SHARE_DOMAIN }));

    // Get SA token for editing
    this.token = await this._getAccessToken();

    // Read actual page size for scaling
    const pres = await this._slidesApi(`presentations/${this.presId}`, "GET");
    const defaultSlideId = pres.slides[0].objectId;
    const actualW = pres.pageSize.width.magnitude / EMU;
    const actualH = pres.pageSize.height.magnitude / EMU;
    this.SX = actualW / W;
    this.SY = actualH / 7.5;

    // Delete default slide
    this.reqs.push({ deleteObject: { objectId: defaultSlideId } });

    this.url = `https://docs.google.com/presentation/d/${this.presId}/edit`;
    console.log(`Presentation: ${this.presId} (${actualW.toFixed(3)}" x ${actualH.toFixed(3)}", scale ${this.SX.toFixed(3)})`);
    return this;
  }

  async initExisting(presId) {
    this.presId = presId;
    this.token = await this._getAccessToken();
    const pres = await this._slidesApi(`presentations/${this.presId}`, "GET");
    const actualW = pres.pageSize.width.magnitude / EMU;
    const actualH = pres.pageSize.height.magnitude / EMU;
    this.SX = actualW / W;
    this.SY = actualH / 7.5;
    if (pres.layouts && pres.layouts.length > 0) {
      const blank = pres.layouts.find(l =>
        l.layoutProperties && l.layoutProperties.name &&
        (l.layoutProperties.name === "BLANK" || l.layoutProperties.name.toLowerCase().includes("blank") || l.layoutProperties.name === "空白")
      );
      this._blankLayoutId = blank ? blank.objectId : pres.layouts[0].objectId;
    }
    // Delete all existing slides
    pres.slides.forEach(s => this.reqs.push({ deleteObject: { objectId: s.objectId } }));
    this.url = `https://docs.google.com/presentation/d/${this.presId}/edit`;
    console.log(`Existing: ${presId} (${actualW.toFixed(3)}" x ${actualH.toFixed(3)}", scale ${this.SX.toFixed(3)}, blankLayout=${this._blankLayoutId || "predefined"})`);
    return this;
  }

  async execute() {
    const CHUNK = 1500;
    const total = Math.ceil(this.reqs.length / CHUNK);
    for (let i = 0; i < this.reqs.length; i += CHUNK) {
      const chunk = this.reqs.slice(i, i + CHUNK);
      const num = Math.floor(i / CHUNK) + 1;
      console.log(`  batch ${num}/${total} (${chunk.length} reqs)`);
      await this._slidesApi(`presentations/${this.presId}:batchUpdate`, "POST", { requests: chunk });
    }
    console.log(`  → ${this._slideIdx} slides, ${this.reqs.length} reqs`);
    return this.url;
  }

  // ── ID & slide management ──

  uid(prefix) { return `${prefix}_${++this._id}`; }

  newSlide(idPrefix) {
    const id = `slide_${idPrefix}_${++this._slideIdx}`;
    const layoutRef = this._blankLayoutId
      ? { layoutId: this._blankLayoutId }
      : { predefinedLayout: "BLANK" };
    this.reqs.push({ createSlide: { objectId: id, insertionIndex: this._slideIdx - 1, slideLayoutReference: layoutRef } });
    return id;
  }

  // ── Coordinate helpers ──

  ex(inches) { return Math.round(inches * this.SX * EMU); }
  ey(inches) { return Math.round(inches * this.SY * EMU); }

  // ── Shape primitives ──

  textBox(pid, id, x, y, w, h) {
    this.reqs.push({
      createShape: {
        objectId: id, shapeType: "TEXT_BOX",
        elementProperties: {
          pageObjectId: pid,
          size: { width: { magnitude: this.ex(w), unit: "EMU" }, height: { magnitude: this.ey(h), unit: "EMU" } },
          transform: { scaleX: 1, scaleY: 1, translateX: this.ex(x), translateY: this.ey(y), unit: "EMU" },
        },
      },
    });
  }

  rect(pid, id, x, y, w, h) {
    this.reqs.push({
      createShape: {
        objectId: id, shapeType: "RECTANGLE",
        elementProperties: {
          pageObjectId: pid,
          size: { width: { magnitude: this.ex(w), unit: "EMU" }, height: { magnitude: this.ey(h), unit: "EMU" } },
          transform: { scaleX: 1, scaleY: 1, translateX: this.ex(x), translateY: this.ey(y), unit: "EMU" },
        },
      },
    });
  }

  roundRect(pid, id, x, y, w, h) {
    this.reqs.push({
      createShape: {
        objectId: id, shapeType: "ROUND_RECTANGLE",
        elementProperties: {
          pageObjectId: pid,
          size: { width: { magnitude: this.ex(w), unit: "EMU" }, height: { magnitude: this.ey(h), unit: "EMU" } },
          transform: { scaleX: 1, scaleY: 1, translateX: this.ex(x), translateY: this.ey(y), unit: "EMU" },
        },
      },
    });
  }

  ellipse(pid, id, x, y, w, h) {
    this.reqs.push({
      createShape: {
        objectId: id, shapeType: "ELLIPSE",
        elementProperties: {
          pageObjectId: pid,
          size: { width: { magnitude: this.ex(w), unit: "EMU" }, height: { magnitude: this.ey(h), unit: "EMU" } },
          transform: { scaleX: 1, scaleY: 1, translateX: this.ex(x), translateY: this.ey(y), unit: "EMU" },
        },
      },
    });
  }

  pie(pid, id, x, y, w, h) {
    this.reqs.push({
      createShape: {
        objectId: id, shapeType: "PIE",
        elementProperties: {
          pageObjectId: pid,
          size: { width: { magnitude: this.ex(w), unit: "EMU" }, height: { magnitude: this.ey(h), unit: "EMU" } },
          transform: { scaleX: 1, scaleY: 1, translateX: this.ex(x), translateY: this.ey(y), unit: "EMU" },
        },
      },
    });
  }

  line(pid, id, x1, y1, x2, y2, color, weight) {
    const goingUp = y2 < y1;
    this.reqs.push({
      createLine: {
        objectId: id, lineCategory: "STRAIGHT",
        elementProperties: {
          pageObjectId: pid,
          size: {
            width: { magnitude: Math.max(Math.abs(this.ex(x2 - x1)), 1), unit: "EMU" },
            height: { magnitude: Math.max(Math.abs(this.ey(y2 - y1)), 1), unit: "EMU" },
          },
          transform: { scaleX: 1, scaleY: goingUp ? -1 : 1, translateX: this.ex(x1), translateY: this.ey(y1), unit: "EMU" },
        },
      },
    });
    this.reqs.push({
      updateLineProperties: {
        objectId: id,
        lineProperties: {
          lineFill: { solidFill: { color: { rgbColor: hexToRgb(color || T.brand) } } },
          weight: { magnitude: weight || 2.5, unit: "PT" },
        },
        fields: "lineFill,weight",
      },
    });
  }

  addImage(pid, id, url, x, y, w, h) {
    this.reqs.push({
      createImage: {
        objectId: id, url,
        elementProperties: {
          pageObjectId: pid,
          size: { width: { magnitude: this.ex(w), unit: "EMU" }, height: { magnitude: this.ey(h), unit: "EMU" } },
          transform: { scaleX: 1, scaleY: 1, translateX: this.ex(x), translateY: this.ey(y), unit: "EMU" },
        },
      },
    });
  }

  addSheetsChart(pid, id, spreadsheetId, chartId, x, y, w, h) {
    this.reqs.push({
      createSheetsChart: {
        objectId: id, spreadsheetId, chartId,
        linkingMode: "NOT_LINKED_IMAGE",
        elementProperties: {
          pageObjectId: pid,
          size: { width: { magnitude: this.ex(w), unit: "EMU" }, height: { magnitude: this.ey(h), unit: "EMU" } },
          transform: { scaleX: 1, scaleY: 1, translateX: this.ex(x), translateY: this.ey(y), unit: "EMU" },
        },
      },
    });
  }

  addShadow(pid, x, y, w, h) {
    const maxBot = CA.bottom;
    const sy = y + 0.04;
    const sh = Math.min(h + 0.02, Math.max(0.01, maxBot - sy));
    if (sy < maxBot) {
      const s1 = this.uid("shd");
      this.roundRect(pid, s1, x + 0.04, sy, w, sh);
      this.reqs.push({
        updateShapeProperties: {
          objectId: s1,
          shapeProperties: {
            shapeBackgroundFill: { solidFill: { color: { rgbColor: { red: 0.75, green: 0.75, blue: 0.75 } }, alpha: 0.35 } },
            outline: { propertyState: "NOT_RENDERED" },
          },
          fields: "shapeBackgroundFill,outline",
        },
      });
    }
  }

  applyShadow(pid, shapeId, x, y, w, h) {
    this.addShadow(pid, x, y, w, h);
  }

  // ── Text & style ──

  setText(id, text) {
    this.reqs.push({ insertText: { objectId: id, text: String(text) || " ", insertionIndex: 0 } });
  }

  styleText(id, opts, range) {
    const style = {};
    const fields = [];
    if (opts.fontSize) { style.fontSize = { magnitude: Math.round(opts.fontSize * this.SY * 10) / 10, unit: "PT" }; fields.push("fontSize"); }
    if (opts.fontFamily || true) { style.fontFamily = opts.fontFamily || F; fields.push("fontFamily"); }
    if (opts.color) { style.foregroundColor = rgb(opts.color); fields.push("foregroundColor"); }
    if (opts.bold !== undefined) { style.bold = opts.bold; fields.push("bold"); }
    this.reqs.push({
      updateTextStyle: {
        objectId: id, style, fields: fields.join(","),
        textRange: range || { type: "ALL" },
      },
    });
  }

  alignText(id, alignment) {
    this.reqs.push({
      updateParagraphStyle: {
        objectId: id, style: { alignment }, fields: "alignment",
        textRange: { type: "ALL" },
      },
    });
  }

  valignText(id, alignment) {
    this.reqs.push({
      updateShapeProperties: {
        objectId: id,
        shapeProperties: { contentAlignment: alignment },
        fields: "contentAlignment",
      },
    });
  }

  fillShape(id, hex) {
    this.reqs.push({
      updateShapeProperties: {
        objectId: id,
        shapeProperties: {
          shapeBackgroundFill: solidFill(hex),
          outline: { propertyState: "NOT_RENDERED" },
        },
        fields: "shapeBackgroundFill,outline",
      },
    });
  }

  setBg(slideId, hex) {
    this.reqs.push({
      updatePageProperties: {
        objectId: slideId,
        pageProperties: { pageBackgroundFill: solidFill(hex || T.bgStandard) },
        fields: "pageBackgroundFill",
      },
    });
  }

  // ── Layout helpers ──

  gradientBar(pid, y) {
    const stops = ["141E35", "1F2D4A", "2A3D5C", "253D6A", "2850A0", "2B56C0"];
    const segs = 20;
    const sw = W / segs;
    for (let i = 0; i < segs; i++) {
      const t = i / (segs - 1);
      const ci = Math.min(Math.floor(t * (stops.length - 1)), stops.length - 2);
      const lt = t * (stops.length - 1) - ci;
      const c1 = stops[ci], c2 = stops[ci + 1];
      const r = Math.round(parseInt(c1.slice(0, 2), 16) * (1 - lt) + parseInt(c2.slice(0, 2), 16) * lt);
      const g = Math.round(parseInt(c1.slice(2, 4), 16) * (1 - lt) + parseInt(c2.slice(2, 4), 16) * lt);
      const b = Math.round(parseInt(c1.slice(4, 6), 16) * (1 - lt) + parseInt(c2.slice(4, 6), 16) * lt);
      const hex = [r, g, b].map(v => v.toString(16).padStart(2, "0")).join("");
      const id = this.uid("grad");
      this.rect(pid, id, i * sw, y, sw + 0.01, 0.015);
      this.fillShape(id, hex);
    }
  }

  headerLine(pid) { this.gradientBar(pid, 0.58); }

  addFooter(pid, pn) {
    this.gradientBar(pid, 7.15);
    const ftId = this.uid("ft");
    this.textBox(pid, ftId, 0, 7.2, W - 0.5, 0.25);
    this.setText(ftId, "©2026 CARDS.inc All rights reserved.");
    this.styleText(ftId, { fontSize: 9, color: T.label, bold: true });
    this.alignText(ftId, "CENTER");
    if (pn) {
      const pnId = this.uid("pn");
      this.textBox(pid, pnId, W - 0.6, 7.2, 0.4, 0.25);
      this.setText(pnId, String(pn));
      this.styleText(pnId, { fontSize: 9, color: T.label, bold: true });
      this.alignText(pnId, "END");
    }
  }

  addHeader(pid, title) {
    if (this._logoUrl) {
      const logoId = this.uid("logo");
      this.addImage(pid, logoId, this._logoUrl, W - 2.2, 0.08, 1.8, 0.42);
    }
    const hId = this.uid("hdr");
    this.textBox(pid, hId, 0.3, 0.08, 9.0, 0.48);
    this.setText(hId, title);
    this.styleText(hId, { fontSize: 18, color: T.brand, bold: true });
    this.headerLine(pid);
  }

  contentSlide(sid, title) {
    this.setBg(sid);
    if (this._bgContentUrl) {
      const bgId = this.uid("bgimg");
      this.addImage(sid, bgId, this._bgContentUrl, 0, 0, W, 7.5);
    }
    this.addHeader(sid, title);
    this.addFooter(sid, this.pn);
  }

  // ── Complex helpers ──

  addTable(pid, tblId, x, y, w, totalRows, totalCols, header, dataRows, opts = {}) {
    const rh = opts.rh || 0.38;
    const tableH = totalRows * rh;
    this.reqs.push({
      createTable: {
        objectId: tblId, rows: totalRows, columns: totalCols,
        elementProperties: {
          pageObjectId: pid,
          size: { width: { magnitude: this.ex(w), unit: "EMU" }, height: { magnitude: this.ey(tableH), unit: "EMU" } },
          transform: { scaleX: 1, scaleY: 1, translateX: this.ex(x), translateY: this.ey(y), unit: "EMU" },
        },
      },
    });

    const hFs = opts.headerFontSize || 10;
    const dFs = opts.dataFontSize || 9;
    const tightStyle = { spaceAbove: { magnitude: 0, unit: "PT" }, spaceBelow: { magnitude: 0, unit: "PT" }, lineSpacing: 100 };
    const tightFields = "spaceAbove,spaceBelow,lineSpacing";

    header.forEach((h, ci) => {
      this.reqs.push({ insertText: { objectId: tblId, text: String(h) || " ", cellLocation: { rowIndex: 0, columnIndex: ci }, insertionIndex: 0 } });
      this.reqs.push({
        updateTableCellProperties: {
          objectId: tblId,
          tableRange: { location: { rowIndex: 0, columnIndex: ci }, rowSpan: 1, columnSpan: 1 },
          tableCellProperties: {
            tableCellBackgroundFill: solidFill(T.tableLabelBg),
            contentAlignment: "MIDDLE",
          },
          fields: "tableCellBackgroundFill,contentAlignment",
        },
      });
      this.reqs.push({
        updateTextStyle: {
          objectId: tblId,
          cellLocation: { rowIndex: 0, columnIndex: ci },
          style: { fontSize: { magnitude: Math.round(hFs * this.SY * 10) / 10, unit: "PT" }, fontFamily: F, foregroundColor: rgb(T.textWhite), bold: true },
          textRange: { type: "ALL" },
          fields: "fontSize,fontFamily,foregroundColor,bold",
        },
      });
      this.reqs.push({
        updateParagraphStyle: {
          objectId: tblId, cellLocation: { rowIndex: 0, columnIndex: ci },
          style: tightStyle, textRange: { type: "ALL" }, fields: tightFields,
        },
      });
    });

    dataRows.forEach((row, ri) => {
      const rowIdx = ri + 1;
      const dark = ri % 2 === 0;
      row.forEach((cell, ci) => {
        this.reqs.push({ insertText: { objectId: tblId, text: String(cell) || " ", cellLocation: { rowIndex: rowIdx, columnIndex: ci }, insertionIndex: 0 } });
        this.reqs.push({
          updateTableCellProperties: {
            objectId: tblId,
            tableRange: { location: { rowIndex: rowIdx, columnIndex: ci }, rowSpan: 1, columnSpan: 1 },
            tableCellProperties: {
              tableCellBackgroundFill: solidFill(dark ? T.offWhite : T.white),
              contentAlignment: "MIDDLE",
            },
            fields: "tableCellBackgroundFill,contentAlignment",
          },
        });
        this.reqs.push({
          updateTextStyle: {
            objectId: tblId,
            cellLocation: { rowIndex: rowIdx, columnIndex: ci },
            style: { fontSize: { magnitude: Math.round(dFs * this.SY * 10) / 10, unit: "PT" }, fontFamily: F, foregroundColor: rgb(T.textBlack), bold: true },
            textRange: { type: "ALL" },
            fields: "fontSize,fontFamily,foregroundColor,bold",
          },
        });
        this.reqs.push({
          updateParagraphStyle: {
            objectId: tblId, cellLocation: { rowIndex: rowIdx, columnIndex: ci },
            style: tightStyle, textRange: { type: "ALL" }, fields: tightFields,
          },
        });
      });
    });
    return tableH;
  }

  addTextTable(pid, x, y, w, totalCols, header, dataRows, opts = {}) {
    const rh = opts.rh || 0.38;
    const hFs = opts.headerFontSize || 10;
    const dFs = opts.dataFontSize || 9;
    const totalRows = dataRows.length + 1;
    const colWidths = opts.colWidths || Array(totalCols).fill(w / totalCols);

    const noAutofit = (id) => {
      this.reqs.push({
        updateShapeProperties: {
          objectId: id,
          shapeProperties: { autofit: { autofitType: "NONE" } },
          fields: "autofit.autofitType",
        },
      });
    };

    let curX = x;
    for (let ci = 0; ci < totalCols; ci++) {
      const cw = colWidths[ci];
      const hBg = this.uid("hbg");
      this.rect(pid, hBg, curX, y, cw, rh);
      this.fillShape(hBg, T.tableLabelBg);
      const hTxt = this.uid("htxt");
      this.textBox(pid, hTxt, curX, y, cw, rh);
      noAutofit(hTxt);
      this.setText(hTxt, String(header[ci] || " "));
      this.styleText(hTxt, { fontSize: hFs, color: T.textWhite, bold: true });
      this.alignText(hTxt, "CENTER");
      this.valignText(hTxt, "MIDDLE");
      curX += cw;
    }

    dataRows.forEach((row, ri) => {
      const ry = y + (ri + 1) * rh;
      const dark = ri % 2 === 0;
      const bgColor = dark ? T.offWhite : T.white;
      curX = x;
      for (let ci = 0; ci < totalCols; ci++) {
        const cw = colWidths[ci];
        const dBg = this.uid("dbg");
        this.rect(pid, dBg, curX, ry, cw, rh);
        this.fillShape(dBg, bgColor);
        const dTxt = this.uid("dtxt");
        this.textBox(pid, dTxt, curX, ry, cw, rh);
        noAutofit(dTxt);
        this.setText(dTxt, String(row[ci] || " "));
        this.styleText(dTxt, { fontSize: dFs, color: T.textBlack, bold: true });
        this.alignText(dTxt, "CENTER");
        this.valignText(dTxt, "MIDDLE");
        curX += cw;
      }
    });
    return totalRows * rh;
  }

  addKpiCards(pid, cards, startY, opts = {}) {
    const gap = 0.15;
    const cw = opts.cw || CA.w;
    const marginX = opts.marginX || cx(cw);
    const cardW = (cw - gap * (cards.length - 1)) / cards.length;
    const cardH = opts.cardH || 2.4;

    cards.forEach((c, i) => {
      const cardX = marginX + i * (cardW + gap);
      this.addShadow(pid, cardX, startY, cardW, cardH);
      const bgId = this.uid("card");
      this.roundRect(pid, bgId, cardX, startY, cardW, cardH);
      this.fillShape(bgId, T.white);

      const lbId = this.uid("lbl");
      this.textBox(pid, lbId, cardX + 0.2, startY + 0.1, cardW - 0.4, 0.35);
      this.setText(lbId, c.label);
      this.styleText(lbId, { fontSize: opts.labelFs || 11, color: T.label, bold: true });

      const valSize = opts.valueFs || (cards.length >= 6 ? 22 : cards.length >= 4 ? 24 : 28);
      const valId = this.uid("val");
      this.textBox(pid, valId, cardX + 0.15, startY + (opts.valY || 0.5), cardW - 0.3, 0.85);
      this.setText(valId, c.value);
      this.styleText(valId, { fontSize: valSize, color: T.brand, bold: true });

      if (c.change !== undefined) {
        const changeStr = typeof c.change === "string" ? c.change : pctChange(c.change);
        const changeNum = parseFloat(changeStr);
        const color = isNaN(changeNum) ? T.label : changeNum >= 0 ? T.positive : T.negative;
        const chId = this.uid("chg");
        this.textBox(pid, chId, cardX + 0.15, startY + 1.45, cardW - 0.3, 0.3);
        this.setText(chId, `MOM ${changeStr}`);
        this.styleText(chId, { fontSize: 11, color, bold: true });
      }
      if (c.sub) {
        const subId = this.uid("sub");
        this.textBox(pid, subId, cardX + 0.15, startY + 1.8, cardW - 0.3, 0.35);
        this.setText(subId, c.sub);
        this.styleText(subId, { fontSize: 12, color: c.subColor || T.label, bold: true });
      }
    });
  }

  addMessage(pid, text, x, y, w, h, opts = {}) {
    if (!text) return;
    const id = this.uid("msg");
    this.textBox(pid, id, x, y, w, h);
    this.setText(id, text);
    this.styleText(id, { fontSize: opts.fontSize || msgFontSize(text), color: opts.color || T.brand, bold: true });
    this.alignText(id, opts.align || "CENTER");
  }

  addBulletMessage(pid, text, x, y, w, h, opts = {}) {
    if (!text) return;
    const lines = text.split(/[。\n]/).map(l => l.trim()).filter(l => l.length > 0);
    const fs = opts.fontSize || Math.min(24, Math.max(18, Math.round(48 / Math.max(lines.length, 1))));
    const lineH = h / Math.max(lines.length, 1);
    lines.forEach((line, i) => {
      const dotId = this.uid("dot");
      const dotSize = 0.12;
      const dotY = y + i * lineH + (lineH - dotSize) / 2;
      this.ellipse(pid, dotId, x + 0.3, dotY, dotSize, dotSize);
      this.fillShape(dotId, opts.color || T.brand);
      const tId = this.uid("bl");
      this.textBox(pid, tId, x + 0.55, y + i * lineH, w - 0.85, lineH);
      this.setText(tId, line);
      this.styleText(tId, { fontSize: fs, color: opts.color || T.brand, bold: true });
      this.alignText(tId, "START");
      this.valignText(tId, "MIDDLE");
    });
  }

  // ── Private ──

  async _getAccessToken() {
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GITHUB_ACTIONS) {
      const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/presentations", "https://www.googleapis.com/auth/drive"] });
      const client = await auth.getClient();
      const res = await client.getAccessToken();
      return res.token;
    }
    const list = execSync("gcloud auth list --format=json", { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] });
    const accounts = JSON.parse(list);
    const active = accounts.find(a => a.status === "ACTIVE");
    const accountFlag = active ? ` --account=${active.account}` : "";
    try {
      return execSync(
        `gcloud auth print-access-token --impersonate-service-account=${SA_EMAIL}${accountFlag} --scopes="https://www.googleapis.com/auth/drive,https://www.googleapis.com/auth/presentations"`,
        { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] }
      ).trim();
    } catch {
      return this._getOAuthToken();
    }
  }

  async _getOAuthToken() {
    const credsJson = process.env.OAUTH_TOKEN
      || (fs.existsSync(TOKEN_PATH) ? fs.readFileSync(TOKEN_PATH, "utf-8") : null)
      || (fs.existsSync(TOKEN_PATH.replace("oauth_token", "brandport_token")) ? fs.readFileSync(TOKEN_PATH.replace("oauth_token", "brandport_token"), "utf-8") : null);
    if (!credsJson) throw new Error("No OAuth token found");
    const creds = JSON.parse(credsJson);
    const tokenBody = new (require("url").URLSearchParams)({
      refresh_token: creds.refresh_token, client_id: creds.client_id,
      client_secret: creds.client_secret, grant_type: "refresh_token",
    }).toString();
    const tokens = await httpsRequest("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    }, tokenBody);
    return tokens.access_token;
  }

  async _slidesApi(p, method, body) {
    return httpsRequest(`https://slides.googleapis.com/v1/${p}`, {
      method,
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
    }, body);
  }
}

module.exports = { SlideRenderer, T, W, F, CA, cy, cx, yen, pctFmt, numFmt, pctChange, msgFontSize };
