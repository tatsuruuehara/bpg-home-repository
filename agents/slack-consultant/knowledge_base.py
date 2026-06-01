"""ChromaDB-based knowledge base for RAG retrieval."""

import json
import logging
import os
import hashlib
from datetime import datetime
from pathlib import Path

import chromadb
from chromadb.config import Settings

import config

logger = logging.getLogger(__name__)

CHUNK_SIZE = 1500
CHUNK_OVERLAP = 200
COLLECTION_NAME = "consultant_kb"
SYNC_STATE_FILE = os.path.join(config.CHROMA_PERSIST_DIR, "sync_state.json")


def _get_client():
    return chromadb.PersistentClient(
        path=config.CHROMA_PERSIST_DIR,
        settings=Settings(anonymized_telemetry=False),
    )


def _get_collection(client):
    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )


def _chunk_text(text, chunk_size=CHUNK_SIZE, overlap=CHUNK_OVERLAP):
    """Split text into overlapping chunks."""
    chunks = []
    lines = text.split("\n")
    current_chunk = []
    current_length = 0

    for line in lines:
        line_length = len(line) + 1
        if current_length + line_length > chunk_size and current_chunk:
            chunk_text = "\n".join(current_chunk)
            chunks.append(chunk_text)

            overlap_lines = []
            overlap_length = 0
            for prev_line in reversed(current_chunk):
                if overlap_length + len(prev_line) > overlap:
                    break
                overlap_lines.insert(0, prev_line)
                overlap_length += len(prev_line) + 1

            current_chunk = overlap_lines
            current_length = overlap_length

        current_chunk.append(line)
        current_length += line_length

    if current_chunk:
        chunks.append("\n".join(current_chunk))

    return chunks


def _doc_id(file_id, chunk_idx):
    return f"{file_id}_chunk_{chunk_idx}"


def index_documents(documents):
    """Index a list of documents into ChromaDB."""
    client = _get_client()
    collection = _get_collection(client)

    total_chunks = 0

    for doc in documents:
        existing = collection.get(where={"file_id": doc["id"]})
        if existing and existing["ids"]:
            collection.delete(ids=existing["ids"])

        chunks = _chunk_text(doc["text"])

        if not chunks:
            continue

        ids = []
        texts = []
        metadatas = []

        for i, chunk in enumerate(chunks):
            ids.append(_doc_id(doc["id"], i))
            texts.append(chunk)
            metadatas.append(
                {
                    "file_id": doc["id"],
                    "file_name": doc["name"],
                    "source_type": doc["source_type"],
                    "channel_name": doc.get("channel_name", ""),
                    "channel_id": doc.get("channel_id", ""),
                    "modified_time": doc.get("modified_time", ""),
                    "chunk_index": i,
                    "total_chunks": len(chunks),
                }
            )

        batch_size = 100
        for start in range(0, len(ids), batch_size):
            end = start + batch_size
            collection.add(
                ids=ids[start:end],
                documents=texts[start:end],
                metadatas=metadatas[start:end],
            )

        total_chunks += len(chunks)
        logger.info(f"Indexed {doc['name']}: {len(chunks)} chunks")

    _save_sync_state()
    logger.info(f"Total chunks indexed: {total_chunks}")
    return total_chunks


def search(query, n_results=8, source_type=None):
    """Search the knowledge base for relevant chunks."""
    client = _get_client()
    collection = _get_collection(client)

    if collection.count() == 0:
        return []

    where_filter = None
    if source_type:
        where_filter = {"source_type": source_type}

    results = collection.query(
        query_texts=[query],
        n_results=min(n_results, collection.count()),
        where=where_filter,
    )

    formatted = []
    for i in range(len(results["ids"][0])):
        formatted.append(
            {
                "id": results["ids"][0][i],
                "text": results["documents"][0][i],
                "metadata": results["metadatas"][0][i],
                "distance": results["distances"][0][i] if results.get("distances") else None,
            }
        )

    return formatted


def get_stats():
    """Get knowledge base statistics."""
    client = _get_client()
    collection = _get_collection(client)

    count = collection.count()
    sync_state = _load_sync_state()

    return {
        "total_chunks": count,
        "last_sync": sync_state.get("last_sync"),
        "collection_name": COLLECTION_NAME,
    }


def _save_sync_state():
    os.makedirs(os.path.dirname(SYNC_STATE_FILE), exist_ok=True)
    state = {"last_sync": datetime.utcnow().isoformat()}
    with open(SYNC_STATE_FILE, "w") as f:
        json.dump(state, f)


def _load_sync_state():
    if os.path.exists(SYNC_STATE_FILE):
        with open(SYNC_STATE_FILE) as f:
            return json.load(f)
    return {}


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    stats = get_stats()
    print(f"Knowledge base stats: {json.dumps(stats, indent=2, ensure_ascii=False)}")
