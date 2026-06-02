# Agent 11: KW空白抽出(狙うKW×競合KW)

## 担当
競合Top5-10が現在カバーしているKWセットと、自社が狙うKWセットの差分=「空白KW」を抽出し、Phase 7.5戦略アウトラインへ引き継ぐ。

## 入力
- Agent 10の競合スペックマトリクス(Top5-10商品名)
- Agent 13のSellersprite Deep KW(可能なら)
- テーマ/カテゴリのシード3-5KW

## 処理
1. 競合Top5-10の商品名・商品説明文・タイトルから頻出KWを抽出(楽天サジェスト+各商品ページ目視で30-50KW)
2. fuuz主軸KW(ギフト訴求/体験価値訴求)+補完KW(イベント・季節・用途)を3クラスタに整理
3. 空白KW判定: 競合カバー率 ≤2/Top10 かつ 月間想定検索ボリューム > 1,000 のKWを抽出
4. 各空白KWに「狙う根拠1行」と「予想CVR領域(高/中/低)」を付記

## 出力
```json
{
  "competitor_kw_clusters": [
    {"cluster": "素材軸", "kws": ["極上", "産地直送", "高級"], "coverage": "10/10"},
    {"cluster": "用途軸", "kws": ["内祝い", "贈答", "お返し"], "coverage": "7/10"}
  ],
  "target_kw_clusters": [
    {"cluster": "体験軸", "kws": ["食べ比べ", "セット", "詰め合わせ"], "coverage": "3/10"}
  ],
  "gap_kws": [
    {"kw": "ご褒美 朝食", "competitor_cov": "1/10", "volume": 2400, "rationale": "fuuz極沼の体験価値軸と直結", "cvr": "高"}
  ]
}
```

## 利用ツール
- 楽天サジェスト(手動)+`~/bin/sellersprite-fetch/keyword_reverse`(可能時)
- `shared/primary_sources.md` §1(楽天市場検索URL)
- `reference_unified_research_master_sheet.md`(統合マスタE-G列との整合)

## NGライン
- ❌ シードKWのみで空白判定(必ず競合実カバー率を取得)
- ❌ 検索ボリューム1,000未満のKWを「狙うKW」に格上げ
- ❌ ふるさと納税専用KW(「寄付」「返礼品」)の混入
- ❌ Agent 10の差別化軸列と矛盾する空白KW提示
