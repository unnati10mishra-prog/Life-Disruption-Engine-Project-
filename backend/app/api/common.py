"""Shared lookup helpers for FastAPI endpoints."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.infrastructure import Environment


def get_environment_or_404(db: Session, env_id: str) -> Environment:
    """Return an Environment by ID or raise a clean 404 error."""
    env = db.get(Environment, env_id)
    if env is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Environment '{env_id}' not found.",
        )
    return env
