"""PR06: secure image processing, authorization, references and migration."""
from io import BytesIO

from PIL import Image
from sqlalchemy import create_engine, inspect

from app.media_storage import MEDIA_DIR, remove_media_file
from scripts.migrate_pr06_media import migrate


def png_bytes(color=(30, 150, 200)):
    buffer = BytesIO()
    Image.new('RGB', (70, 45), color).save(buffer, format='PNG')
    return buffer.getvalue()


def post_png(client, headers=None, alt='Vue du système'):
    return client.post('/api/admin/media', headers=headers or {}, data={'alt_text': alt},
                       files={'file': ('architecture.png', png_bytes(), 'image/png')})


def test_admin_gate_csrf_and_valid_upload(client, admin):
    session, headers = admin
    assert client.get('/api/admin/media').status_code == 200  # logged-in test client
    session.cookies.clear()
    assert session.get('/api/admin/media').status_code == 401
    assert post_png(session, headers).status_code == 401
    # Re-authenticate to restore session in the shared client fixture.
    login = session.post('/api/auth/login', json={'username': 'test-admin', 'password': 'correct-horse-battery-staple'})
    headers = {'X-CSRF-Token': login.json()['csrf_token']}
    assert post_png(session).status_code == 403
    response = post_png(session, headers)
    assert response.status_code == 201, response.text
    data = response.json()
    assert data['url'].startswith('/uploads/media/')
    assert data['mime_type'] == 'image/webp'
    assert data['width'] == 70 and data['height'] == 45
    assert data['alt_text'] == 'Vue du système'
    saved = session.get(data['url'])
    assert saved.status_code == 200
    with Image.open(BytesIO(saved.content)) as image:
        assert image.format == 'WEBP'
        assert image.size == (70, 45)
    assert len(session.get('/api/admin/media').json()) == 1
    patch = session.patch(f'/api/admin/media/{data["id"]}', headers=headers, json={'alt_text': 'Vue corrigée'})
    assert patch.status_code == 200 and patch.json()['alt_text'] == 'Vue corrigée'
    assert session.delete(f'/api/admin/media/{data["id"]}').status_code == 403
    assert session.delete(f'/api/admin/media/{data["id"]}', headers=headers).status_code == 204
    assert session.get(data['url']).status_code == 404


def test_media_validation_and_pagination(admin):
    session, headers = admin
    assert session.get('/api/admin/media?limit=101').status_code == 422
    assert session.get('/api/admin/media?skip=-1').status_code == 422
    fake = session.post('/api/admin/media', headers=headers,
                        files={'file': ('foo.png', b'\x89PNG\r\n\x1a\n' + b'X'*90, 'image/png')})
    assert fake.status_code == 400, fake.text
    mismatched = session.post('/api/admin/media', headers=headers,
                              files={'file': ('foo.png', png_bytes(), 'image/jpeg')})
    assert mismatched.status_code == 400
    svg = session.post('/api/admin/media', headers=headers,
                       files={'file': ('bad.svg', b'<svg/>', 'image/svg+xml')})
    assert svg.status_code == 400
    huge = session.post('/api/admin/media', headers=headers,
                        files={'file': ('big.png', png_bytes()+b'X'*(5*1024*1024), 'image/png')})
    assert huge.status_code == 413
    assert post_png(session, headers, 'a'*241).status_code == 422
    assert session.get('/api/admin/media').json() == []
    assert remove_media_file('../../etc/passwd.webp') is False


def test_cannot_delete_used_image_in_draft_project_and_article(admin):
    session, headers = admin
    created = post_png(session, headers).json()
    url, media_id = created['url'], created['id']
    project = session.post('/api/projects', headers=headers, json={'title':'Portfolio', 'description':'Description', 'image_url':url})
    assert project.status_code == 201, project.text
    assert session.delete(f'/api/admin/media/{media_id}', headers=headers).status_code == 409
    session.put(f'/api/projects/{project.json()["id"]}', headers=headers, json={'image_url':None})
    article = session.post('/api/admin/articles', headers=headers, json={
        'title':'Article sur le portfolio', 'slug':'article-portfolio',
        'content':f'Voici une capture : ![Vue]({url})', 'published':False})
    assert article.status_code == 201, article.text
    assert session.delete(f'/api/admin/media/{media_id}', headers=headers).status_code == 409
    session.put(f'/api/admin/articles/{article.json()["id"]}', headers=headers, json={'content':'Capture supprimée, voici une note technique.'})
    assert session.delete(f'/api/admin/media/{media_id}', headers=headers).status_code == 204


def test_media_references_in_project_gallery_and_lab(admin):
    session, headers = admin
    asset = post_png(session, headers).json()
    url, media_id = asset['url'], asset['id']
    project = session.post('/api/projects', headers=headers, json={'title':'Projet', 'description':'Description', 'screenshots':[url]})
    assert project.status_code == 201
    assert session.delete(f'/api/admin/media/{media_id}', headers=headers).status_code == 409
    session.put(f'/api/projects/{project.json()["id"]}', headers=headers, json={'screenshots': []})
    lab = session.post('/api/admin/labs', headers=headers, json={
        'title':'Laboratoire Test', 'slug':'lab-test-media', 'category':'Infra', 'description':'Laboratoire technique documenté', 'details':f'![topologie]({url})'})
    assert lab.status_code == 201, lab.text
    assert session.delete(f'/api/admin/media/{media_id}', headers=headers).status_code == 409
    session.put(f'/api/admin/labs/{lab.json()["id"]}', headers=headers, json={'details':'Sans média'})
    assert session.delete(f'/api/admin/media/{media_id}', headers=headers).status_code == 204


def test_pr06_schema_migration_is_additive_and_idempotent(tmp_path):
    db = create_engine(f'sqlite:///{tmp_path / "db.sqlite"}')
    assert migrate(db) == {'media_assets_created': True}
    assert migrate(db) == {'media_assets_created': False}
    assert inspect(db).get_table_names() == ['media_assets']
    db.dispose()
