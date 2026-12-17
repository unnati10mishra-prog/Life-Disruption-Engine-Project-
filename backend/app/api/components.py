"""CRUD endpoints for Infrastructure Components within an Environment (FR-02)."""

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.api.common import get_environment_or_404
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.infrastructure import InfrastructureComponent
from app.schemas.infrastructure import (
    ComponentCreate,
    ComponentRead,
    ComponentUpdate,
)

router = APIRouter(
    prefix="/environments/{env_id}/components",
    tags=["components"],
)


def _get_component_or_404(
    db: Session, env_id: str, comp_id: str
) -> InfrastructureComponent:
    comp = (
        db.query(InfrastructureComponent)
        .filter(
            InfrastructureComponent.id == comp_id,
            InfrastructureComponent.environment_id == env_id,
        )
        .first()
    )
    if comp is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Component '{comp_id}' not found in environment '{env_id}'.",
        )
    return comp


@router.get("", response_model=list[ComponentRead])
def list_components(
    env_id: str,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> list[InfrastructureComponent]:
    """List all infrastructure components belonging to an environment."""
    get_environment_or_404(db, env_id)
    return (
        db.query(InfrastructureComponent)
        .filter(InfrastructureComponent.environment_id == env_id)
        .order_by(InfrastructureComponent.code.asc())
        .all()
    )


@router.post("", response_model=ComponentRead, status_code=status.HTTP_201_CREATED)
def create_component(
    env_id: str,
    payload: ComponentCreate,
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> InfrastructureComponent:
    """Add a new infrastructure component to an environment (Admin only)."""
    get_environment_or_404(db, env_id)
    data = payload.model_dump()
    comp = InfrastructureComponent(environment_id=env_id, **data)
    db.add(comp)
    db.commit()
    db.refresh(comp)
    return comp


@router.patch("/{comp_id}", response_model=ComponentRead)
def update_component(
    env_id: str,
    comp_id: str,
    payload: ComponentUpdate,
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> InfrastructureComponent:
    """Update an existing infrastructure component (Admin only)."""
    get_environment_or_404(db, env_id)
    comp = _get_component_or_404(db, env_id, comp_id)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(comp, field, value)
    db.commit()
    db.refresh(comp)
    return comp


@router.delete("/{comp_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_component(
    env_id: str,
    comp_id: str,
    db: Session = Depends(get_db),
    _admin=Depends(require_roles("admin")),
) -> Response:
    """Remove a component and cascade-delete any dependencies attached to it."""
    get_environment_or_404(db, env_id)
    comp = _get_component_or_404(db, env_id, comp_id)
    db.delete(comp)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
