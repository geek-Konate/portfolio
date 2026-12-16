"""Authenticated media management; filesystem writes are paired with DB metadata.

Media may be reused by projects and markdown. Deletion checks all current references,
including drafts. Static file URLs are intentionally public when known.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.media_storage import remove_media_file, store_media_image
from app.models import BlogPost, LabEntry, MediaAsset, Project, SiteProfile
from app.schemas import MediaRead, MediaUpdate
from app.security import require_admin, require_admin_write

router = APIRouter(prefix='/admin/media', tags=['media'])


def _asset_or_404(db: Session, asset_id: int) -> MediaAsset:
    asset = db.get(MediaAsset, asset_id)
    if asset is None:
        raise HTTPException(404, 'Média introuvable')
    return asset


def _referenced(db: Session, url: str) -> bool:
    # Check actual values, not only media_assets metadata. Legacy project images are
    # untouched, and the same media file can be used by multiple published/draft items.
    owner_profile = db.get(SiteProfile, 1)
    if owner_profile is not None and owner_profile.photo_url == url:
        return True
    for project in db.query(Project.image_url, Project.screenshots).yield_per(100):
        if project.image_url == url or url in (project.screenshots or []):
            return True
    for article in db.query(BlogPost.content).yield_per(100):
        if url in (article.content or ''):
            return True
    for lab in db.query(LabEntry.details, LabEntry.diagram).yield_per(100):
        if url in (lab.details or '') or any(url in str(step) for step in (lab.diagram or [])):
            return True
    return False


@router.get('', response_model=list[MediaRead], dependencies=[Depends(require_admin)])
def list_media(db: Session = Depends(get_db), skip: int = Query(0, ge=0), limit: int = Query(48, ge=1, le=100)):
    return db.query(MediaAsset).order_by(MediaAsset.id.desc()).offset(skip).limit(limit).all()


@router.post('', response_model=MediaRead, status_code=201, dependencies=[Depends(require_admin_write)])
async def upload_media(file: UploadFile = File(...), alt_text: str = Form(''), db: Session = Depends(get_db)):
    if len(alt_text) > 240:
        raise HTTPException(422, 'Texte alternatif : maximum 240 caractères')
    try:
        result = await store_media_image(file)
    finally:
        await file.close()
    asset = MediaAsset(**{key: result[key] for key in (
        'filename', 'original_name', 'mime_type', 'size_bytes', 'sha256', 'width', 'height'
    )}, alt_text=alt_text.strip())
    try:
        db.add(asset)
        db.commit()
        db.refresh(asset)
    except Exception:
        db.rollback()
        remove_media_file(result['filename'])
        raise
    return asset


@router.patch('/{asset_id}', response_model=MediaRead, dependencies=[Depends(require_admin_write)])
def edit_media(asset_id: int, data: MediaUpdate, db: Session = Depends(get_db)):
    asset = _asset_or_404(db, asset_id)
    asset.alt_text = data.alt_text.strip()
    db.commit()
    db.refresh(asset)
    return asset


@router.delete('/{asset_id}', status_code=204, dependencies=[Depends(require_admin_write)])
def delete_media(asset_id: int, db: Session = Depends(get_db)):
    asset = _asset_or_404(db, asset_id)
    if _referenced(db, asset.url):
        raise HTTPException(409, 'Média utilisé dans un projet, un article ou un Lab. Retirez ses références avant suppression.')
    filename = asset.filename
    db.delete(asset)
    db.commit()
    # Non-destructive fallback: file can remain orphaned on filesystem failures;
    # such failures must be handled by an operator rather than recreating a DB row.
    remove_media_file(filename)
