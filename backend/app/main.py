"""FastAPI application entry point for Life Disruption Engine (Phase 1 foundation)."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import check_database_connection

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Backend API for Life Disruption Engine (LDE) — "
        "a hypothetical infrastructure disruption simulation platform."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", tags=["system"])
def read_health() -> dict[str, object]:
    """Return service health and database connectivity status."""
    db_ok = check_database_connection()
    return {
        "status": "ok" if db_ok else "degraded",
        "service": "lde-backend",
        "version": settings.app_version,
        "database_connected": db_ok,
        "database_dialect": (
            "sqlite" if settings.database_url.startswith("sqlite") else "postgresql"
        ),
    }
