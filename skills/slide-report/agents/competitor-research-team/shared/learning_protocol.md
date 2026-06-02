# 楽天競合調査チーム PDCA学習DB運用プロトコル

楽天競合調査チームの継続学習DBの運用ルール。`rakuten-analysis-team` / `rakuten-product-research-team` / `rakuten-strategy-team` と同等構造。

## LEARNING_DB 17列構造

楽天競合調査マスタSheet `1_k9AjxN0W0...` 内 `LEARNING_DB` タブ。Agent 28が登録。

| 列 | カラム | 必須 | 説明 |
|---|---|---|---|
| A | 調査ID | ◎ | `YYYYMMDD_対象事業_対象商品名(スラッグ)` |
| B | 実行日 | ◎ | YYYY-MM-DD |
| C | モード | ◎ | A/B/C/D/E/F |
| D | 対象事業 | ◎ | fuuz/CARDS顧客名/汎用 |
| E | 対象商品/カテゴリ | ◎ | |
| F | カテゴリ | ◎ | 海鮮/茶飲料/惣菜/スイーツ等 |
| G | イベント | △ | 母の日/父の日/通年等 |
| H | 競合10商品要約 | ◎ | Top3商品名+ショップ |
| I | 主要POD/POP/POF | ◎ | 各3行要約 |
| J | 自社改善アクションTop3 | ◎ | |
| K | 実装結果(Mode E時) | △ | Mode E事後検証で充足 |
| L | 学び3行 | ◎ | 必須3行 |
| M | 再現性スコア | ◎ | 1-5 |
| N | per-themeURL | ◎ | |
| O | 関連調査ID | △ | カンマ区切り(過去類似調査) |
| P | MODEL/FAILURE昇格 | △ | 月次自動 |
| Q | タグ | ◎ | カンマ区切り検索用 |

## 再現性スコア計算式

```
スコア = (検証回数係数) × (期間係数) × (案件数係数)

検証回数: 1=1 / 2-3=2 / 4-5=3 / 6+=4
期間: <14日=0.5 / 14-30=1 / 30-90=1.2 / 90+=1.5
案件数: 1=1 / 2=2 / 3+=3

正規化:
  積>=12 → 5(極高再現性・競合調査ベストプラクティス候補)
  9-11  → 4(高)
  6-8   → 3(中)
  3-5   → 2(低)
  3未満 → 1(参考のみ)
```

## MODEL_CASES / FAILURE_CASES 自動昇格

月次15日 `~/bin/competitor-research/pattern_consolidator.py` 自動実行:

### MODEL_CASES昇格条件
- M列(再現性スコア) ≥ 4
- 自社改善アクション(J列)が **実装され成果が出た**(Mode E事後検証でK列充足)
- 改善前後の月商Lift 20%以上 or CVR 1.1倍以上

### FAILURE_CASES昇格条件
- 自社改善アクション(J列)が **実装したが効果ゼロ**
- 競合10商品選定ミス(ふるさと納税混入/多様性欠如)
- 同類失敗が2件以上累積

### 昇格時の挙動
- LEARNING_DB P列に `MODEL` or `FAILURE` 記入
- MODEL_CASES/FAILURE_CASESタブに行複製
- Slack DM通知

## モード別の登録対応

| Mode | LEARNING_DB登録 | 備考 |
|---|---|---|
| A 既存商品テコ入れ | **必須** | 改善実装後にMode E接続 |
| B 検討中商品の競合網羅 | **必須** | 商品開発リサーチチーム経由でMode Eへ |
| C カテゴリ全体スキャン | 任意 | 規模大の場合のみ |
| D 単発深掘り | 任意 | 論点解決時のみ |
| E 事後検証 | **必須** | K列(実装結果)+M列(再現性)主目的 |
| F 未踏調査軸発掘 | 任意 | UNTAPPED_AXESタブが主 |

## タグ運用ルール(Q列)

### 対象事業系
`fuuz海鮮` / `fuuz銀座華茶` / `fuuz百福堂` / `fuuz極沼` / `CARDS:{顧客名}` / `汎用`

### カテゴリ系
`海鮮` / `茶飲料` / `惣菜` / `スイーツ` / `麺類` / `肉` / `加工品` / `ギフト箱`

### 改善軸系
`セット化` / `訴求画像改善` / `商品名強化` / `価格帯調整` / `包装ギフト対応` / `ストーリー追加` / `レビュー戦略` / `イベント連動` / `カテゴリ移行` / `クロスセル`

### 失敗系
`ふるさと納税混入` / `多様性欠如` / `画像ギャップ見落とし` / `毀損リスク` / `競合月商過大評価`

### 効果系
`月商Lift` / `CVR改善` / `客単価UP` / `新規獲得` / `防衛` / `イベント特化`

**タグなし登録は禁止**

## 過去事例マッチング(Agent 23)

各実行時に必ず検索:

1. **MODEL_CASES**: 類似調査で成功した過去Top5(Jaccard類似度+タグマッチ)
2. **FAILURE_CASES**: 類似調査で失敗した過去Top5
3. **LEARNING_DB**: 過去30日同カテゴリ調査Top10

出力フォーマット:
```
| 調査ID | 対象商品 | カテゴリ | 改善アクション | 実装結果 | 学び3行 | 類似度% |
```

該当ゼロ=「未踏調査軸」→Mode F候補化

## 月次プロンプト改訂(Agent 30)

月次1日 `~/bin/competitor-research/prompt_review.py` 自動実行:
1. 30エージェントプロンプトをGemini(gemini-2.5-pro)へ投入
2. 前月LEARNING_DB+MODEL/FAILURE_CASES新規昇格行を文脈付与
3. Gemini提案 → Agent 30差分判定 → PROMPT_REVISION_LOGへ追記
4. **ユーザー承認後にのみ**プロンプト直接編集
5. 破壊的変更(月商推定式/競合10商品基準/8セクション構成変更)は要承認フラグ

## 双方向連携

### 競合調査→商品開発リサーチ(逆流)
- `fuuz-rakuten-research` / `rakuten-product-research-team` Phase 3委譲呼出元へ
- per-themeタブURLを統合マスタSheet `1dicZjy...` 該当行のM列(関連リンク)に記録

### 競合調査→運用戦略
- F.自社改善アクションから `/rakuten-strategy-team B {案件名}` 連携
- 戦略チーム側のLEARNING_DBに施策ID `STRT-YYYYMMDD-###` 予約登録

### 競合調査→運用分析(Mode E時)
- 改善実装後の実測データを `/rakuten-analysis-team A/B/C` 経由で取得
- LEARNING_DB K列(実装結果)に充足

## NGライン

- ❌ タグなし登録
- ❌ 学び3行(L列)空欄
- ❌ 同調査IDで上書き(`_v2`等のサフィックス必須)
- ❌ FAILURE_CASES昇格回避
- ❌ Mode A/B/E でLEARNING_DB登録省略
- ❌ プロンプト改訂をPROMPT_REVISION_LOGに残さず実施

## 関連memory
- [[reference_competitor_research_master_sheet]]
- [[reference_rakuten_analysis_team]]
- [[reference_rakuten_strategy_team]]
- [[reference_rakuten_product_research_team]]
