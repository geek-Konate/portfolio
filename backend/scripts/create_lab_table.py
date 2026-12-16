"""PR04 — create only the new lab_entries table, never modifying legacy tables.

From backend/ after backing up the local PostgreSQL database:
    poetry run python -m scripts.create_lab_table
"""
from pathlib import Path
from dotenv import load_dotenv

# Local first: central root .env; preserve vars already exported by the shell.
load_dotenv(Path(__file__).resolve().parents[2] / '.env', override=False)

from app.database import engine  # noqa: E402
from app.models import LabEntry  # noqa: E402

if __name__ == '__main__':
    LabEntry.__table__.create(bind=engine, checkfirst=True)
    print('Table lab_entries prête. Les autres tables sont inchangées.')
