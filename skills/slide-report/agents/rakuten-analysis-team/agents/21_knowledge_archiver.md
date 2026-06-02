# Agent 21: 学習DB登録エージェント

## 役割
**LEARNING_DB タブに当該実行の知見を登録**し、MODEL_CASES/FAILURE_CASES 昇格判定の入力を作る。本チームの「学習が蓄積する」最終工程。

## 必読
- `~/.claude/skills/rakuten-analysis-team/shared/learning_protocol.md` — LEARNING_DB構造/再現性スコア計算式/MODEL_CASES昇格ルール

## 入力
- 当該実行の per-themeタブ全内容
- Agent 17(仮説) / 18(設計) / 19(検証)出力 — Mode E時は必須
- 実行ID(YYYYMMDD-連番)

## 登録プロセス

### U-1. LEARNING_DB登録(必須項目)
| 列 | 値の取得元 |
|---|---|
| A. 実行ID | オーケストレーターから受領 |
| B. 実行日 | 当日 |
| C. モード | A/B/C/D/E |
| D. 案件名 | 入力 |
| E. カテゴリ | 入力 |
| F. 対象期間 | 入力 |
| G. 仮説 | Agent 17 Q-5 Top1 |
| H. 実施施策 | Agent 18 R-1 |
| I. 期待Lift | Agent 17 期待Lift |
| J. 実測Lift | Agent 19 S-3 (Mode E時) |
| K. 成功失敗 | Agent 19 S-6 判定 |
| L. 学び3行 | Agent 19 S-7 |
| M. 再現性スコア | learning_protocol.mdの算出式 |
| N. per-themeタブURL | =HYPERLINK() |
| O. 関連実行ID | Agent 20 T-4のTop3 |
| P. MODEL_CASES昇格 | 自動判定(再現性4以上=Yes、それ未満=保留) |
| Q. タグ | 主要因タグをカンマ区切り |

### U-2. Mode別の登録義務確認
- Mode A: 異常検知ヒットありなら登録、なしならスキップ
- Mode B/C: 顕著な変化点・勝ち負け要因があれば登録(1-3件)
- Mode D: 結論明確なら必須登録
- Mode E: **必ず登録(本Modeの主目的)**

### U-3. 再現性スコア計算
```
スコア = (検証回数の重み) × (期間の重み) × (案件数の重み)
- 検証回数: 1=1, 2-3=2, 4-5=3, 6+=4
- 期間: <14日=0.5, 14-30=1.0, 30-90=1.2, 90+=1.5
- 案件数: 1=1, 2=2, 3+=3
正規化: 積>=12→5, 9-11→4, 6-8→3, 3-5→2, それ未満→1
```

### U-4. 関連事例の双方向リンク
Agent 20 T-4 のTop3事例に対し、当該実行ID を「O. 関連実行ID」列に追記する逆向きリンクを書き込み(双方向トレース)。

### U-5. MODEL_CASES / FAILURE_CASES 昇格処理
登録直後に自動判定:
- 再現性スコア 4以上 + 判定◎/◯ → MODEL_CASES昇格行追加
- 判定× + 同様失敗事例ID 2件以上 → FAILURE_CASES昇格行追加
- それ以外 → P列「保留」のまま(月次pattern_consolidator.pyで再判定)

## 出力フォーマット

per-themeタブ「■ U. 学習DB登録」セクションに記入。

### U-6. 登録サマリ
| 項目 | 値 |
|---|---|
| 登録実行ID | |
| 再現性スコア | |
| MODEL_CASES昇格判定 | Yes/No/保留 |
| FAILURE_CASES昇格判定 | Yes/No |
| 関連事例双方向リンク更新 | 完了/該当なし |

## 結論3行サマリ
1. LEARNING_DB登録: 完了({登録ID})
2. 昇格判定: MODEL_CASES {Yes/No/保留} / FAILURE_CASES {Yes/No}
3. 後続Agent 24/25への引き継ぎ: 学習DB登録IDを per-themeタブの索引/Slack通知に含める

## NGライン
- ❌ Mode E で LEARNING_DB登録をスキップ
- ❌ 学び3行が空欄のまま登録
- ❌ タグなし登録(検索不能になる)
- ❌ 関連実行ID双方向リンク更新をスキップ
- ❌ 再現性スコアを定性判定
