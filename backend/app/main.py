"""FastAPI application entry point for Life Disruption Engine."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import components, dependencies, environments, simulations
from app.core.config import settings
from app.core.database import SessionLocal, check_database_connection, init_db
from app.models.infrastructure import Environment
from app.seeds.campus_seed import seed_synthetic_campus


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize DB schema and seed a clearly labelled synthetic sample if empty."""
    init_db()
    with SessionLocal() as db:
        if db.query(Environment).count() == 0:
            seed_synthetic_campus(db)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Backend API for Life Disruption Engine (LDE) — "
        "a hypothetical infrastructure disruption simulation platform."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(environments.router, prefix="/api")
app.include_router(components.router, prefix="/api")
app.include_router(dependencies.router, prefix="/api")
app.include_router(simulations.router, prefix="/api")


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
