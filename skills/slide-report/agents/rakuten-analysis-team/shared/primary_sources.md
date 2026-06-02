# 楽天運用分析チーム 一次ソースINDEX

## 数値データ系

### rakuten-reporter(上原開発・最重要)
- URL: cards-inc.github.io/rakuten-reporter
- 内容: CARDS全楽天店舗の自動取得データ(売上/受注/アクセス/CVR/客単価/RPP/TDA)
- 更新頻度: 日次自動
- Mode B/C 必読
- 担当: 上原起(Slack `U08BB4MH8P3`)

### RMS生データ(楽天店舗側)
- 楽天RMSダッシュボード
- アクセス分析・ROAS分析・受注一覧
- スマホ/PC別流入
- 取得不可時は店舗担当に依頼

### 楽天月商推定式(競合用)
- `レビュー数 ÷ 2% × 販売価格`
- memory `feedback_rakuten_revenue_estimation.md` 参照

## 競合・市場系

### 競合調査マスタSheet(楽天)
- ID: `1_k9Aj...`(`reference_competitor_research_master_sheet.md`)
- per-themeタブ: 競合10商品深掘り
- Agent 15(競合GAP)が読込

### 商品開発・楽天リサーチ統合マスタ
- gid=291741364
- fuuz新商品候補のリサーチ結果
- カテゴリ別月商200万候補

## VOC/定性系

### Slack全チャネル+DM Obsidian同期
- ~/Library/Mobile Documents/iCloud~md~obsidian/.../90_logs/slack-*
- 5分毎(`obsidian-mirror.py`)
- SQLite FTS5: `~/bin/obsidian-fts/`(trigram索引・3字以上クエリ)
- Agent 5(レビューVOC収集)と組み合わせて顧客の声収集

### Chatwork Obsidian同期
- 全ルーム+DM 06:10 JST 日次
- クライアント案件の議事録

### 議事録(Gemini Notes Obsidian同期)
- 30分毎にGoogle Docs → Obsidian
- 楽天関連の意思決定/施策履歴
- Agent 19/20(事後検証/パターン照合)が参照

## fuuz自社系

### fuuz楽天店ラインアップ(27SKU・2026-04-27時点)
- memory `reference_fuuz_existing_lineup.md`
- 毎月1日07:00自動更新(`com.sarukawa.fuuz-lineup-update`)

### fuuz楽天 原価計算用シート(実態値)
- memory `reference_fuuz_rakuten_cost_calc.md`
- 送料(海鮮¥991/シェフ沼¥599-608)・資材費・手数料12%
- Agent 6(売上分解)で粗利算出時に必須

### fuuz PL分析マスタ
- memory `reference_pl_analysis_master_sheet.md`
- 月次PL進捗・予実
- Mode C(月次総合)で必読

## 学習DB(本チーム独自)

### LEARNING_DB タブ(マスタSheet内)
- 全実行の仮説/施策/結果/学び を時系列蓄積
- 月次15日 `pattern_consolidator.py` で再現性4以上を MODEL_CASES 昇格
- Agent 20(パターン照合)が必ず参照
- Agent 21(学習DB登録)が更新

### MODEL_CASES タブ(勝ち事例)
- LEARNING_DB から再現性4以上で昇格
- 楽天で確実に勝てるパターン蓄積

### FAILURE_CASES タブ(失敗事例)
- LEARNING_DB から「明確に失敗」のものを昇格
- 同じ失敗を繰り返さない用

## 既存パイプライン/ツール

### Sheets/Docs/Drive書込み
- `~/bin/sheets_writer.py`(共通ヘルパー)
- token.json: `~/claude-docs/token.json`
- drive scopeでsheets API動作(SA Key不可)

### Slack通知
- `mcp__claude_ai_Slack__slack_send_message`
- 猿川: `U06E0B3CLKV`
- 上原: `U08BB4MH8P3`

### Gemini壁打ち
- `mcp__gemini-bridge__ask_gemini` (model=`gemini-2.5-pro`)
- フォールバック: `~/bin/gemini-ask.sh`

## 戦略チームとの連携

### `/rakuten-strategy-team` Mode B(月次戦略レビュー)
- 本チームMode C完了後 → 戦略チームへ引き継ぎ
- Slack通知に「`/rakuten-strategy-team B {案件名}` 実行推奨」を明記
