# schemas.py
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from typing import Optional, List
from datetime import datetime

class ProjectBase(BaseModel):
    title: str
    description: str
    technologies: List[str] = Field(default_factory=list)
    screenshots: List[str] = Field(default_factory=list)
    github_url: Optional[str] = None
    live_url: Optional[str] = None
    image_url: Optional[str] = None
    featured: bool = False
    published: bool = False
    challenge: Optional[str] = Field(default=None, max_length=12000)
    approach: Optional[str] = Field(default=None, max_length=12000)
    architecture: Optional[str] = Field(default=None, max_length=12000)
    outcomes: Optional[str] = Field(default=None, max_length=12000)

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    technologies: Optional[List[str]] = None
    screenshots: Optional[List[str]] = None
    github_url: Optional[str] = None
    live_url: Optional[str] = None
    image_url: Optional[str] = None
    featured: Optional[bool] = None
    published: Optional[bool] = None
    challenge: Optional[str] = Field(default=None, max_length=12000)
    approach: Optional[str] = Field(default=None, max_length=12000)
    architecture: Optional[str] = Field(default=None, max_length=12000)
    outcomes: Optional[str] = Field(default=None, max_length=12000)

class Project(ProjectBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class ContactForm(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=40)
    topic: str = Field(min_length=1, max_length=150)
    message: str = Field(min_length=10, max_length=5000)
    agree_terms: bool

# PR04: Engineering Lab. 'published' is deliberately separate from work status.
from typing import Literal

LabStatus = Literal['draft', 'in_progress', 'documented']

class LabBase(BaseModel):
    slug: str = Field(min_length=3, max_length=140, pattern=r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
    title: str = Field(min_length=3, max_length=200)
    category: str = Field(min_length=2, max_length=80)
    description: str = Field(min_length=10, max_length=2500)
    details: str = Field(default='', max_length=20000)
    status: LabStatus = 'draft'
    stack: List[str] = Field(default_factory=list, max_length=30)
    diagram: List[str] = Field(default_factory=list, max_length=20)
    goals: List[str] = Field(default_factory=list, max_length=20)
    featured: bool = False
    published: bool = False

class LabCreate(LabBase):
    pass

class LabUpdate(BaseModel):
    slug: Optional[str] = Field(default=None, min_length=3, max_length=140, pattern=r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    category: Optional[str] = Field(default=None, min_length=2, max_length=80)
    description: Optional[str] = Field(default=None, min_length=10, max_length=2500)
    details: Optional[str] = Field(default=None, max_length=20000)
    status: Optional[LabStatus] = None
    stack: Optional[List[str]] = Field(default=None, max_length=30)
    diagram: Optional[List[str]] = Field(default=None, max_length=20)
    goals: Optional[List[str]] = Field(default=None, max_length=20)
    featured: Optional[bool] = None
    published: Optional[bool] = None

class LabRead(LabBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)

# PR05 — Blog: existing blog_posts table reused, without destructive migration.
class ArticleBase(BaseModel):
    slug: str = Field(min_length=3, max_length=200, pattern=r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
    title: str = Field(min_length=3, max_length=200)
    content: str = Field(min_length=10, max_length=100000)
    published: bool = False

class ArticleCreate(ArticleBase):
    pass

class ArticleUpdate(BaseModel):
    slug: Optional[str] = Field(default=None, min_length=3, max_length=200, pattern=r'^[a-z0-9]+(?:-[a-z0-9]+)*$')
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    content: Optional[str] = Field(default=None, min_length=10, max_length=100000)
    published: Optional[bool] = None

class ArticleRead(BaseModel):
    # Permissive read: legacy blog records can contain an empty/non-normalized slug.
    id: int
    title: str
    slug: Optional[str] = None
    content: str
    published: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class ArticleSummary(BaseModel):
    id: int
    slug: str
    title: str
    excerpt: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


# PR06 — Media library. Media references use generated relative URLs only.
class MediaRead(BaseModel):
    id: int
    filename: str
    original_name: str
    mime_type: str
    size_bytes: int
    width: int
    height: int
    alt_text: str
    url: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class MediaUpdate(BaseModel):
    alt_text: str = Field(min_length=0, max_length=240)


# PR10 — Owner identity and optional public portrait.
from pydantic import field_validator
from urllib.parse import urlsplit

class ProfileUpdate(BaseModel):
    display_name: str = Field(default='', max_length=120)
    headline: str = Field(default='', max_length=180)
    bio: str = Field(default='', max_length=3000)
    photo_url: str = Field(default='', max_length=255)
    github_url: str = Field(default='', max_length=300)
    linkedin_url: str = Field(default='', max_length=300)
    location: str = Field(default='', max_length=140)
    nationality: str = Field(default='', max_length=100)
    role_label: str = Field(default='', max_length=160)
    phone: str = Field(default='', max_length=60)
    email: str = Field(default='', max_length=180)
    degree: str = Field(default='', max_length=180)
    certifications: str = Field(default='', max_length=260)
    availability: str = Field(default='', max_length=140)

    @field_validator(
        'display_name', 'headline', 'bio', 'photo_url', 'github_url', 'linkedin_url',
        'location', 'nationality', 'role_label', 'phone', 'email', 'degree',
        'certifications', 'availability',
    )
    @classmethod
    def normalize(cls, value: str) -> str:
        return value.strip()

    @field_validator('github_url', 'linkedin_url')
    @classmethod
    def require_https(cls, value: str) -> str:
        if value:
            url = urlsplit(value)
            if (url.scheme != 'https' or not url.hostname or url.username or url.password
                    or any(ch.isspace() for ch in value) or any(ord(ch) < 32 for ch in value)):
                raise ValueError('Lien HTTPS valide requis')
        return value

class ProfileRead(ProfileUpdate):
    model_config = ConfigDict(from_attributes=True)


# CV Builder schemas
class CvSkillGroup(BaseModel):
    id: str = Field(default='', max_length=64)
    category: str = Field(min_length=1, max_length=120)
    items: list[str] = Field(default_factory=list)


class CvExperience(BaseModel):
    id: str = Field(default='', max_length=64)
    title: str = Field(min_length=1, max_length=160)
    organization: str = Field(default='', max_length=160)
    period: str = Field(default='', max_length=100)
    location: str = Field(default='', max_length=120)
    description: str = Field(default='', max_length=2500)
    highlights: list[str] = Field(default_factory=list)


class CvProject(BaseModel):
    id: str = Field(default='', max_length=64)
    title: str = Field(min_length=1, max_length=160)
    stack: str = Field(default='', max_length=240)
    period: str = Field(default='', max_length=100)
    url: str = Field(default='', max_length=300)
    description: str = Field(default='', max_length=2500)


class CvEducation(BaseModel):
    id: str = Field(default='', max_length=64)
    degree: str = Field(min_length=1, max_length=180)
    school: str = Field(default='', max_length=180)
    period: str = Field(default='', max_length=100)
    location: str = Field(default='', max_length=120)
    details: str = Field(default='', max_length=2000)


class CvCertification(BaseModel):
    id: str = Field(default='', max_length=64)
    name: str = Field(min_length=1, max_length=180)
    issuer: str = Field(default='', max_length=160)
    year: str = Field(default='', max_length=40)


class CvLanguage(BaseModel):
    id: str = Field(default='', max_length=64)
    name: str = Field(min_length=1, max_length=80)
    level: str = Field(default='', max_length=80)


class CvCustomItem(BaseModel):
    id: str = Field(default='', max_length=64)
    title: str = Field(min_length=1, max_length=180)
    subtitle: str = Field(default='', max_length=180)
    period: str = Field(default='', max_length=100)
    description: str = Field(default='', max_length=2000)


class CvCustomSection(BaseModel):
    id: str = Field(default='', max_length=64)
    title: str = Field(min_length=1, max_length=140)
    items: list[CvCustomItem] = Field(default_factory=list)


class CvUpdate(BaseModel):
    full_name: str = Field(default='', max_length=140)
    headline: str = Field(default='', max_length=200)
    location: str = Field(default='', max_length=140)
    email: str = Field(default='', max_length=180)
    phone: str = Field(default='', max_length=60)
    website: str = Field(default='', max_length=300)
    github_url: str = Field(default='', max_length=300)
    linkedin_url: str = Field(default='', max_length=300)
    summary: str = Field(default='', max_length=4000)
    skills: list[CvSkillGroup] = Field(default_factory=list)
    experiences: list[CvExperience] = Field(default_factory=list)
    projects: list[CvProject] = Field(default_factory=list)
    education: list[CvEducation] = Field(default_factory=list)
    certifications: list[CvCertification] = Field(default_factory=list)
    languages: list[CvLanguage] = Field(default_factory=list)
    custom_sections: list[CvCustomSection] = Field(default_factory=list)
    en_data: dict = Field(default_factory=dict)


class CvRead(CvUpdate):
    model_config = ConfigDict(from_attributes=True)
