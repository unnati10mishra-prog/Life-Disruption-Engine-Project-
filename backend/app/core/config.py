"""Application settings loaded from environment variables with safe local defaults."""

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def normalize_database_url(url: str) -> str:
    """
    Normalize PostgreSQL connection strings to use the installed psycopg v3 driver.

    Example: 'postgresql://...' or 'postgres://...' -> 'postgresql+psycopg://...'.
    SQLite URLs and explicit '+driver' URLs are returned unchanged.
    """
    trimmed = url.strip()
    if trimmed.startswith("postgres://"):
        return "postgresql+psycopg://" + trimmed[len("postgres://") :]
    if trimmed.startswith("postgresql://"):
        return "postgresql+psycopg://" + trimmed[len("postgresql://") :]
    return trimmed


class Settings(BaseSettings):
    """Central configuration for the LDE backend API."""

    app_name: str = "Life Disruption Engine API"
    app_version: str = "2.0.0"
    database_url: str = "sqlite:///./lde_dev.db"
    jwt_secret: str = "lde-dev-local-secret-change-in-production-2026"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 720
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> object:
        """Accept comma-separated strings (e.g. from PaaS env vars) or JSON lists."""
        if isinstance(value, str) and not value.strip().startswith("["):
            return [item.strip() for item in value.split(",") if item.strip()]
        return value

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def effective_database_url(self) -> str:
        """Return database_url normalized for SQLAlchemy."""
        return normalize_database_url(self.database_url)


settings = Settings()
