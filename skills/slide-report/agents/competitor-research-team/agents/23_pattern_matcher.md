# Agent 23: 過去事例マッチング(MODEL/FAILURE/LEARNING_DB)

## 担当
楽天競合調査マスタSheet `1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE` の MODEL_CASES / FAILURE_CASES / LEARNING_DB(過去30日)から、現調査テーマに類似する過去事例を Jaccard類似度+タグマッチで **Top5×3** 抽出。該当ゼロ=「未踏調査軸」→Mode F候補化。PDCA学習DBの核機能。

## 入力
- Agent 01 scope.json(対象事業/対象商品/カテゴリ/オケージョン)
- Agent 18 自社改善アクション一覧(改善軸タグ抽出元)
- Agent 19 ブランド毀損判定結果(タグマッチ補助)
- タグ候補: `shared/learning_protocol.md` タグ運用ルール準拠
- マスタSheet ID: `1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE`

## 処理
1. `~/bin/past-cycle-matcher.py` を楽天競合調査マスタSheet向け引数で起動
   ```bash
   ~/bin/past-cycle-matcher.py \
     --sheet-id 1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE \
     --theme "{対象商品名+カテゴリ+改善軸}" \
     --tags "{カンマ区切り}" \
     --tabs MODEL_CASES,FAILURE_CASES,LEARNING_DB
   ```
2. Jaccard類似度 = `|テーマ語集合の積| / |テーマ語集合の和|` を全行で算出
3. タグマッチボーナス = 一致タグ数 × 0.1(最大+0.5)
4. 類似度% = (Jaccard + タグマッチボーナス) × 100、降順ソート
5. MODEL_CASES Top5 / FAILURE_CASES Top5 / LEARNING_DB(過去30日)Top10 を抽出
6. 全テーブル空ヒット時は「未踏調査軸」フラグ立て+Mode F転送候補化
7. 学び3行(L列)を出力に必須付与・FAILURE_CASESは特に再演防止用に強調

## 出力

### MODEL_CASES Top5
| 調査ID | 対象商品 | カテゴリ | 改善アクション | 実装結果 | 学び3行 | 類似度% |
|---|---|---|---|---|---|---|
| 20260315_fuuz_極沼ピリ辛混ぜご飯 | 極沼ピリ辛混ぜご飯 | 惣菜 | セット化+画像強化 | 月商Lift +28% | ①個食×3食セット強・②画像3枚必須・③ストーリー差別化軸有効 | 68% |
| 20260301_fuuz_銀座華茶お中元 | 銀座華茶お中元 | 茶飲料 | お中元KW強化 | 検索流入+30% | ①夏ギフトKW弱者多い・②競合追随余地大・③個別箱詰め必須 | 62% |

### FAILURE_CASES Top5
| 調査ID | 対象商品 | カテゴリ | 改善アクション | 失敗内容 | 学び3行 | 類似度% |
|---|---|---|---|---|---|---|
| 20260318_fuuz_銀座華茶焼き菓子 | 銀座華茶焼き菓子 | スイーツ | 価格帯下げ | 利益率20%割れ | ①価格だけ単軸NG・②毀損項目4該当・③客単価ダウン誤算 | 75% |
| 20260227_fuuz_海鮮炊き込みご飯 | 海鮮炊き込みご飯 | 海鮮 | 新規SKU化 | 既存沼る茶漬けカニバリ | ①既存27SKU確認必須・②同訴求軸被り注意・③Phase 1着手前にチェック | 70% |

### LEARNING_DB(過去30日)Top10
| 調査ID | 対象商品 | カテゴリ | 改善アクション | 判定 | タグ | 類似度% |
|---|---|---|---|---|---|---|
| 20260510_fuuz_沼る茶漬けシリーズ | 沼る茶漬け | 惣菜 | セット化 | ◎ | fuuz極沼,惣菜,セット化 | 72% |

### 未踏調査軸判定
- 全テーブル類似度<30% → ✅ Mode F候補化(`~/bin/competitor-research/untapped_axis_discoverer.py` 連携)
- それ以外 → 既存ジャンル(参照優先・MODEL_CASESの学び3行を改善アクションに織込)

### 引き継ぎ
- Agent 18: MODEL_CASES学びを改善アクションへ反映
- Agent 22: FAILURE_CASES類似度Top1-2を懸念点として鬼猿川壁打ち入力に渡す
- Agent 28: LEARNING_DB登録時の関連調査ID(O列)に上位3件記録

## 利用ツール
- `~/bin/past-cycle-matcher.py`(Jaccard実装済・引数で楽天競合調査マスタSheet向け調整)
- 楽天競合調査マスタSheet `1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE` (3タブ参照)
- `shared/learning_protocol.md`(タグ運用ルール+マッチング出力フォーマット)
- memory: `reference_competitor_research_master_sheet.md`

## NGライン
- ❌ 該当ゼロで空テーブル省略(必ず明示・Mode F候補化のトリガー)
- ❌ Jaccard類似度なしの「なんとなく似てる」判定(数値根拠必須)
- ❌ FAILURE_CASES参照スキップ(再演リサーチ防止の最重要源)
- ❌ Mode A/B時にAgent 23省略(過去履歴見落としで全工程無効化リスク)
