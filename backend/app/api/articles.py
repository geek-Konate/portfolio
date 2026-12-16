"""Public blog and authenticated editor, backed by the existing blog_posts table."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import BlogPost
from app.schemas import ArticleCreate, ArticleRead, ArticleSummary, ArticleUpdate
from app.security import require_admin, require_admin_write

router = APIRouter(tags=['articles'])


def _find(db: Session, article_id: int) -> BlogPost:
    post = db.get(BlogPost, article_id)
    if post is None:
        raise HTTPException(404, 'Article introuvable')
    return post


def _save(db: Session, post: BlogPost):
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, 'Ce slug est déjà utilisé') from None
    db.refresh(post)
    return post


def _summary(post: BlogPost) -> ArticleSummary:
    # Public list never sends full article content.
    excerpt = ' '.join((post.content or '').split())[:200]
    return ArticleSummary(id=post.id, title=post.title, slug=post.slug, excerpt=excerpt, created_at=post.created_at)


@router.get('/articles', response_model=list[ArticleSummary])
def list_articles(db: Session = Depends(get_db), limit: int = Query(100, ge=1, le=100)):
    posts = (db.query(BlogPost).filter(BlogPost.published.is_(True), BlogPost.slug.isnot(None), BlogPost.slug != '')
             .order_by(BlogPost.created_at.desc(), BlogPost.id.desc()).limit(limit).all())
    return [_summary(post) for post in posts]


@router.get('/articles/{slug}', response_model=ArticleRead)
def get_article(slug: str, db: Session = Depends(get_db)):
    post = db.query(BlogPost).filter(BlogPost.slug == slug, BlogPost.published.is_(True)).first()
    if post is None:
        raise HTTPException(404, 'Article introuvable')
    return post


@router.get('/admin/articles', response_model=list[ArticleRead], dependencies=[Depends(require_admin)])
def admin_articles(db: Session = Depends(get_db)):
    return db.query(BlogPost).order_by(BlogPost.id.desc()).limit(100).all()


@router.get('/admin/articles/{article_id}', response_model=ArticleRead, dependencies=[Depends(require_admin)])
def admin_article(article_id: int, db: Session = Depends(get_db)):
    return _find(db, article_id)


@router.post('/admin/articles', response_model=ArticleRead, status_code=201, dependencies=[Depends(require_admin_write)])
def create_article(data: ArticleCreate, db: Session = Depends(get_db)):
    post = BlogPost(**data.model_dump())
    db.add(post)
    return _save(db, post)


@router.put('/admin/articles/{article_id}', response_model=ArticleRead, dependencies=[Depends(require_admin_write)])
def update_article(article_id: int, data: ArticleUpdate, db: Session = Depends(get_db)):
    post = _find(db, article_id)
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(post, key, value)
    return _save(db, post)


@router.delete('/admin/articles/{article_id}', status_code=204, dependencies=[Depends(require_admin_write)])
def delete_article(article_id: int, db: Session = Depends(get_db)):
    db.delete(_find(db, article_id))
    db.commit()
