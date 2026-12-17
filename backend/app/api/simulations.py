"""Simulation execution, history persistence, and retrieval endpoints (FR-05..FR-09)."""

from dataclasses import asdict
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.api.common import get_environment_or_404
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.infrastructure import Dependency, InfrastructureComponent
from app.models.simulation import SimulationRecord
from app.schemas.simulation import (
    SimulationHistorySummary,
    SimulationResultRead,
    SimulationRunRequest,
)
from app.simulation.engine import run_cascading_simulation
from app.simulation.models import (
    SimComponent,
    SimDependency,
    SimDisruption,
    SimIntervention,
)

router = APIRouter(tags=["simulations"])


@router.post(
    "/environments/{env_id}/simulate",
    response_model=SimulationResultRead,
)
def simulate_environment_disruption(
    env_id: str,
    payload: SimulationRunRequest,
    db: Session = Depends(get_db),
    _operator=Depends(require_roles("admin", "analyst")),
) -> dict:
    """Run a transparent hypothetical disruption simulation (Admin or Analyst)."""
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
    for d in payload.disruptions:
        if d.target_component_id not in component_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Disruption target_component_id '{d.target_component_id}' does not belong to this environment.",
            )

    if payload.baseline_simulation_id is not None:
        baseline = db.get(SimulationRecord, payload.baseline_simulation_id)
        if baseline is None or baseline.environment_id != env_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="baseline_simulation_id not found in this environment.",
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
            recovery_hours_base=c.recovery_hours_base,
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
    sim_disruptions = [
        SimDisruption(
            name=d.name,
            target_component_id=d.target_component_id,
            disruption_type=d.disruption_type,
            severity=d.severity,
            start_step=d.start_step,
            duration_hours=d.duration_hours,
            description=d.description,
        )
        for d in payload.disruptions
    ]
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
        disruptions=sim_disruptions,
        interventions=sim_interventions,
    )

    data = asdict(result)
    data["scenario_name"] = payload.scenario_name
    data["environment_id"] = env_id
    data["baseline_simulation_id"] = payload.baseline_simulation_id

    if payload.save:
        input_snapshot = {
            "components": [asdict(c) for c in sim_components],
            "dependencies": [asdict(d) for d in sim_dependencies],
            "disruption": payload.disruptions[0].model_dump(),
            "disruptions": [d.model_dump() for d in payload.disruptions],
            "interventions": [iv.model_dump() for iv in payload.interventions],
        }
        record = SimulationRecord(
            environment_id=env_id,
            scenario_name=payload.scenario_name,
            rule_version=result.rule_version,
            baseline_simulation_id=payload.baseline_simulation_id,
            input_configuration=input_snapshot,
            simulation_results=data,
        )
        db.add(record)
        db.commit()
        db.refresh(record)

        data["simulation_id"] = record.id
        data["created_at"] = record.created_at
        # Keep stored snapshot enriched with its own record metadata
        record.simulation_results = {
            **data,
            "created_at": record.created_at.isoformat(),
        }
        db.commit()

    return data


@router.get(
    "/environments/{env_id}/simulations",
    response_model=list[SimulationHistorySummary],
)
def list_environment_simulations(
    env_id: str,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> list[SimulationHistorySummary]:
    """List saved simulation runs for an environment, newest first (FR-09)."""
    get_environment_or_404(db, env_id)
    records = (
        db.query(SimulationRecord)
        .filter(SimulationRecord.environment_id == env_id)
        .order_by(SimulationRecord.created_at.desc())
        .all()
    )

    summaries: list[SimulationHistorySummary] = []
    for rec in records:
        res = rec.simulation_results
        disruption = res.get("disruption", {})
        impact = res.get("impact_summary", {})
        interventions = res.get("interventions", [])
        summaries.append(
            SimulationHistorySummary(
                id=rec.id,
                environment_id=rec.environment_id,
                scenario_name=rec.scenario_name,
                rule_version=rec.rule_version,
                baseline_simulation_id=rec.baseline_simulation_id,
                disruption_name=disruption.get("name", "Disruption"),
                severity=float(disruption.get("severity", 0.0)),
                intervention_count=len(interventions),
                overall_impact_score=float(impact.get("overall_impact_score", 0.0)),
                total_affected_count=int(impact.get("total_affected_count", 0)),
                total_components=int(impact.get("total_components", 0)),
                created_at=rec.created_at,
            )
        )
    return summaries


@router.get("/simulations/{sim_id}", response_model=SimulationResultRead)
def get_saved_simulation(
    sim_id: str,
    db: Session = Depends(get_db),
    _user=Depends(get_current_user),
) -> dict:
    """Reopen a previously saved simulation snapshot (FR-09)."""
    rec = db.get(SimulationRecord, sim_id)
    if rec is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Simulation '{sim_id}' not found.",
        )
    result = dict(rec.simulation_results)
    result["simulation_id"] = rec.id
    result["created_at"] = rec.created_at
    result["baseline_simulation_id"] = rec.baseline_simulation_id
    return result


@router.delete("/simulations/{sim_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_simulation(
    sim_id: str,
    db: Session = Depends(get_db),
    _operator=Depends(require_roles("admin", "analyst")),
) -> Response:
    """Delete a saved simulation history record (Admin or Analyst)."""
    rec = db.get(SimulationRecord, sim_id)
    if rec is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Simulation '{sim_id}' not found.",
        )
    db.delete(rec)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
