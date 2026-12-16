"""Public owner profile and secured one-row editor (media-library-backed photo)."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MediaAsset, SiteProfile
from app.schemas import ProfileRead, ProfileUpdate
from app.security import require_admin_write

router = APIRouter(tags=['profile'])


@router.get('/profile', response_model=ProfileRead)
def read_profile(db: Session = Depends(get_db)):
    """Only public profile fields. Empty values until the owner fills the profile."""
    profile = db.get(SiteProfile, 1)
    return profile if profile is not None else ProfileUpdate()


@router.put('/admin/profile', response_model=ProfileRead, dependencies=[Depends(require_admin_write)])
def update_profile(data: ProfileUpdate, db: Session = Depends(get_db)):
    if data.photo_url:
        asset = db.query(MediaAsset).filter(MediaAsset.filename == data.photo_url.rsplit('/', 1)[-1]).first()
        if asset is None or asset.url != data.photo_url:
            raise HTTPException(422, 'Sélectionne une photo présente dans la médiathèque.')
    profile = db.get(SiteProfile, 1)
    if profile is None:
        profile = SiteProfile(id=1)
        db.add(profile)
    for key, value in data.model_dump().items():
        setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    return profile
