"""Verification tests for the transparent NetworkX simulation engine (Phase 4)."""

from collections.abc import Generator
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.security import get_current_user
from app.main import app
from app.models.user import User
from app.simulation.engine import run_cascading_simulation
from app.simulation.models import (
    SimComponent,
    SimDependency,
    SimDisruption,
    SimIntervention,
)


def test_hand_calculated_chain_propagation() -> None:
    """Compare engine output against manually calculated A -> B -> C expected values."""
    components = [
        SimComponent("A", "CMP-A", "Substation", "power", criticality=5, backup_capacity=0.0),
        SimComponent("B", "CMP-B", "Pump Station", "water", criticality=4, backup_capacity=0.20),
        SimComponent("C", "CMP-C", "Medical Wing", "medical", criticality=3, backup_capacity=0.0),
    ]
    dependencies = [
        SimDependency("d1", "A", "B", "power_supply", strength=0.80),
        SimDependency("d2", "B", "C", "water_supply", strength=0.50),
    ]
    disruption = SimDisruption(
        name="Substation Total Outage",
        target_component_id="A",
        disruption_type="power_outage",
        severity=1.0,
    )

    result = run_cascading_simulation(components, dependencies, disruption)
    traces = {t.component_id: t for t in result.node_traces}

    # Manual calculation verification:
    # A: loss=1.0, level=0.0 (initial, disrupted)
    assert traces["A"].final_level == 0.0
    assert traces["A"].effect_scope == "initial"
    assert traces["A"].final_status == "disrupted"

    # B: raw=1.0*0.8=0.80, backup=0.20 => net=0.60, level=0.40 (direct, warning)
    assert traces["B"].raw_incoming_stress == 0.80
    assert traces["B"].net_stress == 0.60
    assert traces["B"].final_level == 0.40
    assert traces["B"].effect_scope == "direct"
    assert traces["B"].final_status == "warning"

    # C: raw=0.60*0.50=0.30, backup=0.0 => net=0.30, level=0.70 (indirect, warning)
    assert traces["C"].raw_incoming_stress == 0.30
    assert traces["C"].final_level == 0.70
    assert traces["C"].effect_scope == "indirect"
    assert traces["C"].final_status == "warning"

    # Weighted loss = 1.0*5 + 0.6*4 + 0.3*3 = 8.3; max weight = 12; score = 69.17
    summary = result.impact_summary
    assert summary.initially_disrupted_count == 1
    assert summary.directly_affected_count == 1
    assert summary.indirectly_affected_count == 1
    assert summary.total_affected_count == 3
    assert summary.weighted_loss == 8.3
    assert summary.overall_impact_score == 69.17


def test_dependency_does_not_force_total_failure() -> None:
    """Soft dependency + backup buffer should keep downstream component normal."""
    components = [
        SimComponent("A", "NET-1", "Core Wi-Fi", "network", criticality=4, backup_capacity=0.0),
        SimComponent("B", "ACD-1", "Lecture Hall", "academic", criticality=3, backup_capacity=0.20),
    ]
    dependencies = [
        SimDependency("d1", "A", "B", "data_link", strength=0.30),
    ]
    disruption = SimDisruption("Wi-Fi Outage", "A", "network_failure", severity=1.0)

    result = run_cascading_simulation(components, dependencies, disruption)
    traces = {t.component_id: t for t in result.node_traces}

    # raw = 1.0 * 0.30 = 0.30; backup = 0.20 -> net = 0.10 -> level = 0.90 (normal)
    assert traces["B"].final_level == 0.90
    assert traces["B"].final_status == "normal"
    assert traces["B"].effect_scope == "unaffected"


