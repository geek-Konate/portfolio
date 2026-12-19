from sqlalchemy import Column, Integer, String, Text, DateTime, JSON, Boolean
from sqlalchemy.sql import func
from .database import Base


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(Text)
    technologies = Column(JSON, default=list)
    github_url = Column(String)
    live_url = Column(String)
    screenshots = Column(JSON, default=list)
    image_url = Column(String)          # ← AJOUT ICI
    featured = Column(Boolean, default=False)
    # New projects default to draft; migration marks existing historical rows published.
    published = Column(Boolean, nullable=False, default=False)
    challenge = Column(Text)
    approach = Column(Text)
    architecture = Column(Text)
    outcomes = Column(Text)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())



class BlogPost(Base):
    __tablename__ = "blog_posts"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    slug = Column(String(200), unique=True, index=True)
    published = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    category = Column(String(50))  # frontend, backend, database, tools, design
    level = Column(Integer, default=3)  # 1-5
    icon_url = Column(String(300))
    description = Column(Text)
    display_order = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class LabEntry(Base):
    """Engineering Lab articles, published explicitly after editorial review."""
    __tablename__ = "lab_entries"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(140), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    category = Column(String(80), nullable=False)
    description = Column(Text, nullable=False)
    details = Column(Text, nullable=False, default="")
    status = Column(String(24), nullable=False, default="draft")
    stack = Column(JSON, nullable=False, default=list)
    diagram = Column(JSON, nullable=False, default=list)
    goals = Column(JSON, nullable=False, default=list)
    featured = Column(Boolean, nullable=False, default=False)
    published = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class MediaAsset(Base):
    """Images managed in the reusable admin media library (PR06)."""
    __tablename__ = "media_assets"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(50), unique=True, nullable=False)
    original_name = Column(String(255), nullable=False)
    mime_type = Column(String(40), nullable=False)
    size_bytes = Column(Integer, nullable=False)
    sha256 = Column(String(64), nullable=False)
    width = Column(Integer, nullable=False)
    height = Column(Integer, nullable=False)
    alt_text = Column(String(240), nullable=False, default="")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    @property
    def url(self):
        return f"/uploads/media/{self.filename}"


class SiteProfile(Base):
    """Singleton public portfolio identity, editable by the authenticated owner."""
    __tablename__ = 'site_profiles'

    id = Column(Integer, primary_key=True)
    display_name = Column(String(120), nullable=False, default='')
    headline = Column(String(180), nullable=False, default='')
    bio = Column(Text, nullable=False, default='')
    photo_url = Column(String(255), nullable=False, default='')
    github_url = Column(String(300), nullable=False, default='')
    linkedin_url = Column(String(300), nullable=False, default='')
    location = Column(String(140), nullable=False, default='')
    nationality = Column(String(100), nullable=False, default='')
    role_label = Column(String(160), nullable=False, default='')
    phone = Column(String(60), nullable=False, default='')
    email = Column(String(180), nullable=False, default='')
    degree = Column(String(180), nullable=False, default='')
    certifications = Column(String(260), nullable=False, default='')
    availability = Column(String(140), nullable=False, default='')
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), server_default=func.now())


class CvDocument(Base):
    """Singleton dynamic CV builder document, editable from admin."""
    __tablename__ = 'cv_documents'

    id = Column(Integer, primary_key=True)
    full_name = Column(String(140), nullable=False, default='')
    headline = Column(String(200), nullable=False, default='')
    location = Column(String(140), nullable=False, default='')
    email = Column(String(180), nullable=False, default='')
    phone = Column(String(60), nullable=False, default='')
    website = Column(String(300), nullable=False, default='')
    github_url = Column(String(300), nullable=False, default='')
    linkedin_url = Column(String(300), nullable=False, default='')
    summary = Column(Text, nullable=False, default='')
    skills = Column(JSON, nullable=False, default=list)
    experiences = Column(JSON, nullable=False, default=list)
    projects = Column(JSON, nullable=False, default=list)
    education = Column(JSON, nullable=False, default=list)
    certifications = Column(JSON, nullable=False, default=list)
    languages = Column(JSON, nullable=False, default=list)
    custom_sections = Column(JSON, nullable=False, default=list)
    en_data = Column(JSON, nullable=False, default=dict)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), server_default=func.now())
