# 一次ソースINDEX

楽天競合調査チーム全エージェントが参照すべき一次ソース。

## 1. 楽天市場(競合実態の根本)

- 検索: `https://search.rakuten.co.jp/search/mall/{KW}/`
- ランキング: `https://ranking.rakuten.co.jp/daily/{cat-id}/`
- カテゴリ別: `https://www.rakuten.co.jp/category/{cat-id}/`
- レビュー: 各商品ページの `review.rakuten.co.jp/item/...`
- ふるさと納税除外フィルタ: URL末尾に `&f=2` 付与

## 2. 楽天競合調査マスタSheet

- Sheet ID: `1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE`
- URL: https://docs.google.com/spreadsheets/d/1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE/edit
- 固定タブ:
  - `索引` (gid=1560541689)
  - `TEMPLATE_A_スペックマトリクス` 〜 `TEMPLATE_J_商品アイデア` (8枚)
- per-themeタブ: `YYYYMMDD_対象事業_対象商品名(スラッグ)`
- 新規タブ(PDCA・2026-05-19):
  - `LEARNING_DB` / `MODEL_CASES` / `FAILURE_CASES` / `UNTAPPED_AXES` / `PROMPT_REVISION_LOG`

## 3. 既存ヘルパースクリプト(継承)

| ツール | パス | 用途 |
|---|---|---|
| per-themeタブ生成 | `~/bin/competitor_research_tab.py` | A〜J 8セクション縦並び+索引更新 |
| 楽天月商推定 | `~/bin/competitor_review_estimator.py` | 直近30日postDate実取得→月商推定 |
| Sheets共通 | `~/bin/sheets_writer.py` | OAuth `~/claude-docs/token.json` |

### competitor_review_estimator.py の主要関数
- `estimate(label, shop_item_id, price)` — 単体月商推定
- `find_shop_item_id(keyword, shop_id)` — ショップ内検索
- `identify_by_title(ids, keywords)` — タイトルマッチング

## 4. 設計起点(松下作成シート)

- お茶漬けギフト案件: `144Y2nkb919ZfqdPXsdMV-GNNWaVUX9IBav8RsotxhEE`
- 「画像ギャップ専用列」「推しポイント≒競合POD列」「イベント別KW」は本シート由来

## 5. 既存ラインアップmemory(fuuz案件時 Agent 04)

- `reference_fuuz_existing_lineup.md` (27SKU・月次自動更新)
- 月次更新: launchd `com.sarukawa.fuuz-lineup-update`

## 6. ブランド戦略Doc(fuuz案件時 Agent 19)

- `reference_brandport_brand_strategy.md`
- 百福堂/極沼/銀座華茶/NAGARA保留+3フィルター

## 7. 楽天運用戦略マスタSheet(Phase 7.5連携)

- ID: `11QKEbQBK-3UCTwAhsAkMqMyQMU6uxXZzh5_tDx6drwY`
- per-themeタブのF.自社改善アクションから戦略チームMode B連携

## 8. 楽天運用分析マスタSheet(Mode E連携)

- ID: `1dLTTWqS5WvfYmhkyBkr2YKIWXbY2kTdA9xizqTbZYzo`
- 改善アクション実装後の実測データ取得元

## 9. 楽天商品開発リサーチチーム統合マスタSheet(Phase 3委譲元)

- ID: `1dicZjy9UR5O51rwAke09CJCZU5IWXMmBTh8nyOp3l2Q`
- 統合マスタ`/per-themeタブ`/Go企画マスタ から連結

## 10. Amazon競合調査マスタSheet(並走運用)

- ID: `18G468RHedE29FUNdzdnbAaf6mLzfWtg5S_3WSpsB4_I`

## 11. 過去議事録(Obsidian)

- Vault: `~/Obsidian/CARDS/`
- SQLite FTS5全文検索: `~/bin/obsidian-fts/`

## 12. 楽天公式ドキュメント

- 楽天大学
- RMS変更履歴
- 楽天ニュース(イベント告知)

## NGライン

- ❌ ふるさと納税URL混入(`&f=2`必須)
- ❌ TEMPLATE_タブへの直接書込み
- ❌ レビュー数なきものの月商推定(定性推定禁止)
- ❌ Sheet IDのハードコード忘れ(competitor_research_tab.py引数経由必須)
