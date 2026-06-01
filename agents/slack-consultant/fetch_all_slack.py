"""Fetch all Slack log files from all subfolders via MCP-fetched local cache.
This script indexes whatever .txt files exist in docs/slack_logs/"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
import knowledge_base

DOCS_DIR = os.path.join(os.path.dirname(__file__), "docs", "slack_logs")

def load_and_index():
    documents = []
    for fname in sorted(os.listdir(DOCS_DIR)):
        if not fname.endswith(".txt"):
            continue
        fpath = os.path.join(DOCS_DIR, fname)
        with open(fpath, "r") as f:
            text = f.read()
        if not text.strip():
            continue
        documents.append({
            "id": fname.replace(".txt", ""),
            "name": fname,
            "text": text,
            "source_type": "slack_log",
            "modified_time": "",
        })
    
    # Also load meeting notes
    mn_dir = os.path.join(os.path.dirname(__file__), "docs", "meeting_notes")
    if os.path.exists(mn_dir):
        for fname in sorted(os.listdir(mn_dir)):
            if not fname.endswith(".txt"):
                continue
            fpath = os.path.join(mn_dir, fname)
            with open(fpath, "r") as f:
                text = f.read()
            if not text.strip():
                continue
            documents.append({
                "id": fname.replace(".txt", ""),
                "name": fname,
                "text": text,
                "source_type": "meeting_note",
                "modified_time": "",
            })
    
    print(f"Total documents: {len(documents)}")
    count = knowledge_base.index_documents(documents)
    print(f"Indexed: {count} chunks")

if __name__ == "__main__":
    load_and_index()
