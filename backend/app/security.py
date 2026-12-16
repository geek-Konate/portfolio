"""Single-admin signed session authentication, independent of the database.

A bootstrap mechanism for a personal portfolio, not a multi-user identity provider.
"""
from __future__ import annotations

import base64
import binascii
import hashlib
import hmac
import json
import os
import secrets
import time
from dataclasses import dataclass

from fastapi import Depends, Header, HTTPException, Request, status

COOKIE_NAME = "portfolio_session"
SESSION_MAX_AGE = 12 * 60 * 60
SCRYPT_N = 2**14
SCRYPT_R = 8
SCRYPT_P = 1


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _unb64(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def hash_admin_password(password: str) -> str:
    if len(password) < 12:
        raise ValueError("Utiliser un mot de passe administrateur de 12 caractères minimum")
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(password.encode(), salt=salt, n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P)
    return f"scrypt${SCRYPT_N}${SCRYPT_R}${SCRYPT_P}${_b64(salt)}${_b64(derived)}"


def verify_admin_password(password: str, encoded: str) -> bool:
    try:
        algorithm, n, r, p, salt, expected = encoded.split("$")
        if algorithm != "scrypt" or (int(n), int(r), int(p)) != (SCRYPT_N, SCRYPT_R, SCRYPT_P):
            return False
        value = hashlib.scrypt(password.encode(), salt=_unb64(salt), n=SCRYPT_N, r=SCRYPT_R, p=SCRYPT_P)
        return hmac.compare_digest(value, _unb64(expected))
    except (TypeError, ValueError, OverflowError):
        return False


def _secret() -> bytes | None:
    value = os.environ.get("SESSION_SECRET", "")
    return value.encode("utf-8") if len(value) >= 32 else None


def admin_is_configured() -> bool:
    return bool(_secret() and os.environ.get("ADMIN_PASSWORD_HASH") and os.environ.get("ADMIN_USERNAME"))


def authenticate_admin(username: str, password: str) -> bool:
    if not admin_is_configured():
        return False
    name_ok = hmac.compare_digest(username.encode(), os.environ["ADMIN_USERNAME"].encode())
    # Do both checks to avoid revealing the username from a faster failure.
    password_ok = verify_admin_password(password, os.environ["ADMIN_PASSWORD_HASH"])
    return name_ok and password_ok


def create_session() -> tuple[str, str]:
    secret = _secret()
    if not secret:
        raise RuntimeError("SESSION_SECRET absent ou trop court")
    csrf = secrets.token_urlsafe(32)
    payload = _b64(json.dumps({"exp": int(time.time()) + SESSION_MAX_AGE, "csrf": csrf}, separators=(",", ":")).encode())
    signature = _b64(hmac.new(secret, payload.encode(), hashlib.sha256).digest())
    return f"{payload}.{signature}", csrf


@dataclass(frozen=True)
class AdminSession:
    csrf: str


def read_session(cookie: str | None) -> AdminSession | None:
    secret = _secret()
    if not cookie or not secret or len(cookie) > 4096:
        return None
    try:
        payload, signature = cookie.split(".", 1)
        expected = _b64(hmac.new(secret, payload.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(expected, signature):
            return None
        data = json.loads(_unb64(payload))
        if not isinstance(data["exp"], int) or not (time.time() < data["exp"] <= time.time() + SESSION_MAX_AGE):
            return None
        if not isinstance(data["csrf"], str) or len(data["csrf"]) < 32:
            return None
        return AdminSession(csrf=data["csrf"])
    except (ValueError, KeyError, TypeError, UnicodeDecodeError, binascii.Error):
        return None


def require_admin(request: Request) -> AdminSession:
    session = read_session(request.cookies.get(COOKIE_NAME))
    if session is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentification requise")
    return session


def require_admin_write(
    session: AdminSession = Depends(require_admin),
    csrf_header: str | None = Header(default=None, alias="X-CSRF-Token"),
) -> AdminSession:
    if not csrf_header or not hmac.compare_digest(csrf_header, session.csrf):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Jeton CSRF invalide")
    return session


def cookie_secure() -> bool:
    return os.environ.get("COOKIE_SECURE", "true").lower() == "true"
