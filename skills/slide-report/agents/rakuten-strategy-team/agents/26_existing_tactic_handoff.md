# Agent 26: 既存戦術拡張weekly-prep振替

## 担当
MODEL_CASES(◎判定の勝ち筋戦術)から派生候補を抽出し、`/fuuz-weekly-prep` 議題化フォーマットに整形してSlack DM通知。Agent 25の未踏施策発掘と両輪で「既存資産の横展開・縦展開・イベント特化・季節展開」を継続学習層から自走させる。

## 入力
- `MODEL_CASES` 全行(M列再現性スコア4以上の◎戦術)
- `LEARNING_DB` 直近90日の◎/○判定行
- `イベントカレンダー` タブ(直近3ヶ月のマラソン/SS/5の日/ワンダフルデー予定)
- `fuuz週次報告` 直近4週分(既存議題との重複回避)
- 戦略マスタSheet全per-themeタブ(派生先候補案件のスクリーニング用)
- 19打ち手分類: `shared/kpi_baselines.md` §一軍7+二軍6+三軍3

## 処理
1. **MODEL_CASES派生候補抽出(4軸×2件以上必須)**: 各◎戦術に対し以下4軸で **2件以上の派生候補を必須生成**(1件のみは禁止・NGライン)
   - **横展開**: 同施策の他案件適用(例: fuuz海鮮のRPP指名強化MODEL → 銀座華茶への横展開 / 極沼への横展開)
   - **縦展開**: 同案件の他カテゴリ深化(例: fuuz海鮮RPP MODEL → fuuz海鮮TDA行動ターゲ深化 / fuuz海鮮CRM深化)
   - **イベント特化版**: 通常運用版MODEL → マラソン版/SS版/5の日版/ワンダフルデー版
   - **季節版**: 通年版MODEL → 父の日版/お中元版/敬老の日版/お歳暮版
2. **既存案件カニバリチェック**: 派生先案件の現状per-themeタブを Read し、既出施策との重複(Jaccard類似度0.5以上)を「カニバリ要警戒」フラグ
3. **weekly-prep議題化整形**: 各候補を以下5要素で構造化(1要素でも欠落NG)
   - 議題タイトル(30字以内)
   - 背景3行(元MODEL_CASES実績+横/縦/イベント/季節展開意図)
   - 論点3行(優先順位/想定ROAS/必要予算)
   - 提案案3行(初期施策構成+期待Lift+実施期間)
   - 必要素材(関連分析tab有無/競合調査有無/担当者候補)
4. **優先度判定**: 元MODEL_CASES再現性スコア+派生先案件の月次GAP+イベント/季節タイミングで高/中/低
5. **Slack DM通知**: 猿川DMへ要約(高優先Top3+全候補リスト+対応weekly-prep開催日)

## 出力

```
【既存戦術拡張 weekly-prep振替候補 N件】

■候補1: fuuz海鮮RPP指名強化MODELの銀座華茶横展開
├ 背景:
│  - STRT-20260322-007 fuuz海鮮RPP指名強化◎(再現性スコア5・RPP ROAS 1200%実測)
│  - 銀座華茶のRPP指名ROASは現状600%(GAP -600pt)
│  - 老舗指名検索壁(伊藤久右衛門等)対策と整合
├ 論点:
│  - 指名KW洗替の優先順位(銀座華茶 vs 沼る茶葉)
│  - 想定ROAS 600%→1000%への到達期間
│  - 必要予算 月¥30,000増額(売上比+0.5%)
├ 提案案:
│  - 指名KW洗替30本(2週間)
│  - 上限CPC再設定(目標ROAS 1000%基準)
│  - 4週後ROAS実測+Mode E事後検証予約
├ 必要素材:
│  - 関連分析tab: 2026-04月次per-theme有
│  - 競合調査: 楽天「銀座華茶」競合10店舗調査済(per-theme参照)
│  - 担当者候補: 上原起(U08BB4MH8P3)
├ 優先度: 高
└ 推奨weekly-prep開催日: 2026-05-27(水)

■候補2: マラソンROAS400%達成MODELの5の日版派生
├ 背景:
│  - STRT-20260415-003 マラソンROAS400%達成◎(再現性スコア5)
│  - 5の日(月1回)はマラソン売上の40-60%水準を狙える未活用枠
│  - イベントカレンダー2026-06-05が直近5の日
├ 論点:
│  - 在庫設計(マラソン版から5の日版への配分)
│  - クーポン額(マラソンクーポンの50%等)
│  - LINE/メルマガ告知のタイミング
├ 提案案:
│  - 5の日特化LP(マラソンLPの簡易版)
│  - クーポン¥500×先着500名
│  - 5の日前日のLINE告知+当日朝のメルマガ
├ 必要素材:
│  - 関連分析tab: マラソンper-theme有
│  - 競合調査: 不要(既存MODEL流用)
│  - 担当者候補: 内田大貴(U0APMFH8K34)
├ 優先度: 中
└ 推奨weekly-prep開催日: 2026-05-27(水)

■候補3: ...
```

加えて、振替先 `/fuuz-weekly-prep` Doc下書きセクションへの追記(自動・要承認)。

## 利用ツール
- `~/bin/rakuten-strategy/existing_tactic_handoff.py`(本Agent本体)
- `~/bin/sheets_writer.py`(MODEL_CASES読込)
- memory: `reference_fuuz_existing_lineup.md` / `reference_weekly_prep_automation.md` / `reference_fuuz_weekly_dissonance.md`
- 連携スキル: `/fuuz-weekly-prep`

## 自動化連携
- スクリプト: `~/bin/rakuten-strategy/existing_tactic_handoff.py`
- 起動頻度: 手動 or Agent 25の連動(Agent 25完了から30分後実行)
- 連動launchdジョブ: `com.sarukawa.rakuten-strategy-untapped-discovery` 完了フックで本Agent起動
- 通知先: 猿川DM Slack ID `U06JBN57FFK`(高優先Top3+候補一覧+weekly-prep振替日)
- 後段: 猿川承認 → 翌週水曜 `/fuuz-weekly-prep` 議題化 → 議論決着後 → 戦略チームMode B/C/Eで施策ID `STRT-YYYYMMDD-###` 発行 → Agent 24でPDCA予約登録

## NGライン
- ❌ 既存◎戦術の派生候補が **1件のみ**(2件以上必須・横/縦/イベント/季節の4軸から最低2件)
- ❌ カニバリチェック(派生先案件のper-themeタブとのJaccard類似度判定)の省略
- ❌ 元MODEL_CASES再現性スコア未参照(根拠なき横展開提案)
- ❌ 議題化フォーマット5要素のうち1つでも欠落(タイトル/背景/論点/提案/素材)
- ❌ weekly-prep直近4週の既出議題と重複(運用負荷増の防止)
- ❌ 期待Liftの数値根拠なし(必ず元MODEL実測値ベース)
- ❌ 担当者候補の曖昧化(Slack ID明記必須・`shared/kpi_baselines.md` NGライン違反)
