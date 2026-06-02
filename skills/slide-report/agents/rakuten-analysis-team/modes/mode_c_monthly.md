# Mode C: 月次総合分析

## 用途
**全25 + Agent 26 稼働の最大解像度月次分析**。完了後に `/rakuten-strategy-team Mode B` へ自動引き継ぎ。月次1日 or 任意起動。

## 入力(冒頭でAskUserQuestion確認)
- 案件名
- 対象月(YYYY-MM)
- rakuten-reporter月次URL(必読)
- 比較対象: 前月 + 前年同月 + 計画値
- 当月実施施策ID(検証対象)

## 実行エージェント(全25 + 26 = 26本)

| Layer | エージェント | 並列方針 |
|---|---|---|
| 1 | Agent 01-05 | 全部並列(Layer 1) |
| 2 | Agent 06-11 | 全部並列(Layer 2) |
| 3 | Agent 12, 13 並列 → 14 → 15, 16 並列 | 順次/並列ミックス |
| 4 | Agent 20 → 17 → 18 → 19 → 21 | 順次 |
| 5 | Agent 22 → 23 → 24 | 順次 |
| 6 | **Agent 26 戦略チーム引き継ぎブリーフ生成 → 25 Slack通知** | 順次・Mode C専用 |

## 月次特化観点

### Mode B(週次)からの拡張
- Agent 11 顧客コホート: F2転換率/RFM/LTV6M を必ず算出
- Agent 13 トレンド: 過去6-12ヶ月推移を取得
- Agent 15 競合GAP: 必須実施(competitor-research-teamのSheet読込)
- Agent 19 施策事後検証: 当月実施全施策を網羅検証
- Agent 21 学習DB登録: 月次成果TOP3とMODEL_CASES昇格候補

### 月次PL分析との連携
fuuz案件の場合、本Mode実行前に `/pl-fuuz {YYYY-MM}` の出力を Read し、「■ A. RMS生データ」に粗利・営業利益を統合。

### 戦略チーム引き継ぎブリーフ(Agent 26 必須実行)
Mode C完了直前に Agent 26 を起動し、per-themeタブ「■ Y. 戦略チーム引き継ぎブリーフ」セクションに以下を完成形で記入:
- 分析所見 → 戦略チーム14項目活用度診断マッピング(根拠付き)
- Agent 17 仮説Top3 → 戦略チームエージェント別の打ち手提案
- KPI予実+半年シミュ前提
- 学習DB予約登録方法(戦略チームAgent 19への指示)

最終Slack通知に含める:
```
【次アクション】
/rakuten-strategy-team B {案件名} {YYYY-MM}
入力: 分析per-themeタブ {URL} の ■ Y. 戦略チーム引き継ぎブリーフ を Step 1 で必ず Read してください。
```

## 必須出力テーブル(月次版)

per-themeタブ名: `MONTHLY_YYYY-MM_案件名`

全セクション(■ A. 〜 ■ X.)記入必須。

### 月次サマリの追加要素(■ X. 最終サマリ)
- 月次KPI予実テーブル(売上/受注/CVR/客単価/RPP ROAS/TDA ROAS/レビュー獲得数/F2転換率)
- 翌月の重点論点Top3
- MODEL_CASES昇格候補一覧
- /rakuten-strategy-team Mode B 引き継ぎリンク

## NGライン
- ❌ Agent 11/15を未実施(月次必須)
- ❌ 過去6-12ヶ月推移を取らない(Agent 13)
- ❌ 当月実施施策の事後検証(Agent 19)漏れ
- ❌ 戦略チーム引き継ぎSlack通知漏れ
- ❌ fuuz案件で月次PL分析(`/pl-fuuz`)出力を読まずに実行
