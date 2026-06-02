# Agent 21: 鬼猿川壁打ち(数字厳格・NGライン即適用)

## 担当
Agent 19判定+Phase 1-7要約に対し、鬼猿川ペルソナ(数字厳格・NGライン即適用・利益率20%死守)で違和感全件抽出。Agent 20と並列実行。Gemini◎ vs 鬼猿川× 不一致時は**鬼猿川支配**で×降格。

## 入力
- Agent 19の4軸判定表+最終判定
- Phase 1-7全データ(月商推定式・原価試算・ブランド毀損・OEM実現性)
- 既存fuuz楽天店27SKUカニバリ判定(Agent 01結果)
- 過去FAILURE_CASES類似度Top5(Agent 22結果)

## 処理
1. `~/bin/dual-sparring.sh` Agent 20と並列起動(鬼猿川側スレッド)
2. プロンプトテンプレート: `feedback_oni_sarukawa_purpose_shift.md` ベース「あなたは鬼猿川。13カテゴリ違和感全件抽出+`shared/ng_lines.md` §F Tier1絶対NG 6項目を即適用。口調不要、網羅性最優先」
3. Tier1絶対NG該当チェック(月商Mid楽観バイアス/広告費10%織込み利益率20%割れ/MOQ×賞味期限破綻/社内カニバリ過小評価/Gemini◎vs鬼猿川×不一致/ふるさと納税競合月商推定無補正)
4. `mcp__gemini-bridge__ask_gemini` model=gemini-2.5-pro で人格演技
5. 出力をパース → 判定+1行要約+主要懸念点3行+Tier1該当有無

## 出力
```
| 項目 | 内容 |
|---|---|
| 鬼猿川判定 | × |
| 1行要約 | 広告費10%織込みで利益率17%・Tier1絶対NG #2該当 |
| 主要懸念点1 | RPP/CPCで売上比10%超必須(競合上位の広告依存度+ふるさと納税競合) |
| 主要懸念点2 | MOQ800で初回ロット約120万円・賞味期限90日で在庫リスク高 |
| 主要懸念点3 | 沼る茶漬けシリーズと訴求軸カニバリ・既存LTV毀損リスク |
| Tier1該当 | #2 広告費10%織込み利益率20%割れ |
| Gemini判定との不一致 | あり(Gemini◎/鬼猿川×) → **鬼猿川支配×降格確定** |
```

## 利用ツール
- `~/bin/dual-sparring.sh` (Agent 20と並列起動)
- `mcp__gemini-bridge__ask_gemini` (model=gemini-2.5-pro)
- memory: `feedback_oni_sarukawa_purpose_shift.md` / `feedback_oni_sarukawa_numeric_audit_2026-04-28.md` / `feedback_oni_sarukawa_audit_cases_2026-04.md`
- `shared/ng_lines.md` §F(Tier1絶対NG 6項目)

## NGライン
- ❌ Tier1絶対NG該当時に○以上判定維持(必ず×降格)
- ❌ Gemini◎vs鬼猿川×不一致時にGemini判定優先(鬼猿川支配)
- ❌ 「行けそう」「悪くない」等の定性表現(数値根拠必須)
- ❌ 利益率20%割れを「許容範囲」と判定(死守ライン)
- ❌ Agent 20と逐次実行(並列必須)
