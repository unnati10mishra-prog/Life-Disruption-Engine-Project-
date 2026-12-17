"""Verification tests for v2.0 Phase A: multi-disruption and recovery-time modeling."""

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


def test_hand_calculated_recovery_time_with_upstream_wait() -> None:
    """Verify recovery hours combine own repair + upstream dependency wait transparently."""
    components = [
        SimComponent("A", "PWR-A", "Substation", "power", criticality=5, backup_capacity=0.0, recovery_hours_base=10.0),
        SimComponent("B", "WTR-B", "Water Pump", "water", criticality=4, backup_capacity=0.0, recovery_hours_base=5.0),
        SimComponent("C", "BLD-C", "Hostel", "hostel", criticality=3, backup_capacity=0.0, recovery_hours_base=4.0),
    ]
    dependencies = [
        SimDependency("d1", "A", "B", "power_supply", strength=0.80),
        SimDependency("d2", "B", "C", "water_supply", strength=0.50),
    ]
    disruption = SimDisruption("Grid Fault", "A", "power_outage", severity=1.0)

    result = run_cascading_simulation(components, dependencies, disruption)
    traces = {t.component_id: t for t in result.node_traces}

    # Manual check:
    # A: loss=1.0 => own_repair = 10.0 * 1.0 = 10.0h; no upstream => 10.0h
    assert traces["A"].estimated_recovery_hours == 10.0

    # B: loss=0.80 => own_repair = 5.0 * 0.80 = 4.0h; wait on A = 10.0 * 0.80 = 8.0h => 12.0h
    assert traces["B"].estimated_recovery_hours == 12.0

    # C: loss=0.80*0.50=0.40 => own_repair = 4.0 * 0.40 = 1.6h; wait on B = 12.0 * 0.50 = 6.0h => 7.6h
    assert traces["C"].estimated_recovery_hours == 7.6

    assert result.impact_summary.estimated_full_recovery_hours == 12.0
    assert result.recovery_timeline[0].hour == 0.0
    assert result.recovery_timeline[-1].hour == 12.0
    assert result.recovery_timeline[-1].operational_score == 100.0


def test_simultaneous_multi_disruption_and_intervention_recovery_speedup() -> None:
    """Verify multiple simultaneous disruptions apply at Step 0 and interventions shorten recovery."""
    components = [
        SimComponent("P", "PWR", "Substation", "power", criticality=5, backup_capacity=0.0, recovery_hours_base=8.0),
        SimComponent("N", "NET", "Network Hub", "network", criticality=4, backup_capacity=0.0, recovery_hours_base=6.0),
        SimComponent("M", "MED", "Medical", "medical", criticality=5, backup_capacity=0.1, recovery_hours_base=4.0),
    ]
    dependencies = [
        SimDependency("d1", "P", "M", "power_supply", strength=0.60),
        SimDependency("d2", "N", "M", "data_link", strength=0.50),
    ]
    disruptions = [
        SimDisruption("Power Fault", "P", "power_outage", severity=0.70),
        SimDisruption("Fiber Cut", "N", "network_failure", severity=0.80),
    ]

    baseline = run_cascading_simulation(components, dependencies, disruptions=disruptions)
    mitigated = run_cascading_simulation(
        components,
        dependencies,
        disruptions=disruptions,
        interventions=[
            SimIntervention(
                id="iv-1",
                name="Substation Mobile Transformer",
                target_component_id="P",
                intervention_type="backup_power",
                added_backup_capacity=0.40,
            )
        ],
    )

    assert len(baseline.disruptions) == 2
    assert baseline.impact_summary.initially_disrupted_count == 2
    assert (
        mitigated.impact_summary.estimated_full_recovery_hours
        < baseline.impact_summary.estimated_full_recovery_hours
    )


@pytest.fixture()
def v2_client() -> Generator[TestClient, None, None]:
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


def test_multi_disruption_endpoint_returns_recovery_timeline(v2_client: TestClient) -> None:
    """Verify POST /simulate accepts `disruptions` list and returns recovery_timeline."""
    env_id = v2_client.post("/api/environments/seed-campus").json()["id"]
    comps = v2_client.get(f"/api/environments/{env_id}/components").json()
    pwr = next(c for c in comps if c["code"] == "PWR-01")
    net = next(c for c in comps if c["code"] == "NET-01")

    res = v2_client.post(
        f"/api/environments/{env_id}/simulate",
        json={
            "scenario_name": "Compound Power + Network Disruption",
            "disruptions": [
                {
                    "name": "Substation Fault",
                    "target_component_id": pwr["id"],
                    "disruption_type": "power_outage",
                    "severity": 0.80,
                },
                {
                    "name": "Core Fiber Cut",
                    "target_component_id": net["id"],
                    "disruption_type": "network_failure",
                    "severity": 0.90,
                },
            ],
            "save": True,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["rule_version"] == "v2.0"
    assert len(body["disruptions"]) == 2
    assert body["impact_summary"]["initially_disrupted_count"] == 2
    assert body["impact_summary"]["estimated_full_recovery_hours"] > 0
    assert len(body["recovery_timeline"]) >= 2
    assert body["recovery_timeline"][-1]["operational_score"] == 100.0