def test_intervention_mitigates_multi_source_stress() -> None:
    """Intervention backup capacity should buffer combined Noisy-OR incoming stress."""
    components = [
        SimComponent("P", "PWR", "Power", "power", criticality=5, backup_capacity=0.0),
        SimComponent("W", "WTR", "Water", "water", criticality=5, backup_capacity=0.0),
        SimComponent("M", "MED", "Medical", "medical", criticality=5, backup_capacity=0.20),
    ]
    dependencies = [
        SimDependency("d1", "P", "W", "power_supply", strength=0.80),
        SimDependency("d2", "P", "M", "power_supply", strength=0.60),
        SimDependency("d3", "W", "M", "water_supply", strength=0.50),
    ]
    disruption = SimDisruption("Grid Fault", "P", "power_outage", severity=1.0)

    baseline = run_cascading_simulation(components, dependencies, disruption)
    mitigated = run_cascading_simulation(
        components,
        dependencies,
        disruption,
        interventions=[
            SimIntervention(
                id="iv1",
                name="Hospital Emergency Generator + Tank",
                target_component_id="M",
                intervention_type="backup_power",
                added_backup_capacity=0.70,
            )
        ],
    )

    b_med = next(t for t in baseline.node_traces if t.component_id == "M")
    m_med = next(t for t in mitigated.node_traces if t.component_id == "M")

    # Baseline: M gets raw from P (0.60) and W (0.80*0.50=0.40) => 1 - 0.4*0.6 = 0.76
    assert b_med.raw_incoming_stress == 0.76
    assert b_med.final_level == 0.44  # 1 - (0.76 - 0.20)
    assert m_med.final_level == 1.0   # effective backup 0.90 >= 0.76
    assert m_med.final_status == "recovered"
    assert mitigated.impact_summary.overall_impact_score < baseline.impact_summary.overall_impact_score


def test_cyclic_graph_converges_cleanly_and_is_reproducible() -> None:
    """Mutually dependent nodes must converge finitely and yield deterministic results."""
    components = [
        SimComponent("A", "A", "Power", "power", criticality=5, backup_capacity=0.0),
        SimComponent("B", "B", "Cooling Water", "water", criticality=4, backup_capacity=0.1),
    ]
    dependencies = [
        SimDependency("d1", "A", "B", "power_supply", strength=0.8),
        SimDependency("d2", "B", "A", "water_supply", strength=0.5),
    ]
    disruption = SimDisruption("Partial Fault", "A", "equipment_fault", severity=0.6)

    r1 = run_cascading_simulation(components, dependencies, disruption)
    r2 = run_cascading_simulation(components, dependencies, disruption)

    assert len(r1.steps) < 20
    assert r1.impact_summary.overall_impact_score == r2.impact_summary.overall_impact_score


@pytest.fixture()
def api_client() -> Generator[TestClient, None, None]:
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(test_engine, "connect")
    def _fk(dbapi_connection, _record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    def _override() -> Generator[Session, None, None]:
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override
    app.dependency_overrides[get_current_user] = lambda: User(
        id="test-admin",
        email="admin@test.local",
        full_name="Test Admin",
        role="admin",
        password_hash="x",
        is_active=True,
    )
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


def test_simulate_endpoint_on_seeded_campus(api_client: TestClient) -> None:
    """Verify POST /api/environments/{id}/simulate runs end-to-end on seeded campus."""
    seed_res = api_client.post("/api/environments/seed-campus")
    assert seed_res.status_code == 201
    env_id = seed_res.json()["id"]

    comps = api_client.get(f"/api/environments/{env_id}/components").json()
    substation = next(c for c in comps if c["code"] == "PWR-01")

    sim_res = api_client.post(
        f"/api/environments/{env_id}/simulate",
        json={
            "scenario_name": "Campus Substation 85% Outage",
            "disruption": {
                "name": "Main Transformer Trip",
                "target_component_id": substation["id"],
                "disruption_type": "power_outage",
                "severity": 0.85,
            },
            "interventions": [],
        },
    )
    assert sim_res.status_code == 200
    body = sim_res.json()
    assert body["is_hypothetical"] is True
    assert body["impact_summary"]["initially_disrupted_count"] == 1
    assert body["impact_summary"]["directly_affected_count"] >= 1
    assert body["impact_summary"]["overall_impact_score"] > 0
    assert len(body["steps"]) >= 2
