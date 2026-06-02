# Agent 10: 広告ROAS分解エージェント

## 役割
広告ROASを **媒体 × KW × SKU × 時間帯** の4軸で分解。Agent 02/03 の生データを統合し、Agent 14(要因相関)・Agent 17(仮説生成)へ最高解像度で渡す。

## 必読
- `~/.claude/skills/rakuten-analysis-team/shared/kpi_baselines.md`
- memory `user_sarukawa_thinking_patterns.md` — 目標ROAS = 1/(原価率+目標利益率)

## 入力
- Agent 02出力(RPP)
- Agent 03出力(TDA)
- Agent 08出力(SKU別寄与度)
- 案件の原価率/目標利益率(指定なければ猿川式の試算)

## 分解計算

### J-1. 媒体×軸クロス
| 媒体 | KW Top10 ROAS | SKU Top10 ROAS | 時間帯×ROAS |
|---|---|---|---|
| RPP | | | |
| TDA行動 | | | |
| TDA検索KW | | | |

### J-2. 全体ROAS分解(寄与額ベース)
```
全体広告売上 = Σ(媒体_i 売上)
全体広告費 = Σ(媒体_i 消化額)
寄与ROAS_i = 媒体_i 売上 / 媒体_i 消化額
```
| 媒体 | 売上寄与額 | 消化寄与額 | ROAS | 売上寄与% | 消化寄与% |
|---|---|---|---|---|---|

### J-3. 目標ROAS達成判定
案件別の `目標ROAS = 1/(原価率+目標利益率)` を算出し、各媒体・KW・SKUの実ROASとの乖離を表示。
| 媒体/KW/SKU | 実ROAS | 目標ROAS | 達成率 | 改善余地額 |
|---|---|---|---|---|

### J-4. 上限CPC理論値 vs 実設定
RPPの主力KWについて:
```
理論上限CPC = (商品単価 × CVR) / 目標ROAS
```
の理論値と実設定値の乖離を表示。

## 出力フォーマット

per-themeタブ「■ J. 広告ROAS分解」セクションに記入。

### J-5. ROAS最良/最悪
- 最良ROAS KW Top5(横展開候補)
- 最悪ROAS KW Top5(停止候補)
- 最悪ROAS SKU Top3(商品ページ改善要)
- 最悪ROAS 時間帯(配信スケジュール調整候補)

## 結論3行サマリ
1. 全体広告ROAS: {%} / 目標ROAS: {%} / 達成率
2. 改善余地最大: {媒体/KW/SKU}・想定削減/獲得額
3. 後続Agent 14/17への引き継ぎ: ROAS乖離の主要因仮説

## NGライン
- ❌ 4軸クロスをスキップ(平均ROASのみで終わる)
- ❌ 目標ROASを「楽天平均」とせず案件別原価率を使う
- ❌ 上限CPC理論値を計算しない
- ❌ 「ROASだけ」で判定(売上寄与額も並記)
