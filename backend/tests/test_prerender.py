"""PR08 manifest: public documents only, no admin resources and no need for production domain."""
from app.database import SessionLocal
from app.models import BlogPost, LabEntry, Project


def test_public_manifest_excludes_drafts(client, monkeypatch):
    monkeypatch.delenv('PUBLIC_SITE_URL', raising=False)
    with SessionLocal() as db:
        db.add_all([
            Project(title='Public', published=True),
            Project(title='Draft', published=False),
            LabEntry(slug='reseau', title='Réseau', category='Infrastructure',
                     description='Documentation', details='', published=True),
            LabEntry(slug='secret', title='Brouillon', category='Infrastructure',
                     description='Documentation', details='', published=False),
            BlogPost(slug='article-public', title='Article', content='Visible', published=True),
            BlogPost(slug='article-prive', title='Privé', content='Secret', published=False),
        ])
        db.commit()
    result = client.get('/api/public/prerender-paths')
    assert result.status_code == 200
    assert result.headers['cache-control'] == 'public, max-age=60'
    paths = result.json()['paths']
    assert '/projects/1' in paths
    assert '/projects/2' not in paths
    assert '/lab/reseau' in paths
    assert '/lab/secret' not in paths
    assert '/articles/article-public' in paths
    assert '/articles/article-prive' not in paths
    assert all('/admin' not in route for route in paths)


def test_prerender_manifest_handles_quoted_slug(client):
    with SessionLocal() as db:
        db.add(BlogPost(slug='r&d-étude', title='Étude', content='Publié', published=True))
        db.commit()
    result = client.get('/api/public/prerender-paths')
    assert '/articles/r%26d-%C3%A9tude' in result.json()['paths']
