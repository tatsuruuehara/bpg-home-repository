"""Google Drive document fetcher and text extractor."""

import io
import json
import logging
import os
from pathlib import Path

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseDownload

import config

logger = logging.getLogger(__name__)

SCOPES = ["https://www.googleapis.com/auth/drive.readonly"]

MIME_EXPORT_MAP = {
    "application/vnd.google-apps.document": (
        "text/plain",
        "application/vnd.google-apps.document",
    ),
    "application/vnd.google-apps.spreadsheet": (
        "text/csv",
        "application/vnd.google-apps.spreadsheet",
    ),
    "application/vnd.google-apps.presentation": (
        "text/plain",
        "application/vnd.google-apps.presentation",
    ),
}

SUPPORTED_BINARY = {
    "application/pdf",
    "text/plain",
    "text/csv",
    "text/html",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/json",
}


def _get_service():
    creds = service_account.Credentials.from_service_account_file(
        config.GOOGLE_SERVICE_ACCOUNT_JSON, scopes=SCOPES
    )
    return build("drive", "v3", credentials=creds)


def _list_files_recursive(service, folder_id):
    """List all files in a folder and its subfolders."""
    files = []
    query = f"'{folder_id}' in parents and trashed = false"
    page_token = None

    while True:
        resp = (
            service.files()
            .list(
                q=query,
                fields="nextPageToken, files(id, name, mimeType, modifiedTime, parents)",
                pageSize=100,
                pageToken=page_token,
            )
            .execute()
        )

        for f in resp.get("files", []):
            if f["mimeType"] == "application/vnd.google-apps.folder":
                files.extend(_list_files_recursive(service, f["id"]))
            else:
                files.append(f)

        page_token = resp.get("nextPageToken")
        if not page_token:
            break

    return files


def _extract_text_from_binary(content_bytes, mime_type, filename):
    """Extract text from binary file content."""
    if mime_type == "application/pdf":
        try:
            from PyPDF2 import PdfReader

            reader = PdfReader(io.BytesIO(content_bytes))
            return "\n".join(page.extract_text() or "" for page in reader.pages)
        except Exception as e:
            logger.warning(f"PDF extraction failed for {filename}: {e}")
            return ""

    if mime_type in ("text/plain", "text/csv", "text/html", "application/json"):
        return content_bytes.decode("utf-8", errors="replace")

    if "wordprocessingml" in mime_type:
        try:
            from docx import Document

            doc = Document(io.BytesIO(content_bytes))
            return "\n".join(p.text for p in doc.paragraphs)
        except Exception as e:
            logger.warning(f"DOCX extraction failed for {filename}: {e}")
            return ""

    if "presentationml" in mime_type:
        try:
            from pptx import Presentation

            prs = Presentation(io.BytesIO(content_bytes))
            texts = []
            for slide in prs.slides:
                for shape in slide.shapes:
                    if shape.has_text_frame:
                        texts.append(shape.text_frame.text)
            return "\n".join(texts)
        except Exception as e:
            logger.warning(f"PPTX extraction failed for {filename}: {e}")
            return ""

    return ""


def _download_file(service, file_info):
    """Download and extract text from a Drive file."""
    file_id = file_info["id"]
    mime_type = file_info["mimeType"]
    filename = file_info["name"]

    try:
        if mime_type in MIME_EXPORT_MAP:
            export_mime, _ = MIME_EXPORT_MAP[mime_type]
            request = service.files().export_media(
                fileId=file_id, mimeType=export_mime
            )
        elif mime_type in SUPPORTED_BINARY:
            request = service.files().get_media(fileId=file_id)
        else:
            logger.debug(f"Skipping unsupported type {mime_type}: {filename}")
            return None

        buffer = io.BytesIO()
        downloader = MediaIoBaseDownload(buffer, request)
        done = False
        while not done:
            _, done = downloader.next_chunk()

        content_bytes = buffer.getvalue()

        if mime_type in MIME_EXPORT_MAP:
            text = content_bytes.decode("utf-8", errors="replace")
        else:
            text = _extract_text_from_binary(content_bytes, mime_type, filename)

        if not text.strip():
            return None

        return {
            "id": file_id,
            "name": filename,
            "mime_type": mime_type,
            "modified_time": file_info.get("modifiedTime", ""),
            "text": text,
            "source_type": "slack_log"
            if config.DRIVE_FOLDER_SLACK_LOGS in str(file_info.get("parents", []))
            else "meeting_note",
        }

    except Exception as e:
        logger.error(f"Failed to download {filename}: {e}")
        return None


def fetch_all_documents():
    """Fetch all documents from configured Drive folders."""
    service = _get_service()
    documents = []

    for folder_id, source_type in [
        (config.DRIVE_FOLDER_SLACK_LOGS, "slack_log"),
        (config.DRIVE_FOLDER_MEETING_NOTES, "meeting_note"),
    ]:
        logger.info(f"Scanning folder {folder_id} ({source_type})...")
        files = _list_files_recursive(service, folder_id)
        logger.info(f"Found {len(files)} files in {source_type}")

        for f in files:
            doc = _download_file(service, f)
            if doc:
                doc["source_type"] = source_type
                documents.append(doc)
                logger.info(f"  Indexed: {doc['name']} ({len(doc['text'])} chars)")

    logger.info(f"Total documents indexed: {len(documents)}")
    return documents


def fetch_documents_since(last_sync_time=None):
    """Fetch documents modified since last sync."""
    service = _get_service()
    documents = []

    for folder_id, source_type in [
        (config.DRIVE_FOLDER_SLACK_LOGS, "slack_log"),
        (config.DRIVE_FOLDER_MEETING_NOTES, "meeting_note"),
    ]:
        files = _list_files_recursive(service, folder_id)

        if last_sync_time:
            files = [
                f
                for f in files
                if f.get("modifiedTime", "") > last_sync_time
            ]

        for f in files:
            doc = _download_file(service, f)
            if doc:
                doc["source_type"] = source_type
                documents.append(doc)

    return documents


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    docs = fetch_all_documents()
    print(f"\nFetched {len(docs)} documents")
    for d in docs[:5]:
        print(f"  - {d['name']} ({d['source_type']}, {len(d['text'])} chars)")
