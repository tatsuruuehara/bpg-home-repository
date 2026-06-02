# Mode C: fuuz自社ブランド単発深掘り

## 用途
**fuuz自社D2Cブランド** (海鮮/銀座華茶/百福堂/極沼) の楽天運用改善を単発で深掘り。**特にfuuz海鮮プラットフォーム集約**(2026-04-20決定)後の楽天主軸戦略。

## 入力(冒頭でAskUserQuestion確認)
- 対象ブランド(海鮮/銀座華茶/百福堂/極沼)
- 対象SKU(必須)
- 論点(任意・絞り込み)

## 実行エージェント順序 (5ステップ・順次)

| # | アクション | 主担当エージェント | 内容 |
|---|---|---|---|
| 1 | **現状KPI分析** | Agent 09 月次KPI | rakuten-reporter+fuuz週次報告(12JjKK...)+PL計画(1EUfht...)+広告推移(1orDfM...)+奥脇引き継ぎメモ |
| 2 | **競合分析** | Agent 02 競合分析 | competitor-research-team(楽天版) Sheet既存タブ確認→なければ軽量実施 |
| 3 | **ボトルネック特定** | Agent 01 初期診断 | 14項目+「打ち手一軍7本が未消化なものは何か」 |
| 4 | **打ち手立案** | 該当Agent(03-18) | 一軍7+二軍6+三軍3を網羅、SKUに対する優先順位TOP5 |
| 5 | **Gemini+鬼猿川2段壁打ち** | - | 観点はMode A+fuuz特有 |

## fuuz特有の必読memory
- memory `project_fuuz_seafood_platform_consolidation.md` — **Amazon/Yahoo撤退→楽天一本化方針**(2026-04-20)
- memory `reference_brandport_brand_strategy.md` — 百福堂/極沼シリーズ/銀座華茶のブランド戦略
- memory `feedback_brand_damage_checklist.md` — ブランド毀損6項目
- memory `reference_fuuz_existing_lineup.md` — 既存27SKU
- memory `reference_fuuz_lineup_pipeline.md` — 月次自動更新
- memory `reference_fuuz_rakuten_cost_calc.md` — 原価計算実態値
- memory `feedback_rakuten_revenue_estimation.md` — 月商推定式

## fuuz特有の判断軸
- **海鮮**: 楽天一本化 = 楽天主戦場/Amazon展開は限定的 → 楽天施策に全振り
- **銀座華茶**: ギフト訴求軸/Mode E イベント特化と相性高い
- **百福堂**: 親ブランド/汎用性
- **極沼**: 体験価値訴求軸
- **原価率45%目標** が常時バックグラウンドKPI
- **荷造運賃比率**: 海鮮¥991/シェフ沼¥599-608 (実態値)
- **手数料**: 12% 標準

## fuuz担当者
- 黛: 楽天全ブランド主担当
- 奥脇: fuuz華茶/百福堂のAmazon運用知見(引き継ぎ済)
- 銀座華茶: 尾崎(Amazon主)+ 黛(楽天)

## 関連Sheet
- fuuz週次報告: `12JjKKSycPhCpoPUxLCTorfEduYS7u0biN7MSW5XOftI`
- fuuz PL計画: `1EUfht0KVMY6oeTRwIU4ibSMJoBGLwTRsG1e6Vg5E2hU`
- fuuz/銀座華茶 受注推移/広告推移: `1orDfM-rjGGtLc5pZzr7dsLCVaS13UWqCv1-OFmdiUfw`
- fuuz楽天 原価計算用シート(実態値)

## 終了処理
1. per-themeタブ完成 (タブ名: `MODC_YYYYMMDD_{ブランド}_{SKU}`)
2. **モデルケース化判定**: fuuz社内勝ち事例はMODEL_CASES必須登録
3. Slack DM通知(担当者+猿川)

## 出力
- per-themeタブ完成
- Slack通知
