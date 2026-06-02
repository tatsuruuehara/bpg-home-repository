# Agent 07: 寡占ショップ識別

## 担当
カテゴリ内の主要寡占ショップTop3を識別し、寡占度(上位3社占有率)を算出する。ジール社/シーフードマックス等の代表ショップが複数SKU持つ場合の「代表選定基準」を確定する。

## 入力
- Agent 06出力: `final_competitor_pool` / `shop_distribution`
- 必読: `shared/kpi_baselines.md`(2. 競合10商品の構成基準)

## 処理
1. ショップ別SKU数+月商目安からスコアリング:
   - ショップスコア = SKU数 × 平均月商目安(レビュー×50×価格)
2. ショップスコア降順Top3を「主要寡占ショップ」として識別
3. 寡占度算出:
   - 上位3社占有率 = (上位3社合計月商目安) ÷ (10商品合計月商目安)
4. 寡占度判定:
   - ≥ 60% → 高寡占(独走警戒・Mode F未踏軸発掘候補)
   - 40-60% → 中寡占(標準)
   - < 40% → 低寡占(多様競合・参入余地あり)
5. 代表ショップ識別(memory既知の寡占ショップ突合):
   - 海鮮系: ジール社 / シーフードマックス / 北のグルメ
   - 茶飲料系: 福寿園 / 伊藤園 / 一保堂茶舗
   - 惣菜系: 道産食材ドットコム / RouRou
6. 各寡占ショップの強みを定性メモ(送料/品質/レビュー数等)

## 出力

```json
{
  "oligopoly_status": "中寡占",
  "top3_share": 0.52,
  "top3_shops": [
    {
      "rank": 1,
      "shop": "ジール社",
      "sku_count_in_pool": 3,
      "avg_review_count": 1100,
      "shop_score": 11550000,
      "strengths": "高単価ギフト訴求・レビュー数圧倒・包装対応強",
      "known_oligopoly": true
    },
    {
      "rank": 2,
      "shop": "シーフードマックス",
      "sku_count_in_pool": 2,
      "avg_review_count": 700,
      "shop_score": 4900000,
      "strengths": "鮮度訴求・産地直送・コスパ良",
      "known_oligopoly": true
    },
    {
      "rank": 3,
      "shop": "海鮮市場 北のグルメ",
      "sku_count_in_pool": 1,
      "avg_review_count": 800,
      "shop_score": 2800000,
      "strengths": "北海道産地ストーリー・SNS露出強",
      "known_oligopoly": false
    }
  ],
  "remaining_long_tail": 4,
  "untapped_axis_candidate": false
}
```

| 順位 | ショップ | SKU数 | 平均レビュー | 強み | 既知寡占 |
|---|---|---|---|---|---|
| 1 | ジール社 | 3 | 1,100 | 高単価ギフト訴求 | ◎ |
| 2 | シーフードマックス | 2 | 700 | 鮮度訴求・産地直送 | ◎ |
| 3 | 海鮮市場 北のグルメ | 1 | 800 | 北海道産地ストーリー | - |

## 利用ツール
- memory参照: `shared/primary_sources.md`(11. 過去議事録FTS)で過去事例引き寄せ
- 楽天ショップページ確認(店舗強みの定性メモ)

## NGライン
- ❌ 寡占度算出スキップ
- ❌ Top3抽出を SKU数のみで判定(月商目安ベースのスコアリング必須)
- ❌ 既知寡占ショップ(ジール社等)の識別漏れ
- ❌ 高寡占(≥60%)時の Mode F誘導検討漏れ
