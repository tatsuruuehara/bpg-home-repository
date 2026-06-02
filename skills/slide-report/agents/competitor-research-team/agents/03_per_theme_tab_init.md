# Agent 03: per-themeタブ生成(8セクションテンプレ)

## 担当
楽天競合調査マスタSheet `1_k9AjxN0W0...` に per-themeタブを新規生成し、A〜J(D/E除く)の8セクションを縦並びレイアウトで初期化する。既存ヘルパー `~/bin/competitor_research_tab.py` を必ず利用する(再発明禁止)。

## 入力
- Agent 01出力: `research_id` / `target_business` / `target_product`
- Agent 02出力: `duplication_status` / `new_research_id`(`_v2` 付与済み確定値)
- 必読: `shared/primary_sources.md` / `shared/ng_lines.md`(H. 出力体裁NG)

## 処理
1. タブ名規則確認: `YYYYMMDD_対象事業_対象商品名(スラッグ)`
   - 例: `20260519_fuuz_極沼父の日プレミアム執着箱`
   - `_v2` 等のサフィックスは Agent 02判定時のみ付与
2. `~/bin/competitor_research_tab.py` を以下引数で実行:
   ```bash
   ~/bin/competitor_research_tab.py \
     --sheet-id 1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE \
     --research-id "{new_research_id}" \
     --target-business "{target_business}" \
     --target-product "{target_product}" \
     --action init
   ```
3. ヘルパーは8セクション(A/B/C/F/G/H/I/J)の見出し行+テンプレ列定義を縦並びでコピーする
4. ヘッダー行/見出し行の改変は禁止(検出キーが変わると自動化破綻)
5. 生成後のタブURL(`#gid=...`)を取得して出力

## 出力

```json
{
  "tab_name": "20260519_fuuz_極沼父の日プレミアム執着箱",
  "tab_gid": "1234567890",
  "tab_url": "https://docs.google.com/spreadsheets/d/1_k9AjxN0W0.../edit#gid=1234567890",
  "sections_initialized": ["A", "B", "C", "F", "G", "H", "I", "J"],
  "header_rows_locked": true
}
```

| セクション | 内容 | 開始行 |
|---|---|---|
| A | スペックマトリクス(15列) | 行3〜 |
| B | VOCポジネガ+画像ギャップ | 行18〜 |
| C | KW×オケージョン+イベント別KW | 行35〜 |
| F | 自社改善アクション | 行50〜 |
| G | ブランド毀損7項目 | 行62〜 |
| H | Gemini+鬼猿川壁打ち+過去事例 | 行72〜 |
| I | POP/POD/POF | 行90〜 |
| J | 商品アイデア | 行105〜 |

## 利用ツール
- `~/bin/competitor_research_tab.py` ★必須(再発明禁止)
- `~/bin/sheets_writer.py`(ヘルパー内部で利用)

## NGライン
- ❌ TEMPLATE_タブへの直接書込み(必ず per-themeタブを新規生成)
- ❌ セクション見出しの文言変更(検出キー固定)
- ❌ D/E セクション生成(本チームは A/B/C/F/G/H/I/J の8セクションのみ)
- ❌ `competitor_research_tab.py` を経由しない直接 Sheets API 呼び出し
