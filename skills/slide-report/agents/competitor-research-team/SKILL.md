---
name: competitor-research-team
description: 楽天市場特化の競合調査スキル。2026-05-19 PDCA自走アップグレード(30アトミックエージェント×6モード×LEARNING_DB自走)。自社既存/検討中商品 or カテゴリの楽天競合10商品をPhase別アトミック深掘り→スペックマトリクス/月商推定/VOC(画像ギャップ列)/KW/改善アクション/毀損7項目/Gemini→鬼猿川壁打ち/POP-POD-POF/商品アイデアまで完結し、Mode F未踏調査軸発掘+月次MODEL/FAILURE自動昇格+プロンプト自己改訂で継続学習。「競合調査」「楽天競合」「競合リサーチ」「/competitor-research-team」で起動。
allowed-tools:
  - "Read"
  - "Glob"
  - "Grep"
  - "Bash"
  - "WebFetch"
  - "WebSearch"
  - "mcp__obsidian__*"
  - "mcp__google-drive__*"
  - "mcp__claude_ai_Google_Drive__*"
  - "mcp__gemini-bridge__ask_gemini"
user-invocable: true
---

# 楽天競合調査チーム (`/competitor-research-team`)

## 概要

「**世界で一番楽天の競合調査が上手い、かつ常に学習を続けPDCAを繰り返す最強チーム**」として2026-05-19 PDCA自走アップグレード。旧モノリシックスキル(SKILL.md 538行・Phase 0-9一体)を**30専門アトミックエージェント×6モード×LEARNING_DB自走**へ完全アトミック化。

`rakuten-analysis-team`/`rakuten-product-research-team`/`rakuten-strategy-team` 同等の**MODEL_CASES/FAILURE_CASES自動昇格・過去事例マッチング・プロンプト自己改訂・未踏調査軸発掘**で継続学習。

## 30専門エージェント(Layer 1-9 アトミック構成)

| 層 | 担当 | エージェント |
|---|---|---|
| **L1 事前準備** | スコープ/重複/タブ生成/事前リサーチ | 01-04 |
| **L2 競合10商品特定** | ふるさと納税除外/多様性確保/寡占識別 | 05-07 |
| **L3 スペック深掘り** | スペックマトリクス/月商推定/ストーリー/POD | 08-11 |
| **L4 VOC深掘り** | ポジ/ネガ/**画像ギャップ専用** | 12-14 |
| **L5 KW分析** | KW×オケージョン/イベント別KW/検索ボリューム | 15-17 |
| **L6 改善・毀損** | 自社改善/毀損7項目/POP-POD-POF | 18-20 |
| **L7 評価・壁打ち★PDCA核** | Gemini/鬼猿川/過去事例マッチング | 21-23 |
| **L8 出力・引き継ぎ** | per-themeタブ/索引追記/商品アイデア/後工程 | 24-27 |
| **L9 継続学習** | LEARNING_DB登録/未踏軸発掘/プロンプト自己改訂 | 28-30 |

## 6モード

| Mode | 用途 | Agent数 |
|---|---|---|
| A | 自社既存商品テコ入れ | 1-28 |
| B | 自社検討中商品の競合網羅(Phase 3委譲呼出) | 1-28 |
| C | カテゴリ全体スキャン | 1-28×N |
| D | 単発深掘り(特定論点・Top1案件) | 動的1-15 |
| E | 事後検証(改善アクション実装後の競合動向) | 5,9,18,23,28必須 |
| F | 未踏調査軸発掘(週次自動) | 29,23 |

## ファイル構造

```
~/.claude/commands/competitor-research-team.md       # オーケストレーター(本体)
~/.claude/skills/competitor-research-team/
├── SKILL.md                                         # このファイル
├── agents/                                          # 30アトミックエージェント
│   ├── 01_scope_definition.md
│   ├── ...
│   └── 30_prompt_self_reviser.md
├── modes/                                           # 6モード
│   ├── mode_a_existing.md
│   ├── mode_b_planning.md
│   ├── mode_c_category.md
│   ├── mode_d_spot.md
│   ├── mode_e_post.md
│   └── mode_f_untapped.md
└── shared/                                          # 共通基準
    ├── kpi_baselines.md
    ├── primary_sources.md
    ├── learning_protocol.md
    └── ng_lines.md
```

## 出力先(既存資産継承)

**楽天競合調査マスタSheet**
- ID: `1_k9AjxN0W0-E6_K03JxPQYYyPNGZS_k8K6NnzwlkOpE`
- 既存タブ(継続利用): `索引` / `TEMPLATE_A〜J` 8枚 / per-themeタブ
- 新規追加予定タブ: `LEARNING_DB` / `MODEL_CASES` / `FAILURE_CASES` / `UNTAPPED_AXES` / `PROMPT_REVISION_LOG`

## 自動化スクリプト

### 既存資産(完全継承)
- `~/bin/competitor_research_tab.py` — per-themeタブ生成・8セクション縦並び書込
- `~/bin/competitor_review_estimator.py` — 楽天月商推定(レビュー実取得)

### 新規(PDCA核・2026-05-19)
| スクリプト | 頻度 | 内容 |
|---|---|---|
| `pattern_consolidator.py` | 月次15日 | LEARNING_DB→MODEL/FAILURE自動昇格 |
| `prompt_review.py` | 月次1日 | 30エージェントGemini自動レビュー |
| `untapped_axis_discoverer.py` | 週次月10:30 | Mode F自動起動 |
| `pdca_tracker.py` | 週次月09:00 | 改善実装後14/30/90日経過リマインド |

## 起動

```
/competitor-research-team {A|B|C|D|E|F} {対象商品 or カテゴリ} [{補助情報}]
```

詳細起動例とワークフローは `~/.claude/commands/competitor-research-team.md` 参照。

## 鍵となる差別化要素

1. **アトミック化**: 1動作=1エージェント(30本)
2. **PDCA学習DB自走**: 仮説→検証→学び→昇格 のサイクル完全自動化
3. **過去事例引き寄せ(Agent 23)**: MODEL/FAILURE/LEARNING_DBから類似Top5を毎回検索
4. **プロンプト自己改訂(Agent 30)**: チーム自身が月次で改善提案を受ける
5. **6モード×動的Agent選択**: 用途別に最適な負荷
6. **未踏調査軸発掘の自動化(Mode F)**: 「次に何を調査すべきか」も自走
7. **画像ギャップ専用列(Agent 14)**: 松下シート由来の独自観点を全Agent共通基準化

## 関連スキル

| スキル | 関係 |
|---|---|
| `/fuuz-rakuten-research` | Phase 3委譲呼出元(案A・フルモード時) |
| `/rakuten-product-research-team` | Phase 3委譲呼出元(新世代) |
| `/rakuten-strategy-team` | Phase 7.5戦略アウトライン連携 |
| `/rakuten-analysis-team` | Agent 15(競合GAP)から本Sheet読込 |
| `/amazon-competitor-research-team` | Amazon版(並走運用) |
| `/food-product-image-team` | 後工程(画像納品) |
| `/landing-page-builder` | 後工程(LP制作) |
| `/meta-ads-team` | 後工程(広告クリエイティブ) |
