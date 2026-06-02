# 楽天運用戦略チーム PDCA学習DB運用プロトコル

楽天運用戦略チームの継続学習DBの運用ルール。`rakuten-analysis-team` の learning_protocol を戦略チーム用にカスタマイズ。

## 学習DBの2層構造

### Layer A: 戦略チーム独自LEARNING_DB(本ドキュメント主対象)
- **格納**: 楽天運用戦略マスタSheet `11QKEbQBK-3UCTwAhsAkMqMyQMU6uxXZzh5_tDx6drwY` の `LEARNING_DB` タブ
- **責務**: 提案した施策の「期待Lift / 実測Lift / 学び3行」を時系列蓄積
- **オーナー**: 戦略チーム(Agent 23)

### Layer B: 分析チームLEARNING_DB(参照のみ)
- **格納**: 楽天運用分析マスタSheet `1dLTTWqS5WvfYmhkyBkr2YKIWXbY2kTdA9xizqTbZYzo` の `LEARNING_DB` タブ
- **責務**: 分析チームMode E事後検証の実測値充足
- **使い分け**: 施策ID `STRT-YYYYMMDD-###` で双方向リンク(`reference_rakuten_analysis_strategy_handoff.md` 参照)

## LEARNING_DB 17列構造(戦略チーム独自)

| 列 | カラム | 必須 | 説明 |
|---|---|---|---|
| A | 施策ID | ◎ | `STRT-YYYYMMDD-###` |
| B | 提案日 | ◎ | YYYY-MM-DD |
| C | モード | ◎ | A/B/C/D/E/F |
| D | 案件名 | ◎ | |
| E | カテゴリ | ◎ | SEO/RPP/TDA/CRM/イベント/CVR/オペ等 |
| F | エージェント番号 | ◎ | 提案元(03-18) |
| G | 軍 | ◎ | 一軍/二軍/三軍/別枠 |
| H | 施策タイトル | ◎ | 50字以内 |
| I | 期待Lift | ◎ | 売上/CVR/ROAS等の数値仮説 |
| J | 実測Lift | △ | Mode E事後検証で充足 |
| K | 成功/失敗 | △ | ◎/○/△/× |
| L | 学び3行 | ◎ | 必須3行 |
| M | 再現性スコア | ◎ | 1-5 |
| N | per-themeURL | ◎ | |
| O | 関連分析実行ID | △ | 分析チームLEARNING_DB相互参照 |
| P | MODEL/FAILURE昇格 | △ | 月次自動 |
| Q | タグ | ◎ | 検索用カンマ区切り |

## 再現性スコア計算式(楽天運用戦略版)

```
スコア = (検証回数) × (適用期間) × (案件数)

検証回数: 1=1 / 2-3=2 / 4-5=3 / 6+=4
適用期間: <14日=0.5 / 14-30=1 / 30-90=1.2 / 90+=1.5
案件数  : 1=1 / 2=2 / 3+=3

正規化:
  積>=12 → 5(極高再現性・楽天運用ベストプラクティス候補)
  9-11  → 4(高)
  6-8   → 3(中)
  3-5   → 2(低)
  3未満 → 1(参考のみ)
```

## MODEL_CASES / FAILURE_CASES 自動昇格基準

月次15日 `~/bin/rakuten-strategy/pattern_consolidator.py` で自動実行:

### MODEL_CASES昇格条件
- M列(再現性スコア) ≥ 4
- K列 = ◎ or ○
- 実測Lift > 期待Liftの80%以上

### FAILURE_CASES昇格条件
- K列 = ×
- Q列(タグ)で同類失敗が2件以上累積
- 期待Liftに対し実測Liftが20%未満

### 昇格時の挙動
- LEARNING_DB P列に `MODEL` or `FAILURE` 記入
- MODEL_CASES / FAILURE_CASESタブに行複製
- Slack DMで猿川に昇格件数通知

## モード別の登録対応

