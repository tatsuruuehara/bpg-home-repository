# Agent 23: LEARNING_DB登録+再現性スコア計算 ★最重要

## 担当
本チームPDCAの核。楽天運用戦略マスタSheet `11QKEbQBK-3UCTwAhsAkMqMyQMU6uxXZzh5_tDx6drwY` の `LEARNING_DB` タブに A-Q 17列で施策記録を登録。再現性スコア(M列)を計算式で算出、タグ(Q列)を `shared/learning_protocol.md` タグ体系から複数選定。**Mode B/C/E は登録必須**(Mode A は受注後・Mode D は戦略変更時のみ)。**分析チームLEARNING_DBに同時に予約登録**(双方向連携)。学び3行(L列)空欄禁止・FAILURE_CASES昇格回避禁止。

## 入力
- Agent 19の提案統合結果(per-themeタブURL)
- Agent 20の過去事例マッチング結果(N列・関連実行ID入力用)
- Agent 21 Gemini判定+Agent 22 鬼猿川判定(K列・成功/失敗の予測値)
- 各打ち手エージェント(Agent 03-18)の提案施策タイトル+期待Lift数値
- モード(A/B/C/D/E/F)/案件名/カテゴリ/軍区分
- 検証回数(同テーマ過去実行数)・適用期間想定(日)・案件数(同時適用SKU/店舗数)

## 処理

### Step 1: 施策ID発行
- 形式: `STRT-YYYYMMDD-###`(例: `STRT-20260519-001`)
- 同日複数施策は連番(001/002/003...)
- per-themeタブで複数施策が出る場合は施策ID群を一括採番

### Step 2: A-Q 17列構築(`shared/learning_protocol.md` 準拠)

| 列 | カラム | 設定値 |
|---|---|---|
| A | 施策ID | `STRT-YYYYMMDD-###` |
| B | 提案日 | 実行日 YYYY-MM-DD |
| C | モード | A/B/C/D/E/F |
| D | 案件名 | 受領 |
| E | カテゴリ | SEO/RPP/TDA/CRM/イベント/CVR/オペ等 |
| F | エージェント番号 | 提案元 Agent 03-18 |
| G | 軍 | 一軍/二軍/三軍/別枠 |
| H | 施策タイトル | 50字以内 |
| I | 期待Lift | 売上+30% / ROAS+50pt / CVR+0.5pt 等の数値仮説 |
| J | 実測Lift | 空欄(Mode E事後検証で充足) |
| K | 成功/失敗 | 空欄(Mode E事後検証で充足) |
| L | 学び3行 | **必須・空欄禁止**(仮説段階の学びでも記入) |
| M | 再現性スコア | 1-5(下記計算式) |
| N | per-themeURL | Agent 19出力URL |
| O | 関連分析実行ID | 分析チームLEARNING_DBの紐付け施策ID |
| P | MODEL/FAILURE昇格 | 空欄(月次15日 pattern_consolidator.py 自動充足) |
| Q | タグ | カンマ区切り複数・必須 |

### Step 3: 再現性スコア計算(M列)

```
スコア = (検証回数係数) × (適用期間係数) × (案件数係数)

検証回数: 1=1 / 2-3=2 / 4-5=3 / 6+=4
適用期間: <14日=0.5 / 14-30=1 / 30-90=1.2 / 90+=1.5
案件数  : 1=1 / 2=2 / 3+=3

正規化:
  積>=12 → 5(極高・楽天運用ベストプラクティス候補)
  9-11  → 4(高)
  6-8   → 3(中)
  3-5   → 2(低)
  3未満 → 1(参考のみ)
```

### Step 4: タグ選定(Q列・必須複数)

`shared/learning_protocol.md` タグ体系から最低3個選定:
- **軍系**: `一軍` / `二軍` / `三軍` / `別枠`
- **打ち手系**: `SEO` / `RPP` / `TDA行動` / `TDA検索KW` / `カート` / `イベント` / `KPI` / `アフィリエイト` / `アメブロ` / `CRM` / `顧客分析` / `クロスセル` / `CVR改善` / `RMS` / `受注処理` / `レビュー`
- **案件系**: `fuuz海鮮` / `fuuz銀座華茶` / `fuuz百福堂` / `fuuz極沼` / `{顧客名}`
- **効果系**: `即効性` / `中長期` / `差別化` / `防衛` / `攻め` / `ROAS改善` / `CVR改善` / `客単価UP` / `新規獲得` / `LTV向上`
- **失敗系(該当時)**: `月商楽観バイアス` / `ROAS基準割れ` / `イベント未参加` / `スマホ未最適化` / `カテゴリミスマッチ`

### Step 5: モード別必須充足

