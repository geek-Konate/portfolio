"""Validated image uploads: bounded reads, signature checks and safe deletion."""
from __future__ import annotations

import os
import re
import uuid
from pathlib import Path
from typing import List

from fastapi import HTTPException, UploadFile, status

UPLOAD_ROOT = Path(os.environ.get("UPLOAD_DIR", Path(__file__).resolve().parents[1] / "uploads")).resolve()
SCREENSHOTS_DIR = UPLOAD_ROOT / "screenshots"
SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_MIME_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
MAX_FILE_SIZE = 5 * 1024 * 1024
MAX_FILES = 10
FILE_RE = re.compile(r"^[0-9a-f]{32}\.(?:jpg|png|webp|gif)$")


def _valid_signature(data: bytes, mime: str) -> bool:
    if mime == "image/jpeg":
        return data.startswith(b"\xff\xd8\xff")
    if mime == "image/png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if mime == "image/gif":
        return data.startswith((b"GIF87a", b"GIF89a"))
    if mime == "image/webp":
        return len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False


async def upload_screenshot(file: UploadFile) -> str:
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="Fichier manquant")
    mime = file.content_type or ""
    if mime not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=400, detail="Format autorisé : JPEG, PNG, WEBP ou GIF")
    # Read at most one byte over the limit, not the entire uploaded file.
    contents = await file.read(MAX_FILE_SIZE + 1)
    if not contents or len(contents) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="Image vide ou de taille supérieure à 5 Mio")
    if not _valid_signature(contents, mime):
        raise HTTPException(status_code=400, detail="Le contenu ne correspond pas au type d'image annoncé")

    name = f"{uuid.uuid4().hex}{ALLOWED_MIME_TYPES[mime]}"
    destination = SCREENSHOTS_DIR / name
    try:
        with destination.open("xb") as output:
            output.write(contents)
    except OSError:
        raise HTTPException(status_code=500, detail="Impossible d'enregistrer l'image") from None
    return f"/uploads/screenshots/{name}"


async def upload_files_to_local(files: List[UploadFile]) -> List[str]:
    if not files or len(files) > MAX_FILES:
        raise HTTPException(status_code=400, detail=f"Envoyer de 1 à {MAX_FILES} images")
    urls: list[str] = []
    try:
        for file in files:
            urls.append(await upload_screenshot(file))
        return urls
    except Exception:
        for url in urls:
            delete_file_by_url(url)
        raise
    finally:
        for file in files:
            await file.close()


def delete_file_by_url(url: str) -> bool:
    if not isinstance(url, str) or not url.startswith("/uploads/screenshots/"):
        return False
    filename = url.removeprefix("/uploads/screenshots/")
    if not FILE_RE.fullmatch(filename):
        return False
    target = SCREENSHOTS_DIR / filename
    try:
        target.unlink()
        return True
    except OSError:
        return False


def delete_files_by_urls(urls: List[str]) -> int:
    return sum(delete_file_by_url(url) for url in urls or [])