| Mode | LEARNING_DB登録 | 備考 |
|---|---|---|
| A 新規提案 | 任意 | 受注後に発行(`STRT-YYYYMMDD-###`予約) |
| B 月次レビュー | **必須** | 提案する全施策に施策ID発行 |
| C fuuz自社深掘り | **必須** | |
| D 論点壁打ち | 任意 | 戦略変更を伴う場合は登録 |
| E イベント特化 | **必須** | イベント別ROAS実測必須 |
| F 未踏施策発掘 | 任意 | UNTAPPED_STRATEGIESタブが主 |

## タグ運用ルール(Q列)

### 軍系
`一軍` / `二軍` / `三軍` / `別枠`

### 打ち手カテゴリ系
`SEO` / `RPP` / `TDA行動` / `TDA検索KW` / `カート` / `イベント` / `KPI` / `アフィリエイト` / `アメブロ` / `CRM` / `顧客分析` / `クロスセル` / `CVR改善` / `RMS` / `受注処理` / `レビュー`

### 案件系
`fuuz海鮮` / `fuuz銀座華茶` / `fuuz百福堂` / `fuuz極沼` / `{顧客名}`

### 効果系
`即効性` / `中長期` / `差別化` / `防衛` / `攻め` / `ROAS改善` / `CVR改善` / `客単価UP` / `新規獲得` / `LTV向上`

### 失敗系
`月商楽観バイアス` / `ROAS基準割れ` / `イベント未参加` / `スマホ未最適化` / `カテゴリミスマッチ`

**タグなし登録は禁止**

## 過去事例マッチング(Agent 20)

各実行時に以下を必ず検索:

1. **MODEL_CASES**: 類似施策で成功した過去Top5(Jaccard類似度+タグマッチ)
2. **FAILURE_CASES**: 類似施策で失敗した過去Top5
3. **LEARNING_DB**: 過去30日の同カテゴリ実行Top10

出力フォーマット:
```
| 施策ID | 案件名 | カテゴリ | 期待Lift | 実測Lift | 学び3行 | 類似度% |
```

## 月次プロンプト改訂(Agent 27 + monthly_prompt_review.py)

月次1日 `~/bin/rakuten-strategy/monthly_prompt_review.py` 自動実行(既存):

1. 27エージェントのプロンプト本体をGemini(gemini-2.5-pro)へ投入
2. 前月のLEARNING_DB全行+MODEL/FAILURE_CASES新規昇格行を文脈付与
3. Gemini提案 → Agent 27の差分判定 → PROMPT_REVISION_LOGへ追記
4. ユーザー承認後にプロンプトファイル直接編集

## 双方向連携(分析チームとの連結)

`reference_rakuten_analysis_strategy_handoff.md` 準拠:

### 戦略→分析
- Agent 19+24: 決定した施策に `STRT-YYYYMMDD-###` 発行 → 分析チームLEARNING_DBへ予約登録(J/K/L/M列空欄+P列=`予約中`)

### 分析→戦略(逆流)
- 分析チームMode E事後検証完了 → 戦略チームLEARNING_DBにも実測Lift記入(O列に分析実行ID記入)
- 月次15日pattern_consolidator.pyで両DB同期

## NGライン

- ❌ タグなし登録
- ❌ 学び3行(L列)空欄
- ❌ 施策ID未発行での提案
- ❌ FAILURE_CASES昇格回避(失敗の記録こそ最重要資産)
- ❌ Mode B/C/E で LEARNING_DB登録省略
- ❌ プロンプト改訂をPROMPT_REVISION_LOGに残さず実施

## 関連memory
- [[reference_rakuten_strategy_team]]
- [[reference_rakuten_analysis_strategy_handoff]]
- [[reference_rakuten_analysis_team]] — 構造類似先(分析チーム)
- [[reference_rakuten_product_research_team]] — 構造類似先(商品開発リサーチチーム)
