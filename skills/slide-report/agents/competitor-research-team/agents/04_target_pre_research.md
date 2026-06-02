# Agent 04: 対象商品/カテゴリ事前リサーチ

## 担当
競合10商品抽出に先立ち、対象商品/カテゴリの「自社現状」と「市場ポジション」を把握する。fuuz案件時は既存ラインアップ27SKUカニバリチェック+ブランド配属確認を必須実施する。

## 入力
- Agent 01出力: `target_business` / `target_product` / `category` / `fuuz_sub_brand`
- fuuz案件時の必読memory:
  - `reference_fuuz_existing_lineup.md`(27SKU)
  - `reference_brandport_brand_strategy.md`(ブランド戦略3フィルター)
  - `feedback_check_existing_lineup_first.md`(H1海鮮炊き込みご飯事故学習)
- 必読: `shared/kpi_baselines.md`

## 処理
1. 対象商品の基本仕様確認:
   - 価格帯/想定容量/カテゴリ/想定オケージョン
   - Mode A(既存) → 自社楽天ページから取得
   - Mode B(検討中) → 企画書/打診Doc から取得
2. **fuuz案件時のカニバリチェック(必須)**:
   - `reference_fuuz_existing_lineup.md` 27SKU をスキャン
   - 「沼る混ぜ込みご飯の素」「沼る茶漬け」「沼る肴」シリーズ等の強カニバリゾーン突合
   - 同一サブブランド内で類似価格帯/容量/POD のSKU検出時は Agent 19 へカニバリ警告フラグを渡す
3. **fuuz案件時のブランド配属確認**:
   - `reference_brandport_brand_strategy.md` 3フィルター適用(コンセプト核/ターゲット/世界観)
   - 配属候補ブランド(百福堂/極沼/銀座華茶/NAGARA保留)を提案
4. 市場ポジション仮説立て:
   - カテゴリ規模/主要KW想定/想定競合ショップ Top3〜5
5. Agent 05へ渡す「検索KW候補」を3-5本出力

## 出力

```json
{
  "target_summary": {
    "price_range": "5,000-8,000円",
    "volume": "300g×3パック",
    "category": "海鮮ギフト",
    "occasion": "父の日"
  },
  "cannibalize_check": {
    "fuuz_lineup_scanned": true,
    "conflict_skus": [
      {"sku": "沼る肴 海鮮3種セット", "brand": "極沼", "risk_level": "中"}
    ],
    "warning_flag_for_agent_19": true
  },
  "brand_assignment": {
    "recommended_brand": "極沼",
    "filters_passed": ["コンセプト核", "ターゲット", "世界観"]
  },
  "search_kw_candidates": ["父の日 海鮮 ギフト", "父の日 おつまみ", "父の日 海鮮セット", "海鮮 プレミアム ギフト", "父の日 高級 海鮮"]
}
```

| 項目 | 結果 | 出典 |
|---|---|---|
| 価格帯 | 5,000-8,000円 | 企画書 |
| カニバリリスク | 中(1SKU) | reference_fuuz_existing_lineup.md |
| ブランド配属 | 極沼 | reference_brandport_brand_strategy.md |
| 検索KW候補 | 5本 | 仮説立て |

## 利用ツール
- memory参照: `reference_fuuz_existing_lineup.md` / `reference_brandport_brand_strategy.md` / `feedback_check_existing_lineup_first.md`
- 楽天検索(自社ページ確認時)

## NGライン
- ❌ fuuz案件で既存ラインアップ27SKU確認スキップ(H1海鮮炊き込みご飯事故再発)
- ❌ ブランド配属確認なしで商品リサーチ進行
- ❌ 検索KW候補1-2本のみで Agent 05へ渡す(最低3本)
- ❌ カニバリSKU検出時の Agent 19 へのフラグ転送漏れ
