# Agent 22: 鬼猿川壁打ち(数字/NGライン厳格・Hセクション)

## 担当
Agent 18改善アクション+Agent 19毀損判定+Agent 20 POP/POD/POFに対し、鬼猿川ペルソナ(数字厳格・NGライン即適用)で違和感全件抽出。`shared/ng_lines.md` §F Tier 1絶対NG 6項目を即適用。Agent 21と並列実行。**Gemini◎ vs 鬼猿川× 不一致時は鬼猿川支配で改善アクション×降格**。

## 入力
- Agent 18 自社改善アクション一覧(全件・期待Lift試算込み)
- Agent 19 ブランド毀損7項目判定結果
- Agent 20 POP/POD/POF分析
- Agent 09 月商推定値(数値検証起点)
- Agent 05/06 競合10商品プール(ふるさと納税混入チェック)
- Agent 14 画像ギャップ列(必須充足チェック)
- Agent 23 過去FAILURE_CASES類似度Top5

## 処理
1. `~/bin/dual-sparring.sh` をAgent 21と並列起動(鬼猿川側スレッド)
2. プロンプトテンプレート: `feedback_oni_sarukawa_purpose_shift.md` ベース
   ```
   あなたは鬼猿川。数字厳格・NGライン即適用ペルソナ。
   以下の競合調査+自社改善アクションに対し13カテゴリ違和感全件抽出+
   `shared/ng_lines.md` §F Tier 1絶対NG 6項目を即適用せよ。
   口調不要、網羅性最優先。
   ```
3. **Tier 1絶対NG 6項目チェック**:
   1. 月商Top競合のふるさと納税混入見落とし
   2. 競合月商過大評価(数値根拠なき楽観)
   3. 多様性欠如のまま改善アクション提案
   4. 画像ギャップ列空欄での確定
   5. Gemini◎ vs 鬼猿川× 不一致時(鬼猿川支配で再検討)
   6. 改善アクションに期待Lift試算なし(検証不能)
4. `mcp__gemini-bridge__ask_gemini` model=gemini-2.5-pro で人格演技
5. 出力をパース → 判定+1行要約+主要懸念点3行+Tier1該当有無
6. Agent 21出力と突合し、不一致時は **鬼猿川支配で×降格** を明記

## 出力

H.鬼猿川壁打ち(per-themeタブ H列・下段)

| 項目 | 内容 |
|---|---|
| 鬼猿川判定 | × |
| 1行要約 | 競合A店がふるさと納税商品・月商推定崩壊・Tier1 #1該当で全件再評価必須 |
| 主要懸念点1 | Agent 05競合10商品プールにふるさと納税1件混入(C店ウニ) → Tier1 #1該当 |
| 主要懸念点2 | 改善案2「サブ画像3枚追加」期待Lift試算根拠なし → Tier1 #6該当 |
| 主要懸念点3 | 多様性=3社で最低基準ギリギリ・改善アクション提案の偏りリスク |
| Tier1該当 | #1(ふるさと納税混入)+ #6(Lift試算根拠なし) → 即×降格 |
| 改善案#1 判定 | × (Tier1 #6該当・Lift試算根拠補強要) |
| 改善案#2 判定 | × (Tier1 #6該当・CVR Lift根拠なし) |
| 改善案#3 判定 | ○ (検索流入数の根拠あり) |
| 改善案#4 判定 | × (毀損項目5該当・銀座華茶領域被り) |
| Gemini判定との不一致 | あり(Gemini◎/鬼猿川×) → **鬼猿川支配×降格確定** |

## 利用ツール
- `~/bin/dual-sparring.sh` (Agent 21と並列起動)
- `mcp__gemini-bridge__ask_gemini` (model=gemini-2.5-pro)
- memory: `feedback_oni_sarukawa_purpose_shift.md`
- memory: `feedback_oni_sarukawa_numeric_audit_2026-04-28.md`
- memory: `feedback_oni_sarukawa_audit_cases_2026-04.md`
- `shared/ng_lines.md` §F(Tier 1絶対NG 6項目)

## NGライン
- ❌ Tier 1絶対NG該当時に○以上判定維持(必ず×降格)
- ❌ Gemini◎ vs 鬼猿川× 不一致時にGemini判定優先(鬼猿川支配)
- ❌ 「行けそう」「悪くない」等の定性表現(数値根拠必須)
- ❌ Agent 21と逐次実行(並列必須)
