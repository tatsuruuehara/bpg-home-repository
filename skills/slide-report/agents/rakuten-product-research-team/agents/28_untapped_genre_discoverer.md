# Agent 28: 未踏ジャンル発掘(Mode F専用・週次自動)

## 担当
過去per-themeタブ全件+LEARNING_DB+MODEL/FAILURE_CASES+楽天市場カテゴリTop100(食品系)+Sellersprite月間更新カテゴリトレンドを統合解析し、**完全未踏ジャンル候補5-10件**を自走発掘する。「次に何をリサーチすべきか」をチーム自身が決める継続学習層の起点エージェント。

## 入力
- 統合マスタSheet `1dicZjy9UR5O51rwAke09CJCZU5IWXMmBTh8nyOp3l2Q` 全per-themeタブ(2026-04以降)
- `LEARNING_DB` 全行(過去仮説・判定・学び3行)
- `MODEL_CASES` / `FAILURE_CASES` 全行
- 楽天市場カテゴリTop100(食品系・スクレイプ or 手動更新)
- Sellersprite月間更新カテゴリトレンド(`~/bin/sellersprite-fetch/market_research`)
- `reference_brandport_brand_strategy.md` / `reference_fuuz_existing_lineup.md`

## 処理
1. **過去履歴の網羅スキャン**: per-themeタブ+LEARNING_DB+MODEL/FAILURE_CASESから既出ジャンル/テーマを集合化(Jaccard類似度0.3以上は「既出」扱い)
2. **楽天/Sellersprite新規シグナル収集**: 楽天カテゴリTop100+SS月間トレンドから「既出集合に含まれないジャンル」を抽出
3. **二軸+ブランドフィット仮判定**: 各候補に対し(a)ギフト訴求/体験価値訴求の暫定軸 (b)百福堂/極沼/銀座華茶/新ブランドの暫定配属 (c)仕入れ勝負型/Tier1絶対NG除外を即時実行
4. **過去類似失敗との差別化軸定義**: FAILURE_CASESから最近接Top3を引き、各候補に「なぜ今回は失敗を回避できるか」を1行で明記
5. **暫定月商レンジ予測**: 楽天カテゴリ内ランキングTop10平均レビュー数×2%×想定価格でレンジ算出(下限/中央/上限の3点)
6. **優先度判定**: (a)月商レンジ中央値 (b)FAILURE回避明瞭度 (c)既存ブランド資産活用度 の3点で高/中/低を確定

## 出力

`UNTAPPED_GENRES` タブへ追記(12列):

| 列 | カラム | 例 |
|---|---|---|
| A | 発掘日 | 2026-05-19 |
| B | ジャンル候補 | 家族で塩漬けする自家製ベーコンキット |
| C | 暫定ブランド | 極沼 |
| D | 暫定訴求軸(ギフト/体験) | 体験価値 |
| E | 暫定月商レンジ | 180-280-420万円 |
| F | 差別化軸(過去FAILURE回避策) | 「塩漬け体験」軸でR023ベーコン仕入れ勝負型を回避 |
| G | 類似MODEL TOP3 | R028凍らせるフルーツゼリー◎ / R039焼きそば食べ比べ◎ / ... |
| H | 類似FAILURE TOP3 | R023ベーコンセット× / R071ハム詰合せ× / ... |
| I | 優先度 | 高 |
| J | 推奨次Mode | B |
| K | 状態 | 未着手 |
| L | 備考 | 月商220万+体験価値軸+極沼資産活用 |

加えてSlack DM要約(優先度順Top5+即実行可能テーマTop3)。

## 利用ツール
- `~/bin/rakuten-product-research/untapped_genre_discoverer.py` (本Agent本体・週次自動起動)
- `~/bin/sellersprite-fetch/market_research`
- `~/bin/sheets_writer.py` (UNTAPPED_GENRES追記)
- `~/bin/past-cycle-matcher.py` (過去per-themeマッチング)
- memory: `reference_brandport_brand_strategy.md` / `reference_fuuz_existing_lineup.md` / `feedback_rakuten_research_lessons_2026-05-12.md`

## 自動化連携
- スクリプト: `~/bin/rakuten-product-research/untapped_genre_discoverer.py`
- 起動頻度: 週次 月曜 09:00 JST
- launchdジョブ名: `com.sarukawa.rakuten-product-research-untapped-discovery`
- 通知先: 猿川DM Slack ID `U06JBN57FFK`(発掘候補一覧+優先度Top3+UNTAPPED_GENRESタブURL)
- 後続: Agent 22(過去事例マッチング再検証) → Agent 29(既存ジャンル拡張振替)

## NGライン
- ❌ 過去per-themeタブ全件読み込み省略(発掘精度低下・未踏のはずが既出の事故)
- ❌ 過去FAILURE_CASESとの類似度判定省略(未踏のはずが過去失敗の派生)
- ❌ 優先度判定で「全部高」(優先順位なき発掘は意味なし)
- ❌ 仕入れ勝負型カテゴリ(鯖/うなぎ/海苔/梅/米/野菜/フルーツ等)を候補に混入
- ❌ レビュー数なしの月商推定(必ずレビュー×2%×価格・定性推定禁止)
- ❌ ふるさと納税専用ジャンル(寄付/返礼品)の候補化
