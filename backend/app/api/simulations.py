"""Simulation execution endpoint bridging database assets and the pure NetworkX engine."""

from dataclasses import asdict
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.common import get_environment_or_404
from app.core.database import get_db
from app.models.infrastructure import Dependency, InfrastructureComponent
from app.schemas.simulation import SimulationResultRead, SimulationRunRequest
from app.simulation.engine import run_cascading_simulation
from app.simulation.models import (
    SimComponent,
    SimDependency,
    SimDisruption,
    SimIntervention,
)

router = APIRouter(
    prefix="/environments/{env_id}",
    tags=["simulations"],
)


@router.post("/simulate", response_model=SimulationResultRead)
def simulate_environment_disruption(
    env_id: str,
    payload: SimulationRunRequest,
    db: Session = Depends(get_db),
) -> dict:
    """Run a transparent hypothetical disruption simulation for an environment."""
    get_environment_or_404(db, env_id)

    db_components = (
        db.query(InfrastructureComponent)
        .filter(InfrastructureComponent.environment_id == env_id)
        .order_by(InfrastructureComponent.code.asc())
        .all()
    )
    if not db_components:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Environment has no infrastructure components to simulate.",
        )

    component_ids = {c.id for c in db_components}
    if payload.disruption.target_component_id not in component_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Disruption target_component_id does not belong to this environment.",
        )

    db_dependencies = (
        db.query(Dependency)
        .filter(Dependency.environment_id == env_id)
        .all()
    )

    sim_components = [
        SimComponent(
            id=c.id,
            code=c.code,
            name=c.name,
            category=c.category,
            criticality=c.criticality,
            backup_capacity=c.backup_capacity,
        )
        for c in db_components
    ]
    sim_dependencies = [
        SimDependency(
            id=d.id,
            source_id=d.source_id,
            dependent_id=d.dependent_id,
            dependency_type=d.dependency_type,
            strength=d.dependency_strength,
        )
        for d in db_dependencies
    ]
    sim_disruption = SimDisruption(
        name=payload.disruption.name,
        target_component_id=payload.disruption.target_component_id,
        disruption_type=payload.disruption.disruption_type,
        severity=payload.disruption.severity,
        start_step=payload.disruption.start_step,
        duration_hours=payload.disruption.duration_hours,
        description=payload.disruption.description,
    )
    sim_interventions = [
        SimIntervention(
            id=iv.id,
            name=iv.name,
            target_component_id=iv.target_component_id,
            intervention_type=iv.intervention_type,
            added_backup_capacity=iv.added_backup_capacity,
            notes=iv.notes,
        )
        for iv in payload.interventions
    ]

    result = run_cascading_simulation(
        components=sim_components,
        dependencies=sim_dependencies,
        disruption=sim_disruption,
        interventions=sim_interventions,
    )

    data = asdict(result)
    data["scenario_name"] = payload.scenario_name
    data["environment_id"] = env_id
    return data
