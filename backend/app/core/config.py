"""Application settings loaded from environment variables with safe local defaults."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central configuration for the LDE backend API."""

    app_name: str = "Life Disruption Engine API"
    app_version: str = "0.1.0"
    database_url: str = "sqlite:///./lde_dev.db"
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
