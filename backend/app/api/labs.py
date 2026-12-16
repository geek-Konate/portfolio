"""Published lab views and private CRUD. No breaking changes to legacy projects."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import BlogPost, LabEntry, Project
from app.schemas import LabCreate, LabRead, LabUpdate
from app.security import require_admin, require_admin_write

router = APIRouter(tags=['engineering-lab'])


def _commit(db: Session):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, 'Ce slug est déjà utilisé') from None


def _find(db: Session, lab_id: int) -> LabEntry:
    lab = db.get(LabEntry, lab_id)
    if lab is None:
        raise HTTPException(404, 'Fiche Lab introuvable')
    return lab


@router.get('/labs', response_model=list[LabRead])
def public_labs(db: Session = Depends(get_db), limit: int = Query(100, ge=1, le=100)):
    return (db.query(LabEntry).filter(LabEntry.published.is_(True))
            .order_by(LabEntry.featured.desc(), LabEntry.created_at.desc(), LabEntry.id.desc())
            .limit(limit).all())


@router.get('/labs/{slug}', response_model=LabRead)
def public_lab(slug: str, db: Session = Depends(get_db)):
    lab = db.query(LabEntry).filter(LabEntry.slug == slug, LabEntry.published.is_(True)).first()
    if lab is None:
        raise HTTPException(404, 'Fiche Lab introuvable')
    return lab


@router.get('/admin/labs', response_model=list[LabRead], dependencies=[Depends(require_admin)])
def list_admin_labs(db: Session = Depends(get_db)):
    return db.query(LabEntry).order_by(LabEntry.created_at.desc(), LabEntry.id.desc()).limit(100).all()


@router.get('/admin/labs/{lab_id}', response_model=LabRead, dependencies=[Depends(require_admin)])
def get_admin_lab(lab_id: int, db: Session = Depends(get_db)):
    return _find(db, lab_id)


@router.post('/admin/labs', response_model=LabRead, status_code=201, dependencies=[Depends(require_admin_write)])
def create_lab(data: LabCreate, db: Session = Depends(get_db)):
    lab = LabEntry(**data.model_dump())
    db.add(lab)
    _commit(db)
    db.refresh(lab)
    return lab


@router.put('/admin/labs/{lab_id}', response_model=LabRead, dependencies=[Depends(require_admin_write)])
def update_lab(lab_id: int, data: LabUpdate, db: Session = Depends(get_db)):
    lab = _find(db, lab_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(lab, field, value)
    _commit(db)
    db.refresh(lab)
    return lab


@router.delete('/admin/labs/{lab_id}', status_code=204, dependencies=[Depends(require_admin_write)])
def delete_lab(lab_id: int, db: Session = Depends(get_db)):
    db.delete(_find(db, lab_id))
    db.commit()


@router.get('/admin/overview', dependencies=[Depends(require_admin)])
def admin_overview(db: Session = Depends(get_db)):
    """Database counts, not limited by the public list pagination."""
    return {
        'projects': db.query(Project).count(),
        'featured_projects': db.query(Project).filter(Project.featured.is_(True), Project.published.is_(True)).count(),
        'published_projects': db.query(Project).filter(Project.published.is_(True)).count(),
        'draft_projects': db.query(Project).filter(Project.published.is_(False)).count(),
        'labs': db.query(LabEntry).count(),
        'published_labs': db.query(LabEntry).filter(LabEntry.published.is_(True)).count(),
        'articles': db.query(BlogPost).count(),
        'published_articles': db.query(BlogPost).filter(BlogPost.published.is_(True)).count(),
    }
