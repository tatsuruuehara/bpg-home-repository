"""Build ChromaDB index from local docs directory.

Usage:
    python build_index.py              # Index all docs in docs/
    python build_index.py --stats      # Show index stats
"""

import json
import logging
import os
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))
import knowledge_base

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
logger = logging.getLogger(__name__)

DOCS_DIR = os.path.join(os.path.dirname(__file__), "docs")


def load_local_docs():
    """Load all .txt files from docs/ subdirectories."""
    documents = []

    for subdir in ["meeting_notes", "slack_logs"]:
        dir_path = os.path.join(DOCS_DIR, subdir)
        if not os.path.exists(dir_path):
            continue

        source_type = "meeting_note" if "meeting" in subdir else "slack_log"

        for fname in sorted(os.listdir(dir_path)):
            if not fname.endswith(".txt"):
                continue

            fpath = os.path.join(dir_path, fname)
            with open(fpath, "r", encoding="utf-8") as f:
                text = f.read()

            if not text.strip():
                continue

            doc_id = fname.replace(".txt", "")
            documents.append({
                "id": doc_id,
                "name": fname,
                "text": text,
                "source_type": source_type,
                "modified_time": "",
            })
            logger.info(f"  Loaded: {fname} ({len(text)} chars, {source_type})")

    return documents


def main():
    if "--stats" in sys.argv:
        stats = knowledge_base.get_stats()
        print(json.dumps(stats, indent=2, ensure_ascii=False))
        return

    logger.info("Loading documents from docs/...")
    docs = load_local_docs()
    logger.info(f"Loaded {len(docs)} documents")

    if not docs:
        logger.warning("No documents found. Place .txt files in docs/meeting_notes/ and docs/slack_logs/")
        return

    logger.info("Indexing into ChromaDB...")
    count = knowledge_base.index_documents(docs)
    logger.info(f"Done! {count} chunks indexed from {len(docs)} documents")


if __name__ == "__main__":
    main()
