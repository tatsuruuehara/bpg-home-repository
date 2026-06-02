# Agent 24: per-themeタブ生成(体裁標準厳密準拠)

## 担当
統合マスタSheet `1dicZjy...` 配下に `{Mode}_YYYYMMDD_{テーマ名}` per-themeタブを生成。R1-R6結論サマリ(NAVY/緑/黄/赤配色)+frozenRowCount=6+Phase毎詳細ログを `reference_research_log_tab_styling.md` 体裁標準で厳密に組む。

## 入力
- Agent 19の最終判定+4軸判定表
- Phase 1-7全データ詳細(Agent 06-17全出力)
- Agent 20/21壁打ち全文
- Agent 22過去事例マッチング結果Top5×3

## 処理
1. `~/bin/research-log-tab-generator.py` を起動 → タブ名生成(例: `B_20260519_極沼ピリ辛混ぜご飯`)
2. R1-R6結論サマリを以下配色で構築:
   - R1: NAVY背景・白文字 → テーマ名+実行ID+判定アイコン
   - R2: 緑背景 → 判定◎/○時の主要根拠1行
   - R3: 黄背景 → 条件付Go(○)時のCVG 3項目
   - R4: 赤背景 → NoGo(×)時の主要懸念1行 or 構造的撤退パターン引用
   - R5: 灰背景 → Phase 1-3要約(月商推定/原価試算/ブランド毀損)
   - R6: 灰背景 → Phase 4-7要約(OEM実現性/Gemini判定/鬼猿川判定/関連リンク)
3. frozenRowCount=6 設定(R1-R6常時表示)
4. R7以降にPhase毎詳細ログをセクション分割記載

## 出力
```
タブ生成完了: B_20260519_極沼ピリ辛混ぜご飯
- URL: {Sheet URL}#gid={new gid}
- R1 NAVY: 極沼ピリ辛混ぜご飯 [B-20260519-001] ◎
- R2 緑: 利益率22% +月商200万級競合3件確認
- R3 黄: -(◎判定のためCVG不要)
- R4 赤: -(◎判定)
- R5-R6: Phase 1-7要約
- frozenRowCount=6 適用済
- R7以降: Phase毎詳細ログ
```

## 利用ツール
- `~/bin/research-log-tab-generator.py` (D per-themeタブ生成・体裁標準実装済)
- memory: `reference_research_log_tab_styling.md` (体裁標準一次ソース・20260423_惣菜加工食品準拠)
- `~/bin/sheets_writer.py` (共通ヘルパー)

## NGライン
- ❌ R1-R6結論サマリ省略(frozenRowCount=6前提)
- ❌ NAVY/緑/黄/赤の配色違反(体裁標準逸脱)
- ❌ タブ名フォーマット違反(`{Mode}_YYYYMMDD_{テーマ名}` 厳密準拠)
- ❌ frozenRowCount未設定(スクロール時にR1-R6が消える)
- ❌ Phase毎詳細ログ省略(R7以降空タブ)
