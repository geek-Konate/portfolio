"""Private media ingest: validate/decode an image and publish a metadata-free WebP.

Legacy /uploads/screenshots is deliberately left untouched.
"""
from __future__ import annotations

import hashlib
import io
import os
import uuid
import warnings
from pathlib import Path

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from app.storage import UPLOAD_ROOT

MEDIA_DIR = UPLOAD_ROOT / 'media'
MEDIA_DIR.mkdir(parents=True, exist_ok=True)
MAX_UPLOAD_BYTES = 5 * 1024 * 1024
MAX_IMAGE_PIXELS = 20_000_000
ALLOWED_TYPES = {'image/jpeg', 'image/png', 'image/webp'}


async def store_media_image(file: UploadFile) -> dict:
    """Return metadata and relative URL. Caller owns rollback/delete on DB failure."""
    if not file.filename or file.content_type not in ALLOWED_TYPES:
        raise HTTPException(400, 'Image JPEG, PNG ou WebP requise')
    raw = await file.read(MAX_UPLOAD_BYTES + 1)
    if not raw or len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, 'Image vide ou supérieure à 5 Mio')
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw)) as source:
                if source.format not in {'JPEG', 'PNG', 'WEBP'}:
                    raise ValueError('Format invalide')
                expected = {'image/jpeg': 'JPEG', 'image/png': 'PNG', 'image/webp': 'WEBP'}
                if source.format != expected[file.content_type]:
                    raise ValueError('Le type annoncé ne correspond pas au fichier')
                if source.width * source.height > MAX_IMAGE_PIXELS:
                    raise ValueError('Image trop grande (20 millions de pixels maximum)')
                # Fully decode source; reject truncated images and malicious headers.
                source.load()
                fixed = ImageOps.exif_transpose(source)
                normalized = fixed.convert('RGBA' if 'A' in fixed.getbands() else 'RGB')
                width, height = normalized.size
                output = io.BytesIO()
                normalized.save(output, format='WEBP', quality=82, method=4)
                encoded = output.getvalue()
    except (UnidentifiedImageError, ValueError, OSError, Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise HTTPException(400, 'Image invalide, tronquée ou trop grande') from None
    if not encoded or len(encoded) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, 'Image optimisée supérieure à 5 Mio')

    name = f'{uuid.uuid4().hex}.webp'
    path = MEDIA_DIR / name
    try:
        with path.open('xb') as handle:
            handle.write(encoded)
    except OSError:
        raise HTTPException(500, 'Écriture du média impossible') from None
    return {
        'filename': name,
        'original_name': Path(file.filename).name[:255],
        'mime_type': 'image/webp',
        'size_bytes': len(encoded),
        'sha256': hashlib.sha256(encoded).hexdigest(),
        'width': width,
        'height': height,
        'url': f'/uploads/media/{name}',
    }


def remove_media_file(filename: str) -> bool:
    """Only delete UUID-named generated WebP files from the media directory."""
    try:
        if not isinstance(filename, str) or len(filename) != 37:
            return False
        uuid.UUID(hex=filename[:-5])
        if not filename.endswith('.webp') or '/' in filename or '\\' in filename:
            return False
        (MEDIA_DIR / filename).unlink()
        return True
    except (OSError, ValueError, TypeError):
        return False
