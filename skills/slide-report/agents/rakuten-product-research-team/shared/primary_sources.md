# 一次ソースINDEX

楽天商品開発リサーチチーム全エージェントの参照すべき一次ソース。

## 1. 楽天市場(競合実態の根本ソース)

- 楽天市場検索: `https://search.rakuten.co.jp/search/mall/{KW}/`
- カテゴリTOP: `https://www.rakuten.co.jp/category/{cat-id}/`
- ランキング: `https://ranking.rakuten.co.jp/daily/{cat-id}/`
- ふるさと納税フィルタ: 検索結果URLに `&f=2` 付与で除外可
- レビュー数取得: 各商品ページ直接(API公開なし・スクレイプ)

## 2. Sellersprite (Amazon版だが楽天用代替で部分活用)

- パス: `~/bin/sellersprite-fetch/`
- 取得可能: market_research / competitor_lookup / keyword_reverse
- 形式: xlsx / CSV
- 使用Agent: 13 SS Deep KW取込

## 3. 統合マスタSheet (時系列追記+per-themeタブ+学習DB)

- Sheet ID: `1dicZjy9UR5O51rwAke09CJCZU5IWXMmBTh8nyOp3l2Q`
- URL: https://docs.google.com/spreadsheets/d/1dicZjy9UR5O51rwAke09CJCZU5IWXMmBTh8nyOp3l2Q/edit
- 主要タブ:
  - `統合マスタ` (gid=291741364): A-P 16列 全実行追記
  - `Go企画マスタ` (gid=890011029): L=◎自動フィルタ
  - `○条件付Goマスタ` (gid=971580860): L=○自動フィルタ
  - `LEARNING_DB`: PDCA学習DB(本チーム新設)
  - `MODEL_CASES`: 勝ち筋蓄積
  - `FAILURE_CASES`: 失敗事例
  - `UNTAPPED_GENRES`: Mode F発掘候補
  - `PROMPT_REVISION_LOG`: 月次プロンプト改訂履歴
- per-themeタブ: `{A|B|C|D|E|F}_YYYYMMDD_{テーマ名}`

## 4. OEM打診Doc格納先

- 共有ドライブ: `BRANDPORT` (driveId `0AJFP5zCWELxFUk9PVA`)
- 「商品開発」フォルダID: `1pKshnzPkQgxvhecAtMTX3Wx1MSdd3EqP`
- API呼び出し時 `supportsAllDrives=True` 必須

## 5. 全工程ドキュメント(v2版)

- v2 Doc(現一次ソース): `1YoMgPYwykp4zx6jooSFFddctgB7BcocB5H6cafV8rUU`
- URL: https://docs.google.com/document/d/1YoMgPYwykp4zx6jooSFFddctgB7BcocB5H6cafV8rUU/edit
- 旧v1 Doc(obsolete): `1eBkYzqPls7kGRnb4fhJi1D-gGEQwWBDls51HqlPaWFM`

## 6. 既存ラインアップmemory(Agent 01)

- `reference_fuuz_existing_lineup.md` (2026-04-27時点27SKU)
- 月次自動更新パイプライン: launchd `com.sarukawa.fuuz-lineup-update` 毎月1日07:00 JST

## 7. ブランド戦略Doc(Agent 03/15)

- `reference_brandport_brand_strategy.md` (BRANDPORT 2026-03確定版)
- 親=百福堂 / サブ=百福堂オリジナル+極沼シリーズ+銀座華茶 / NAGARA保留

## 8. 原価試算実態値(Agent 14)

- `reference_fuuz_rakuten_cost_calc.md`
- 送料絶対値・資材費・楽天手数料12%・既存SKU実態利益率

## 9. 8施策自動化ツール(`~/bin/`)

| ツール | パス | 用途 |
|---|---|---|
| A 月商推定 | `~/bin/rakuten-revenue-estimator.py` | Agent 09 |
| B Phase 0自動化 | `~/bin/cycle-prep.py` | Agent 01-02 |
| C 並列壁打ち | `~/bin/dual-sparring.sh` | Agent 20+21 |
| D per-themeタブ生成 | `~/bin/research-log-tab-generator.py` | Agent 24 |
| E 統合マスタ書込 | `~/bin/integrated-master-writer.py` | Agent 23 |
| F 軽量プロンプト | `~/.claude/skills/fuuz-rakuten-research/lite-prompt.md` | 全Agent共通 |
| G 過去マッチング | `~/bin/past-cycle-matcher.py` | Agent 22 |
| H OEM Doc雛形 | `~/bin/oem-report-doc-generator.py` | Agent 25 |

## 10. Sheets/Docs/Drive書込共通ヘルパー

- パス: `~/bin/sheets_writer.py`
- 認証: `~/claude-docs/token.json` (OAuth)
- 利用関数: `build_sheets()` / `build_docs()` / `build_drive()`

## 11. 過去議事録/コミュニケーション(Obsidian)

- Vault: `~/Obsidian/CARDS/`
- 議事録: `10_議事録/`
- アクション: `20_アクション/`
- 90_logs/SQLite FTS5: `~/bin/obsidian-fts/` で全文検索可

## 12. 楽天競合調査マスタSheet(Agent 22 過去事例参照)

- Sheet ID: `1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE`
- per-themeタブ多数(競合調査の蓄積)

## 13. Amazon競合調査マスタSheet(Agent 22 並行参照)

- Sheet ID: `18G468RHedE29FUNdzdnbAaf6mLzfWtg5S_3WSpsB4_I`

## 14. 楽天運用分析マスタSheet(Mode E事後検証時参照)

- Sheet ID: `1dLTTWqS5WvfYmhkyBkr2YKIWXbY2kTdA9xizqTbZYzo`
- LEARNING_DB相互参照(発売後の実測データ)

## 15. 楽天運用戦略マスタSheet(Phase 7.5/8.5 連携)

- Sheet ID: `11QKEbQBK-3UCTwAhsAkMqMyQMU6uxXZzh5_tDx6drwY`

## NGライン

- ❌ レビュー数なしの月商推定(一般知識による定性推定禁止)
- ❌ ふるさと納税Level判定スキップ
- ❌ 既存ラインアップ照合スキップ(H1海鮮炊き込みご飯事故再発防止)
- ❌ 競合月商推定式違反(必ずレビュー×50×価格・例外なし)
