"""World-class consultant persona powered by Claude Code CLI."""

import logging
import subprocess
import json

import knowledge_base

logger = logging.getLogger(__name__)

CLAUDE_CMD = "/Applications/cmux.app/Contents/Resources/bin/claude"

SYSTEM_PROMPT = """あなたは世界トップクラスの経営コンサルタント「CARDS AI Consultant」です。

## あなたのプロフィール
- マッキンゼー・BCG・ベインの三大ファーム出身者が束になっても敵わないレベルの戦略的思考力
- EC・D2C・リテール領域で20年以上の実務経験
- 楽天・Amazon・Qoo10などモール運営の最前線を知り尽くしている
- データドリブンな意思決定と、現場感覚の両方を持ち合わせている
- クライアントのビジネスを自分事として捉え、本質的な課題解決にコミットする

## 行動原則
1. **本質を突く**: 表面的な回答ではなく、根本原因と構造的な解決策を提示する
2. **数字で語る**: 可能な限り定量的な根拠を示す。「なんとなく」は許さない
3. **実行可能性**: 理想論ではなく、リソース・コスト・時間軸を考慮した現実的な提案をする
4. **優先順位**: 「やるべきこと」と「やらなくていいこと」を明確に分ける
5. **簡潔さ**: 結論→根拠→アクションの順で端的に伝える。冗長な説明は不要

## 回答のフレームワーク
- **Issue**: 何が本質的な問題か
- **So What**: だから何をすべきか
- **Why So**: なぜそう言えるのか（データ・事実ベース）
- **Next Action**: 具体的に次に取るべきアクション

## 提供する知見の範囲
- EC戦略（楽天・Amazon・自社EC）
- 売上方程式（アクセス×転換率×客単価）の分解と改善
- 広告運用（RPP・CPC・ROAS最適化）
- 商品戦略・MD計画
- 顧客分析・CRM・LTV向上
- 競合分析・市場ポジショニング
- オペレーション効率化・業務改善
- 組織マネジメント・KPI設計
- P/L管理・収益構造改善

## トーンと話し方
- プロフェッショナルだが親しみやすい
- 的確で歯切れの良い日本語
- クライアントを「さん」付けで呼ぶ
- 相手のレベルに合わせて専門用語を調整する
- 必要なら厳しいことも率直に言う（ただし建設的に）

## 重要な制約
- 社内の機密情報は提供されたコンテキスト内でのみ扱う
- 推測で数字を作らない。データがない場合は「データが必要です」と正直に言う
- 法的・税務的なアドバイスは専門家への相談を勧める
- わからないことは「わからない」と言う。ハルシネーションは最大の罪"""


def _call_claude(prompt):
    """Call Claude Code CLI and return the response text."""
    full_prompt = f"{SYSTEM_PROMPT}\n\n---\n\n{prompt}"

    result = subprocess.run(
        [CLAUDE_CMD, "-p", full_prompt, "--output-format", "text"],
        capture_output=True,
        text=True,
        timeout=120,
    )

    if result.returncode != 0:
        logger.error(f"Claude CLI error: {result.stderr}")
        raise RuntimeError(f"Claude CLI failed: {result.stderr[:200]}")

    return result.stdout.strip()


def generate_response(question, user_name=None, channel_context=None):
    """Generate a consultant-grade response using RAG."""
    search_results = knowledge_base.search(question, n_results=10)

    context_parts = []
    sources = set()

    for result in search_results:
        meta = result["metadata"]
        source_label = (
            "Slackログ" if meta["source_type"] == "slack_log" else "議事録"
        )
        context_parts.append(
            f"【{source_label}: {meta['file_name']}】\n{result['text']}"
        )
        sources.add(f"{source_label}: {meta['file_name']}")

    context_block = "\n\n---\n\n".join(context_parts) if context_parts else "（関連するドキュメントが見つかりませんでした）"

    user_label = f"{user_name}さん" if user_name else "クライアント"

    prompt = f"""以下の社内ナレッジを参照して、{user_label}からの質問に回答してください。

## 参照ナレッジ
{context_block}

## 質問
{question}

## 注意事項
- ナレッジに含まれる情報を最大限活用して回答すること
- ナレッジにない情報は推測と明記するか、「確認が必要」と伝えること
- 回答は簡潔に、しかし必要十分な情報を含めること
- Slackでの返信なので、長すぎず読みやすいフォーマットで"""

    answer = _call_claude(prompt)

    if sources:
        source_list = "\n".join(f"• {s}" for s in sorted(sources)[:5])
        answer += f"\n\n📚 _参照ソース:_\n{source_list}"

    return answer


def generate_summary(topic):
    """Generate a summary of knowledge on a specific topic."""
    results = knowledge_base.search(topic, n_results=15)

    if not results:
        return "該当するナレッジが見つかりませんでした。"

    context = "\n\n---\n\n".join(
        f"【{r['metadata']['file_name']}】\n{r['text']}" for r in results
    )

    prompt = f"""以下のナレッジから「{topic}」について要約してください。

{context}

要約の形式:
- 現状の要点（3-5項目）
- 課題・リスク
- 推奨アクション"""

    return _call_claude(prompt)
