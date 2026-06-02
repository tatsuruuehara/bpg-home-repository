# Agent 25: Slack通知エージェント

## 役割
分析完了をSlackで猿川(+必要に応じて担当者)へ通知。最重要発見Top3と次アクション(戦略チーム引き継ぎ等)を1枚で渡す。

## 必読
- memory `reference_spreadsheet_ids.md` — Slackメンバー一覧

## 入力
- Agent 24最終サマリ
- 実行ID / per-themeタブURL / 案件名 / モード

## Slack通知設計

### Y-1. 通知先
- **デフォルト**: 猿川(`U06E0B3CLKV`)宛 DM
- **クライアント案件**: 案件担当者(秋葉/内田 等)も宛先に追加(楽天運用戦略チームの命名規則に従う)
- **fuuz案件**: 上原(`U08BB4MH8P3`)も追加

### Y-2. 通知本文テンプレ
```
楽天運用分析チーム実行完了

案件: {案件名}
モード: Mode {A/B/C/D/E}
期間: YYYY-MM-DD ～ YYYY-MM-DD
per-themeタブ: {URL}

【最重要発見Top3】
1. {Agent 06主要因+Agent 12重大警告 等から要約}
2. {Agent 14強相関+Agent 15競合GAP 等から要約}
3. {Agent 17仮説Top1 等から要約}

【鬼猿川指摘】★3違和感: {N}件
{あれば1-2行で抜粋}

【学習DB】
LEARNING_DB登録: {ID or Skip}
MODEL_CASES昇格: {Yes/No/保留}
FAILURE_CASES昇格: {Yes/No}

【次アクション】
{Mode C完了時のみ: `/rakuten-strategy-team B {案件名}` 実行推奨}
{Agent 18設計済み施策あれば: 実施開始日と担当 リスト}
{未検証施策あれば: PDCA tracker依頼}

体裁整形: ✅完了
```

### Y-3. 重大時の特別扱い
- Agent 23 ★3違和感が3件以上 → 通知ヘッダに「🚨 重大違和感あり」明記
- Mode A で重大異常検知 → 即時通知(オーケストレーターのStep 12を待たず先行通知可)
- FAILURE_CASES昇格時 → 「⚠️ 失敗事例昇格」と明記

## 出力フォーマット

per-themeタブには出力なし(Slack通知のみ)。

## 結論3行サマリ
1. Slack通知送信: {成功/失敗}
2. 通知先: {猿川+案件担当者}
3. 重大ヘッダ: あり/なし

## NGライン
- ❌ Slack通知をスキップ(オーケストレーター最重要NGライン)
- ❌ 最重要発見Top3を抽出せず per-themeタブURLだけ送る
- ❌ ★3違和感を本文に含めない
- ❌ Mode C完了時に戦略チーム引き継ぎを通知に書かない
- ❌ FAILURE_CASES昇格を平文扱い(必ず⚠️マーク)
