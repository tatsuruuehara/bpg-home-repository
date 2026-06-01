#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "======================================"
echo " CARDS AI Consultant Bot - Setup"
echo "======================================"

# 1. Python venv
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate
echo "Installing dependencies..."
pip install -q -r requirements.txt

# 2. .env check
if [ ! -f ".env" ]; then
    echo ""
    echo "⚠️  .env file not found. Creating from template..."
    cp .env.example .env
    echo "📝 Please edit .env with your credentials:"
    echo "   $SCRIPT_DIR/.env"
    echo ""
    echo "Required:"
    echo "  - SLACK_BOT_TOKEN (xoxb-...)"
    echo "  - SLACK_APP_TOKEN (xapp-...)"
    echo "  - SLACK_SIGNING_SECRET"
    echo "  - ANTHROPIC_API_KEY"
    echo "  - GOOGLE_SERVICE_ACCOUNT_JSON path"
    exit 1
fi

# 3. Credentials directory
mkdir -p credentials

if [ ! -f "credentials/service-account.json" ]; then
    echo ""
    echo "⚠️  Google Service Account JSON not found."
    echo "   Place it at: $SCRIPT_DIR/credentials/service-account.json"
    echo ""
    echo "Steps:"
    echo "  1. Go to https://console.cloud.google.com/iam-admin/serviceaccounts"
    echo "  2. Create a service account (or use existing)"
    echo "  3. Create a JSON key and download it"
    echo "  4. Share the Drive folders with the service account email"
    exit 1
fi

# 4. Test connectivity
echo ""
echo "Testing connections..."

python3 -c "
import config
print(f'  ✅ Config loaded')
print(f'  Model: {config.CLAUDE_MODEL}')
print(f'  Slack logs folder: {config.DRIVE_FOLDER_SLACK_LOGS}')
print(f'  Meeting notes folder: {config.DRIVE_FOLDER_MEETING_NOTES}')
"

python3 -c "
from anthropic import Anthropic
import config
client = Anthropic(api_key=config.ANTHROPIC_API_KEY)
resp = client.messages.create(
    model=config.CLAUDE_MODEL,
    max_tokens=10,
    messages=[{'role': 'user', 'content': 'ping'}]
)
print(f'  ✅ Anthropic API connected ({config.CLAUDE_MODEL})')
"

python3 -c "
from google.oauth2 import service_account
from googleapiclient.discovery import build
import config
creds = service_account.Credentials.from_service_account_file(
    config.GOOGLE_SERVICE_ACCOUNT_JSON,
    scopes=['https://www.googleapis.com/auth/drive.readonly']
)
service = build('drive', 'v3', credentials=creds)
print(f'  ✅ Google Drive API connected')
"

echo ""
echo "======================================"
echo " Setup complete!"
echo "======================================"
echo ""
echo "To start the bot:"
echo "  cd $SCRIPT_DIR"
echo "  source venv/bin/activate"
echo "  python app.py"
echo ""
echo "To run initial document sync only:"
echo "  python drive_indexer.py"
echo ""
echo "Commands (mention the bot in Slack):"
echo "  @bot <質問>     — ナレッジベースに基づく回答"
echo "  @bot 要約 <トピック>  — トピック要約"
echo "  @bot ステータス     — KB統計"
echo "  @bot 同期          — 手動再同期"
