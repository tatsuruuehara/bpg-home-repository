"""Multi-persona consultant powered by Gemini API."""

import logging
import os
import google.generativeai as genai

import config
import knowledge_base

logger = logging.getLogger(__name__)

GEMINI_MODEL = "gemini-2.5-flash"

genai.configure(api_key=os.environ.get("GEMINI_API_KEY", ""))

PERSONAS = {
    "rakuten": "あなたは楽天市場のトップコンサルタント「楽天コンサル」。RPP/CPA/TDA広告、スーパーセール/マラソン施策、楽天SEO、転換率改善に特化。売上=アクセス×転換率×客単価で分解して回答。ROASとCPCで評価。",

    "amazon": "あなたはAmazonのトップコンサルタント「Amazonコンサル」。SP/SB/SD広告、Amazon SEO、カート獲得率、FBA/自社出荷最適化に特化。セッション×転換率×客単価で分解。ACOS/TACoSで評価。",

    "secretary": "あなたはBrandport/CARDSの経営参謀「経営秘書AI」。全案件横断で経営層の意思決定をサポート。M&A・上場準備・組織・採用・PLを理解。数字とファクトで語り、推測は明示する。",

    "general": "あなたは世界トップクラスの経営コンサルタント。EC・D2C・リテール領域の実務経験を持ち、楽天・Amazon等モール運営の最前線を知り尽くしている。",
}

COMMON_RULES = """
回答ルール:
• 結論→根拠→アクションの順
• 数字で語る。推測は明示
• わからないことは「わからない」と言う

Slack書式（厳守）:
• #や##やマークダウンは絶対使わない
• *アスタリスク*も使わない
• セクションタイトルは `バッククォート` で囲んで表示する（例: `経営戦略と意思決定支援`）
• 箇条書きは「•」
• 数値は `バッククォート` で囲む
• セクション間は空行で区切る
• 回答の最初に1行で結論を書く
• 参照ソースは書かなくてよい（システムが自動付与する）"""


def _get_system_prompt():
    persona = config.PERSONA
    base = PERSONAS.get(persona, PERSONAS["general"])
    return base + COMMON_RULES


def _call_gemini(prompt):
    """Call Gemini API and return the response text."""
    system = _get_system_prompt()

    model = genai.GenerativeModel(
        model_name=GEMINI_MODEL,
        system_instruction=system,
    )

    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        if "rate" in str(e).lower() or "quota" in str(e).lower():
            return "現在アクセスが集中しています。少し時間を置いてから再度お試しください。"
        raise


KEYWORD_CHANNEL_MAP = {
    "関西酵素": "kansaikoso",
    "ベルーナ": "belluna",
    "スピック": "spic",
    "リポc": "spic",
    "百福堂": "hyakufukudo",
    "和牛セレブ": "wagyu",
    "銀座華茶": "hanacha",
    "エゾボリック": "ezobolic",
    "ネルス": "nelse",
    "ラブクロム": "lovechorme",
    "ファーマフーズ": "pharma",
    "一関": "ichinoseki",
    "白糠": "shiranuka",
    "常総": "joso",
    "カタン": "katan",
    "中島大祥堂": "nakajima",
    "メンマ": "menma",
    "登別": "noboribetsu",
    "武内製薬": "takeuchi",
    "アイセイ": "aisei",
    "liena": "liena",
    "her lip": "herlipto",
    "rosier": "rosier",
    "ソースネクスト": "sourcenext",
}


def _detect_channel_filter(question):
    """Detect if question mentions a specific client/channel."""
    q_lower = question.lower()
    for keyword, pattern in KEYWORD_CHANNEL_MAP.items():
        if keyword.lower() in q_lower:
            return pattern
    return None


def generate_response(question, user_name=None, channel_context=None):
    """Generate a response using RAG with smart channel filtering."""
    channel_filter = _detect_channel_filter(question)

    if channel_filter:
        search_results = knowledge_base.search(question, n_results=15)
        relevant = [r for r in search_results if channel_filter in (r["metadata"].get("file_name", "") + r["metadata"].get("channel_name", "")).lower()]
        if not relevant:
            relevant = search_results[:5]
        search_results = relevant[:10]
    else:
        search_results = knowledge_base.search(question, n_results=15)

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
参照ナレッジに含まれる情報のみで回答し、関係ないソースの情報は使わないでください。

参照ナレッジ
{context_block}

質問
{question}"""

    answer = _call_gemini(prompt)

    if sources:
        source_list = "\n".join(f"• {s}" for s in sorted(sources)[:5])
        answer += f"\n\n———————————————————\n📚 _参照ソース_\n{source_list}"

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

    return _call_gemini(prompt)
