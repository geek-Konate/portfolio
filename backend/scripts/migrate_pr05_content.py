"""PR05 non-destructive local schema upgrade for projects and blog_posts.

Run only AFTER a verified PostgreSQL backup:
    cd backend
    poetry run python -m scripts.migrate_pr05_content

- Existing projects are marked published so previous public content stays visible.
- Newly created projects default to draft through SQLAlchemy.
- Existing blog_posts table (or new if absent) is reused unchanged.
- Can be safely re-run; never drops a table or existing data.
"""
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / '.env', override=False)

from sqlalchemy import inspect, text  # noqa: E402
from app.database import engine  # noqa: E402
from app.models import BlogPost  # noqa: E402

FIELDS = {
    'published': 'BOOLEAN NOT NULL DEFAULT TRUE',
    'challenge': 'TEXT',
    'approach': 'TEXT',
    'architecture': 'TEXT',
    'outcomes': 'TEXT',
}


def migrate(engine_override=None):
    bind = engine_override or engine
    if bind.dialect.name not in ('postgresql', 'sqlite'):
        raise RuntimeError('Migration prévue pour PostgreSQL (SQLite seulement pour les tests).')
    with bind.begin() as conn:
        tables = inspect(conn).get_table_names()
        if 'projects' not in tables:
            raise RuntimeError('Table projects absente : aucune modification effectuée.')
        existing = {column['name'] for column in inspect(conn).get_columns('projects')}
        for column, definition in FIELDS.items():
            if column not in existing:
                conn.execute(text(f'ALTER TABLE projects ADD COLUMN {column} {definition}'))
        # PG: keep backfill for existing rows, but don't force future external inserts to public.
        if 'published' not in existing and bind.dialect.name == 'postgresql':
            conn.execute(text('ALTER TABLE projects ALTER COLUMN published DROP DEFAULT'))
    BlogPost.__table__.create(bind=bind, checkfirst=True)
    return {'project_columns_added': sorted(set(FIELDS) - existing), 'blog_table_ready': True}


if __name__ == '__main__':
    result = migrate()
    print('Migration PR05 terminée :', result)
    print('Les projets préexistants restent publics. Les nouveaux projets commencent comme brouillons.')
