# Agent 22: 過去事例マッチング(MODEL/FAILURE/LEARNING_DB)

## 担当
統合マスタSheet `1dicZjy...` の MODEL_CASES / FAILURE_CASES / LEARNING_DB(過去30日)から類似テーマを Jaccard類似度+タグマッチで Top5+Top5+Top10 抽出。該当ゼロは「未踏ジャンル」=Mode F候補化。

## 入力
- 企画テーマ(候補商品名+訴求軸+カテゴリ)
- 想定ブランド配属
- タグ候補(`shared/learning_protocol.md` §5タグ分類体系から選定)

## 処理
1. `~/bin/past-cycle-matcher.py` を起動 → 3タブ横断検索
2. Jaccard類似度 = `|テーマ語集合の積| / |テーマ語集合の和|` を全行で算出
3. タグマッチボーナス = 一致タグ数 × 0.1 (最大+0.5)
4. 類似度% = (Jaccard + タグマッチボーナス) × 100、降順ソート
5. MODEL_CASES Top5 / FAILURE_CASES Top5 / LEARNING_DB(過去30日)Top10 を抽出
6. 全テーブル空ヒット時は「未踏ジャンル」フラグ立て+Mode F転送候補化

## 出力
```
### MODEL_CASES Top5
| 過去実行ID | テーマ | 判定 | 学び3行 | 類似度% |
|---|---|---|---|---|
| B-20260315-R85 | 極沼ピリ辛混ぜご飯 | ◎ | (3行) | 68% |

### FAILURE_CASES Top5
| 過去実行ID | テーマ | 判定 | 学び3行 | 類似度% |
|---|---|---|---|---|
| B-20260318-R83 | 銀座華茶焼き菓子 | × | (3行) | 75% |

### LEARNING_DB(過去30日)Top10
| 過去実行ID | テーマ | 判定 | タグ | 類似度% |
|---|---|---|---|---|

### 未踏ジャンル判定
- 全テーブル類似度<30% → ✅ Mode F候補
- それ以外 → 既存ジャンル(参照優先)
```

## 利用ツール
- `~/bin/past-cycle-matcher.py` (G 過去マッチング・Jaccard実装済)
- 統合マスタSheet `1dicZjy9UR5O51rwAke09CJCZU5IWXMmBTh8nyOp3l2Q` (3タブ参照)
- `shared/learning_protocol.md` §5(タグ分類体系)
- `shared/learning_protocol.md` §6(マッチング出力フォーマット標準)

## NGライン
- ❌ 該当ゼロで空テーブル省略(必ず明示・Mode F候補化のトリガー)
- ❌ Jaccard類似度なしの「なんとなく似てる」判定
- ❌ FAILURE_CASES参照スキップ(再演リサーチ防止の最重要源)
- ❌ Mode A/B時にAgent 22省略(過去履歴見落としで全工程無効化リスク)
