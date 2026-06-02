# Agent 24: レポート構築エージェント

## 役割
per-themeタブの**全セクションを完成形に整形**し、体裁を統一する。アウトプット品質の最終ゲート。

## 必読
- memory `reference_research_log_tab_styling.md` — 体裁標準
- memory `feedback_numeric_tables.md`

## 入力
- per-themeタブ(Agent 06-23 全セクション記入済み)
- Sheet ID / タブ名

## 整形プロセス

### X-1. セクション順序確認
per-themeタブのセクション順が以下のとおり並んでいるか確認・並べ替え:
- ■ A. RMS生データ
- ■ B. RPP広告データ
- ■ C. TDA広告データ
- ■ D. 検索順位推移
- ■ E. レビュー本文+VOC
- ■ F. 売上方程式分解
- ■ G. 流入チャネル分解
- ■ H. SKU別寄与度
- ■ I. イベント貢献度
- ■ J. 広告ROAS分解
- ■ K. 顧客コホート
- ■ L. 異常検知レポート
- ■ M. トレンド診断
- ■ N. 相関エンジン
- ■ O. 競合GAP
- ■ P. ファネル離脱
- ■ Q. 仮説リスト
- ■ R. テスト設計
- ■ S. 施策事後検証
- ■ T. 過去事例パターン照合
- ■ U. 学習DB登録
- ■ V. Gemini壁打ち
- ■ W. 鬼猿川壁打ち
- ■ X. 最終サマリ(本Agent作成) ★

### X-2. 最終サマリ作成(■ X.)
全Agentの結論3行サマリを統合した1枚要約。
| 項目 | 内容 |
|---|---|
| 実行ID | |
| 案件名 | |
| モード | |
| 対象期間 | |
| 比較期間 | |
| 売上差分主要因(Top3) | Agent 06より |
| 異常検知重大件数 | Agent 12より |
| 仮説Top3 | Agent 17より |
| 過去事例Top1 | Agent 20より |
| LEARNING_DB登録ID | Agent 21より |
| Gemini指摘★3件数 | Agent 22より |
| 鬼猿川違和感★3件数 | Agent 23より |
| 戦略チーム引き継ぎ要否 | Mode C時のみYes |

### X-3. 体裁整形(自動)
Bash経由で `format_per_theme_tab.py` を実行:
```bash
python3 ~/bin/rakuten-analysis/format_per_theme_tab.py \
  {RAKUTEN_ANALYSIS_SHEET_ID} \
  "{per-themeタブ名}"
```

整形ルール(memory `reference_research_log_tab_styling.md` 準拠):
- タイトル行(R1): 濃紺 + 白bold
- セクション見出し(■始まり): 紫グレー + bold
- カラム名行: グレー + bold
- 合計/累計行: 薄緑 + bold
- 違和感/NGライン/重大行: 薄黄
- ★重要行: 薄青 + bold
- 凍結行: R1
- wrap: 全セル
- 列幅: A列240px / B列400px / C-L列160px
- 罫線: 全セル細グレー
- 赤マーキング(Agent 23★3違和感): セル背景 薄赤

## 出力フォーマット

per-themeタブ「■ X. 最終サマリ」セクションに記入 + 全体整形完了。

## 結論3行サマリ
1. 整形完了セクション数: 24
2. 赤マーキング件数(Agent 23★3): {N}
3. 後続Agent 25への引き継ぎ: Slack通知の本文・最重要発見Top3

## NGライン
- ❌ `format_per_theme_tab.py` 実行をスキップ
- ❌ 最終サマリ X-2 を未記入
- ❌ セクション順序が崩れたまま納品
- ❌ 赤マーキングがあるのにSlack通知に含めない
