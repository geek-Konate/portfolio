"""SQLite-backed tests; no PostgreSQL or Resend credentials needed."""
import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

_test_dir = tempfile.TemporaryDirectory(prefix="portfolio-tests-")
os.environ["DATABASE_URL"] = f"sqlite+pysqlite:///{Path(_test_dir.name) / 'test.sqlite'}"
os.environ["UPLOAD_DIR"] = str(Path(_test_dir.name) / "uploads")
os.environ["COOKIE_SECURE"] = "false"
os.environ["SESSION_SECRET"] = "this-is-a-test-secret-with-more-than-32-characters"
os.environ["ADMIN_USERNAME"] = "test-admin"

from app.database import Base, engine  # noqa: E402
from app import models  # noqa: E402,F401
from app.main import app  # noqa: E402
from app.security import hash_admin_password  # noqa: E402
from app.api.auth import _attempts  # noqa: E402


@pytest.fixture(autouse=True)
def setup_data(monkeypatch):
    monkeypatch.setenv("ADMIN_PASSWORD_HASH", hash_admin_password("correct-horse-battery-staple"))
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    _attempts.clear()
    yield


@pytest.fixture
def client():
    with TestClient(app) as value:
        yield value


@pytest.fixture
def admin(client):
    response = client.post("/api/auth/login", json={
        "username": "test-admin", "password": "correct-horse-battery-staple"
    })
    assert response.status_code == 200, response.text
    return client, {"X-CSRF-Token": response.json()["csrf_token"]}
