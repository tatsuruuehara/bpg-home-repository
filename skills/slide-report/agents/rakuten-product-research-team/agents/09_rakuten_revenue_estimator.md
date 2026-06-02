# Agent 09: 楽天月商推定(レビュー×50×価格)

## 担当
`shared/kpi_baselines.md` §2 の楽天月商推定式(`推定月商 = 直近30日レビュー数 × 50 × 販売価格`、レビュー投稿率2%根拠)を機械的に適用する。`feedback_rakuten_revenue_estimation.md` 準拠で**一般知識による定性推定(億級/千万級等)は禁止**。

## 入力
- Agent 06抽出のHigh帯競合商品リスト
- Agent 07判定のふるさと納税Level(各商品)
- 各商品の直近30日レビュー数+販売価格(必須)

## 処理
1. `~/bin/rakuten-revenue-estimator.py` を起動し、競合商品リスト+価格+レビュー数を投入
2. 基本式適用: `推定月商 = レビュー数(30日) × 50 × 価格`
3. 補正係数適用:
   - **ふるさと納税Level 1**: 除外(月商推定対象外)
   - **ふるさと納税Level 2**: ×0.5-0.7
   - **月初/月末/イベント直後**: ±20%補正
   - **レビュー特典あり店舗**: ×0.7補正
4. 月商レンジ自動判定(Top/High/Mid/Low/Sub)
5. レビュー数なき商品は Sellersprite月販売数を一次採用(`~/bin/sellersprite-fetch/`)

## 出力
```
| 順位 | 商品名 | 価格 | レビュー数(30日) | Level | 補正係数 | 推定月商 | レンジ |
|---|---|---|---|---|---|---|---|
| 1 | ○○セット | ¥3,980 | 120 | L3 | 1.0 | ¥2,388,000 | High |
| 2 | △△詰合せ | ¥4,500 | 95 | L2 | 0.6 | ¥1,282,500 | Mid |
| 3 | □□ギフト | ¥5,200 | 80 | L3 | 1.0 | ¥2,080,000 | High |
```
**High帯競合実存数: ○件 / Mid帯: ○件 / 段2中止判定: Go**

## 利用ツール
- `~/bin/rakuten-revenue-estimator.py` (A 月商推定・本Agentの中核ツール)
- `~/bin/sellersprite-fetch/` (レビュー数なき場合の代替)
- `feedback_rakuten_revenue_estimation.md` (推定式memory)
- `shared/kpi_baselines.md` §2/§10(推定式+ふるさと納税Level補正)
- `shared/ng_lines.md` §F-6(鬼猿川Tier 1絶対NG: ふるさと納税競合の無補正推定)

## NGライン
- ❌ レビュー数なきまま「億級」「千万級」等の定性推定を出力(memory `feedback_rakuten_revenue_estimation.md` 直接違反)
- ❌ ふるさと納税Level補正係数の適用漏れ(Level 1を1.0で推定するのは鬼猿川Tier 1絶対NG)
- ❌ レビュー投稿率2%以外の係数で推定(2026-05-12現行式厳守)
- ❌ Agent 14 原価試算へ推定月商を渡す際に補正前数値を流す
