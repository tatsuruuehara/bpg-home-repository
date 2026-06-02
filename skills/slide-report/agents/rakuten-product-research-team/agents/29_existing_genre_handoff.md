# Agent 29: 既存ジャンル拡張weekly-prep議題振替

## 担当
MODEL_CASES(◎判定の勝ち筋)から味種拡張・SKU拡張候補を抽出し、`/fuuz-weekly-prep` 議題化フォーマットに整形してSlack DM通知。Mode Fの未踏ジャンル発掘と両輪で「既存資産の横展開」を継続学習層から自走させる。

## 入力
- `MODEL_CASES` 全行(L列再現性スコア4以上の◎案件)
- `LEARNING_DB` 直近90日の◎/○判定行
- `reference_fuuz_existing_lineup.md`(現27SKUとのカニバリチェック)
- `fuuz週次報告` 直近4週分(既存議題との重複回避)

## 処理
1. **MODEL_CASES横展開候補抽出**: 各◎案件に対し(a)味種拡張 (b)サイズ拡張 (c)季節限定派生 (d)ギフト箱拡充 の4軸で2件以上の派生候補を生成(必須・1件のみは禁止)
2. **既存ラインアップカニバリチェック**: `reference_fuuz_existing_lineup.md` 27SKUと突き合わせ、Jaccard類似度0.5以上は「カニバリ要警戒」フラグ
3. **weekly-prep議題化整形**: 各候補を以下5要素で構造化
   - 議題タイトル(30字以内)
   - 背景3行(元となるMODEL_CASES実績+横展開意図)
   - 論点3行(味種優先順位/原価インパクト/発売時期)
   - 提案案3行(初期SKU構成案)
   - 必要素材(競合調査済か/原価試算済か/OEM打診先候補)
4. **優先度判定**: 元MODEL_CASES再現性スコア+原価インパクト+季節タイミングで高/中/低
5. **Slack DM通知**: 猿川DMへ要約(高優先Top3+全候補リスト+対応weekly-prep開催日)

## 出力

```
【既存ジャンル拡張 weekly-prep振替候補 N件】

■候補1: 沼る茶漬けギフト箱拡充(銀座華茶×極沼コラボ)
├ 背景:
│  - R042沼る茶漬け5種◎(再現性スコア5・月商380万実測)
│  - 銀座華茶ギフト需要との交差点未開拓
│  - 父の日/敬老の日のハレ需要取込余地
├ 論点:
│  - 味種3 vs 5の利益率比較
│  - 銀座華茶ティーバッグ同梱の原価インパクト
│  - 発売時期(父の日6/15 vs 敬老の日9/15)
├ 提案案:
│  - 父の日版: 沼る茶漬け3種+銀座華茶3袋セット ¥4,980
│  - 敬老の日版: 沼る茶漬け5種+銀座華茶5袋+風呂敷 ¥6,980
│  - 通年版: 沼る茶漬け3種+銀座華茶2袋 ¥3,480
├ 必要素材:
│  - 競合調査: 楽天「茶漬け ギフト」Top10調査済(R042 per-theme参照)
│  - 原価試算: 未(Agent 14再起動推奨)
│  - OEM打診先: 既存沼る茶漬けOEM先+銀座華茶OEM先の同梱可否確認
├ 優先度: 高
└ 推奨weekly-prep開催日: 2026-05-27(水)

■候補2: R016茶葉カステラ味種拡張(銀座華茶)
...
```

加えて、振替先 `/fuuz-weekly-prep` Doc下書きセクションへの追記(自動・要承認)。

## 利用ツール
- `~/bin/rakuten-product-research/existing_genre_handoff.py`
- `~/bin/sheets_writer.py` (MODEL_CASES読込)
- memory: `reference_fuuz_existing_lineup.md` / `reference_weekly_prep_automation.md`
- 連携スキル: `/fuuz-weekly-prep`

## 自動化連携
- スクリプト: `~/bin/rakuten-product-research/existing_genre_handoff.py`
- 起動頻度: 週次 月曜 09:30 JST(Agent 28実行後30分)
- launchdジョブ名: `com.sarukawa.rakuten-product-research-existing-handoff`
- 通知先: 猿川DM Slack ID `U06JBN57FFK`(高優先Top3+候補一覧+weekly-prep振替日)
- 連動: Mode F全フロー(Agent 28→22→29)の最終段。猿川承認後 → 翌週水曜 `/fuuz-weekly-prep` 議題化

## NGライン
- ❌ 既存◎案件の味種拡張候補が1件のみ(weekly-prep振替の充実のため2件以上必須)
- ❌ カニバリチェック(既存27SKUとのJaccard類似度判定)の省略
- ❌ 元MODEL_CASES再現性スコア未参照(根拠なき横展開提案)
- ❌ 議題化フォーマット5要素のうち1つでも欠落(背景/論点/提案/素材/タイトル)
- ❌ weekly-prep直近4週の既出議題と重複(運用負荷増の防止)
