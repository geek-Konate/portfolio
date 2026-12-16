"""Authentication endpoints for the single-administrator bootstrap."""
from collections import defaultdict, deque
from time import monotonic
from threading import Lock

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field

from ..security import (
    COOKIE_NAME,
    SESSION_MAX_AGE,
    AdminSession,
    admin_is_configured,
    authenticate_admin,
    cookie_secure,
    create_session,
    require_admin,
    require_admin_write,
)

router = APIRouter(prefix="/auth", tags=["auth"])
_attempts = defaultdict(deque)
_lock = Lock()
MAX_ATTEMPTS = 6
WINDOW_SECONDS = 15 * 60


class LoginCredentials(BaseModel):
    username: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=1, max_length=2048)


def _check_rate_limit(client_id: str) -> None:
    with _lock:
        now = monotonic()
        entries = _attempts[client_id]
        while entries and now - entries[0] > WINDOW_SECONDS:
            entries.popleft()
        if len(entries) >= MAX_ATTEMPTS:
            raise HTTPException(status_code=429, detail="Trop de tentatives. Réessayez ultérieurement.")



def _record_failure(client_id: str) -> None:
    with _lock:
        _attempts[client_id].append(monotonic())


@router.post("/login")
def login(data: LoginCredentials, request: Request, response: Response):
    if not admin_is_configured():
        raise HTTPException(status_code=503, detail="Administration non configurée")
    client_id = request.client.host if request.client else "unknown"
    _check_rate_limit(client_id)
    if not authenticate_admin(data.username, data.password):
        _record_failure(client_id)
        raise HTTPException(status_code=401, detail="Identifiants invalides")
    cookie, csrf = create_session()
    response.set_cookie(
        key=COOKIE_NAME,
        value=cookie,
        max_age=SESSION_MAX_AGE,
        secure=cookie_secure(),
        httponly=True,
        samesite="strict",
        path="/api",
    )
    response.headers["Cache-Control"] = "no-store"
    return {"authenticated": True, "csrf_token": csrf}


@router.get("/me")
def me(response: Response, session: AdminSession = Depends(require_admin)):
    response.headers["Cache-Control"] = "no-store"
    return {"authenticated": True, "csrf_token": session.csrf}


@router.post("/logout")
def logout(response: Response, _: AdminSession = Depends(require_admin_write)):
    response.delete_cookie(key=COOKIE_NAME, path="/api", secure=cookie_secure(), samesite="strict", httponly=True)
    response.headers["Cache-Control"] = "no-store"
    return {"authenticated": False}
