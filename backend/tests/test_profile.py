"""Public profile, protected edits, and image reuse safety."""
from io import BytesIO

from PIL import Image
from sqlalchemy import create_engine, inspect

from scripts.migrate_pr10_profile import migrate


def test_default_public_and_security(client, admin):
    session, csrf = admin
    res = session.get('/api/profile')
    assert res.status_code == 200
    assert res.json()['photo_url'] == ''
    assert res.json()['display_name'] == ''
    session.cookies.clear()
    assert session.put('/api/admin/profile', json={'display_name': 'Personne'}) .status_code == 401
    assert session.get('/api/profile').status_code == 200


def test_edit_profile_and_protect_photo_from_deletion(admin):
    client, csrf = admin
    assert client.put('/api/admin/profile', json={'display_name':'Test'}) .status_code == 403
    invalid = client.put('/api/admin/profile', headers=csrf, json={'photo_url':'https://example.com/portrait.png'})
    assert invalid.status_code == 422
    image = BytesIO()
    Image.new('RGB', (120, 150), (40, 100, 140)).save(image, format='PNG')
    created = client.post('/api/admin/media', headers=csrf, files={'file':('portrait.png', image.getvalue(), 'image/png')}).json()
    profile = {
        'display_name': 'Développeur Exemple',
        'headline': 'Software Engineer',
        'bio': 'Des applications fiables.',
        'photo_url': created['url'],
        'github_url': 'https://github.com/example',
        'linkedin_url': 'https://www.linkedin.com/in/example',
    }
    saved = client.put('/api/admin/profile', headers=csrf, json=profile)
    assert saved.status_code == 200, saved.text
    assert client.get('/api/profile').json() == profile
    assert client.delete(f'/api/admin/media/{created["id"]}', headers=csrf).status_code == 409
    assert client.put('/api/admin/profile', headers=csrf, json={**profile, 'photo_url': ''}).status_code == 200
    assert client.delete(f'/api/admin/media/{created["id"]}', headers=csrf).status_code == 204
    assert client.put('/api/admin/profile', headers=csrf, json={'github_url': 'javascript:alert(1)'}).status_code == 422
    assert client.get('/api/profile').json()['photo_url'] == ''


def test_profile_migration_idempotent():
    db = create_engine('sqlite+pysqlite:///:memory:')
    assert migrate(db) == {'site_profiles_created': True}
    assert migrate(db) == {'site_profiles_created': False}
    assert inspect(db).get_table_names() == ['site_profiles']
