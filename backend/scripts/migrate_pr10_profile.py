"""Additive migration for PR10. Does not create or modify other tables.

From backend/: poetry run python -m scripts.migrate_pr10_profile
"""
from pathlib import Path
from dotenv import load_dotenv
load_dotenv(Path(__file__).resolve().parents[2] / '.env', override=False)

from sqlalchemy import inspect  # noqa: E402
from app.database import engine  # noqa: E402
from app.models import SiteProfile  # noqa: E402


def migrate(bind=None):
    database = bind or engine
    if database.dialect.name not in ('postgresql', 'sqlite'):
        raise RuntimeError('PostgreSQL et SQLite de test uniquement.')
    existed = 'site_profiles' in inspect(database).get_table_names()
    SiteProfile.__table__.create(bind=database, checkfirst=True)
    return {'site_profiles_created': not existed}


if __name__ == '__main__':
    print('PR10 :', migrate())
