# Agent 27: 後工程引き継ぎ(画像/LP/広告/戦略チーム/分析チーム)

## 担当
Agent 18(F.自社改善アクション)の判定結果に基づき、後工程チームへの引き継ぎ候補を生成しSlack DMで猿川へ通知する。判定◎/○なら各後工程チーム起動候補を、判定×なら Mode F未踏軸への振替を推奨する。「per-themeタブ完了後に次のアクションが見えない」状態を防ぐ終端ブリーフィングが目的。

## 入力
- Agent 18出力: F.自社改善アクション(◎/○/△/×判定+優先度+担当)
- Agent 19出力: ブランド毀損7項目(凍結フラグ確認)
- Agent 20出力: POP/POD/POF
- Agent 22出力: 鬼猿川判定要約
- Agent 23出力: 過去事例マッチング(MODEL/FAILURE/LEARNING_DB Top5×3)
- Agent 24/25/26出力: per-themeタブURL+索引行+Jセクション
- 必読: `shared/ng_lines.md` §I. 後工程連携NG

## 処理
1. Agent 18の判定◎/○件数+×件数+凍結件数を集計
2. 判定別の引き継ぎマッピング:

   **判定◎/○の場合(改善アクションに起動候補)**:
   | 改善軸 | 起動候補スキル | 起動コマンド例 |
   |---|---|---|
   | 訴求画像/サブ画像/モール画像 | `/food-product-image-team` | `/food-product-image-team {対象商品}` |
   | LP/ストーリーページ | `/landing-page-builder` | `/landing-page-builder {対象商品}` |
   | 広告クリエイティブ/Meta広告 | `/meta-ads-team` | `/meta-ads-team A {案件名}` |
   | 楽天運用戦略全体 | `/rakuten-strategy-team B` | `/rakuten-strategy-team B {案件名}`(Phase 7.5戦略アウトライン) |
   | 改善実装後の実測Lift検証 | `/rakuten-analysis-team` | `/rakuten-analysis-team A/B/C {案件名}`(Mode E前提) |

   **判定×の場合**:
   - Mode F未踏軸への振替を推奨
   - UNTAPPED_AXESタブ追記をAgent 29に依頼

   **凍結フラグの場合**:
   - 凍結理由を明記+ブランド再検討推奨(`/fuuz-rakuten-research` Phase 2-A再実行)

3. Slack DM(`U06JBN57FFK`)へ猿川向け通知を生成:
   ```
   【楽天競合調査完了: {対象商品}】
   ■判定サマリ
   - F.改善アクション: ◎{N}件 / ○{N}件 / ×{N}件 / 凍結{N}件
   - 鬼猿川判定: {Q列要約1行}
   
   ■per-themeタブ
   {tab_url}
   
   ■後工程起動候補
   1. /food-product-image-team {対象商品} ← 訴求画像改善◎
   2. /rakuten-strategy-team B {案件名} ← Phase 7.5戦略アウトライン
   3. /rakuten-analysis-team {モード} {案件名} ← 14/30日後Lift検証
   
   ■Mode F振替推奨(該当時のみ)
   - 未踏軸: {軸名}
   ```

4. **Mode E事後検証時の追加処理**:
   - `/rakuten-analysis-team` への引き継ぎを必ず提示
   - 改善実装後14/30日経過リマインドを `~/bin/competitor-research/pdca_tracker.py` 経由で予約

## 出力

```json
{
  "handoff_summary": {
    "judgments": {"◎": 2, "○": 1, "△": 0, "×": 0, "frozen": 0},
    "oni_sarukawa_q": "利益率22% Tier1絶対NG該当なし"
  },
  "handoff_candidates": [
    {"team": "food-product-image-team", "command": "/food-product-image-team 極沼父の日プレミアム執着箱", "priority": "◎", "reason": "訴求画像改善◎・サブ画像3枚追加案件"},
    {"team": "rakuten-strategy-team", "command": "/rakuten-strategy-team B 極沼父の日プレミアム執着箱", "priority": "◎", "reason": "Phase 7.5戦略アウトライン・施策ID予約"},
    {"team": "rakuten-analysis-team", "command": "/rakuten-analysis-team C 極沼父の日プレミアム執着箱", "priority": "○", "reason": "Mode E事後検証(30日後Lift計測)"}
  ],
  "mode_f_fallback": null,
  "slack_dm_sent": true,
  "pdca_reminder_scheduled": {"days": [14, 30], "script": "~/bin/competitor-research/pdca_tracker.py"}
}
```

## 利用ツール
- Slack DM通知(`U06JBN57FFK`)
- `~/bin/competitor-research/pdca_tracker.py`(改善実装後14/30日リマインド予約)
- memory: `shared/ng_lines.md` §I. 後工程連携NG
- memory: `reference_rakuten_strategy_team.md` / `reference_rakuten_analysis_team.md` / `reference_food_product_image_team_skill.md` / `reference_landing_page_builder_skill.md` / `reference_meta_ads_team.md`

## 自動化連携
- 単体Agentなのでlaunchd登録不要(本Agentは1回限り起動)
- `pdca_tracker.py` 経由で14/30日後リマインドを予約(launchd `com.sarukawa.competitor-research-pdca-tracker` 週次月09:00)
- Mode E時は `/rakuten-analysis-team` への引き継ぎを必須提示

## NGライン
- ❌ 改善アクション◎を `/food-product-image-team` 引き継がず(画像制作フェーズへ進まない)
- ❌ 戦略アウトラインを `/rakuten-strategy-team B` へ渡さず(運用戦略フェーズへ進まない)
- ❌ Mode E事後検証時に分析チーム未連携(実測Lift充足されず)
- ❌ 判定×の場合にMode F振替推奨を出さない(打ち手枯渇放置)
