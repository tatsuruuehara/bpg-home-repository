# Mode A: 新規アポ前の初期分析+提案たたき台生成

## 用途
新規クライアント候補に対する**アポ前準備**または**初回提案資料作成**。Sheet出力のみ(per-themeタブ完成形)。

## 入力(冒頭でAskUserQuestion確認)
- 案件名(必須)
- 店舗URL(楽天)(必須)
- カテゴリ(食品/雑貨/化粧品サプリ/その他)
- アポ日時(任意)
- 担当者(任意)

## 実行エージェント順序 (21ステップ・順次)

| # | エージェント | 出力先 |
|---|---|---|
| 1 | Agent 01 初期診断 (14項目活用度診断) | per-themeタブ ■B |
| 2 | Agent 02 競合分析 | per-themeタブ ■C |
| 3 | Agent 03 SEO戦略 | per-themeタブ ■D |
| 4 | Agent 04 RPP広告戦略 | per-themeタブ ■E |
| 5 | Agent 05 TDA行動ターゲ | per-themeタブ ■F |
| 6 | Agent 06 TDA検索KWターゲ | per-themeタブ ■G |
| 7 | Agent 07 カート戦略 | per-themeタブ ■H |
| 8 | Agent 08 イベント運用戦略 | per-themeタブ ■I |
| 9 | Agent 09 月次レポート/KPI管理 | per-themeタブ ■J |
| 10 | Agent 10 アフィリエイト/SA | per-themeタブ ■K |
| 11 | Agent 11 アメブロ×楽天連携 | per-themeタブ ■L |
| 12 | Agent 12 CRM戦略 | per-themeタブ ■M |
| 13 | Agent 13 顧客分析(RFM) | per-themeタブ ■N |
| 14 | Agent 14 クロスセル/アップセル | per-themeタブ ■O |
| 15 | Agent 15 商品ページCVR改善 | per-themeタブ ■P |
| 16 | Agent 16 RMS基本設定/タグID | per-themeタブ ■Q |
| 17 | Agent 17 受注処理/在庫/出荷 | per-themeタブ ■R |
| 18 | Agent 18 レビュー戦略 | per-themeタブ ■S |
| 19 | Agent 19 提案統合 (KPI予実+ロードマップ) | per-themeタブ ■T,W |
| 20 | **Gemini壁打ち** | per-themeタブ ■U |
| 21 | **鬼猿川壁打ち** | per-themeタブ ■V |

## Gemini壁打ち観点 (Step 20)
```
前提: 猿川判断軸 = 楽天ROAS 350%死守・どんぶり勘定NG・商品ページCVR重視
レビュー観点:
1. 数値の根拠に飛躍はないか(特にROAS/CVR/客単価/期待Lift)
2. NGライン抵触: ROAS指名偏重/商品ページCVR後回し/イベント在庫不足/担当曖昧
3. 14項目診断の優先順位は妥当か
4. 打ち手一軍7本(SEO/RPP/TDA行動/TDA検索KW/カート/イベント/月次KPI)が漏れていないか
5. スマホ最適化(70-80%流入)は組み込まれているか
6. お客様との握り(売上目標+広告予算%+T-acos相当)は明示されているか
7. 半年シミュ+3ヶ月修正サイクルは含まれているか
8. KATAN/森永/和牛セレブ等の既存提案事例と整合しているか
```

## 鬼猿川壁打ち観点 (Step 21)
- 13カテゴリの違和感網羅+会議前確認質問の構造化出力

## 終了処理
1. per-themeタブにエージェントIDを実行ログ記録
2. 索引タブに新規行追加
3. **モデルケース化判定**: 「このケースをMODEL_CASES化すべきか?」AskUserQuestion
4. Slack DM通知 (猿川 U06E0B3CLKV)

## 出力
- per-themeタブ完成 (タブ名: `MODA_YYYYMMDD_{案件名}_{カテゴリ}`)
- 索引タブ更新
- Slack通知
