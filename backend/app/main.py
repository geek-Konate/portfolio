"""FastAPI application entrypoint. No schema changes or seeds on import."""
import os
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text

from app.database import engine
from app.storage import UPLOAD_ROOT
from app.api.auth import router as auth_router
from app.api.labs import router as lab_router
from app.api.articles import router as article_router
from app.api.media import router as media_router
from app.api.profile import router as profile_router
from app.api.cv import router as cv_router
from app.api.ai import router as ai_router
from app.api.seo import router as seo_router
from app.api.endpoints import router as public_router

app = FastAPI(title="Portfolio API", version="1.1.0")


@app.middleware("http")
async def baseline_security_headers(request, call_next):
    """Protect API responses at HTTP level; HTTPS/CSP are managed by deployment proxy."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    if request.url.path.startswith(("/api/admin", "/api/auth")):
        response.headers["Cache-Control"] = "no-store"
    return response


origins = [s.strip() for s in os.getenv(
    "CORS_ORIGINS",
    "http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:5173",
).split(",") if s.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type", "X-CSRF-Token"],
)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_ROOT)), name="uploads")
app.include_router(auth_router, prefix="/api")
app.include_router(public_router, prefix="/api")
app.include_router(lab_router, prefix="/api")
app.include_router(article_router, prefix="/api")
app.include_router(media_router, prefix="/api")
app.include_router(profile_router, prefix="/api")
app.include_router(cv_router, prefix="/api")
app.include_router(ai_router, prefix="/api")
app.include_router(seo_router)


@app.get("/")
def root():
    return {"message": "Portfolio Backend API", "status": "online"}


@app.get("/api/health")
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "healthy", "database": "connected"}
    except Exception:
        raise HTTPException(status_code=503, detail="Database unavailable") from None


@app.get("/api/ping")
def ping():
    return {"status": "alive", "time": datetime.now(timezone.utc).isoformat()}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
