# Mode F: 未踏施策発掘(週次自動)

「次にどんな施策を試すべきか」をチーム自身が自動発掘するモード。`$ARGUMENTS` 引数不要(`F` のみで起動可)。

## 用途
- 過去FAILURE_CASESを避ける完全未踏施策候補の自動生成
- 既存戦術拡張をweekly-prep議題化(Agent 26)
- 「次の打ち手」をチーム自身が提案
- 楽天新機能(R-Pay/AI Search等)対応施策の発掘

## 実行Agent
25 → 20 → 26

(軽量3Agent構成)

## ワークフロー

### Step 1: Agent 25 未踏施策発掘
以下を統合解析:
- 過去per-themeタブ全件(2026-05以降)
- LEARNING_DB全件(戦略チーム独自+分析チーム連携)
- MODEL_CASES/FAILURE_CASES
- 楽天最新公式アップデート(楽天ニュース/楽天大学/RMS変更履歴)
- KATAN PPT/南雲動画/Notionマニュアル
- 競合10店舗動向(競合調査Sheet `1_k9Aj...`)

出力(4軸):
- 楽天新機能対応施策(R-Pay/楽天ペイ/AI Search等)
- イベントカレンダー未活用枠(年50回超のうち過去未参加)
- 一軍×二軍×三軍の未試組合せ(SEO×CRM×レビュー等)
- 競合差別化パターン(競合1店舗だけ実施している施策)

### Step 2: Agent 20 過去事例マッチング
発掘候補それぞれに対し:
- MODEL_CASESから「軸となる勝ち筋」抽出
- FAILURE_CASESから「避けるべき主因」抽出
- 類似度Top3引用

### Step 3: Agent 26 既存戦術拡張weekly-prep振替候補
ボーナスタスク:
- MODEL_CASES(◎案件)から派生候補2件以上抽出
- 横展開(同施策の他案件適用)/縦展開/イベント特化版/季節版
- `/fuuz-weekly-prep` 議題化フォーマット生成

### Step 4: UNTAPPED_STRATEGIESタブ追記
楽天運用戦略マスタSheet `11QKEbQBK...` 内 `UNTAPPED_STRATEGIES` タブへ追記(12列):

| 列 | カラム |
|---|---|
| A | 発掘日 |
| B | 施策候補 |
| C | 軍(一軍/二軍/三軍/別枠) |
| D | カテゴリ(SEO/RPP/TDA/CRM/イベント等) |
| E | 期待Lift範囲 |
| F | 差別化軸(過去FAILURE回避策) |
| G | 類似MODEL TOP3 |
| H | 類似FAILURE TOP3 |
| I | 優先度(高/中/低) |
| J | 推奨次Mode(A/B/C/D/E) |
| K | 状態(未着手/検証中/Go/NoGo) |
| L | 備考 |

### Step 5: Slack通知
猿川DMへ:
- 発掘候補一覧(優先度順)
- 既存戦術拡張候補(weekly-prep振替推奨)
- 即実行可能施策Top3

## 自動化スクリプト連携

`~/bin/rakuten-strategy/untapped_strategy_discoverer.py` (週次月10:00)が:
- 本Mode Fを自動起動
- UNTAPPED_STRATEGIESタブ追記
- 猿川にSlack DM通知

## 想定所要時間
15-25分(Agent 25の楽天公式・競合動向スキャンが重い)

## 4軸発掘の例

### 楽天新機能対応施策
- 楽天AI Search対応のタイトル/タグID再構成
- R-Pay決済導線改善でCVR1.05倍狙い
- 楽天ペイ対応案件のみのRPP拡大

### イベントカレンダー未活用枠
- ワンダフルデー(毎月1日)の参加最適化
- お買い物マラソン買い回り設計
- 5の倍数日の在庫前倒し

### 一軍×二軍×三軍の未試組合せ
- SEO×レビュー戦略(レビュー本文KW最適化)
- RPP×CRM(LINE誘導後の指名RPP増額)
- TDA×顧客分析(RFMセグメント別TDA配信)

### 競合差別化パターン
- 競合1店舗が実施するアフィリエイト企画の模倣
- 楽天マラソン×インフルエンサーアメブロ連動

## NGライン
- ❌ 過去per-themeタブ全件読み込み省略(発掘精度低下)
- ❌ 過去FAILURE_CASESとの類似度判定省略(未踏のはずが過去失敗の派生だった事故)
- ❌ 優先度判定で「全部高」(優先順位なき発掘は意味なし)
- ❌ Agent 26既存戦術拡張振替の漏れ(weekly-prepと両輪)
