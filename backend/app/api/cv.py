"""Public CV reader and admin CV builder endpoint (FR & EN support)."""
from fastapi import APIRouter, Depends
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from app.database import Base, engine, get_db
from app.models import CvDocument
from app.schemas import CvRead, CvUpdate
from app.security import require_admin_write

router = APIRouter(tags=['cv'])


def _ensure_cv_table():
    inspector = inspect(engine)
    if not inspector.has_table('cv_documents'):
        Base.metadata.create_all(bind=engine, tables=[CvDocument.__table__])
    else:
        cols = {c['name'] for c in inspector.get_columns('cv_documents')}
        if 'en_data' not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE cv_documents ADD COLUMN en_data JSON NOT NULL DEFAULT '{}'"))


def default_en_data() -> dict:
    return {
        'headline': 'Full-Stack Developer | DevOps Engineer | DevSecOps',
        'location': 'Mali',
        'summary': (
            'Full-Stack Developer and DevOps Engineer (B.Sc. Software Engineering, Year 3) '
            'specializing in building robust web applications with Python/FastAPI and React, '
            'automating CI/CD pipelines, and orchestrating containerized workloads on Docker and Kubernetes (K3s).'
        ),
        'skills': [
            {
                'id': 'skill-en-lang',
                'category': 'Programming Languages',
                'items': ['Python', 'JavaScript (ES6+)', 'SQL', 'HTML5', 'CSS3'],
            },
            {
                'id': 'skill-en-front',
                'category': 'Frontend Technologies',
                'items': ['React.js', 'Tailwind CSS', 'Vite', 'Responsive Web Design'],
            },
            {
                'id': 'skill-en-back',
                'category': 'Backend & Databases',
                'items': ['FastAPI', 'RESTful APIs', 'PostgreSQL', 'SQLAlchemy'],
            },
            {
                'id': 'skill-en-ops',
                'category': 'DevOps, Infrastructure & Security',
                'items': ['Docker', 'Kubernetes (K3s)', 'Ansible', 'Vagrant', 'GitHub Actions', 'Trivy', 'RSA-PSS', 'SHA-256'],
            },
        ],
        'experiences': [
            {
                'id': 'exp-en-lab',
                'title': 'Kubernetes K3s Lab Operator & Architect',
                'organization': 'Personal DevSecOps Lab',
                'period': 'Ongoing',
                'location': 'Mali',
                'description': 'Automated provisioning of a multi-node K3s cluster using VirtualBox/Vagrant and Ansible with CI/CD pipelines and Trivy vulnerability scanning.',
                'highlights': [
                    'Automated node provisioning, network isolation, and persistent volume management.',
                    'Integrated automated Docker image vulnerability scanning prior to deployment.',
                ],
            },
        ],
        'projects': [
            {
                'id': 'proj-en-authentia',
                'title': 'Authentia — Cryptographic Signature & Document Integrity',
                'stack': 'FastAPI, RSA-PSS, SHA-256, React, PostgreSQL',
                'period': '2026',
                'url': 'https://github.com/geek-Konate',
                'description': 'Server-side SHA-256 hashing, asymmetric RSA-PSS digital signatures, and public instant verification portal.',
            },
            {
                'id': 'proj-en-cosimple',
                'title': 'CoSimple ERP — Multi-Tenant SaaS Platform',
                'stack': 'Python, FastAPI, React, PostgreSQL, Docker',
                'period': '2026',
                'url': 'https://github.com/geek-Konate',
                'description': 'Commercial, inventory, and accounting management SaaS with database-driven dynamic RBAC.',
            },
            {
                'id': 'proj-en-foulam',
                'title': 'FouLam Gestion — Containerized School Management',
                'stack': 'FastAPI, React, Docker, Kubernetes K3s',
                'period': '2026',
                'url': 'https://github.com/mamadoukonatedev-ops',
                'description': 'Multi-stage Docker packaging and reproducible deployment on a Kubernetes K3s cluster.',
            },
        ],
        'education': [
            {
                'id': 'edu-en-l3',
                'degree': 'Bachelor of Science (B.Sc.) in Software Engineering (Year 3)',
                'school': 'University / Institute',
                'period': 'Ongoing',
                'location': 'Mali',
                'details': 'Software architecture, relational databases, systems security, and software engineering.',
            },
        ],
        'certifications': [],
        'languages': [
            {'id': 'lang-en-fr', 'name': 'French', 'level': 'Native / Full Professional Proficiency'},
            {'id': 'lang-en-en', 'name': 'English', 'level': 'Professional Working Proficiency'},
        ],
        'custom_sections': [],
    }


