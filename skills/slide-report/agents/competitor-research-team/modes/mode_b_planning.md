# Mode B: 自社検討中商品の競合網羅

商品開発リサーチ中の検討商品について競合10商品深掘り。`$ARGUMENTS` 例: `B "極沼父の日プレミアム執着箱" "父の日"`

## 用途
- `/fuuz-rakuten-research` `/rakuten-product-research-team` Phase 3からの委譲呼出
- 検討中商品の競合実態解明
- 商品仕様fix前の精度向上

## 実行Agent
Mode Aと同じ(01-28)

## ワークフロー

### Step 1: 委譲元判定
- ユーザー直接起動 or 商品開発リサーチチーム経由か確認
- 委譲経由なら統合マスタSheet `1dicZjy...` の該当行を Read
- per-themeタブURLを呼び出し元のM列(関連リンク)に記録予約

### Step 2-9: Mode Aと同一フロー

### Step 10: 委譲元への結果連結
Agent 27で:
- 統合マスタの該当per-themeタブURLを記録
- 商品開発リサーチチームのPhase 4(KW空白抽出)以降に引き継ぎ

## Mode Aとの差分
- 対象=既存SKUではなく**検討中商品**
- 改善アクションは「商品設計フィードバック」として商品開発側に逆流
- LEARNING_DBタグに `委譲呼出` 付与

## NGライン
- ❌ 委譲元への結果連結漏れ(per-themeタブURL記録なし)
- ❌ 商品仕様fix前の毀損7項目チェック省略
