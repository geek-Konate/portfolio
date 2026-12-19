"""Schema bootstrap and idempotent additive column sync for production DB."""
from sqlalchemy import inspect, text
from app.database import Base, engine
from app import models  # noqa: F401  registers SQLAlchemy models

SITE_PROFILE_EXTRA_COLUMNS = [
    ("location", "VARCHAR(140) NOT NULL DEFAULT ''"),
    ("nationality", "VARCHAR(100) NOT NULL DEFAULT ''"),
    ("role_label", "VARCHAR(160) NOT NULL DEFAULT ''"),
    ("phone", "VARCHAR(60) NOT NULL DEFAULT ''"),
    ("email", "VARCHAR(180) NOT NULL DEFAULT ''"),
    ("degree", "VARCHAR(180) NOT NULL DEFAULT ''"),
    ("certifications", "VARCHAR(260) NOT NULL DEFAULT ''"),
    ("availability", "VARCHAR(140) NOT NULL DEFAULT ''"),
]


def ensure_site_profile_columns():
    inspector = inspect(engine)
    if "site_profiles" not in inspector.get_table_names():
        return
    existing_cols = {col["name"] for col in inspector.get_columns("site_profiles")}
    with engine.begin() as conn:
        for col_name, col_def in SITE_PROFILE_EXTRA_COLUMNS:
            if col_name not in existing_cols:
                conn.execute(text(f"ALTER TABLE site_profiles ADD COLUMN {col_name} {col_def}"))
                print(f"Added column site_profiles.{col_name}")


def main():
    existing = set(inspect(engine).get_table_names())
    if "Projects" in existing and "projects" not in existing:
        raise RuntimeError(
            "Table legacy 'Projects' détectée : migration de données nécessaire avant bootstrap (aucune donnée déplacée)"
        )
    Base.metadata.create_all(bind=engine)
    ensure_site_profile_columns()
    print("Schema bootstrap complete")


if __name__ == "__main__":
    main()
