"""CRUD and synthetic-seed endpoints for Environments (FR-01)."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.common import get_environment_or_404
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.infrastructure import (
    Dependency,
    Environment,
    InfrastructureComponent,
)
from app.schemas.infrastructure import (
    EnvironmentCreate,
    EnvironmentRead,
    EnvironmentType,
    EnvironmentUpdate,
)
from app.seeds.campus_seed import seed_synthetic_campus
from app.seeds.presets import PRESET_SEEDERS

router = APIRouter(prefix="/environments", tags=["environments"])


def _to_environment_read(db: Session, env: Environment) -> EnvironmentRead:
    comp_count = (
        db.query(func.count(InfrastructureComponent.id))
        .filter(InfrastructureComponent.environment_id == env.id)
        .scalar()
        or 0
    )
    dep_count = (
        db.query(func.count(Dependency.id))
        .filter(Dependency.environment_id == env.id)
        .scalar()
        or 0
    )
    return EnvironmentRead(
        id=env.id,
        name=env.name,
        description=env.description,
        environment_type=env.environment_type,
        is_synthetic=env.is_synthetic,
        created_at=env.created_at,
        updated_at=env.updated_at,
        component_count=comp_count,
        dependency_count=dep_count,
    )


@router.get("", response_model=list[EnvironmentRead])
def list_environments(
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> list[EnvironmentRead]:
    """List all environments ordered newest-first with asset counts."""
    envs = db.query(Environment).order_by(Environment.created_at.desc()).all()
    return [_to_environment_read(db, env) for env in envs]


@router.post("", response_model=EnvironmentRead, status_code=status.HTTP_201_CREATED)
def create_environment(
    payload: EnvironmentCreate,
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> EnvironmentRead:
    """Create a new empty environment (Admin only)."""
    env = Environment(**payload.model_dump())
    db.add(env)
    db.commit()
    db.refresh(env)
    return _to_environment_read(db, env)


@router.post(
    "/seed-campus",
    response_model=EnvironmentRead,
    status_code=status.HTTP_201_CREATED,
)
def create_synthetic_campus_environment(
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> EnvironmentRead:
    """Generate a clearly labelled synthetic University Campus demonstration environment."""
    env = seed_synthetic_campus(db)
    return _to_environment_read(db, env)


@router.post(
    "/seed/{preset}",
    response_model=EnvironmentRead,
    status_code=status.HTTP_201_CREATED,
)
def create_synthetic_preset_environment(
    preset: EnvironmentType,
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> EnvironmentRead:
    """Generate a clearly labelled synthetic preset environment (Admin only)."""
    seeder = PRESET_SEEDERS.get(preset)
    if seeder is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported environment preset '{preset}'.",
        )
    env = seeder(db)
    return _to_environment_read(db, env)


@router.get("/{env_id}", response_model=EnvironmentRead)
def get_environment(
    env_id: str,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> EnvironmentRead:
    """Retrieve a single environment by ID."""
    env = get_environment_or_404(db, env_id)
    return _to_environment_read(db, env)


@router.patch("/{env_id}", response_model=EnvironmentRead)
def update_environment(
    env_id: str,
    payload: EnvironmentUpdate,
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> EnvironmentRead:
    """Update environment metadata (Admin only)."""
    env = get_environment_or_404(db, env_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(env, field, value)
    db.commit()
    db.refresh(env)
    return _to_environment_read(db, env)


@router.delete("/{env_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_environment(
    env_id: str,
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> Response:
    """Delete an environment and cascade-remove its components and dependencies."""
    env = get_environment_or_404(db, env_id)
    db.delete(env)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
