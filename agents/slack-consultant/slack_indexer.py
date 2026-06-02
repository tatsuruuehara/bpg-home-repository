"""Slack API direct indexer — fetch messages from all channels and index into ChromaDB."""

import logging
import json
import os
import time
from datetime import datetime, timedelta

from slack_sdk import WebClient
from slack_sdk.errors import SlackApiError

import config
import knowledge_base

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
logger = logging.getLogger(__name__)

SYNC_STATE_FILE = os.path.join(config.CHROMA_PERSIST_DIR, "slack_sync_state.json")
MESSAGES_PER_CHANNEL = 500
RATE_LIMIT_DELAY = 1.2


def get_client():
    return WebClient(token=config.SLACK_BOT_TOKEN, timeout=60)


def list_channels(client):
    """List all channels the bot has access to."""
    channels = []
    cursor = None

    while True:
        resp = client.conversations_list(
            types="public_channel,private_channel",
            limit=200,
            cursor=cursor,
            exclude_archived=True,
        )
        channels.extend(resp["channels"])
        cursor = resp.get("response_metadata", {}).get("next_cursor")
        if not cursor:
            break
        time.sleep(RATE_LIMIT_DELAY)

    joined = [ch for ch in channels if ch.get("is_member")]
    pattern = config.CHANNEL_PATTERN
    if pattern and pattern != "*":
        joined = [ch for ch in joined if pattern.lower() in ch["name"].lower()]
        logger.info(f"Found {len(channels)} channels, bot member of {len([c for c in channels if c.get('is_member')])}, pattern '{pattern}' matched {len(joined)}")
    else:
        logger.info(f"Found {len(channels)} channels, bot is member of {len(joined)} (all)")
    return joined


def fetch_channel_messages(client, channel_id, channel_name, oldest=None):
    """Fetch messages from a single channel."""
    messages = []
    cursor = None
    kwargs = {
        "channel": channel_id,
        "limit": 200,
    }
    if oldest:
        kwargs["oldest"] = oldest

    try:
        while len(messages) < MESSAGES_PER_CHANNEL:
            if cursor:
                kwargs["cursor"] = cursor

            for attempt in range(3):
                try:
                    resp = client.conversations_history(**kwargs)
                    break
                except Exception as retry_err:
                    if attempt < 2:
                        logger.debug(f"  Retry {attempt+1} for #{channel_name}: {retry_err}")
                        time.sleep(3)
                    else:
                        raise retry_err

            batch = resp.get("messages", [])
            messages.extend(batch)

            cursor = resp.get("response_metadata", {}).get("next_cursor")
            if not cursor or not batch:
                break
            time.sleep(RATE_LIMIT_DELAY)

    except SlackApiError as e:
        if e.response["error"] == "not_in_channel":
            logger.debug(f"  Skipping {channel_name}: bot not in channel")
            return []
        logger.warning(f"  Error fetching {channel_name}: {e.response['error']}")
        return []

    messages = messages[:MESSAGES_PER_CHANNEL]
    return messages


def fetch_thread_replies(client, channel_id, thread_ts):
    """Fetch replies in a thread."""
    try:
        resp = client.conversations_replies(
            channel=channel_id,
            ts=thread_ts,
            limit=50,
        )
        time.sleep(RATE_LIMIT_DELAY)
        return resp.get("messages", [])[1:]
    except SlackApiError:
        return []


def resolve_user(client, user_id, user_cache):
    """Resolve user ID to display name."""
    if user_id in user_cache:
        return user_cache[user_id]
    try:
        resp = client.users_info(user=user_id)
        profile = resp["user"]["profile"]
        name = profile.get("display_name") or profile.get("real_name") or user_id
        user_cache[user_id] = name
        return name
    except SlackApiError:
        user_cache[user_id] = user_id
        return user_id


def format_messages(client, channel_name, messages, user_cache):
    """Format messages into a text document for indexing."""
    lines = [f"Channel: #{channel_name}\n"]

    for msg in sorted(messages, key=lambda m: float(m.get("ts", 0)), reverse=True):
        if msg.get("subtype") in ("channel_join", "channel_leave", "bot_message"):
            continue

        user = resolve_user(client, msg.get("user", "unknown"), user_cache)
        ts = datetime.fromtimestamp(float(msg["ts"])).strftime("%Y-%m-%d %H:%M")
        text = msg.get("text", "").strip()

        if not text:
            continue

        reply_count = msg.get("reply_count", 0)
        thread_info = f" ({reply_count} replies)" if reply_count > 0 else ""

        lines.append(f"[{ts}] {user}: {text}{thread_info}")

    return "\n".join(lines)


def fetch_all(days_back=None):
    """Fetch all channels and return documents for indexing."""
    client = get_client()
    user_cache = {}

    oldest = None
    if days_back:
        oldest = str((datetime.now() - timedelta(days=days_back)).timestamp())

    channels = list_channels(client)
    documents = []

    for i, ch in enumerate(channels):
        ch_id = ch["id"]
        ch_name = ch["name"]
        logger.info(f"[{i+1}/{len(channels)}] Fetching #{ch_name}...")

        messages = fetch_channel_messages(client, ch_id, ch_name, oldest=oldest)
        if not messages:
            logger.info(f"  No messages in #{ch_name}")
            continue

        text = format_messages(client, ch_name, messages, user_cache)
        if len(text.strip()) < 50:
            continue

        documents.append({
            "id": f"slack_{ch_id}",
            "name": f"#{ch_name}",
            "text": text,
            "source_type": "slack_log",
            "channel_id": ch_id,
            "channel_name": ch_name,
            "modified_time": datetime.now().isoformat(),
        })

        logger.info(f"  #{ch_name}: {len(messages)} msgs → {len(text)} chars")

    logger.info(f"Total: {len(documents)} channels with content")
    return documents


def sync(days_back=None):
    """Full sync: fetch from Slack API and rebuild index."""
    logger.info("Starting Slack API sync...")

    docs = fetch_all(days_back=days_back)

    meeting_notes = _load_meeting_notes()
    all_docs = docs + meeting_notes

    logger.info(f"Indexing {len(all_docs)} documents ({len(docs)} Slack + {len(meeting_notes)} meeting notes)...")
    count = knowledge_base.index_documents(all_docs)

    _save_sync_state(len(docs), count)
    logger.info(f"Done! {count} chunks from {len(all_docs)} documents")
    return count


def _load_meeting_notes():
    """Load meeting notes from local docs if available."""
    docs = []
    mn_dir = os.path.join(os.path.dirname(__file__), "docs", "meeting_notes")
    if not os.path.exists(mn_dir):
        return docs

    for fname in sorted(os.listdir(mn_dir)):
        if not fname.endswith(".txt"):
            continue
        fpath = os.path.join(mn_dir, fname)
        with open(fpath, "r") as f:
            text = f.read()
        if not text.strip():
            continue
        docs.append({
            "id": fname.replace(".txt", ""),
            "name": fname,
            "text": text,
            "source_type": "meeting_note",
            "modified_time": "",
        })
    return docs


def _save_sync_state(channel_count, chunk_count):
    os.makedirs(os.path.dirname(SYNC_STATE_FILE), exist_ok=True)
    with open(SYNC_STATE_FILE, "w") as f:
        json.dump({
            "last_sync": datetime.now().isoformat(),
            "channels": channel_count,
            "chunks": chunk_count,
        }, f)


if __name__ == "__main__":
    import sys
    days = int(sys.argv[1]) if len(sys.argv) > 1 else None
    if days:
        logger.info(f"Syncing last {days} days...")
    else:
        logger.info("Full sync (all messages)...")
    sync(days_back=days)
