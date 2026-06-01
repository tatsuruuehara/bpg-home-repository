import os
from dotenv import load_dotenv

load_dotenv()

SLACK_BOT_TOKEN = os.environ["SLACK_BOT_TOKEN"]
SLACK_APP_TOKEN = os.environ["SLACK_APP_TOKEN"]
SLACK_SIGNING_SECRET = os.environ["SLACK_SIGNING_SECRET"]

ANTHROPIC_API_KEY = os.environ["ANTHROPIC_API_KEY"]
CLAUDE_MODEL = os.getenv("CLAUDE_MODEL", "claude-sonnet-4-6")

GOOGLE_SERVICE_ACCOUNT_JSON = os.getenv(
    "GOOGLE_SERVICE_ACCOUNT_JSON", "credentials/service-account.json"
)

DRIVE_FOLDER_SLACK_LOGS = os.getenv(
    "DRIVE_FOLDER_SLACK_LOGS", "1QMmqB4ISsTGtWtxsW13MYLXH3-DI1Aib"
)
DRIVE_FOLDER_MEETING_NOTES = os.getenv(
    "DRIVE_FOLDER_MEETING_NOTES", "1nYQmXZe-jSgVL4JeOpImUg5P9RFUaeyC"
)

CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")

BOT_CHANNEL_ID = os.getenv("BOT_CHANNEL_ID", "C0ATLPZQ3RS")
