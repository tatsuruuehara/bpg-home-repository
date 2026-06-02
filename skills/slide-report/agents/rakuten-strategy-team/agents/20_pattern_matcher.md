# Agent 20: 過去事例マッチング(MODEL/FAILURE/LEARNING_DB Top5抽出)

## 担当
楽天運用戦略マスタSheet `11QKEbQBK-3UCTwAhsAkMqMyQMU6uxXZzh5_tDx6drwY` の `MODEL_CASES` / `FAILURE_CASES` / `LEARNING_DB` から類似Top5×3を抽出し、加えて楽天運用分析マスタSheet `1dLTTWqS5WvfYmhkyBkr2YKIWXbY2kTdA9xizqTbZYzo` の `LEARNING_DB` も並行参照(分析↔戦略双方向連携)。Jaccard類似度+タグマッチで類似度%算出。該当ゼロ=「未踏戦術」フラグ立て→Mode F候補化。

## 入力
- 案件名+カテゴリ+対象店舗URL+対象SKU
- 想定打ち手カテゴリ(SEO/RPP/TDA行動/TDA検索KW/カート/イベント/CRM/CVR改善/オペ等)
- 軍区分(一軍/二軍/三軍/別枠)
- タグ候補(`shared/learning_protocol.md` Q列タグ体系から複数選定)
- モード(A/B/C/D/E/F)

## 処理
1. 戦略Sheet `11QKEbQBK...` の3タブ(MODEL_CASES / FAILURE_CASES / LEARNING_DB)を `~/bin/sheets_writer.py` 経由で読み込み
2. 分析Sheet `1dLTTWqS5...` の LEARNING_DB も並行読み込み(双方向連携・施策ID `STRT-YYYYMMDD-###` で名寄せ)
3. Jaccard類似度 = `|テーマ語集合の積| / |テーマ語集合の和|` を全行で算出(案件名+カテゴリ+施策タイトル+タグを語彙化)
4. タグマッチボーナス = 一致タグ数 × 0.1(最大+0.5)
5. 類似度% = (Jaccard + タグマッチボーナス) × 100、降順ソート
6. MODEL_CASES Top5 / FAILURE_CASES Top5 / LEARNING_DB(過去30日同カテゴリ)Top10 を抽出
7. 全テーブル類似度<30% → 「未踏戦術」フラグ立て+Mode F候補化通知
8. 分析チームLEARNING_DBから実測Lift入手済みケースは O列(関連分析実行ID)を併記

## 出力

```
### MODEL_CASES Top5(戦略チーム成功事例)
| 施策ID | 案件名 | カテゴリ | 期待Lift | 実測Lift | 学び3行 | 類似度% |
|---|---|---|---|---|---|---|
| STRT-20260315-007 | KATAN様 | RPP | ROAS+50pt | ROAS+62pt | (3行) | 72% |
| STRT-20260201-012 | 和牛セレブ様 | イベント | 売上+30% | 売上+38% | (3行) | 64% |

### FAILURE_CASES Top5(戦略チーム失敗事例)
| 施策ID | 案件名 | カテゴリ | 期待Lift | 実測Lift | 学び3行 | 類似度% |
|---|---|---|---|---|---|---|
| STRT-20260108-003 | 森永乳業様 | RPP単体 | ROAS+40pt | -8pt | RPP単体施策はCVR連動なしで効果出ず | 78% |

### LEARNING_DB 過去30日 Top10(同カテゴリ実行)
| 施策ID | 案件名 | カテゴリ | 軍 | 期待Lift | 判定 | タグ | 類似度% |
|---|---|---|---|---|---|---|---|
| STRT-20260512-021 | 梅ボーイズ様 | SEO | 一軍 | CVR+0.5pt | ○ | SEO,一軍,CVR改善 | 55% |

### 分析チームLEARNING_DB相互参照(実測Lift充足済み)
| 施策ID | 関連分析実行ID | 実測Lift | 備考 |
|---|---|---|---|
| STRT-20260315-007 | RAKU-A-20260420-009 | ROAS+62pt | Mode E事後検証完了 |

### 未踏戦術判定
- 全テーブル類似度<30% → ✅ Mode F候補(UNTAPPED_STRATEGIESタブ転送推奨)
- それ以外 → 既存戦術ライン(MODEL_CASES参照優先 / FAILURE_CASES回避必須)

### 引き継ぎ事項
- Agent 21/22 壁打ち時に FAILURE_CASES Top5 を必ず文脈付与
- Agent 23 LEARNING_DB登録時に N列(関連実行ID)に Top3施策IDを記入
- Mode A時はMODEL_CASES Top3を「過去成功打ち手」として提案書に引用
```

## 利用ツール
- `~/bin/sheets_writer.py` (戦略/分析両Sheet読込・共通ヘルパー・OAuth `~/claude-docs/token.json`)
- 楽天運用戦略マスタSheet `11QKEbQBK-3UCTwAhsAkMqMyQMU6uxXZzh5_tDx6drwY`(MODEL_CASES/FAILURE_CASES/LEARNING_DB)
- 楽天運用分析マスタSheet `1dLTTWqS5WvfYmhkyBkr2YKIWXbY2kTdA9xizqTbZYzo`(LEARNING_DB相互参照)
- memory: `shared/learning_protocol.md`(17列・タグ体系)/ `reference_rakuten_analysis_strategy_handoff.md`(双方向連携)

## NGライン
- ❌ 該当ゼロで空テーブル省略(必ず明示・Mode F候補化のトリガー喪失)
- ❌ Jaccard類似度なしの「なんとなく似てる」定性判定
- ❌ FAILURE_CASES参照スキップ(同類失敗再演防止の最重要源)
- ❌ 分析チームLEARNING_DB相互参照スキップ(双方向連携プロトコル違反)
- ❌ Mode A/B/C/E 時にAgent 20省略(過去履歴見落としで提案価値半減)
