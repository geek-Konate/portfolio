"""Temporary explicit schema bootstrap for a NEW database only.

Existing data must be backed up before enabling Alembic migrations in phase P1.
"""
from sqlalchemy import inspect
from app.database import Base, engine
from app import models  # noqa: F401  registers SQLAlchemy models


def main():
    existing = set(inspect(engine).get_table_names())
    if "Projects" in existing and "projects" not in existing:
        raise RuntimeError("Table legacy 'Projects' détectée : migration de données nécessaire avant bootstrap (aucune donnée déplacée)")
    Base.metadata.create_all(bind=engine)
    print("Schema bootstrap complete (create_all; not a migration)")


if __name__ == "__main__":
    main()
