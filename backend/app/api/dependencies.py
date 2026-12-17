"""CRUD endpoints for Dependencies between Infrastructure Components (FR-03)."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.common import get_environment_or_404
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.infrastructure import Dependency, InfrastructureComponent
from app.schemas.infrastructure import (
    DependencyCreate,
    DependencyRead,
    DependencyUpdate,
)

router = APIRouter(
    prefix="/environments/{env_id}/dependencies",
    tags=["dependencies"],
)


def _get_dependency_or_404(db: Session, env_id: str, dep_id: str) -> Dependency:
    dep = (
        db.query(Dependency)
        .filter(Dependency.id == dep_id, Dependency.environment_id == env_id)
        .first()
    )
    if dep is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dependency '{dep_id}' not found in environment '{env_id}'.",
        )
    return dep


@router.get("", response_model=list[DependencyRead])
def list_dependencies(
    env_id: str,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> list[Dependency]:
    """List all directed dependencies in an environment."""
    get_environment_or_404(db, env_id)
    return (
        db.query(Dependency)
        .filter(Dependency.environment_id == env_id)
        .order_by(Dependency.created_at.asc())
        .all()
    )


@router.post("", response_model=DependencyRead, status_code=status.HTTP_201_CREATED)
def create_dependency(
    env_id: str,
    payload: DependencyCreate,
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> Dependency:
    """Create a directed dependency between two components (Admin only)."""
    get_environment_or_404(db, env_id)

    src = (
        db.query(InfrastructureComponent)
        .filter(
            InfrastructureComponent.id == payload.source_id,
            InfrastructureComponent.environment_id == env_id,
        )
        .first()
    )
    dst = (
        db.query(InfrastructureComponent)
        .filter(
            InfrastructureComponent.id == payload.dependent_id,
            InfrastructureComponent.environment_id == env_id,
        )
        .first()
    )
    if src is None or dst is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Both source_id and dependent_id must belong to this environment.",
        )

    dep = Dependency(environment_id=env_id, **payload.model_dump())
    db.add(dep)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This dependency relationship already exists.",
        ) from exc

    db.refresh(dep)
    return dep


@router.patch("/{dep_id}", response_model=DependencyRead)
def update_dependency(
    env_id: str,
    dep_id: str,
    payload: DependencyUpdate,
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> Dependency:
    """Update dependency type, strength, or description (Admin only)."""
    get_environment_or_404(db, env_id)
    dep = _get_dependency_or_404(db, env_id, dep_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(dep, field, value)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Updating this dependency conflicts with an existing link.",
        ) from exc
    db.refresh(dep)
    return dep


@router.delete("/{dep_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_dependency(
    env_id: str,
    dep_id: str,
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> Response:
    """Remove a dependency relationship (Admin only)."""
    get_environment_or_404(db, env_id)
    dep = _get_dependency_or_404(db, env_id, dep_id)
    db.delete(dep)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
