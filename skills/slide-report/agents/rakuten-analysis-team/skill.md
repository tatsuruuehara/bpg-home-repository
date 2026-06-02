# rakuten-analysis-team

楽天月次レポート用データ分析チーム。slide-reportパイプラインのanalyze.jsから呼び出され、
収集データを分析してスライドレポート用のJSON構造化コメント・施策提案を生成する。

## 用途
- 月次レポート自動生成パイプライン（slide-report）の分析フェーズ
- KPI予実分析 → 乖離要因分解 → 施策立案 → JSON出力

## 入力
- monthlyData（13ヶ月推移）
- daily（日別売上・アクセス・CVR・イベント情報）
- products（商品別実績）
- rpp（RPP広告実績）
- productBidding / kwHighROAS / kwLowROAS
- mail / line（CRM実績）
- config（店舗設定・月間目標）

## 出力
analyze.jsが期待するJSON構造（kpiMessage, dailyComment, strategies, strategyDetails等）

## 参照元
- `skills/rakuten-strategy-team` の月次レビュー知見（Mode B）を分析エージェント用に再構成
- `slides-templates.js` のスライド構成に最適化したコメント粒度
