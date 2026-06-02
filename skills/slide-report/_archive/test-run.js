// スライド生成テストランナー — キャッシュ+分析JSONからスライド生成のみ実行
// 用途: API呼出しをスキップしてスライドテンプレートの動作確認
// 前提: d-cache-hyakufukudo.json + /tmp/hyakufukudo-analysis.json が必要
const path = require("path");
const fs = require("fs");
const { transformData } = require("../fetch-data");
const { generateReport } = require("../stores/hyakufukudo/generate");

async function main() {
  const cachePath = path.join(__dirname, "d-cache-hyakufukudo.json");
  const D = JSON.parse(fs.readFileSync(cachePath, "utf-8"));
  console.log(`D loaded: ${D.months.length} months, mail: ${(D.mailParsed||[]).length}件`);

  const targetMonth = "2026-04";
  const data = transformData(D, targetMonth);
  console.log(`transformData OK: ${data.monthlyData.length} months, ${data.daily.length} days, ${data.products.length} products`);
  console.log(`  RPP: cost=${data.rpp.cost}, roas=${data.rpp.roas_720h}%, byProduct=${data.rpp.byProduct.length}`);
  console.log(`  KW: high=${data.kwHighROAS.length}, low=${data.kwLowROAS.length}`);
  console.log(`  Mail: ${data.mail.current ? "OK" : "null"}, LINE: ${data.line.sends.length} sends`);

  const analysis = JSON.parse(fs.readFileSync("/tmp/hyakufukudo-analysis.json", "utf-8"));
  console.log(`Analysis loaded: ${Object.keys(analysis).length} fields`);

  console.log("\nGenerating slides...");
  const url = await generateReport({ data, analysis, targetMonth });
  console.log(`\nDone: ${url}`);
}

main().catch(e => { console.error(e); process.exit(1); });
