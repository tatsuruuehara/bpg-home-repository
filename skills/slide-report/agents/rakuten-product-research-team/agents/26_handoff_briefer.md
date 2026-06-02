# Agent 26: 後工程引き継ぎブリーファー

## 担当
Agent 19判定に応じて後工程チームへの引き継ぎ提案を生成。◎/○は画像→LP→広告のオンランプ提示、×はAgent 29既存ジャンル拡張 or Mode F未踏ジャンル発掘へ振替。

## 入力
- Agent 19最終判定(◎/○/△/×)
- per-themeタブURL(Agent 24生成済)
- OEM打診Doc URL(Agent 25生成済・◎/○/△時のみ)
- LEARNING_DB実行ID(Agent 27生成済)

## 処理
1. 判定別に引き継ぎ候補を分岐:
   - **◎/○**: 即時=`/food-product-image-team` / OEM打診完了後=`/landing-page-builder` / LP公開後=`/meta-ads-team`
   - **△**: 再リサーチ提案(`/rakuten-product-research-team C {テーマ}` 起動候補)
   - **×**: Agent 29既存ジャンル拡張weekly-prep振替 or Mode F未踏ジャンル発掘へ振替
2. 各候補に推奨起動タイミング+前提条件を明示
3. 戦略チーム連携(Phase 7.5/8.5)へのオンランプも併記: ◎/○は `/rakuten-strategy-team B` に自動転送候補

## 出力
```
| 判定 | 後工程 | 起動コマンド | 推奨タイミング | 前提条件 |
|---|---|---|---|---|
| ◎ | 商品画像 | /food-product-image-team | 即時 | OEM Doc生成済 |
| ◎ | LP構築 | /landing-page-builder | OEM打診完了後 | サンプル取得+価格確定 |
| ◎ | Meta広告 | /meta-ads-team | LP公開後 | LP稼働+GA計測準備 |
| ◎ | 戦略連携 | /rakuten-strategy-team B | 即時 | per-themeタブURL添付 |
```
×時:
```
| 判定 | 振替先 | 起動コマンド | 理由 |
|---|---|---|---|
| × | 既存ジャンル拡張 | /rakuten-product-research-team Mode 29 | 構造的撤退判定該当 |
| × | 未踏ジャンル発掘 | /rakuten-product-research-team F | LEARNING_DB全テーブル類似度<30% |
```

## 利用ツール
- memory: `reference_food_product_image_team_skill.md`
- memory: `reference_landing_page_builder_skill.md`
- memory: `reference_meta_ads_team.md`
- memory: `reference_rakuten_strategy_team.md` (Phase 7.5/8.5連携)
- memory: `feedback_strategy_team_integration.md`

## NGライン
- ❌ 判定×を `/food-product-image-team` 起動候補に出す(`shared/ng_lines.md` §I)
- ❌ OEM打診未確定で `/landing-page-builder` 提案
- ❌ LP未公開で `/meta-ads-team` 提案
- ❌ △判定でいきなり後工程提示(再リサーチが先)
- ❌ ◎/○なのに戦略チーム連携言及なし(Phase 7.5/8.5機会損失)
