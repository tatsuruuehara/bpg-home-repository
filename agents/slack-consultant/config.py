import os
import sys
from dotenv import load_dotenv

env_file = os.getenv("BOT_ENV_FILE", ".env")
load_dotenv(env_file)

SLACK_BOT_TOKEN = os.environ["SLACK_BOT_TOKEN"]
SLACK_APP_TOKEN = os.environ["SLACK_APP_TOKEN"]
SLACK_SIGNING_SECRET = os.environ["SLACK_SIGNING_SECRET"]

BOT_NAME = os.getenv("BOT_NAME", "consultant")
BOT_DISPLAY_NAME = os.getenv("BOT_DISPLAY_NAME", "AI Consultant")

CHANNEL_PATTERN = os.getenv("CHANNEL_PATTERN", "*")

CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")

PERSONA = os.getenv("PERSONA", "general")

DRIVE_FOLDER_SLACK_LOGS = os.getenv(
    "DRIVE_FOLDER_SLACK_LOGS", "1QMmqB4ISsTGtWtxsW13MYLXH3-DI1Aib"
)
DRIVE_FOLDER_MEETING_NOTES = os.getenv(
    "DRIVE_FOLDER_MEETING_NOTES", "1nYQmXZe-jSgVL4JeOpImUg5P9RFUaeyC"
)
