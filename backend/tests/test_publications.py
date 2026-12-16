"""PR05 regression: drafts never leak, admin publication requires CSRF."""
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import Session

from app.models import BlogPost, Project
from scripts.migrate_pr05_content import migrate

PROJECT = {'title': 'Authentia', 'description': 'Signatures de documents administratifs'}
ARTICLE = {
    'title': 'Tester une API FastAPI',
    'slug': 'tester-une-api-fastapi',
    'content': '# Exemple\n\n```python\nprint("ok")\n```',
}


def test_project_publication_and_case_study(client, admin):
    session, headers = admin
    response = session.post('/api/projects', json={**PROJECT, 'challenge': 'Intégrité documentaire'}, headers=headers)
    assert response.status_code == 201, response.text
    project_id = response.json()['id']
    assert response.json()['published'] is False
    assert client.get('/api/projects').json() == []
    assert client.get(f'/api/projects/{project_id}').status_code == 404
    assert session.get(f'/api/admin/projects/{project_id}').json()['challenge'] == 'Intégrité documentaire'
    assert len(session.get('/api/admin/projects').json()) == 1
    assert session.put(f'/api/projects/{project_id}', json={'published': True}).status_code == 403
    resp = session.put(f'/api/projects/{project_id}', json={'published': True, 'outcomes': 'Tests exécutés'}, headers=headers)
    assert resp.status_code == 200, resp.text
    assert client.get(f'/api/projects/{project_id}').json()['outcomes'] == 'Tests exécutés'
    assert len(client.get('/api/projects').json()) == 1
    assert session.put(f'/api/projects/{project_id}', json={'published': False}, headers=headers).status_code == 200
    assert client.get(f'/api/projects/{project_id}').status_code == 404


def test_articles_publication_workflow(client, admin):
    session, headers = admin
    assert client.get('/api/articles').json() == []
    assert session.post('/api/admin/articles', json=ARTICLE).status_code == 403
    created = session.post('/api/admin/articles', json=ARTICLE, headers=headers)
    assert created.status_code == 201, created.text
    article_id = created.json()['id']
    assert created.json()['published'] is False
    assert client.get('/api/articles').json() == []
    assert client.get('/api/articles/tester-une-api-fastapi').status_code == 404
    assert session.get(f'/api/admin/articles/{article_id}').status_code == 200
    assert session.get('/api/admin/articles').json()[0]['slug'] == 'tester-une-api-fastapi'
    assert session.put(f'/api/admin/articles/{article_id}', json={'published': True}).status_code == 403
    updated = session.put(f'/api/admin/articles/{article_id}', json={'published': True}, headers=headers)
    assert updated.status_code == 200
    listing = client.get('/api/articles').json()
    assert len(listing) == 1
    assert 'content' not in listing[0]  # No full document in listing.
    assert listing[0]['excerpt']
    assert client.get('/api/articles/tester-une-api-fastapi').json()['content'].startswith('# Exemple')
    assert session.put(f'/api/admin/articles/{article_id}', json={'published': False}, headers=headers).status_code == 200
    assert client.get('/api/articles/tester-une-api-fastapi').status_code == 404
    assert session.delete(f'/api/admin/articles/{article_id}', headers=headers).status_code == 204
    assert session.get(f'/api/admin/articles/{article_id}').status_code == 404


def test_articles_security_validation_and_unique_slugs(client, admin):
    session, headers = admin
    assert session.post('/api/admin/articles', json={**ARTICLE, 'slug': 'BAD SLUG'}, headers=headers).status_code == 422
    assert session.post('/api/admin/articles', json=ARTICLE, headers=headers).status_code == 201
    assert session.post('/api/admin/articles', json=ARTICLE, headers=headers).status_code == 409
    other = session.post('/api/admin/articles', json={**ARTICLE, 'slug': 'autre-article'}, headers=headers)
    assert other.status_code == 201
    assert session.put(f'/api/admin/articles/{other.json()["id"]}', json={'slug': ARTICLE['slug']}, headers=headers).status_code == 409
    # The other article remains accessible to admin after rollback.
    assert session.get(f'/api/admin/articles/{other.json()["id"]}').json()['slug'] == 'autre-article'
    assert client.get('/api/articles?limit=101').status_code == 422
    session.cookies.clear()
    assert session.get('/api/admin/articles').status_code == 401
    assert session.post('/api/admin/articles', json=ARTICLE, headers=headers).status_code == 401


def test_admin_overview_article_and_project_counts(client, admin):
    session, headers = admin
    session.post('/api/projects', json=PROJECT, headers=headers)
    session.post('/api/admin/articles', json=ARTICLE, headers=headers)
    overview = session.get('/api/admin/overview').json()
    assert overview['projects'] == 1 and overview['draft_projects'] == 1
    assert overview['published_projects'] == 0
    assert overview['articles'] == 1 and overview['published_articles'] == 0


def test_migration_preserves_existing_project_and_can_rerun(tmp_path):
    # Simulate an actual PR04 schema in a separate empty local SQLite database.
    db = create_engine(f'sqlite:///{tmp_path / "legacy.sqlite"}')
    with db.begin() as conn:
        conn.execute(text('CREATE TABLE projects (id INTEGER PRIMARY KEY, title VARCHAR(200) NOT NULL, description TEXT, featured BOOLEAN)'))
        conn.execute(text("INSERT INTO projects (id, title, description, featured) VALUES (1, 'Legacy project', 'Still public', 1)"))
    first = migrate(db)
    assert 'published' in first['project_columns_added']
    second = migrate(db)
    assert second['project_columns_added'] == []
    assert {'challenge', 'approach', 'architecture', 'outcomes', 'published'}.issubset({item['name'] for item in inspect(db).get_columns('projects')})
    with db.connect() as conn:
        assert conn.execute(text('SELECT published FROM projects WHERE id = 1')).scalar() == 1
        assert conn.execute(text('SELECT COUNT(*) FROM projects')).scalar() == 1
    assert 'blog_posts' in inspect(db).get_table_names()
    db.dispose()


def test_legacy_article_with_empty_slug_can_be_recovered(admin):
    session, headers = admin
    from app.database import SessionLocal
    with SessionLocal() as db:
        old = BlogPost(title='Ancien article', slug=None, content='Article historique toujours disponible dans la base.', published=True)
        db.add(old)
        db.commit()
        db.refresh(old)
        article_id = old.id
    # Invalid legacy links are not published; owner can repair content instead of losing it.
    assert session.get('/api/articles').json() == []
    assert session.get(f'/api/admin/articles/{article_id}').json()['slug'] is None
    fixed = session.put(f'/api/admin/articles/{article_id}', json={'slug': 'ancien-article'}, headers=headers)
    assert fixed.status_code == 200
    assert session.get('/api/articles').json()[0]['slug'] == 'ancien-article'
