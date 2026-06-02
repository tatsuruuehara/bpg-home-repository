# Mode A: 自社既存商品テコ入れ

既存SKUの競合深掘りで改善アクション抽出する起点。`$ARGUMENTS` 例: `A "fuuz沼る茶漬けシリーズ"`

## 用途
- 既存SKUの売上GAP/CVR低下の原因解明
- 競合との位置取り見直し
- F.自社改善アクションの具体提案

## 実行Agent(順次)
01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09 → 10 → 11 → 12 → 13 → 14 → 15 → 16 → 17 → 18 → 19 → 20 → (21+22 並列) → 23 → 24 → 25 → 26 → 27 → 28

## ワークフロー

### Step 1: スコープ確定(Agent 01-03)
- 対象事業=fuuz / 対象商品=既存SKU名(統合マスタ確認可)
- イベント=該当オケージョン
- per-themeタブ生成

### Step 2: Layer 2 競合10商品特定(Agent 05-07)
ふるさと納税除外+多様性確保+寡占識別

### Step 3: Layer 3 スペック深掘り(Agent 08-11)
Aセクション構築

### Step 4: Layer 4 VOC深掘り(Agent 12-14)
Bセクション構築・画像ギャップ列必須

### Step 5: Layer 5 KW分析(Agent 15-17)
Cセクション構築

### Step 6: Layer 6 改善・毀損(Agent 18-20)
- F.自社改善アクション抽出(3件以上)
- G.毀損7項目チェック
- I.POP/POD/POF

### Step 7: Layer 7 評価・壁打ち(Agent 21-23)
Gemini+鬼猿川並列+過去事例マッチング

### Step 8: Layer 8 出力(Agent 24-27)
per-themeタブ書込+索引追記+商品アイデア+後工程引き継ぎ

### Step 9: Layer 9 LEARNING_DB(Agent 28・必須)

## 想定所要時間
60-90分

## NGライン
- ❌ 既存ラインアップ(`reference_fuuz_existing_lineup.md`)未確認(fuuz案件時)
- ❌ F.自社改善アクション3件未満
- ❌ Mode E事後検証への接続準備なし(Agent 27)
