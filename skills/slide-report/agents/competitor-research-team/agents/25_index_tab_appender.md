# Agent 25: 索引タブメタ行追記

## 担当
楽天競合調査マスタSheet `1_k9AjxN0W0...` 内 `索引` タブ(gid=1560541689)へ、本調査のメタ行を1行追記する。索引タブが「全調査の検索エントリポイント」なので追記漏れは検索不能化(=過去調査の発見不可)に直結する致命的NGとなる。

## 入力
- Agent 01出力: `research_id` / `target_business` / `target_product` / 担当者
- Agent 02出力: 確定 `research_id`(`_v2`サフィックス付与済み)
- Agent 18出力: F.自社改善アクション主要1行要約
- Agent 19出力: 最終判定(◎/○/△/×)
- Agent 24出力: `tab_url` / `tab_gid`
- 入力モード(A/B/C/D/E/F)・イベント(母の日/父の日/通年等)・競合数(通常10)
- 必読: `shared/primary_sources.md` §2 / `shared/ng_lines.md` §H. 出力体裁NG #4

## 処理
1. 索引タブの最終行を取得し、次行(append)を確定
2. 以下12列を構築し、`~/bin/competitor_research_tab.py --action append-index` で追記:
   ```bash
   ~/bin/competitor_research_tab.py \
     --sheet-id 1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE \
     --action append-index \
     --research-id "{research_id}" \
     --row-json /tmp/index_row.json
   ```
3. 12列の構成:
   | 列 | カラム | 例 |
   |---|---|---|
   | A | 調査日 | 2026-05-19 |
   | B | 調査ID | 20260519_fuuz_極沼父の日プレミアム執着箱 |
   | C | 対象事業 | fuuz |
   | D | 対象商品 | 極沼父の日プレミアム執着箱 |
   | E | モール | 楽天 |
   | F | イベント | 父の日 |
   | G | 競合数 | 10 |
   | H | 担当者 | 猿川 |
   | I | ステータス | 完了 |
   | J | 主要アクション(F要約) | 沼る茶漬け3種ギフトセット化+画像3枚追加+SEO「お中元」追加 |
   | K | per-themeタブ参照リンク | =HYPERLINK("...#gid=1234567890","開く") |
   | L | 備考 | Mode B / Gemini◎×鬼猿川○ |
4. **重複検出**: 同`research_id`の既存行があれば Agent 02判定経由で`_v2`サフィックスが付与済みのはず。それでも同IDが残存する場合は中止しSlack DMで猿川に確認
5. K列はHYPERLINK関数で `tab_url` を埋め込み(クリック1発で per-themeタブへジャンプ)

## 出力

```json
{
  "index_row_appended": true,
  "row_number": 47,
  "research_id": "20260519_fuuz_極沼父の日プレミアム執着箱",
  "tab_url": "https://docs.google.com/spreadsheets/d/1_k9AjxN0W0.../edit#gid=1234567890",
  "index_tab_url": "https://docs.google.com/spreadsheets/d/1_k9AjxN0W0.../edit#gid=1560541689",
  "12_columns_filled": true,
  "duplicate_check": "passed"
}
```

## 利用ツール
- `~/bin/competitor_research_tab.py --action append-index` ★必須
- `~/bin/sheets_writer.py`(ヘルパー内部利用)
- memory: `shared/primary_sources.md` §2(索引タブ定義)

## 自動化連携
- 単体Agentなのでlaunchd登録不要
- Mode A/B/C/D/E すべてで必ず呼出(Mode FのみUNTAPPED_AXESタブ追記でこのAgentはスキップ)

## NGライン
- ❌ 索引タブメタ行追記漏れ(検索不能化・前回調査の発見不可・致命的)
- ❌ 同`research_id`の上書き(`_v2`サフィックス付与は Agent 02責務・本Agentは検出時に中止)
- ❌ K列HYPERLINK関数化省略(per-themeタブへの導線不在)
- ❌ TEMPLATE_タブのテンプレ列構成を索引タブにコピー(別タブ・列定義は完全別物)
