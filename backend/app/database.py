"""SQLAlchemy session factory; correctly escapes database credentials."""
import os

from dotenv import load_dotenv
from sqlalchemy import URL, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()


def get_database_url():
    direct_url = os.getenv("DATABASE_URL")
    if direct_url:
        return direct_url
    required = ("DB_USER", "DB_PASSWORD", "DB_HOST", "DB_NAME")
    if any(not os.getenv(key) for key in required):
        raise RuntimeError("Configurer DATABASE_URL ou DB_USER, DB_PASSWORD, DB_HOST et DB_NAME")
    return URL.create(
        "postgresql+psycopg2",
        username=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        host=os.environ["DB_HOST"],
        port=int(os.getenv("DB_PORT", "5432")),
        database=os.environ["DB_NAME"],
    )


engine = create_engine(get_database_url(), pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
