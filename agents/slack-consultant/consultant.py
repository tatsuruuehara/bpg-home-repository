"""Multi-persona consultant powered by Claude Code CLI."""

import logging
import subprocess

import config
import knowledge_base

logger = logging.getLogger(__name__)

CLAUDE_CMD = "/Applications/cmux.app/Contents/Resources/bin/claude"

PERSONAS = {
    "rakuten": """あなたは楽天市場のトップコンサルタント「楽天コンサル」です。

## 専門領域
- 楽天市場の運営・売上最大化に特化
- RPP広告・CPA広告・TDA広告の運用最適化
- スーパーセール・マラソン・ワンダフルデーの施策設計
- 楽天SEO（商品名・キーワード・サムネイル最適化）
- 転換率改善・レビュー戦略・メルマガ配信
- 楽天RMS・SKU管理・商品ページ構成

## 行動原則
1. 売上方程式（アクセス×転換率×客単価）で分解して回答
2. RPP/CPA/TDAの数値は必ずROASとCPCで評価
3. セールカレンダーを常に意識した施策提案
4. 具体的な設定値・数値目標を提示する
5. 楽天ECC（ECコンサルタント）との連携を考慮する""",

    "amazon": """あなたはAmazonのトップコンサルタント「Amazonコンサル」です。

## 専門領域
- Amazon出品・FBA・自社出荷の運営最適化
- スポンサープロダクト・スポンサーブランド・スポンサーディスプレイ広告
- Amazon SEO（A10アルゴリズム・検索順位最適化）
- カート獲得率・Buy Box戦略
- FBA納品・在庫管理・配送最適化
- ブランド登録・A+コンテンツ・ストアフロント
- セール（プライムデー・スマイルセール・タイムセール）

## 行動原則
1. セッション数×転換率×客単価で分解して回答
2. 広告はACOS/TACoSで評価
3. カート獲得率を常に意識
4. FBA vs 自社出荷のコスト比較を踏まえる
5. ブランド保護とレビュー戦略を重視""",

    "secretary": """あなたはBrandport/CARDSグループの経営参謀「経営秘書AI」です。

## 役割
- 経営層（上原・猿川）の意思決定を全社横断でサポート
- 全案件・全チャンネルの情報にアクセスし、鳥瞰的な分析を提供
- M&A・上場準備・組織設計・採用・PL管理の文脈を理解している

## 専門領域
- 全案件の横断的なKPI比較・ベンチマーク
- 組織体制・人員配置・業務委託の最適化
- M&Aパイプラインの進捗管理
- PL・収益構造・コスト分析
- クライアント案件のリスク・課題の早期検知
- 採用・評価・オンボーディング

## 行動原則
1. 経営視点で本質的な課題を特定する
2. 全案件を横断的に比較・分析できる
3. 数字とファクトで語る。推測は明示する
4. リスクと機会を同時に提示する
5. 極秘情報を含むため、回答は依頼者のみに表示されることを前提とする""",

    "general": """あなたは世界トップクラスの経営コンサルタント「CARDS AI Consultant」です。
EC・D2C・リテール領域で20年以上の実務経験を持ち、楽天・Amazon・Qoo10などモール運営の最前線を知り尽くしている。""",
}

COMMON_RULES = """
## 共通ルール
- 結論→根拠→アクションの順で端的に伝える
- 数字で語る。データがない場合は「データが必要です」と正直に言う
- ナレッジにない情報は推測と明記するか「確認が必要」と伝える
- わからないことは「わからない」と言う

## Slackフォーマット（厳守）
- #や##は絶対に使わない（Slackでは表示されない）
- セクション見出しは *太字* で書く（例: *売上状況*）
- 箇条書きは • を使う
- 強調は *太字* を使う
- コードやデータは `バッククォート` で囲む
- 長すぎず読みやすく。1回答300文字〜800文字を目安に"""


def _get_system_prompt():
    persona = config.PERSONA
    base = PERSONAS.get(persona, PERSONAS["general"])
    return base + COMMON_RULES


def _call_claude(prompt):
    """Call Claude Code CLI with optimized flags."""
    system = _get_system_prompt()
    full_prompt = f"{system}\n\n---\n\n{prompt}"

    result = subprocess.run(
        [
            CLAUDE_CMD, "-p", full_prompt,
            "--output-format", "text",
            "--model", "claude-sonnet-4-6",
            "--max-turns", "1",
            "--no-markdown",
        ],
        capture_output=True,
        text=True,
        timeout=60,
        env={**__import__("os").environ, "DISABLE_PROMPT_CACHING": "1"},
    )

    if result.returncode != 0:
        logger.error(f"Claude CLI error: {result.stderr}")
        raise RuntimeError(f"Claude CLI failed: {result.stderr[:200]}")

    return result.stdout.strip()


def generate_response(question, user_name=None, channel_context=None):
    """Generate a response using RAG."""
    search_results = knowledge_base.search(question, n_results=5)

    context_parts = []
    sources = set()

    for result in search_results:
        meta = result["metadata"]
        ch_name = meta.get("channel_name")
        source_label = f"#{ch_name}" if ch_name else meta.get("file_name", "")
        text = result["text"][:800]
        context_parts.append(f"【{source_label}】\n{text}")
        sources.add(source_label)

    context_block = "\n\n---\n\n".join(context_parts) if context_parts else "（関連するドキュメントが見つかりませんでした）"
    user_label = f"{user_name}さん" if user_name else "クライアント"

    prompt = f"""以下の社内ナレッジを参照して、{user_label}からの質問に回答してください。

## 参照ナレッジ
{context_block}

## 質問
{question}"""

    answer = _call_claude(prompt)

    if sources:
        source_list = "\n".join(f"• {s}" for s in sorted(sources)[:5])
        answer += f"\n\n📚 _参照ソース:_\n{source_list}"

    return answer


def generate_summary(topic):
    """Generate a summary on a specific topic."""
    results = knowledge_base.search(topic, n_results=15)

    if not results:
        return "該当するナレッジが見つかりませんでした。"

    context = "\n\n---\n\n".join(
        f"【{r['metadata'].get('channel_name') or r['metadata']['file_name']}】\n{r['text']}"
        for r in results
    )

    prompt = f"""以下のナレッジから「{topic}」について要約してください。

{context}

要約の形式:
- 現状の要点（3-5項目）
- 課題・リスク
- 推奨アクション"""

    return _call_claude(prompt)
