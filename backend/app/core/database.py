import logging
from pathlib import Path
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

logger = logging.getLogger(__name__)

# Configure connect_args based on DB dialect
connect_args = {}
if settings.sync_database_url.startswith("sqlite"):
    connect_args["check_same_thread"] = False

# Create SQLAlchemy engine with resilient fallback
def create_db_engine():
    target_url = settings.sync_database_url
    try:
        eng = create_engine(
            target_url,
            connect_args=connect_args,
            pool_pre_ping=True,
            echo=settings.APP_DEBUG
        )
        with eng.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info(f"Connected to database: {target_url.split('@')[-1] if '@' in target_url else target_url}")
        return eng
    except Exception as e:
        logger.warning(f"Could not connect to configured database ({target_url}): {e}")
        # If MySQL connection failed, fallback to local SQLite database seamlessly
        if "mysql" in target_url.lower():
            backend_dir = Path(__file__).resolve().parent.parent.parent
            fallback_sqlite = backend_dir / "dev_content_gen.db"
            fallback_url = f"sqlite:///{fallback_sqlite.as_posix()}"
            logger.warning(f"Falling back to local SQLite database: {fallback_sqlite}")
            eng = create_engine(
                fallback_url,
                connect_args={"check_same_thread": False},
                pool_pre_ping=True,
                echo=settings.APP_DEBUG
            )
            return eng
        raise e

engine = create_db_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    """Dependency to retrieve database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
