"""Slack AI Consultant Bot — Main application."""

import logging
import re
import threading
import time
from datetime import datetime

from slack_bolt import App
from slack_bolt.adapter.socket_mode import SocketModeHandler

import config
import consultant
import knowledge_base
import slack_indexer

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(name)s] %(levelname)s: %(message)s",
)
logger = logging.getLogger(__name__)

app = App(token=config.SLACK_BOT_TOKEN, signing_secret=config.SLACK_SIGNING_SECRET)

SYNC_INTERVAL_HOURS = 6


def _clean_mention(text):
    """Remove bot mention from message text."""
    return re.sub(r"<@[A-Z0-9]+>\s*", "", text).strip()


def _get_user_name(client, user_id):
    """Get user's display name from Slack."""
    try:
        result = client.users_info(user=user_id)
        profile = result["user"]["profile"]
        return profile.get("display_name") or profile.get("real_name") or "ユーザー"
    except Exception:
        return "ユーザー"


@app.event("app_mention")
def handle_mention(event, say, client):
    """Handle @mention events — the main entry point."""
    user_id = event.get("user")
    text = _clean_mention(event.get("text", ""))
    channel = event.get("channel")
    thread_ts = event.get("thread_ts") or event.get("ts")

    if not text:
        say(
            text="質問をどうぞ。何でもお答えします。",
            thread_ts=thread_ts,
        )
        return

    user_name = _get_user_name(client, user_id)
    logger.info(f"Question from {user_name}: {text}")

    say(
        text="🔍 ナレッジベースを検索中...",
        thread_ts=thread_ts,
    )

    try:
        if text.startswith("要約"):
            topic = text.replace("要約", "").strip() or "全般"
            answer = consultant.generate_summary(topic)
        elif text.startswith("ステータス"):
            stats = knowledge_base.get_stats()
            answer = (
                f"📊 *ナレッジベース ステータス*\n"
                f"• 総チャンク数: {stats['total_chunks']}\n"
                f"• 最終同期: {stats.get('last_sync', '未同期')}\n"
            )
        elif text.startswith("同期"):
            answer = _run_sync()
        else:
            answer = consultant.generate_response(
                question=text,
                user_name=user_name,
                channel_context=channel,
            )

        say(text=answer, thread_ts=thread_ts)

    except Exception as e:
        logger.error(f"Error generating response: {e}", exc_info=True)
        say(
            text=f"申し訳ありません、エラーが発生しました。\n`{type(e).__name__}: {e}`",
            thread_ts=thread_ts,
        )


@app.event("message")
def handle_message(event):
    """Ignore regular messages (required to prevent warnings)."""
    pass


def _run_sync(days_back=None):
    """Run Slack API sync and re-index."""
    try:
        logger.info("Starting Slack API sync...")
        count = slack_indexer.sync(days_back=days_back)
        return f"✅ 同期完了: {count}チャンク をインデックスしました"
    except Exception as e:
        logger.error(f"Sync failed: {e}", exc_info=True)
        return f"❌ 同期エラー: {e}"


def _periodic_sync():
    """Background thread for periodic incremental sync."""
    while True:
        time.sleep(SYNC_INTERVAL_HOURS * 3600)
        logger.info("Running periodic sync (last 7 days)...")
        _run_sync(days_back=7)


def _auto_join_channels(client):
    """Auto-join channels matching CHANNEL_PATTERN."""
    pattern = config.CHANNEL_PATTERN
    try:
        resp = client.conversations_list(types="public_channel", limit=200, exclude_archived=True)
        channels = resp.get("channels", [])
        joined = 0
        for ch in channels:
            if ch.get("is_member"):
                continue
            if pattern == "*" or pattern.lower() in ch["name"].lower():
                try:
                    client.conversations_join(channel=ch["id"])
                    joined += 1
                    logger.info(f"  Auto-joined: #{ch['name']}")
                    time.sleep(0.5)
                except Exception:
                    pass
        logger.info(f"Auto-join complete: {joined} new channels (pattern: '{pattern}')")
    except Exception as e:
        logger.error(f"Auto-join failed: {e}")


def initial_setup():
    """Auto-join channels and run initial sync."""
    from slack_sdk import WebClient
    client = WebClient(token=config.SLACK_BOT_TOKEN)

    logger.info("Auto-joining target channels...")
    _auto_join_channels(client)

    stats = knowledge_base.get_stats()
    if stats["total_chunks"] == 0:
        logger.info("Knowledge base is empty. Running initial full sync from Slack API...")
        result = _run_sync()
        logger.info(result)
    else:
        logger.info(
            f"Knowledge base has {stats['total_chunks']} chunks. "
            f"Last sync: {stats.get('last_sync', 'unknown')}"
        )


def main():
    logger.info("=" * 60)
    logger.info("CARDS AI Consultant Bot starting...")
    logger.info("=" * 60)

    initial_setup()

    sync_thread = threading.Thread(target=_periodic_sync, daemon=True)
    sync_thread.start()
    logger.info(f"Periodic sync every {SYNC_INTERVAL_HOURS}h (incremental: last 7 days)")

    handler = SocketModeHandler(app, config.SLACK_APP_TOKEN)
    logger.info("Bot is ready! Listening for mentions...")
    handler.start()


if __name__ == "__main__":
    main()
