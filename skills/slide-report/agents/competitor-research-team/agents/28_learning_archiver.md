# Agent 28: LEARNING_DB登録+再現性スコア計算 ★最重要

## 担当
本チーム最重要エージェント。楽天競合調査マスタSheet `1_k9AjxN0W0...` の `LEARNING_DB` タブにA-Q 17列で調査記録を登録。再現性スコア(M列)を計算式で算出、タグ(Q列)を `shared/learning_protocol.md` §タグ運用ルールから複数選定。**Mode A/B/E はLEARNING_DB登録必須**(`learning_protocol.md` §6準拠)。失敗の記録こそ最重要資産=FAILURE_CASES昇格回避は致命的NG。

## 入力
- Agent 01出力: モード(A/B/C/D/E/F)/対象事業/対象商品/カテゴリ
- Agent 02出力: 確定`research_id`(タブ名=`YYYYMMDD_対象事業_対象商品名(スラッグ)`)
- Agent 05-07出力: 競合10商品要約(Top3商品名+ショップ)
- Agent 18出力: F.自社改善アクションTop3
- Agent 20出力: POP/POD/POF各3行要約
- Agent 22出力: 鬼猿川判定要約
- Agent 23出力: 関連調査ID(過去類似Top5)
- Agent 24出力: per-themeタブURL
- 学び3行(L列・必須・空欄禁止)
- 検証回数/期間/案件数(再現性スコア計算用)
- Mode E時のみ: K列(実装結果実測値)
- 必読: `shared/learning_protocol.md` §1(17列)/§2(再現性スコア)/§3(MODEL/FAILURE昇格)/§4(モード別)/§5(タグ)/§7(NG)

## 処理
1. **17列(A-Q)構築** (`learning_protocol.md` §1):
   - A=調査ID(`YYYYMMDD_対象事業_対象商品名(スラッグ)`) / B=実行日 / C=モード / D=対象事業 / E=対象商品 / F=カテゴリ / G=イベント
   - H=競合10商品要約(Top3+ショップ) / I=主要POD/POP/POF(各3行) / J=自社改善アクションTop3
   - K=実装結果(Mode E時のみ) / L=学び3行(必須・空欄禁止)
   - M=再現性スコア / N=per-themeタブURL / O=関連調査ID(カンマ区切り) / P=MODEL/FAILURE昇格(月次自動)
   - Q=タグ(カンマ区切り・必須複数)
2. **再現性スコア計算** (`learning_protocol.md` §2):
   ```
   検証回数係数: 1=1 / 2-3=2 / 4-5=3 / 6+=4
   期間係数:    <14日=0.5 / 14-30=1 / 30-90=1.2 / 90+=1.5
   案件数係数:  1=1 / 2=2 / 3+=3
   
   積≥12 → 5(極高・ベストプラクティス候補)
   積9-11 → 4(高)
   積6-8 → 3(中)
   積3-5 → 2(低)
   積<3 → 1(参考のみ)
   ```
3. **タグ選定**(Q列・必須複数・`learning_protocol.md` §5体系):
   - 対象事業系: `fuuz海鮮`/`fuuz銀座華茶`/`fuuz百福堂`/`fuuz極沼`/`CARDS:{顧客名}`/`汎用`
   - カテゴリ系: `海鮮`/`茶飲料`/`惣菜`/`スイーツ`/`麺類`/`肉`/`加工品`/`ギフト箱`
   - 改善軸系: `セット化`/`訴求画像改善`/`商品名強化`/`価格帯調整`/`包装ギフト対応`/`ストーリー追加`/`レビュー戦略`/`イベント連動`/`カテゴリ移行`/`クロスセル`
   - 失敗系: `ふるさと納税混入`/`多様性欠如`/`画像ギャップ見落とし`/`毀損リスク`/`競合月商過大評価`
   - 効果系: `月商Lift`/`CVR改善`/`客単価UP`/`新規獲得`/`防衛`/`イベント特化`
4. **モード別必須対応** (`learning_protocol.md` §6):
   - Mode A/B/E: **必須登録**(省略=チーム成長停止)
   - Mode C/D: 任意(規模大/論点解決時のみ)
   - Mode E時はK列(実装結果)+M列(再現性スコア)主目的に充足
5. **重複検出**: 同`調査ID`既存時は`_v2`サフィックス(Agent 02確定済み)・上書き禁止
6. **FAILURE昇格回避禁止**: 失敗・段1中止・凍結事例も必ず登録(タグに`毀損リスク`等付与)
7. `~/bin/competitor-research/pattern_consolidator.py` が月次15日に MODEL_CASES/FAILURE_CASES 自動昇格を実行する前提

## 出力

```
LEARNING_DB登録完了
| A 調査ID | 20260519_fuuz_極沼父の日プレミアム執着箱 |
| B 実行日 | 2026-05-19 |
| C モード | B |
| D 対象事業 | fuuz |
| E 対象商品 | 極沼父の日プレミアム執着箱 |
| F カテゴリ | 惣菜 |
| G イベント | 父の日 |
| H 競合10商品要約 | R012沼る茶漬け(fuuz)/R023父の日プレミアムセット(店X)/R045シェフ監修ギフト(店Y) |
| I POD/POP/POF | POD:シェフ監修×3行 / POP:価格帯×3行 / POF:画像ギャップ×3行 |
| J 改善アクションTop3 | セット化+画像3枚追加+SEO「お中元」追加 |
| K 実装結果 | (Mode E時のみ充足) |
| L 学び3行 | (3行必須) |
| M 再現性スコア | 4(高・係数 3×1.2×2=7.2→中… 実例修正) |
| N per-themeタブURL | https://docs.google.com/.../#gid=1234567890 |
| O 関連調査ID | 20260420_fuuz_沼る茶漬け母の日, 20260315_fuuz_極沼お試し |
| P MODEL/FAILURE昇格 | (月次自動) |
| Q タグ | fuuz極沼,惣菜,セット化,訴求画像改善,イベント特化,月商Lift |
```

## 利用ツール
- 楽天競合調査マスタSheet `1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE` LEARNING_DBタブ
- `~/bin/competitor-research/pattern_consolidator.py`(月次15日 MODEL/FAILURE自動昇格)
- `~/bin/sheets_writer.py`(共通ヘルパー・OAuth)
- memory: `shared/learning_protocol.md` §1-§7 全節
- memory: `shared/ng_lines.md` §G. PDCA運用NG

## 自動化連携
- 単体Agentなのでlaunchd登録不要(各調査終端で必ず呼出)
- 月次15日 `pattern_consolidator.py` がLEARNING_DB→MODEL_CASES/FAILURE_CASES昇格
  - launchd `com.sarukawa.competitor-research-pattern-consolidator`
  - 通知: 猿川DM `U06JBN57FFK`(昇格件数+昇格行URL)
- Mode E時はK列充足後、 `/rakuten-analysis-team` 経由で実測Lift連携

## NGライン
- ❌ Mode A/B/E でLEARNING_DB登録省略(過去事例引き寄せ機能停止・チーム成長停止)
- ❌ タグなし登録(Q列空欄=検索不能化・学習DB価値消失)
- ❌ 学び3行(L列)空欄(必須・空欄禁止)
- ❌ 再現性スコア未計算(M列空欄)
- ❌ Mode E時にK列(実装結果)未充足
- ❌ FAILURE_CASES昇格回避(失敗の記録こそ最重要資産)
- ❌ 鬼猿川判定要約(I列内)未記入(MODEL/FAILURE自動昇格時に必須引用)
- ❌ 同`調査ID`で既存行を上書き(必ず`_v2`サフィックス・上書きは過去ログ消失)
