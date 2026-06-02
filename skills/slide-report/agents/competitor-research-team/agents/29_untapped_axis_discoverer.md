# Agent 29: 未踏調査軸発掘(Mode F専用・週次自動)

## 担当
過去per-themeタブ全件(2026-05以降)+LEARNING_DB+MODEL/FAILURE_CASES+楽天市場カテゴリTop100+主要寡占ショップ動向+イベントカレンダーを統合解析し、**未調査の競合軸を4軸で発掘**する。「次にどの競合軸を調査すべきか」をチーム自身が自走決定する継続学習層の起点エージェント。Mode F専用。

## 入力
- 楽天競合調査マスタSheet `1_k9AjxN0W0...` 全per-themeタブ(2026-05以降)
- `LEARNING_DB` 全行(過去調査ID・カテゴリ・改善アクション)
- `MODEL_CASES` / `FAILURE_CASES` 全行
- 楽天市場カテゴリTop100(食品系・スクレイプ or 手動更新)
- 主要寡占ショップ動向(2026年新規参入店舗+急成長店舗)
- 年間イベントカレンダー(50回以上の機会・母の日/父の日/敬老/お中元/お歳暮/年末年始/ホワイトデー等)
- 必読: `shared/learning_protocol.md` / `modes/mode_f_untapped.md`

## 処理
1. **過去履歴の網羅スキャン**: per-themeタブ全件+LEARNING_DB+MODEL/FAILURE_CASESから既調査軸(カテゴリ/オケージョン/ショップ/差別化軸)を集合化
   - Jaccard類似度0.3以上は「既出」扱い
   - **過去per-themeタブ全件読み込み省略は禁止**(未踏のはずが既出の事故防止)
2. **4軸発掘**(`mode_f_untapped.md` 準拠・各軸最低2件):
   - **完全未踏カテゴリ**(過去per-themeに登場ゼロの食品カテゴリ)
     - 例: 高単価茶葉ギフト(¥10,000以上)/海外輸入冷凍スイーツ/アレルゲン特化ギフト(グルテンフリー)
   - **未調査オケージョン**(母の日/父の日/敬老/お中元/お歳暮等で未着手の組合せ)
     - 例: 母の日特化(銀座華茶系で未調査)/敬老の日(極沼系で未調査)/喪中見舞い
   - **未調査寡占ショップ**(楽天ランキング常連店で未調査・急成長店舗)
     - 例: 直近6ヶ月で月商2倍以上の急成長店舗3社
   - **未調査差別化軸**(STORY/シェフコラボ/サブスク/産地直送等の未着手軸)
     - 例: シェフコラボ案件/産地直送+ストーリー型/サブスク型ギフト(定期便)
3. **過去FAILURE回避策の明記**: 各候補に対し FAILURE_CASES から最近接Top3を引き、「なぜ今回は失敗を回避できるか」を1行で明記(過去FAILUREとの類似度判定省略は禁止)
4. **類似MODEL/FAILURE引用**: 各候補に類似MODEL Top3 + 類似FAILURE Top3
5. **優先度判定**: (a)期待発見Lift (b)FAILURE回避明瞭度 (c)既存ブランド資産活用度 の3点で 高/中/低
   - 「全部高」は禁止(優先順位なき発掘は意味なし)
6. **推奨次Mode判定**: A(自社既存テコ入れ)/B(検討中商品競合網羅)/C(カテゴリ全体スキャン)
7. `UNTAPPED_AXES` タブへ12列追記

## 出力

`UNTAPPED_AXES` タブ追記(12列・最低6-10件):

| 列 | カラム | 例 |
|---|---|---|
| A | 発掘日 | 2026-05-19 |
| B | 調査軸候補 | 母の日銀座華茶ギフトセット |
| C | 軸タイプ | オケージョン |
| D | 対象事業推奨 | fuuz銀座華茶 |
| E | 期待発見Lift | 月商150-280万円(同カテゴリ平均180万) |
| F | 差別化軸(過去FAILURE回避策) | 既存「母の日華茶」FAILUREは画像ギャップ起因 → 今回は画像専用列で先回り |
| G | 類似MODEL TOP3 | 20260420_銀座華茶お中元◎ / 20260315_極沼父の日◎ / 20260301_お試しお茶セット◎ |
| H | 類似FAILURE TOP3 | 20260201_銀座華茶母の日×(画像ギャップ) / 20260101_華茶セット×(価格高すぎ) / 20251215_茶葉ギフト× |
| I | 優先度 | 高 |
| J | 推奨次Mode | B |
| K | 状態 | 未着手 |
| L | 備考 | 銀座華茶系の母の日は完全未調査・FAILURE回避策明確 |

加えてSlack DM要約(優先度順Top5+即実行可能調査Top3):
```
【楽天競合調査 未踏軸発掘 N件発見(優先度高M件)】
■優先度高(即実行推奨)
1. 母の日銀座華茶ギフトセット → /competitor-research-team B "母の日銀座華茶ギフトセット" 母の日
2. シェフコラボ極沼父の日 → /competitor-research-team B "シェフコラボ極沼父の日" 父の日
3. 高単価茶葉ギフト(¥10,000+) → /competitor-research-team C "高単価茶葉ギフトカテゴリ"
UNTAPPED_AXES URL: https://docs.google.com/.../#gid=...
```

## 利用ツール
- `~/bin/competitor-research/untapped_axis_discoverer.py`(本Agent本体・週次自動起動)
- `~/bin/sheets_writer.py`(UNTAPPED_AXES追記)
- 楽天市場カテゴリスクレイプ(`https://www.rakuten.co.jp/category/`)
- memory: `shared/learning_protocol.md` §タグ運用ルール / `modes/mode_f_untapped.md`

## 自動化連携
- スクリプト: `~/bin/competitor-research/untapped_axis_discoverer.py`
- 起動頻度: 週次 月曜 10:30 JST
- launchdジョブ名: `com.sarukawa.competitor-research-untapped-axis`
- 通知先: 猿川DM Slack ID `U06JBN57FFK`(発掘候補一覧+優先度Top3+UNTAPPED_AXESタブURL)
- 後続: Agent 23(過去事例マッチング再検証)で類似度精緻化

## NGライン
- ❌ 過去per-themeタブ全件読み込み省略(未踏のはずが既出の事故・致命的)
- ❌ 過去FAILURE_CASESとの類似度判定省略(未踏のはずが過去失敗の派生)
- ❌ 優先度判定で「全部高」(優先順位なき発掘は意味なし)
- ❌ 4軸のうち1軸だけの発掘(網羅性欠如・必ず4軸最低各2件)
- ❌ ふるさと納税専用ジャンル(寄付/返礼品)を候補化
- ❌ 仕入れ勝負型カテゴリ(鯖/うなぎ/海苔/梅/米/野菜/フルーツ等)を候補化(`feedback_no_commodity_products.md`恒久除外)
