# Agent 23: 統合マスタSheet追記(A-P 16列)

## 担当
統合マスタSheet `1dicZjy...` の `統合マスタ` タブ(gid=291741364)にA-P 16列で実行結果を追記。原価率/利益率の🟢🟡🔴フラグを自動付与、L列(判定)=◎/○なら QUERY関数経由でGo企画マスタ/○条件付Goマスタに自動反映。

## 入力
- Agent 19の最終判定(◎/○/△/×)
- Phase 1-7全データ要約
- Agent 20 Gemini判定+1行要約
- Agent 21 鬼猿川判定+1行要約
- per-themeタブURL(Agent 24生成後の値・先行参照可)

## 処理
1. `~/bin/integrated-master-writer.py` を起動 → A-P 16列を構築
2. A=実行ID(`{Mode}-{YYYYMMDD}-{連番}`) / B=実行日 / C=モード / D=テーマ / E=ブランド / F=カテゴリ / G=訴求軸 / H=原価率 / I=値引き後販促前利益率 / J=想定月商 / K=壁打ち要約2行 / L=判定 / M=関連リンク2行 / N=タグ / O=実行者 / P=メモ
3. H列(原価率)に🟢(≤45%) / 🟡(45-55%) / 🔴(>55%) を自動付与
4. I列(利益率)に🟢(≥20%) / 🟡(15-20%) / 🔴(<15%) を自動付与
5. K列は2行構成: 1行目`Gemini: ◎ 楽天実需要○+差別化軸○` / 2行目`鬼猿川: × Tier1絶対NG#2該当`
6. M列は2行構成: 1行目`per-themeタブ: {URL}` / 2行目`OEM Doc: {URL or なし}`
7. L=◎/○ の場合はGo企画マスタ(gid=890011029)/○条件付Goマスタ(gid=971580860)にQUERY関数で自動反映

## 出力
```
追記完了行: 統合マスタ Row {n}
- L列判定: ◎ → Go企画マスタへ自動反映
- 🟢原価率42% / 🟢利益率22%
- K列: Gemini◎/鬼猿川○
- per-themeタブURL: {URL}
```

## 利用ツール
- `~/bin/integrated-master-writer.py` (E 統合マスタ書込・16列+🟢🟡🔴フラグ自動付与)
- 統合マスタSheet `1dicZjy9UR5O51rwAke09CJCZU5IWXMmBTh8nyOp3l2Q`
- memory: `reference_unified_research_master_sheet.md` (16列定義一次ソース)
- `~/bin/sheets_writer.py` (共通ヘルパー)

## NGライン
- ❌ K列を1行で済ます(Gemini/鬼猿川別2行必須)
- ❌ M列の関連リンク1行省略(per-themeタブ+OEM Doc 2行必須)
- ❌ H/I列の🟢🟡🔴フラグ手動入力(`integrated-master-writer.py`自動付与のみ)
- ❌ L=◎/○なのにGo企画マスタ反映確認スキップ
- ❌ タグ(N列)空欄(`shared/learning_protocol.md` §5タグ必須)
