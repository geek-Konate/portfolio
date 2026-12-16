"""PR06 additive migration. Creates ONLY media_assets; never drops existing tables.

Usage from backend/: poetry run python -m scripts.migrate_pr06_media
Back up PostgreSQL first. Idempotent for SQLite tests and PostgreSQL local.
"""
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / '.env', override=False)

from sqlalchemy import inspect  # noqa: E402
from app.database import engine  # noqa: E402
from app.models import MediaAsset  # noqa: E402


def migrate(bind=None):
    database = bind or engine
    if database.dialect.name not in ('postgresql', 'sqlite'):
        raise RuntimeError('Migration seulement pour PostgreSQL (SQLite tests).')
    previous = 'media_assets' in inspect(database).get_table_names()
    MediaAsset.__table__.create(bind=database, checkfirst=True)
    return {'media_assets_created': not previous}


if __name__ == '__main__':
    print('PR06 :', migrate())
