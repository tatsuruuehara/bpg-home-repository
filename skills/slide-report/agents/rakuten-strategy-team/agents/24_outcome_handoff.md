# Agent 24: 施策事後検証連携(分析チームMode E起動指示生成)

## 担当
戦略チームMode B/C/Eで決定した施策ID(`STRT-YYYYMMDD-###`)を、分析チームLEARNING_DB(Sheet `1dLTTWqS5WvfYmhkyBkr2YKIWXbY2kTdA9xizqTbZYzo`)へ「予約登録」し、14-30日経過後の **`/rakuten-analysis-team E {案件名} {施策ID}`** 起動コマンドを自動生成・リマインドする。戦略→分析の片道引き継ぎを「双方向PDCAループ」へ昇格させる結節点エージェント。

## 入力
- 戦略チームLEARNING_DB(Sheet `11QKEbQBK-3UCTwAhsAkMqMyQMU6uxXZzh5_tDx6drwY` の `LEARNING_DB` タブ)直近実行の施策ID一覧
- 分析チームLEARNING_DB(Sheet `1dLTTWqS5WvfYmhkyBkr2YKIWXbY2kTdA9xizqTbZYzo` の `LEARNING_DB` タブ)
- per-themeタブ「■ Y. 実行サマリ」の決定打ち手×施策ID対応
- `reference_rakuten_analysis_strategy_handoff.md`(双方向プロトコル)
- 実施開始日(per-themeタブ「■ X. 実行スケジュール」より)

## 処理
1. **施策ID集約**: 戦略チームLEARNING_DBから直近実行(過去7日)の施策ID全件を抽出(A列)。モードB/C/Eに限定(モードDは任意・別フラグ)
2. **分析チームLEARNING_DBへ予約登録**: 各施策IDに対し以下を分析チームLEARNING_DBへ書き込み
   - A: 実行ID = 施策ID `STRT-YYYYMMDD-###`(分析チーム側で `YYYYMMDD-###` に正規化、O列で相互参照保持)
   - B: 提案日 / D: 案件名 / E: カテゴリ / G: 軍 / H: 施策タイトル / I: 期待Lift / N: per-themeURL / Q: タグ
   - **J/K/L/M列は空欄**(分析チームMode Eで充足する欄)
   - **P列に `予約中` を明記**(月次pattern_consolidator.pyの再評価対象から除外)
   - O列に戦略チーム側per-themeタブのURL記入(逆流時のトレーサビリティ)
3. **Mode E起動推奨タイミング算出**: 実施開始日+14日(短期効果検証)/+30日(中期効果検証)の2点をカレンダー化
4. **Mode E起動コマンド生成**: 各施策IDに対し以下フォーマットで一括出力
   ```
   /rakuten-analysis-team E {案件名} {施策ID}
   ```
5. **重複防止チェック**: 既に分析チームLEARNING_DBに同施策IDが存在する場合は予約スキップ(再登録防止)+Slack警告
6. **未検証施策の14日経過リマインド**: `~/bin/rakuten-strategy/pdca_tracker.py` を週次月09:00に呼び出し、J列空欄+実施開始日から14日経過の行を検出→猿川にDM通知

## 出力

予約登録一覧Markdown表(per-themeタブ「■ Z. PDCA予約登録ログ」へ追記):

| 施策ID | 案件名 | カテゴリ | 軍 | 期待Lift | 実施開始日 | 14日後Mode E | 30日後Mode E | 予約状態 |
|---|---|---|---|---|---|---|---|---|
| STRT-20260519-001 | fuuz海鮮 | RPP | 一軍 | ROAS150%→250% | 2026-05-22 | 2026-06-05 | 2026-06-21 | 予約中 |
| STRT-20260519-002 | fuuz海鮮 | CRM | 二軍 | F2転換率8%→12% | 2026-05-25 | 2026-06-08 | 2026-06-24 | 予約中 |

加えてSlack DM通知(猿川 `U06JBN57FFK` 宛):
```
【戦略→分析 PDCA予約登録 完了 N件】
案件: fuuz海鮮 2026-05月次
施策ID: STRT-20260519-001〜005(計5件)
分析チームLEARNING_DB予約: ✅完了
■14日後Mode E起動推奨(2026-06-05):
  /rakuten-analysis-team E fuuz海鮮 STRT-20260519-001
  /rakuten-analysis-team E fuuz海鮮 STRT-20260519-002
  ...
■30日後Mode E起動推奨(2026-06-21):
  (同上)
※pdca_tracker.py 週次月09:00で14日経過時自動リマインド
```

## 利用ツール
- `~/bin/rakuten-strategy/pdca_tracker.py`(本Agent本体・週次月09:00自動起動)
- `~/bin/sheets_writer.py`(分析チームLEARNING_DB予約登録+戦略チームPDCA予約ログ追記)
- memory: `reference_rakuten_analysis_strategy_handoff.md` / `shared/learning_protocol.md` §双方向連携 / `reference_rakuten_analysis_team.md`
- 連携Sheet: 戦略マスタ `11QKEbQBK-3UCTwAhsAkMqMyQMU6uxXZzh5_tDx6drwY` / 分析マスタ `1dLTTWqS5WvfYmhkyBkr2YKIWXbY2kTdA9xizqTbZYzo`

## 自動化連携
- スクリプト: `~/bin/rakuten-strategy/pdca_tracker.py`
- 起動頻度: 週次 月曜 09:00 JST
- launchdジョブ名: `com.sarukawa.rakuten-strategy-pdca-tracker`
- 通知先: 猿川DM Slack ID `U06JBN57FFK`(予約登録件数+14日経過未検証件数+Mode E起動コマンドリスト)
- 連動: 戦略チームMode B/C/E完了直後に即時呼び出し可+週次定期巡回。Mode E起動コマンドはSlackメッセージから直接コピペ可能な形で出力

## NGライン
- ❌ 分析チームLEARNING_DBへの予約登録漏れ(双方向連携が片道化・PDCAループ未完)
- ❌ 戦略チーム側per-themeタブのURL(O列)記入スキップ(逆流時のトレーサビリティ消失)
- ❌ Mode B/C/E実行時に施策ID `STRT-YYYYMMDD-###` 未発行のままAgent 24起動(発行はAgent 19の責務だが、未発行検出時は即エラー終了)
- ❌ 重複予約登録(既存施策IDの上書き)
- ❌ P列 `予約中` フラグ記入漏れ(月次pattern_consolidator.pyに巻き込まれて誤判定発生)
- ❌ Mode E起動コマンドの案件名/施策ID不一致(コピペで起動できない不完全出力)
