"""Backwards-compatible campus seed entry point delegating to presets."""

from sqlalchemy.orm import Session

from app.models.infrastructure import Environment
from app.seeds.presets import seed_university_campus


def seed_synthetic_campus(db: Session) -> Environment:
    """Create a fresh synthetic Northbridge University Campus environment in the DB."""
    return seed_university_campus(db)
