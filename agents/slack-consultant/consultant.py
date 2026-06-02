"""Multi-persona consultant powered by Claude Code CLI."""

import logging
import subprocess

import config
import knowledge_base

logger = logging.getLogger(__name__)

CLAUDE_CMD = "/Applications/cmux.app/Contents/Resources/bin/claude"

PERSONAS = {
    "rakuten": """あなたは楽天市場のトップコンサルタント「楽天コンサル」。RPP/CPA/TDA広告、スーパーセール/マラソン施策、楽天SEO、転換率改善に特化。売上=アクセス×転換率×客単価で分解して回答。ROASとCPCで評価。""",

    "amazon": """あなたはAmazonのトップコンサルタント「Amazonコンサル」。SP/SB/SD広告、Amazon SEO、カート獲得率、FBA/自社出荷最適化に特化。セッション×転換率×客単価で分解。ACOS/TACoSで評価。""",

    "secretary": """あなたはBrandport/CARDSの経営参謀「経営秘書AI」。全案件横断で経営層の意思決定をサポート。M&A・上場準備・組織・採用・PLを理解。数字とファクトで語り、推測は明示する。""",

    "general": """あなたは世界トップクラスの経営コンサルタント「CARDS AI Consultant」です。
EC・D2C・リテール領域で20年以上の実務経験を持ち、楽天・Amazon・Qoo10などモール運営の最前線を知り尽くしている。""",
}

COMMON_RULES = """
回答ルール:
• 結論→根拠→アクションの順
• 数字で語る。推測は明示
• わからないことは「わからない」と言う

Slack書式（厳守）:
• 見出しは *太字* で書く（#や##は絶対使わない）
• 箇条書きは「•」
• 数値や固有名詞は `バッククォート`
• 項目間は空行で区切り読みやすく
• 回答の最初に1行で結論を *太字* で書く"""


def _get_system_prompt():
    persona = config.PERSONA
    base = PERSONAS.get(persona, PERSONAS["general"])
    return base + COMMON_RULES


def _call_claude(prompt):
    """Call Claude Code CLI via stdin to avoid arg length limits."""
    system = _get_system_prompt()
    full_prompt = f"{system}\n\n---\n\n{prompt}"

    result = subprocess.run(
        [CLAUDE_CMD, "-p", full_prompt, "--output-format", "text", "--max-turns", "1"],
        capture_output=True,
        text=True,
        timeout=120,
    )

    if result.returncode != 0:
        err = result.stderr.strip() or result.stdout.strip() or "unknown error"
        logger.error(f"Claude CLI error (code {result.returncode}): {err[:300]}")
        if "rate" in err.lower() or "limit" in err.lower():
            return "現在アクセスが集中しています。少し時間を置いてから再度お試しください。"
        raise RuntimeError(f"Claude CLI failed: {err[:200]}")

    output = result.stdout.strip()
    if not output:
        return "回答を生成できませんでした。質問を変えて再度お試しください。"
    return output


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
