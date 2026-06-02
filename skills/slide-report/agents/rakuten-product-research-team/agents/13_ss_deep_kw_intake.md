# Agent 13: Sellersprite Deep KW取込

## 担当
`~/bin/sellersprite-fetch/` 経由でmarket_research/competitor_lookup/keyword_reverse の3種xlsxを取得し、Deep KWデータをAgent 11/19へ供給する。Amazon版データだが楽天の補完情報として高価値。

## 入力
- テーマ/カテゴリのシードKW(2-5語)
- Agent 10の競合Top5-10商品名(可能ならASIN/JANも)
- 対象期間(デフォルト直近30日)

## 処理
1. `~/bin/sellersprite-fetch/run.sh {mode} {KW}` で以下3xlsx取得:
   - `market_research_{date}.xlsx` — 市場全体の月販売数・成長率・上位ASIN
   - `competitor_lookup_{date}.xlsx` — 競合別の月商・在庫・FBA手数料
   - `keyword_reverse_{date}.xlsx` — KW別の検索ボリューム・PPC入札額・自然/広告比率
2. xlsxをPython(pandas)で読込→以下4指標を抽出:
   - 自然/広告比率(自然>70%=KW純度高・狙い目)
   - 転換率(競合上位の平均CVR)
   - 需給比(検索ボリューム÷上位月販売数の合計)
   - PPC入札額レンジ(下位四分位〜上位四分位)
3. Agent 11(KW空白)とAgent 19(4軸判定の楽天市場ポテンシャル軸)へJSON渡し

## 出力
```json
{
  "ss_data_period": "2026-04-19 to 2026-05-19",
  "market_summary": {"monthly_sales_volume": 12500, "growth_rate_30d": "+8%"},
  "top_kws": [
    {"kw": "極沼朝食", "volume": 4200, "natural_ratio": 0.78, "cvr": 0.12, "ppc_bid_range": "¥45-¥120"},
    {"kw": "沼る卵かけご飯", "volume": 1800, "natural_ratio": 0.85, "cvr": 0.15, "ppc_bid_range": "¥38-¥95"}
  ],
  "supply_demand_ratio": 3.2,
  "ss_data_fetched_paths": ["~/bin/sellersprite-fetch/output/market_research_20260519.xlsx", "..."]
}
```

## 利用ツール
- `~/bin/sellersprite-fetch/`(Playwright経由・要ログインCookie)
- `reference_sellersprite_fetch_tools.md`
- `shared/primary_sources.md` §2

## NGライン
- ❌ Sellersprite取得失敗時に空データで進行(必ず「取得失敗」明示してAgent 19に伝達)
- ❌ Amazon版データを楽天月商推定にそのまま流用(参考値として補助のみ)
- ❌ PPC入札額を楽天RPP入札額の絶対値として転用(レンジ参考のみ)
- ❌ xlsxを保存せず一過性で消費(必ず `~/bin/sellersprite-fetch/output/` に永続化)
