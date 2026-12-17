"""SQLAlchemy database engine, SQLite foreign-key enforcement, and session helpers."""

from collections.abc import Generator
from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings

effective_url = settings.effective_database_url
is_sqlite = effective_url.startswith("sqlite")
connect_args = {"check_same_thread": False} if is_sqlite else {}

engine = create_engine(effective_url, connect_args=connect_args, pool_pre_ping=True)

if is_sqlite:
    @event.listens_for(engine, "connect")
    def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
        """Ensure ON DELETE CASCADE behaves in SQLite just like PostgreSQL."""
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""


def get_db() -> Generator[Session, None, None]:
    """Yield a database session per request and always close it afterward."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create all registered ORM tables and ensure v2.0 additive columns exist on SQLite."""
    import app.models.infrastructure  # noqa: F401
    import app.models.simulation  # noqa: F401
    import app.models.user  # noqa: F401

    Base.metadata.create_all(bind=engine)

    if is_sqlite:
        with engine.begin() as conn:
            cols = {
                row[1]
                for row in conn.execute(
                    text("PRAGMA table_info(infrastructure_components)")
                ).fetchall()
            }
            if cols and "recovery_hours_base" not in cols:
                conn.execute(
                    text(
                        "ALTER TABLE infrastructure_components "
                        "ADD COLUMN recovery_hours_base FLOAT NOT NULL DEFAULT 4.0"
                    )
                )

            user_cols = {
                row[1]
                for row in conn.execute(text("PRAGMA table_info(users)")).fetchall()
            }
            if user_cols and "mfa_enabled" not in user_cols:
                conn.execute(
                    text(
                        "ALTER TABLE users "
                        "ADD COLUMN mfa_enabled BOOLEAN NOT NULL DEFAULT 0"
                    )
                )
            if user_cols and "mfa_secret" not in user_cols:
                conn.execute(
                    text("ALTER TABLE users ADD COLUMN mfa_secret VARCHAR(64)")
                )


def check_database_connection() -> bool:
    """Verify the configured database responds to a simple query."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
