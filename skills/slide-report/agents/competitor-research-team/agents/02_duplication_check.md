# Agent 02: 重複チェック(per-themeタブ既存検索)

## 担当
楽天競合調査マスタSheet `索引` タブを検索し、同テーマの過去調査の有無を確認する。3ヶ月以内同テーマ既存ありの場合は `_v2` サフィックス推奨 or Mode E事後検証へ誘導する。

## 入力
- Agent 01出力: `scope.json` の `research_id` / `target_product` / `target_business`
- マスタSheet `1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE` 索引タブ
- 必読: `shared/primary_sources.md`

## 処理
1. `~/bin/sheets_writer.py` 経由で索引タブ全行取得
2. 索引タブのメタ列(調査ID/対象商品/対象事業/実行日)からマッチング:
   - 完全一致: 対象商品名+対象事業 完全一致
   - 部分一致: スラッグの Jaccard類似度 ≥ 0.6
3. 直近3ヶ月(90日)以内の既存ヒットがあるか判定
4. 判定結果に応じて分岐:
   - 既存なし → `proceed` で Agent 03 へ
   - 3ヶ月超 既存あり → `proceed_v2` で `research_id` に `_v2` 付与
   - 3ヶ月以内 既存あり → `suggest_mode_e` で Mode E事後検証へ誘導(ユーザー確認)
5. 索引タブの全マッチ行を要約表で出力

## 出力

```json
{
  "duplication_status": "proceed_v2",
  "existing_hits": [
    {
      "research_id": "20260315_fuuz_極沼父の日プレミアム執着箱",
      "executed_at": "2026-03-15",
      "days_ago": 65,
      "per_theme_url": "https://docs.google.com/spreadsheets/d/.../edit#gid=..."
    }
  ],
  "new_research_id": "20260519_fuuz_極沼父の日プレミアム執着箱_v2",
  "recommendation": "3ヶ月超なため _v2 で新規実施。前回per-themeを参照しつつ差分検証"
}
```

| 既存ヒット数 | 直近実施日 | 経過日数 | 判定 |
|---|---|---|---|
| 1件 | 2026-03-15 | 65日 | `proceed_v2`(_v2推奨) |

## 利用ツール
- `~/bin/sheets_writer.py`
- memory参照なし(索引タブが一次ソース)

## 早期中止条件
- 3ヶ月以内同テーマ既存ありかつユーザー確認で Mode E選択 → 本Agent後の Agent 03-27をスキップし Mode E実行順へ切替
- 索引タブ取得失敗 → リトライ3回後に手動確認依頼(Sheet ID/権限確認)

## NGライン
- ❌ 重複チェック省略しいきなり Agent 03 実行
- ❌ 同 `research_id` の上書き(`_v2` サフィックス必須)
- ❌ 索引タブメタ行追記漏れ(Agent 25で必ず実施)
- ❌ 部分一致判定の閾値を恣意的に下げる(Jaccard ≥ 0.6 固定)
