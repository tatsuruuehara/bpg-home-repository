# Agent 05: 楽天競合10商品抽出(ふるさと納税除外)

## 担当
楽天市場の販売実績ランキング+カテゴリ別売れ筋から、対象商品と比較すべき競合10商品を抽出する。ふるさと納税は完全除外(`&f=2` 必須)。自社商品は競合No=0として記録(競合プールから除外)。

## 入力
- Agent 04出力: `search_kw_candidates` 3-5本 / `target_product` / `category`
- 必読: `shared/kpi_baselines.md`(2. 競合10商品の構成基準) / `shared/ng_lines.md`(A. 競合10商品プールのNGライン)
- 必読memory: `feedback_rakuten_revenue_estimation.md`

## 処理
1. 検索URL組み立て(ふるさと納税除外フィルタ `&f=2` 必須):
   ```
   https://search.rakuten.co.jp/search/mall/{KW}/?f=2
   ```
2. 各KWで上位30商品を取得し、以下基準でフィルタリング:
   - **除外**: ふるさと納税(`f=2` で1次除外+URL末尾 `furusato` 文字列で2次チェック)
   - **除外**: レビュー数ゼロ商品(月商推定不能)
   - **除外**: カテゴリ違反(対象商品と異カテゴリ)
   - **除外**: 自社商品(競合No=0として別途記録)
3. 販売実績ランキング+カテゴリ別売れ筋を併用しTop15候補を絞り込む
4. 月商推定の目安(レビュー×50×価格)で200万級候補を最低3件確保
5. 10商品候補プールを出力(Agent 06多様性チェックで最終確定)

## 出力

```json
{
  "competitor_pool": [
    {"no": 1, "shop": "ジール社", "product": "父の日 海鮮プレミアム3種", "price": 6980, "url": "https://item.rakuten.co.jp/...", "review_count": 1240, "category_match": true},
    {"no": 2, "shop": "シーフードマックス", "product": "父の日 海鮮ギフトセット", "price": 5500, "url": "...", "review_count": 890, "category_match": true},
    {"no": 3, "shop": "...", "product": "...", "price": 7200, "url": "...", "review_count": 510, "category_match": true}
  ],
  "own_product": {"no": 0, "shop": "fuuz楽天店", "product": "極沼父の日プレミアム執着箱", "url": "...", "note": "競合プール除外・参照用"},
  "excluded": {
    "furusato_count": 4,
    "zero_review_count": 2,
    "category_mismatch_count": 3
  },
  "top200_class_count": 5
}
```

| No | ショップ | 商品名 | 価格 | レビュー数 | 月商目安 |
|---|---|---|---|---|---|
| 1 | ジール社 | 父の日 海鮮プレミアム3種 | 6,980 | 1,240 | High |
| 2 | シーフードマックス | 父の日 海鮮ギフトセット | 5,500 | 890 | High |
| 3 | ... | ... | 7,200 | 510 | Mid |

## 利用ツール
- 楽天検索URL組み立て(`&f=2` 必須)
- `~/bin/competitor_review_estimator.py`(月商目安算出)
- memory参照: `feedback_rakuten_revenue_estimation.md`

## 早期中止条件
- **月商200万級競合実存3件未満 → 早期中止**(`shared/kpi_baselines.md` 3. 月商レンジ判定)
  - 該当 → ユーザーへ「市場規模不足のため対象商品の事業性再検討推奨」を提示
  - Agent 06以降をスキップし Mode F未踏軸発掘へ誘導
- ふるさと納税混入を `f=2` で除外しきれない異常検索結果 → 検索KW見直しで Agent 04 へ戻す

## NGライン
- ❌ `&f=2` パラメータ忘れ(ふるさと納税混入)
- ❌ レビュー数ゼロ商品を競合プールに混入
- ❌ 自社商品を競合扱い(必ず No=0 として別記録)
- ❌ カテゴリ違反商品の混入
- ❌ 月商200万級3件未確認のまま Agent 06 へ進行
