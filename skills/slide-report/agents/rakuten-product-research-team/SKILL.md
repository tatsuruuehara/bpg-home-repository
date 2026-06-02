---
name: rakuten-product-research-team
description: 楽天市場での新商品開発リサーチを30専門アトミックエージェント×6モード×PDCA学習DB自走体制で実行する世界最強水準のチーム。既存fuuz-rakuten-research(Phase 0-9)をアトミック化×継続学習化。MODEL_CASES/FAILURE_CASES自動昇格・プロンプト自己改訂・未踏ジャンル発掘まで自走。「楽天商品開発リサーチチーム」「楽天最強リサーチ」「rakuten-product-research-team」「/rakuten-product-research-team」で起動。
---

# 楽天商品開発リサーチチーム (`/rakuten-product-research-team`)

## 概要

「**世界で一番楽天商品開発リサーチが上手い、かつ常に学習を続けPDCAを繰り返す最強チーム**」として設計された30専門アトミックエージェント体制。

既存 `fuuz-rakuten-research` (Phase 0-9 / 4段ハイブリッド) を完全アトミック化し、`rakuten-analysis-team` 同等の **LEARNING_DB→MODEL_CASES/FAILURE_CASES 自動昇格** で継続学習。1動作=1エージェント原則で30本に分離。

## 30専門エージェント(7層アトミック構成)

| 層 | 担当 | エージェント |
|---|---|---|
| **L1 事前足切り** | Phase 0+0.5+0.9 | 01-05(既存ラインアップ照合/構造的撤退判定/ブランド配属/二軸/仕入れ勝負型) |
| **L2 楽天実需要検証** | Phase 1 | 06-09(月商200万級競合抽出/ふるさと納税Level/アレルゲン/月商推定) |
| **L3 競合深掘り** | Phase 3+4+6 | 10-13(競合スペック/KW空白/VOC POD/POP/POF/SS Deep KW) |
| **L4 商品設計** | Phase 2+5 | 14-18(原価試算/毀損7項目/OEM要件/コンセプト設計/価格×月商) |
| **L5 評価・壁打ち★PDCA核** | Phase 7+8 | 19-22(猿川4軸/Gemini/鬼猿川/過去事例マッチング) |
| **L6 出力・引き継ぎ** | Phase 9 | 23-27(統合マスタ追記/per-themeタブ/OEM Doc/後工程引き継ぎ/LEARNING_DB登録) |
| **L7 継続学習** | 自動運用 | 28-30(未踏ジャンル発掘/既存ジャンル拡張振替/プロンプト自己改訂) |

## 6モード

| Mode | 用途 | Agent数 |
|---|---|---|
| A | ベンチマーク起点(楽天で売れている商品→fuuz化) | 1-27(早期中止条件あり) |
| B | テーマ起点(fuuzテーマからアイデア発散) | 1-27 |
| C | 再リサーチ(既存×NoGoの新規軸検証) | 1,2,9,10,15,17,19-27 |
| D | 単発深掘り(Top候補1案・特定論点) | 動的1-15 |
| E | 事後検証(OEM打診→発売後の予実) | 9,18,19,22,27必須 |
| F | 未踏ジャンル発掘(週次自動) | 28,22,29 |

## ファイル構造

```
~/.claude/commands/rakuten-product-research-team.md     # オーケストレーター(本体)
~/.claude/skills/rakuten-product-research-team/
├── SKILL.md                                            # このファイル(スキル定義)
├── agents/                                             # 30アトミックエージェント
│   ├── 01_existing_lineup_check.md
│   ├── ...
│   └── 30_prompt_self_reviser.md
├── modes/                                              # 6モード実行順
│   ├── mode_a_benchmark.md
│   ├── mode_b_theme.md
│   ├── mode_c_re_research.md
│   ├── mode_d_spot.md
│   ├── mode_e_post_launch.md
│   └── mode_f_untapped.md
└── shared/                                             # 共通基準
    ├── kpi_baselines.md
    ├── primary_sources.md
    ├── learning_protocol.md
    └── ng_lines.md
```

## 出力先(既存資産継承)

- 統合マスタSheet: `1dicZjy9UR5O51rwAke09CJCZU5IWXMmBTh8nyOp3l2Q`
- 新規追加タブ: `LEARNING_DB` / `MODEL_CASES` / `FAILURE_CASES` / `UNTAPPED_GENRES` / `PROMPT_REVISION_LOG`
- OEM Docフォルダ: `1pKshnzPkQgxvhecAtMTX3Wx1MSdd3EqP`
- per-themeタブ規則: `{A|B|C|D|E|F}_YYYYMMDD_{テーマ名}`

## 自動化スクリプト

