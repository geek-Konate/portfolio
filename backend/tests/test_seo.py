"""The sitemap is public but must never expose drafts or trust Host headers."""
from xml.etree import ElementTree as ET

from app.database import SessionLocal
from app.models import BlogPost, LabEntry, Project
from app.api.seo import validated_site_url


def test_site_url_validation():
    assert validated_site_url("https://example.com/") == "https://example.com"
    assert validated_site_url("http://localhost:3000") == "http://localhost:3000"
    assert validated_site_url("http://example.com") is None
    assert validated_site_url("https://example.com/?token=x") is None
    assert validated_site_url("https://evil@domain.com") is None
    assert validated_site_url("https://example.com/<tag>") is None


def test_unconfigured_sitemap_is_unavailable_and_robots_block_crawling(client, monkeypatch):
    monkeypatch.delenv("PUBLIC_SITE_URL", raising=False)
    assert client.get("/sitemap.xml").status_code == 503
    response = client.get("/robots.txt")
    assert response.status_code == 200
    assert "Disallow: /" in response.text
    assert "Sitemap:" not in response.text


def test_only_published_content_in_sitemap(client, monkeypatch):
    monkeypatch.setenv("PUBLIC_SITE_URL", "https://portfolio.example")
    with SessionLocal() as db:
        db.add_all([
            Project(title="Public project", published=True),
            Project(title="Private project", published=False),
            LabEntry(slug="documented-lab", title="Public lab", category="Infra", description="Lab", details="", published=True),
            LabEntry(slug="draft-lab", title="Draft lab", category="Infra", description="Lab", details="", published=False),
            BlogPost(title="Published", content="article", slug="published-article", published=True),
            BlogPost(title="Private", content="article", slug="secret-draft", published=False),
        ])
        db.commit()
    response = client.get("/sitemap.xml", headers={"host": "malicious.example"})
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/xml")
    root = ET.fromstring(response.content)
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    urls = [node.text for node in root.findall("s:url/s:loc", ns)]
    assert "https://portfolio.example/" in urls
    assert "https://portfolio.example/projects/1" in urls
    assert "https://portfolio.example/projects/2" not in urls
    assert "https://portfolio.example/lab/documented-lab" in urls
    assert "https://portfolio.example/lab/draft-lab" not in urls
    assert "https://portfolio.example/articles/published-article" in urls
    assert "https://portfolio.example/articles/secret-draft" not in urls
    assert all("malicious.example" not in url for url in urls)
    robots = client.get("/robots.txt").text
    assert "Disallow: /admin" in robots
    assert "Sitemap: https://portfolio.example/sitemap.xml" in robots


def test_slug_is_url_encoded_in_sitemap(client, monkeypatch):
    monkeypatch.setenv("PUBLIC_SITE_URL", "https://portfolio.example")
    with SessionLocal() as db:
        db.add(BlogPost(title="Escaping", content="example", slug="r&d-étude", published=True))
        db.commit()
    response = client.get("/sitemap.xml")
    assert response.status_code == 200
    assert "https://portfolio.example/articles/r%26d-%C3%A9tude" in response.text
    assert "<urlset" not in response.text or "xml" in response.text
