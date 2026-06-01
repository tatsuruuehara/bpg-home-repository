#!/bin/bash
# Usage: ./run.sh rakuten|amazon|secretary [sync]
set -e

INSTANCE=${1:-rakuten}
ACTION=${2:-start}

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="$SCRIPT_DIR/instances/${INSTANCE}.env"

if [ ! -f "$ENV_FILE" ]; then
    echo "Error: $ENV_FILE not found"
    echo "Available: rakuten, amazon, secretary"
    exit 1
fi

cd "$SCRIPT_DIR"
source venv/bin/activate 2>/dev/null || true
export BOT_ENV_FILE="$ENV_FILE"

case "$ACTION" in
    sync)
        echo "=== Syncing $INSTANCE ==="
        python3 slack_indexer.py
        ;;
    start)
        echo "=== Starting $INSTANCE bot ==="
        python3 app.py
        ;;
    *)
        echo "Usage: ./run.sh <instance> [start|sync]"
        ;;
esac
