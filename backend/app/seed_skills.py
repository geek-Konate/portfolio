"""Optional, idempotent initial skill data. Run explicitly once after bootstrap."""
from app.database import SessionLocal
from app.models import Skill

SKILLS = [
    ("React.js", "frontend", 4, "react"),
    ("Python", "backend", 5, "python"),
    ("FastAPI", "backend", 4, "fastapi"),
    ("PostgreSQL", "database", 4, "postgresql"),
    ("JavaScript", "frontend", 4, "javascript"),
    ("HTML5", "frontend", 5, "html5"),
    ("CSS3", "frontend", 4, "css3"),
    ("Git", "tools", 4, "git"),
    ("Tkinter", "frontend", 5, "python"),
    ("SQLite", "database", 5, "sqlite"),
]


def main():
    with SessionLocal() as session:
        existing = {skill.name for skill in session.query(Skill).all()}
        for idx, (name, category, level, icon) in enumerate(SKILLS, start=1):
            if name not in existing:
                session.add(Skill(
                    name=name, category=category, level=level, display_order=idx,
                    icon_url=f"https://cdn.jsdelivr.net/gh/devicons/devicon/icons/{icon}/{icon}-original.svg",
                ))
        session.commit()
        print("Skill seed complete")


if __name__ == "__main__":
    main()
