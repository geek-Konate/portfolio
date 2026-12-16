from io import BytesIO
from pathlib import Path
from types import SimpleNamespace
import sys

from app.security import hash_admin_password, verify_admin_password
from app.storage import SCREENSHOTS_DIR, delete_file_by_url

PROJECT = {"title": "Projet de test", "description": "Une étude technique de test", "technologies": ["Python"], "screenshots": []}
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 80


def test_password_hash_salt_and_validation():
    a = hash_admin_password("un-mot-de-passe-solide")
    b = hash_admin_password("un-mot-de-passe-solide")
    assert a != b
    assert verify_admin_password("un-mot-de-passe-solide", a)
    assert not verify_admin_password("errone", a)


def test_writes_need_login(client):
    for method, path, args in [
        ("post", "/api/projects", {"json": PROJECT}),
        ("put", "/api/projects/1", {"json": PROJECT}),
        ("delete", "/api/projects/1", {}),
        ("post", "/api/upload/screenshots", {"files": {"files": ("a.png", PNG, "image/png")}}),
        ("patch", "/api/projects/1/screenshots", {"files": {"new_files": ("a.png", PNG, "image/png")}}),
    ]:
        response = getattr(client, method)(path, **args)
        assert response.status_code == 401, (path, response.text)
    assert client.get("/api/projects").status_code == 200
    assert client.get("/api/skills").status_code == 200


def test_login_bad_password_and_cookie_flags(client):
    fail = client.post("/api/auth/login", json={"username": "test-admin", "password": "wrong"})
    assert fail.status_code == 401
    success = client.post("/api/auth/login", json={"username": "test-admin", "password": "correct-horse-battery-staple"})
    assert success.status_code == 200
    cookie = success.headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "samesite=strict" in cookie
    assert "path=/api" in cookie


def test_session_and_csrf(admin):
    client, headers = admin
    assert client.get("/api/auth/me").json()["authenticated"]
    assert client.post("/api/projects", json=PROJECT).status_code == 403
    create = client.post("/api/projects", json=PROJECT, headers=headers)
    assert create.status_code == 201, create.text
    project_id = create.json()["id"]
    # PR05: new projects start as drafts and are private until publication.
    assert client.get(f"/api/projects/{project_id}").status_code == 404
    assert client.get(f"/api/admin/projects/{project_id}").status_code == 200
    changed = client.put(f"/api/projects/{project_id}", json={"featured": True, "published": True}, headers=headers)
    assert changed.status_code == 200 and changed.json()["featured"]
    assert client.get(f"/api/projects/{project_id}").status_code == 200
    assert client.delete(f"/api/projects/{project_id}", headers=headers).status_code == 200
    assert client.get(f"/api/projects/{project_id}").status_code == 404
    assert client.post("/api/auth/logout", headers=headers).status_code == 200
    assert client.post("/api/projects", json=PROJECT, headers=headers).status_code == 401


def test_tampered_cookie_rejected(admin):
    client, headers = admin
    original = client.cookies.get("portfolio_session")
    client.cookies.set("portfolio_session", original + "x", path="/api")
    response = client.post("/api/projects", json=PROJECT, headers=headers)
    assert response.status_code == 401


def test_upload_type_and_rollback(admin):
    client, headers = admin
    invalid = client.post("/api/upload/screenshots", headers=headers,
                          files={"files": ("evil.png", b"<script>alert(1)</script>", "image/png")})
    assert invalid.status_code == 400
    huge = client.post("/api/upload/screenshots", headers=headers,
                       files={"files": ("huge.png", PNG + b"\x00" * (5 * 1024 * 1024), "image/png")})
    assert huge.status_code == 413
    result = client.post("/api/upload/screenshots", headers=headers,
                         files={"files": ("safe.png", PNG, "image/png")})
    assert result.status_code == 200, result.text
    relative = result.json()["urls"][0]
    assert relative.startswith("/uploads/screenshots/")
    assert client.get(relative).status_code == 200
    assert delete_file_by_url("/uploads/../../etc/passwd") is False
    assert delete_file_by_url("/uploads/screenshots/../../etc/passwd") is False
    assert delete_file_by_url(relative) is True


def test_public_test_email_endpoint_removed(client):
    assert client.get("/api/test-email").status_code == 404


def test_contact_email_html_is_escaped(client, monkeypatch):
    sent = []
    fake_resend = SimpleNamespace(api_key=None, Emails=SimpleNamespace(send=lambda email: sent.append(email) or {"id": "test"}))
    monkeypatch.setitem(sys.modules, "resend", fake_resend)
    monkeypatch.setenv("RESEND_API_KEY", "fake-key")
    monkeypatch.setenv("RESEND_FROM_EMAIL", "site@example.com")
    monkeypatch.setenv("EMAIL_TO", "owner@example.com")
    result = client.post("/api/contact", json={
        "first_name": "Test", "last_name": "Visitor", "email": "test@example.com",
        "phone": "", "topic": "<img src=x onerror=alert(1)>",
        "message": "<script>alert('x')</script> Merci pour votre temps.", "agree_terms": True,
    })
    assert result.status_code == 200, result.text
    assert "&lt;script&gt;" in sent[0]["html"]
    assert "<script>" not in sent[0]["html"]


def test_health_and_bounded_pagination(client):
    assert client.get("/api/health").json()["status"] == "healthy"
    assert client.get("/api/projects?limit=10000").status_code == 422
