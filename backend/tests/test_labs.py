"""Authentication, publication boundaries and conflict handling for Labs."""

LAB = {
    'slug': 'pipeline-securite',
    'title': 'Pipeline de sécurité',
    'category': 'DevSecOps',
    'description': 'Un laboratoire de validation et de scans automatisés.',
    'details': 'Pipeline local avec tests, dépendances et artefacts.',
    'status': 'in_progress',
    'stack': ['GitHub Actions', 'Trivy'],
    'diagram': ['Commit', 'Tests', 'Scan'],
    'goals': ['Vérifier les dépendances'],
    'featured': False,
    'published': False,
}


def test_public_lists_only_published(client, admin):
    session, headers = admin
    assert client.get('/api/labs').json() == []
    response = session.post('/api/admin/labs', json=LAB, headers=headers)
    assert response.status_code == 201, response.text
    lab_id = response.json()['id']
    assert client.get('/api/labs').json() == []
    assert client.get('/api/labs/pipeline-securite').status_code == 404
    response = session.put(f'/api/admin/labs/{lab_id}', json={'published': True}, headers=headers)
    assert response.status_code == 200
    assert len(client.get('/api/labs').json()) == 1
    assert client.get('/api/labs/pipeline-securite').status_code == 200
    session.put(f'/api/admin/labs/{lab_id}', json={'published': False}, headers=headers)
    assert client.get('/api/labs/pipeline-securite').status_code == 404


def test_admin_requires_auth_and_csrf(client, admin):
    client.cookies.clear()
    assert client.get('/api/admin/labs').status_code == 401
    assert client.post('/api/admin/labs', json=LAB).status_code == 401
    session, headers = admin
    response = session.post('/api/auth/login', json={'username': 'test-admin', 'password': 'correct-horse-battery-staple'})
    assert response.status_code == 200
    headers = {'X-CSRF-Token': response.json()['csrf_token']}
    assert session.post('/api/admin/labs', json=LAB).status_code == 403
    assert session.post('/api/admin/labs', json=LAB, headers={'X-CSRF-Token': 'bad'}).status_code == 403
    assert session.post('/api/admin/labs', json=LAB, headers=headers).status_code == 201


def test_slug_validation_conflict_and_deletion(client, admin):
    session, headers = admin
    invalid = {**LAB, 'slug': 'Invalid Slug'}
    assert session.post('/api/admin/labs', json=invalid, headers=headers).status_code == 422
    new = session.post('/api/admin/labs', json=LAB, headers=headers)
    lab_id = new.json()['id']
    assert session.post('/api/admin/labs', json=LAB, headers=headers).status_code == 409
    second = session.post('/api/admin/labs', json={**LAB, 'slug': 'autre-lab'}, headers=headers)
    assert second.status_code == 201
    assert session.put(f'/api/admin/labs/{second.json()["id"]}', json={'slug': LAB['slug']}, headers=headers).status_code == 409
    assert session.get(f'/api/admin/labs/{lab_id}').status_code == 200
    assert session.delete(f'/api/admin/labs/{lab_id}', headers=headers).status_code == 204
    assert session.get(f'/api/admin/labs/{lab_id}').status_code == 404


def test_no_anonymous_write_even_with_published(client):
    assert client.put('/api/admin/labs/1', json={'published': True}).status_code == 401
    assert client.delete('/api/admin/labs/1').status_code == 401


def test_overview_counts_real_rows(client, admin):
    assert client.get('/api/admin/overview').status_code == 200  # admin fixture authenticates
    session, headers = admin
    assert session.post('/api/admin/labs', json=LAB, headers=headers).status_code == 201
    counts = session.get('/api/admin/overview')
    assert counts.status_code == 200
    assert counts.json()['labs'] == 1
    assert counts.json()['published_labs'] == 0
    assert counts.json()['projects'] == 0
