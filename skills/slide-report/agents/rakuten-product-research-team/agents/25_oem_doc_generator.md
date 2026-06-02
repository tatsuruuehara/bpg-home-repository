# Agent 25: OEM打診Doc生成(6章構成・◎/○/△のみ)

## 担当
Agent 19判定が◎/○/△の場合のみ、共有ドライブ「商品開発」フォルダ(ID `1pKshnzPkQgxvhecAtMTX3Wx1MSdd3EqP`)配下にOEM打診Docを6章構成で生成。金光指摘3必須チェック(アレルギーフィルター/ブランド世界観フィット/個別レポートDoc生成)を厳密適用。`supportsAllDrives=True` 必須。

## 入力
- Agent 19判定(◎/○/△のみ・×はスキップ)
- Phase 1-7全データ(月商推定/原価試算/ブランド戦略/OEM実現性)
- アレルゲン情報(Phase 0/3で取得済前提)
- 想定MOQ・賞味期限・包装仕様

## 処理
1. `~/bin/oem-report-doc-generator.py` を起動 → Doc雛形生成
2. ファイル名: `{YYYYMMDD}_OEM打診_{ブランド}_{テーマ名}`
3. 6章構成で本文構築:
   - ①商品概要: 商品名・訴求軸・想定価格・パッケージ・MOQ・賞味期限
   - ②ブランド戦略: ブランド配属理由・既存ラインアップとの位置付け・毀損リスク無の根拠
   - ③市場ニーズ: 楽天月商推定根拠・競合上位3-5商品比較・差別化軸
   - ④リスク制約: アレルゲン明示・原料調達難易度・MOQ×賞味期限の現実性・季節性
   - ⑤経営シミュレーション: 原価率/利益率/想定月商/初回ロット投資額/回収期間
   - ⑥OEM必須要件: 必須スペック・希望価格レンジ・サンプル要否・打診先候補
4. 共有ドライブ「商品開発」フォルダ配下に作成(`supportsAllDrives=True`)
5. `tetsuro.sarukawa@brandport.jp` 編集権限自動付与

## 出力
```
OEM Doc生成完了
- ファイル名: 20260519_OEM打診_極沼_ピリ辛混ぜご飯
- URL: https://docs.google.com/document/d/{docId}/edit
- 格納先: 共有ドライブ BRANDPORT > 商品開発 フォルダ
- 金光指摘3チェック: ✅アレルゲン明示 / ✅ブランド世界観フィット / ✅個別Doc生成
- 6章すべて充足
```

## 利用ツール
- `~/bin/oem-report-doc-generator.py` (H OEM Doc雛形・6章構成テンプレ実装済)
- 共有ドライブ「商品開発」フォルダID `1pKshnzPkQgxvhecAtMTX3Wx1MSdd3EqP`
- memory: `feedback_kanemitsu_oem_research_requirements.md` (3必須チェック)
- memory: `reference_product_development_folder.md` (格納先・supportsAllDrives=True)
- memory: `feedback_create_under_brandport.md` (BRANDPORT配下必須)
- memory: `feedback_share_permission.md` (編集権限付与)

## NGライン
- ❌ ×判定でOEM Doc生成(◎/○/△のみ対象)
- ❌ マイドライブや他組織配下に作成(共有ドライブBRANDPORT配下必須)
- ❌ `supportsAllDrives=True` 省略(共有ドライブ書込み失敗)
- ❌ 6章のいずれか欠落(金光指摘3チェック未充足)
- ❌ アレルゲン明示なし(④リスク制約必須項目)
- ❌ 編集権限付与忘れ
