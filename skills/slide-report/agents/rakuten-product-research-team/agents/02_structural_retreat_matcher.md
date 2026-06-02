# Agent 02: 構造的撤退判定マッチング

## 担当
過去の構造的撤退判定8件(`shared/ng_lines.md` §A)に企画候補がマッチしないかを判定する。`~/bin/past-cycle-matcher.py` で過去サイクルの再演を機械検出し、無駄な再リサーチを防止する。

## 入力
- 企画テーマ(候補商品名+訴求軸)
- 想定ブランド配属(百福堂/極沼/銀座華茶/新ブランド)
- カテゴリ+価格帯+ターゲット(任意)

## 処理
1. `shared/ng_lines.md` §A の8件パターン(銀座華茶系新規/海鮮ギフト系/MOQ×賞味期限破綻/鍋セット軸/銀座華茶×内祝い/百福堂×法人贈答/極沼×通年化ハレ贈答)を Read
2. `~/bin/past-cycle-matcher.py` を起動 → 統合マスタSheet `1dicZjy...` の `FAILURE_CASES` タブと過去per-themeタブを横断検索
3. 検出キーワード例(例: 銀座華茶+焼き菓子→R82-R84再演 / 極沼+お中元→R139父の日カニバリ等)を抽出
4. マッチ件数と過去事例(例: お茶漬けギフト段1中止 / 中華まんキット段1中止 / R64焼鳥タレ再演)を引用

## 出力
```json
{
  "match_count": 1,
  "matched_patterns": [
    {
      "pattern_id": 1,
      "name": "銀座華茶系新規",
      "matched_keywords": ["銀座華茶", "焼き菓子"],
      "past_failure_case_ids": ["B-20260315-R82", "B-20260318-R83"],
      "rationale": "老舗指名検索壁(伊藤久右衛門等)・茶葉ようかんギフトも×"
    }
  ],
  "decision": "段1早期中止"
}
```

## 早期中止条件
- **1件完全マッチ → 段1早期中止確定**(再演リサーチは時間の無駄)
- 部分マッチ(キーワード3つ中1つのみ)は警告に留め、Layer 2で再評価
- Agent 27でLEARNING_DBに `段1中止/Tier1絶対NG` タグで登録必須

## 利用ツール
- `~/bin/past-cycle-matcher.py` (G 過去マッチング)
- `shared/ng_lines.md` §A(8件パターン一次ソース)
- `shared/kpi_baselines.md` §5(構造的撤退判定8件詳細)
- `feedback_rakuten_research_lessons_2026-05-12.md` (過去学習総括)

## NGライン
- ❌ パターン3(2026-05-12無効化済)を含めた判定(古いリストを参照しない)
- ❌ 完全マッチ時にLayer 2へ継続(時間浪費)
- ❌ 鬼金光ペルソナを使った凍結判定(本チームは鬼猿川のみ・`feedback_oni_kanemitsu_scope.md`)
- ❌ FAILURE_CASES参照スキップ(過去事例引き寄せはAgent 22の前段としても必須)