| Mode | LEARNING_DB登録 | 備考 |
|---|---|---|
| A 新規提案 | 任意(受注後発行) | 受注決定時に `STRT-YYYYMMDD-###` を予約発行 |
| B 月次レビュー | **必須** | 提案全施策に施策ID発行 |
| C fuuz自社深掘り | **必須** | fuuz4ブランドタグ必須 |
| D 論点壁打ち | 戦略変更時必須 | 戦略変更を伴わない壁打ちは任意 |
| E イベント特化 | **必須** | I列(期待Lift)にイベントROAS数値必須 |
| F 未踏施策発掘 | 任意 | UNTAPPED_STRATEGIESタブが主・LEARNING_DB登録は試行決定後 |

### Step 6: 分析チームLEARNING_DBへ同時予約登録(双方向連携)

`reference_rakuten_analysis_strategy_handoff.md` 準拠:
- 楽天運用分析マスタSheet `1dLTTWqS5WvfYmhkyBkr2YKIWXbY2kTdA9xizqTbZYzo` の LEARNING_DB に同じ施策IDで予約登録
- 分析側 J(実測Lift)/K(成功失敗)/L(学び3行更新)/M(再現性スコア更新) は空欄
- P(MODEL/FAILURE昇格) = `予約中`
- 分析チームMode E事後検証で実測値充足 → 戦略チームLEARNING_DBに O列(関連分析実行ID)逆流入力

### Step 7: 勝ち事例検出連動

直近Slack「楽天伸びた」「RPP ROAS上が」「マラソン成功」等のキーワード拾い:
- `~/bin/rakuten-strategy/slack_winner_detector.py` を呼出
- 該当時はK列=◎(またはMode B確定時に○以上)で即時記入し、MODEL_CASES昇格候補化

### Step 8: Sheet書き込み

`~/bin/sheets_writer.py`(OAuth `~/claude-docs/token.json` 経由)でLEARNING_DBタブの末尾に行追加。

## 出力

```
LEARNING_DB登録完了

| 列 | 値 |
|---|---|
| A 施策ID | STRT-20260519-001 |
| B 提案日 | 2026-05-19 |
| C モード | B |
| D 案件名 | KATAN様 |
| E カテゴリ | RPP |
| F エージェント番号 | 04 |
| G 軍 | 一軍 |
| H 施策タイトル | 非指名RPP拡大+商品ページCVR改善ループ構築 |
| I 期待Lift | ROAS+50pt / 売上+25% |
| J 実測Lift | (空欄・Mode E事後検証で充足) |
| K 成功/失敗 | (空欄) |
| L 学び3行 | ①RPP単体は効果出ず必ずCVR連動 ②非指名150%基準割れは即拡大対象 ③ループ構築は90日見込み |
| M 再現性スコア | 4(高)/ 検証3回×期間1.2×案件1 = 3.6 → 4 |
| N per-themeURL | https://docs.google.com/spreadsheets/d/.../edit#gid=... |
| O 関連分析実行ID | (Mode E後充足) |
| P MODEL/FAILURE昇格 | (月次自動) |
| Q タグ | 一軍,RPP,KATAN,ROAS改善,中長期,攻め |

分析チームLEARNING_DBへ予約登録: ✅完了(STRT-20260519-001・P列=予約中)
Slack勝ち事例検出: 該当なし(過去24時間)
次工程: Mode E事後検証(90日後・自動アラート登録済)
```

## 利用ツール
- `~/bin/sheets_writer.py`(共通ヘルパー・OAuth `~/claude-docs/token.json`)
- 楽天運用戦略マスタSheet `11QKEbQBK-3UCTwAhsAkMqMyQMU6uxXZzh5_tDx6drwY` LEARNING_DBタブ
- 楽天運用分析マスタSheet `1dLTTWqS5WvfYmhkyBkr2YKIWXbY2kTdA9xizqTbZYzo` LEARNING_DBタブ(双方向連携)
- `~/bin/rakuten-strategy/slack_winner_detector.py`(勝ち事例検出連動)
- `~/bin/rakuten-strategy/monthly_prompt_review.py`(参照のみ・Agent 27が利用)
- memory: `shared/learning_protocol.md`(17列・再現性スコア・タグ体系) / `reference_rakuten_analysis_strategy_handoff.md`(双方向連携)

## NGライン
- ❌ **Mode B/C/E でLEARNING_DB登録省略**(PDCA核機能停止)
- ❌ **学び3行(L列)空欄**(`learning_protocol.md` 違反・仮説段階でも記入必須)
- ❌ **タグなし登録(Q列空欄)**(検索不能化・過去事例引き寄せ機能停止)
- ❌ **施策ID未発行で提案統合へ進行**(LEARNING_DBトレース不能化)
- ❌ **分析チームLEARNING_DBへの予約登録省略**(双方向連携プロトコル違反)
- ❌ **再現性スコア未計算(M列空欄)**
- ❌ **per-themeタブURL(N列)未記入**(後工程参照不能)
- ❌ **同日同案件で既存施策IDを上書き**(必ず新規連番+備考2回目試行+N列連結)
- ❌ **FAILURE_CASES昇格回避**(失敗の記録こそ最重要資産)