def default_cv_payload() -> CvUpdate:
    return CvUpdate(
        full_name='Mamadou Konaté',
        headline='Développeur Full-Stack | Ingénieur DevOps | DevSecOps',
        location='Mali',
        email='',
        phone='',
        website='',
        github_url='https://github.com/geek-Konate',
        linkedin_url='',
        summary=(
            'Développeur Full-Stack et Ingénieur DevOps (Licence 3 Génie Logiciel), '
            'spécialisé dans la conception d’applications web Python/FastAPI et React, '
            'l’automatisation CI/CD et l’orchestration de conteneurs sous Docker et Kubernetes (K3s).'
        ),
        skills=[
            {
                'id': 'skill-lang',
                'category': 'Langages de programmation',
                'items': ['Python', 'JavaScript (ES6+)', 'SQL', 'HTML5', 'CSS3'],
            },
            {
                'id': 'skill-front',
                'category': 'Frontend',
                'items': ['React.js', 'Tailwind CSS', 'Vite', 'Responsive Web Design'],
            },
            {
                'id': 'skill-back',
                'category': 'Backend & Bases de données',
                'items': ['FastAPI', 'APIs REST', 'PostgreSQL', 'SQLAlchemy'],
            },
            {
                'id': 'skill-ops',
                'category': 'DevOps, Infrastructure & Sécurité',
                'items': ['Docker', 'Kubernetes (K3s)', 'Ansible', 'Vagrant', 'GitHub Actions', 'Trivy', 'RSA-PSS', 'SHA-256'],
            },
        ],
        experiences=[
            {
                'id': 'exp-lab',
                'title': 'Opérateur & Architecte Lab Kubernetes K3s',
                'organization': 'Laboratoire personnel DevSecOps',
                'period': 'En cours',
                'location': 'Mali',
                'description': 'Provisionnement automatisé d’un cluster K3s multi-nœuds sous VirtualBox/Vagrant et Ansible avec pipelines CI/CD et scan Trivy.',
                'highlights': [
                    'Automatisation des nœuds, isolation réseau et gestion du stockage persistant.',
                    'Contrôles automatisés de vulnérabilités des images Docker avant déploiement.',
                ],
            },
        ],
        projects=[
            {
                'id': 'proj-authentia',
                'title': 'Authentia — Signature cryptographique & intégrité documentaire',
                'stack': 'FastAPI, RSA-PSS, SHA-256, React, PostgreSQL',
                'period': '2026',
                'url': 'https://github.com/geek-Konate',
                'description': 'Calcul d’empreinte SHA-256 côté serveur, signature asymétrique RSA-PSS et portail public de vérification instantanée.',
            },
            {
                'id': 'proj-cosimple',
                'title': 'CoSimple ERP — Progiciel SaaS multi-tenant',
                'stack': 'Python, FastAPI, React, PostgreSQL, Docker',
                'period': '2026',
                'url': 'https://github.com/geek-Konate',
                'description': 'Gestion commerciale, stocks et comptabilité avec moteur RBAC dynamique piloté en base de données.',
            },
            {
                'id': 'proj-foulam',
                'title': 'FouLam Gestion — Gestion scolaire conteneurisée',
                'stack': 'FastAPI, React, Docker, Kubernetes K3s',
                'period': '2026',
                'url': 'https://github.com/mamadoukonatedev-ops',
                'description': 'Packaging Docker multi-stage et déploiement reproductible sur cluster Kubernetes K3s.',
            },
        ],
        education=[
            {
                'id': 'edu-l3',
                'degree': 'Licence 3 Génie Logiciel',
                'school': 'Université / Institut',
                'period': 'En cours',
                'location': 'Mali',
                'details': 'Architecture logicielle, bases de données relationnelles, sécurité des systèmes et génie logiciel.',
            },
        ],
        certifications=[],
        languages=[
            {'id': 'lang-fr', 'name': 'Français', 'level': 'Courant / Langue maternelle'},
            {'id': 'lang-en', 'name': 'Anglais', 'level': 'Technique / Professionnel'},
        ],
        custom_sections=[],
        en_data=default_en_data(),
    )


@router.get('/cv', response_model=CvRead)
def read_cv(db: Session = Depends(get_db)):
    _ensure_cv_table()
    cv = db.get(CvDocument, 1)
    if cv is None:
        return default_cv_payload()
    if not cv.en_data:
        cv.en_data = default_en_data()
    return cv


@router.put('/admin/cv', response_model=CvRead, dependencies=[Depends(require_admin_write)])
def update_cv(data: CvUpdate, db: Session = Depends(get_db)):
    _ensure_cv_table()
    cv = db.get(CvDocument, 1)
    if cv is None:
        cv = CvDocument(id=1)
        db.add(cv)
    for key, value in data.model_dump().items():
        setattr(cv, key, value)
    db.commit()
    db.refresh(cv)
    return cv
