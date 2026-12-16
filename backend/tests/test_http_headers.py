"""Regression tests for security headers and cache policy."""


def test_public_api_security_headers(client):
    response = client.get('/api/ping')
    assert response.status_code == 200
    assert response.headers['x-content-type-options'] == 'nosniff'
    assert response.headers['x-frame-options'] == 'DENY'
    assert response.headers['referrer-policy'] == 'strict-origin-when-cross-origin'
    assert 'camera=()' in response.headers['permissions-policy']


def test_private_api_responses_are_not_cacheable(client, admin):
    # Include a 401, and also an authenticated private page.
    response = client.get('/api/admin/projects')
    assert response.headers['cache-control'] == 'no-store'
    authenticated_client, _ = admin
    response = authenticated_client.get('/api/admin/projects')
    assert response.status_code == 200
    assert response.headers['cache-control'] == 'no-store'


def test_auth_responses_are_not_cacheable(client):
    response = client.get('/api/auth/me')
    assert response.status_code == 401
    assert response.headers['cache-control'] == 'no-store'
