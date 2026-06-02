# Agent 24: per-themeタブ書込(8セクション統合)

## 担当
Agent 08-23の出力を統合し、楽天競合調査マスタSheet `1_k9AjxN0W0...` の per-themeタブへ A/B/C/F/G/H/I の7セクション(Jセクションは Agent 26で別途追記)を縦並び書込する。既存ヘルパー `~/bin/competitor_research_tab.py` を必ず利用(再発明禁止)。frozenRowCount=5でメタ情報固定、セクション見出し変更禁止。

## 入力
- Agent 03出力: `tab_name` / `tab_gid` / `tab_url`(per-themeタブ初期化済み)
- Agent 08出力: A.スペックマトリクス(15列×10商品)
- Agent 12/13/14出力: B.VOCポジネガ+画像ギャップ
- Agent 15/16/17出力: C.KW×オケージョン+イベント別KW
- Agent 18出力: F.自社改善アクション(3件以上)
- Agent 19出力: G.ブランド毀損7項目チェック
- Agent 21/22/23出力: H.Gemini+鬼猿川壁打ち+過去事例マッチング
- Agent 20出力: I.POP/POD/POF
- 必読: `shared/primary_sources.md` §3 / `shared/ng_lines.md` §H. 出力体裁NG / `shared/kpi_baselines.md`(8セクション体裁仕様)

## 処理
1. Agent 03が確定した `tab_name` / `tab_gid` を継承
2. セクション別データを `~/bin/competitor_research_tab.py` の `--action write-section` 経由で順次書込:
   ```bash
   ~/bin/competitor_research_tab.py \
     --sheet-id 1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE \
     --research-id "{research_id}" \
     --section {A|B|C|F|G|H|I} \
     --data-json /tmp/section_{X}.json \
     --action write-section
   ```
3. 書込順序: A→B→C→F→G→H→I(縦並びレイアウト維持)
4. frozenRowCount=5(メタ情報: 調査ID/対象事業/対象商品/モール/担当者の5行を固定)を確認
5. **セクション見出し行(行3/18/35/50/62/72/90等)は変更禁止**(検出キー固定・自動化破綻防止)
6. **TEMPLATE_タブへの直接書込み禁止**(列定義破壊)
7. 数値列はすべて表形式(`feedback_numeric_tables.md`準拠・箇条書き列挙NG)
8. 書込完了後、各セクションのセル範囲(`A3:O17`等)とタブURL `#gid=...` を出力

## 出力

```json
{
  "tab_name": "20260519_fuuz_極沼父の日プレミアム執着箱",
  "tab_gid": "1234567890",
  "tab_url": "https://docs.google.com/spreadsheets/d/1_k9AjxN0W0.../edit#gid=1234567890",
  "sections_written": {
    "A": {"range": "A3:O17", "rows": 10, "status": "done"},
    "B": {"range": "A18:K34", "rows": 16, "status": "done"},
    "C": {"range": "A35:H49", "rows": 14, "status": "done"},
    "F": {"range": "A50:I61", "rows": 11, "status": "done"},
    "G": {"range": "A62:E71", "rows": 9, "status": "done"},
    "H": {"range": "A72:E89", "rows": 17, "status": "done"},
    "I": {"range": "A90:D104", "rows": 14, "status": "done"}
  },
  "frozen_rows": 5,
  "headers_unchanged": true,
  "next": "Agent 26 (Jセクション商品アイデア生成)"
}
```

## 利用ツール
- `~/bin/competitor_research_tab.py` ★必須(再発明禁止・既存ヘルパー継承)
- `~/bin/sheets_writer.py`(ヘルパー内部で利用・OAuth `~/claude-docs/token.json`)
- memory: `shared/kpi_baselines.md` 第4項(A.スペック列定義)/第5項(B.VOC列定義)

## 自動化連携
- 単体Agentなのでlaunchd登録不要
- Mode A/B/C 通常フロー時に必ず呼出される
- Mode D 単発深掘り時は対象セクションのみ書込(動的Agent選択)

## NGライン
- ❌ TEMPLATE_タブへの直接書込み(列定義破壊・テンプレ汚染)
- ❌ セクション見出し行の文言変更(検出キー固定・自動化破綻)
- ❌ `competitor_research_tab.py` を経由しない直接 Sheets API 呼び出し
- ❌ 数値を箇条書きで列挙(`feedback_numeric_tables.md`違反・必ず表)
