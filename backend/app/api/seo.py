"""Dynamic search discovery: only published content may appear in the sitemap.

PUBLIC_SITE_URL is intentionally explicit: never derive canonical URLs from the
untrusted HTTP Host header or publish the developer's localhost in a sitemap.
"""
import json
import os
import re
from datetime import datetime, timezone
from urllib.parse import quote, urlsplit
from xml.etree import ElementTree as ET

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import BlogPost, LabEntry, Project

router = APIRouter(tags=["seo"])
SITEMAP_NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
ET.register_namespace("", SITEMAP_NS)
PUBLIC_PATHS = ("/", "/projects", "/lab", "/articles", "/about", "/contact")
# A single sitemap cannot exceed 50,000 URLs according to the protocol.
MAX_URLS = 50000
MAX_PRERENDER_PATHS = 10000


def validated_site_url(value: str | None) -> str | None:
    """Accept absolute HTTPS origins, or HTTP for local development only."""
    if not value or any(ch.isspace() for ch in value):
        return None
    try:
        parsed = urlsplit(value)
        if parsed.scheme not in {"http", "https"} or not parsed.hostname:
            return None
        if parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path not in {"", "/"}:
            return None
        if parsed.scheme == "http" and parsed.hostname not in {"localhost", "127.0.0.1"}:
            return None
        # Do not embed quotes, XML markup or arbitrary userinfo in canonical URLs.
        if not re.fullmatch(r"[a-zA-Z0-9.\-:\[\]]+", parsed.netloc):
            return None
        return f"{parsed.scheme}://{parsed.netloc}".rstrip("/")
    except ValueError:
        return None


def xml_lastmod(value: datetime | None) -> str | None:
    if not isinstance(value, datetime):
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).date().isoformat()


def sitemap_xml(site_url: str, db: Session) -> bytes:
    root = ET.Element(f"{{{SITEMAP_NS}}}urlset")

    def add(path: str, lastmod: datetime | None = None):
        if len(root) >= MAX_URLS:
            return False
        node = ET.SubElement(root, f"{{{SITEMAP_NS}}}url")
        ET.SubElement(node, f"{{{SITEMAP_NS}}}loc").text = f"{site_url}{path}"
        stamp = xml_lastmod(lastmod)
        if stamp:
            ET.SubElement(node, f"{{{SITEMAP_NS}}}lastmod").text = stamp
        return True

    for path in PUBLIC_PATHS:
        add(path)

    for project in db.query(Project).filter(Project.published.is_(True)).order_by(Project.id.asc()).yield_per(200):
        if not add(f"/projects/{project.id}", project.updated_at or project.created_at):
            break

    # Public API uses slugs for labs/articles; URL-encode instead of trusting slugs.
    for model, prefix in ((LabEntry, "/lab/"), (BlogPost, "/articles/")):
        query = (db.query(model).filter(model.published.is_(True), model.slug.isnot(None), model.slug != "")
                 .order_by(model.id.asc()).yield_per(200))
        for item in query:
            slug = item.slug
            if not isinstance(slug, str) or not slug.strip():
                continue
            modified = getattr(item, "updated_at", None) or getattr(item, "created_at", None)
            if not add(f"{prefix}{quote(slug, safe='')}", modified):
                break
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)


@router.get("/sitemap.xml", include_in_schema=False)
def get_sitemap(db: Session = Depends(get_db)):
    site_url = validated_site_url(os.getenv("PUBLIC_SITE_URL"))
    if site_url is None:
        raise HTTPException(status_code=503, detail="PUBLIC_SITE_URL n'est pas configurée avec une URL autorisée")
    return Response(sitemap_xml(site_url, db), media_type="application/xml",
                    headers={"Cache-Control": "public, max-age=300"})


@router.get("/robots.txt", include_in_schema=False)
def get_robots():
    site_url = validated_site_url(os.getenv("PUBLIC_SITE_URL"))
    body = "User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /contact/success\n"
    if site_url:
        body += f"Sitemap: {site_url}/sitemap.xml\n"
    else:
        # Local development / incomplete deployment must not be indexed.
        body = "User-agent: *\nDisallow: /\n"
    return Response(body, media_type="text/plain", headers={"Cache-Control": "public, max-age=300"})


def public_prerender_paths(db: Session) -> list[str]:
    """Public render manifest: published documents only; works without a production URL."""
    paths: list[str] = []
    for (project_id,) in (db.query(Project.id).filter(Project.published.is_(True))
            .order_by(Project.id.asc()).yield_per(200)):
        paths.append(f"/projects/{project_id}")
        if len(paths) >= MAX_PRERENDER_PATHS:
            return paths
    for model, prefix in ((LabEntry, "/lab/"), (BlogPost, "/articles/")):
        q = (db.query(model.slug).filter(model.published.is_(True), model.slug.isnot(None), model.slug != "")
             .order_by(model.id.asc()).yield_per(200))
        for (slug,) in q:
            if not slug or not slug.strip():
                continue
            paths.append(prefix + quote(slug, safe=""))
            if len(paths) >= MAX_PRERENDER_PATHS:
                return paths
    return paths


@router.get("/api/public/prerender-paths", include_in_schema=False)
def get_prerender_paths(db: Session = Depends(get_db)):
    """Enumerate public URLs for a controlled offline/static build. No drafts/admin data."""
    paths = public_prerender_paths(db)
    # An incomplete manifest would silently omit published pages from the prerender.
    if len(paths) >= MAX_PRERENDER_PATHS:
        raise HTTPException(status_code=503, detail="Trop de pages pour le prérendu actuel")
    return Response(
        content=json.dumps({"paths": paths}),
        media_type="application/json",
        headers={"Cache-Control": "public, max-age=60"},
    )