| スクリプト(`~/bin/rakuten-product-research/`) | 頻度 | 内容 |
|---|---|---|
| pattern_consolidator.py | 月次15日 | LEARNING_DB→MODEL/FAILURE自動昇格 |
| prompt_review.py | 月次1日 | 30エージェントGemini自動レビュー |
| untapped_genre_discoverer.py | 週次月09:00 | Mode F自動・未踏ジャンル候補3-5件 |
| post_launch_tracker.py | 週次月09:00 | OEM→発売後14/30/90日リマインド |

既存資産(`~/bin/` のA-H 8施策)はそのまま継承利用。

## 起動

```
/rakuten-product-research-team {A|B|C|D|E|F} {テーマ or 対象} [{補助情報}]
```

詳細起動例とワークフローは `~/.claude/commands/rakuten-product-research-team.md` 参照。

## 鍵となる差別化要素

1. **アトミック化**: 1動作=1エージェント(30本)
2. **PDCA学習DB自走**: 仮説→検証→学び→昇格 のサイクル完全自動化
3. **過去事例引き寄せ(Agent 22)**: MODEL/FAILURE/LEARNING_DBから類似Top5を毎回検索
4. **プロンプト自己改訂(Agent 30+prompt_review.py)**: チーム自身が月次で改善提案を受ける
5. **6モード×動的Agent選択**: 用途別に最適な負荷
6. **未踏ジャンル発掘の自動化(Mode F)**: 「次に何をリサーチするか」も自走
7. **早期中止の徹底**: 段1で5分以内に無駄サイクル防止

## 関連スキル

| スキル | 関係 |
|---|---|
| `/fuuz-rakuten-research` | 旧Phase 0-9統合版・本チームの前身(段階的に内部実装化) |
| `/competitor-research-team` | 楽天競合10商品深掘り(L3重量モード時に委譲) |
| `/amazon-competitor-research-team` | Amazon版(並走運用) |
| `/rakuten-strategy-team` | Phase 8.5販売戦略アウトライン連携 |
| `/rakuten-analysis-team` | Mode E事後検証で双方向連携(LEARNING_DB相互参照) |
| `/food-product-image-team` | 画像納品(判定◎後の自動引き継ぎ) |
| `/landing-page-builder` | LP制作(OEM打診完了後) |
| `/meta-ads-team` | 広告クリエイティブ(LP公開後) |

## ★工程表 v2(2026-05-22確定・最終ワークフロー)

旧Phase 7 5工程廃止+新ワークフロー統合。詳細は `shared/new_judgment_protocol.md` + memory `reference_workflow_v2_2026-05-22.md` 参照。

### ◎昇格5ゲート判定

| GATE | チェック | 失敗時 |
|---|---|---|
| GATE 1 | 楽天実取得月商¥200万級プレイヤー1社以上(F-0-D) | ×NoGo or ○条件付Go |
| GATE 2 | F-0-A事業安定性+既存ブランド規模実証 | ×NoGo |
| GATE 3 | シミュ3条件(利益率≥10%/ピーク¥200万/回収M6) | ○条件付Go留め |
| GATE 4 | Gemini+鬼猿川 両者◎一致 | 鬼猿川支配で○条件付Go |
| GATE 5 | per-themeタブ必須3セット完備 | 出力差し戻し |

### per-themeタブ必須3セット

- **A. シミュレーション(Phase 3)** 数式付き12ヶ月+新基準3条件自動判定
- **B. 商品企画詳細10セクション** コンセプト/ターゲット/競合分析(★表形式・5社実取得)/POD-POP-POF/KW/仕様/OEM/ブランド毀損/Gemini/鬼猿川
- **C. Z-FINAL Director判定** 判定+根拠+次アクション

### NGライン F-0-A〜D

| 番号 | ルール | 由来事案 |
|---|---|---|
| F-0-A | 事業安定性NG+既存ブランド規模NG | 味噌仕込み/極沼父の日 |
| F-0-B | 商品×文化的イベント整合性 | 赤飯×お盆 |
| F-0-C | 実証なきブルーオーシャン推定◎禁止 | R147赤飯 |
| F-0-D | 競合月商記載時は楽天実取得レビュー数必須 | R151-R153 |

### 私の振る舞いルール(単独実行禁止)

| シチュエーション | 必須行動 |
|---|---|
| 「○○リサーチして」 | `/rakuten-product-research-team`スキル経由必須 |
| 競合月商記載 | 楽天実取得 or 「(推定・未実証)」明記 |
| Gemini壁打ち | `mcp__gemini-bridge__ask_gemini`実呼び出し必須 |
| per-themeタブ書込 | 必須3セット(A+B+C)で書き込む |
