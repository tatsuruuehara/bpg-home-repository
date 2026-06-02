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


def _keyword_search(collection, query, n_results):
    """Keyword-based search using ChromaDB where filter."""
    import re
    words = re.findall(r'[\w]+', query)
    results_map = {}

    for word in words:
        if len(word) < 2:
            continue
        try:
            res = collection.query(
                query_texts=[word],
                n_results=min(n_results, collection.count()),
                where_document={"$contains": word},
            )
            for i in range(len(res["ids"][0])):
                doc_id = res["ids"][0][i]
                if doc_id not in results_map:
                    results_map[doc_id] = {
                        "id": doc_id,
                        "text": res["documents"][0][i],
                        "metadata": res["metadatas"][0][i],
                        "keyword_hits": 0,
                    }
                results_map[doc_id]["keyword_hits"] += 1
        except Exception:
            continue

    ranked = sorted(results_map.values(), key=lambda x: x["keyword_hits"], reverse=True)
    return ranked[:n_results]


def search(query, n_results=15, source_type=None):
    """Hybrid search: vector similarity + keyword matching."""
    client = _get_client()
    collection = _get_collection(client)

    if collection.count() == 0:
        return []

    where_filter = None
    if source_type:
        where_filter = {"source_type": source_type}

    vector_results = collection.query(
        query_texts=[query],
        n_results=min(n_results, collection.count()),
        where=where_filter,
    )

    vector_ranked = {}
    for i in range(len(vector_results["ids"][0])):
        doc_id = vector_results["ids"][0][i]
        distance = vector_results["distances"][0][i] if vector_results.get("distances") else 1.0
        vector_ranked[doc_id] = {
            "id": doc_id,
            "text": vector_results["documents"][0][i],
            "metadata": vector_results["metadatas"][0][i],
            "vector_score": 1.0 - distance,
            "keyword_score": 0.0,
        }

    keyword_results = _keyword_search(collection, query, n_results)
    for kr in keyword_results:
        doc_id = kr["id"]
        if doc_id in vector_ranked:
            vector_ranked[doc_id]["keyword_score"] = kr["keyword_hits"] / max(len(keyword_results), 1)
        else:
            vector_ranked[doc_id] = {
                "id": doc_id,
                "text": kr["text"],
                "metadata": kr["metadata"],
                "vector_score": 0.0,
                "keyword_score": kr["keyword_hits"] / max(len(keyword_results), 1),
            }

    for item in vector_ranked.values():
        item["hybrid_score"] = item["vector_score"] * 0.5 + item["keyword_score"] * 0.5

    ranked = sorted(vector_ranked.values(), key=lambda x: x["hybrid_score"], reverse=True)

    formatted = []
    for item in ranked[:n_results]:
        formatted.append({
            "id": item["id"],
            "text": item["text"],
            "metadata": item["metadata"],
            "distance": 1.0 - item["hybrid_score"],
        })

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
