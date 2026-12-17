"""Integration tests for simulation history persistence, reopening, and intervention comparison (Phase 6)."""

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


@pytest.fixture()
def client() -> Generator[TestClient, None, None]:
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
    with TestClient(app) as tc:
        yield tc
    app.dependency_overrides.clear()


def test_save_reopen_and_compare_intervention_runs(client: TestClient) -> None:
    """Verify baseline + intervention runs persist, reopen identically, and show reduced impact."""
    env_id = client.post("/api/environments/seed-campus").json()["id"]
    comps = client.get(f"/api/environments/{env_id}/components").json()
    substation = next(c for c in comps if c["code"] == "PWR-01")
    water = next(c for c in comps if c["code"] == "WTR-01")
    medical = next(c for c in comps if c["code"] == "MED-01")

    # 1. Baseline run (saved)
    base_res = client.post(
        f"/api/environments/{env_id}/simulate",
        json={
            "scenario_name": "Campus Power Outage — Baseline",
            "disruption": {
                "name": "Main Substation Failure",
                "target_component_id": substation["id"],
                "disruption_type": "power_outage",
                "severity": 0.90,
            },
            "interventions": [],
            "save": True,
        },
    )
    assert base_res.status_code == 200
    base_body = base_res.json()
    base_id = base_body["simulation_id"]
    assert base_id is not None

    # 2. Intervention run linked to baseline
    iv_res = client.post(
        f"/api/environments/{env_id}/simulate",
        json={
            "scenario_name": "Campus Power Outage — With Backup Power",
            "disruption": {
                "name": "Main Substation Failure",
                "target_component_id": substation["id"],
                "disruption_type": "power_outage",
                "severity": 0.90,
            },
            "interventions": [
                {
                    "id": "iv-1",
                    "name": "Water Booster Diesel Generator",
                    "target_component_id": water["id"],
                    "intervention_type": "backup_power",
                    "added_backup_capacity": 0.60,
                },
                {
                    "id": "iv-2",
                    "name": "Medical Centre UPS + Generator",
                    "target_component_id": medical["id"],
                    "intervention_type": "backup_power",
                    "added_backup_capacity": 0.35,
                },
            ],
            "save": True,
            "baseline_simulation_id": base_id,
        },
    )
    assert iv_res.status_code == 200
    iv_body = iv_res.json()
    iv_id = iv_body["simulation_id"]
    assert iv_body["baseline_simulation_id"] == base_id
    assert (
        iv_body["impact_summary"]["overall_impact_score"]
        < base_body["impact_summary"]["overall_impact_score"]
    )
    assert (
        iv_body["impact_summary"]["total_affected_count"]
        <= base_body["impact_summary"]["total_affected_count"]
    )

    # 3. History list returns both runs
    hist = client.get(f"/api/environments/{env_id}/simulations")
    assert hist.status_code == 200
    items = hist.json()
    assert len(items) == 2

    # 4. Reopening baseline returns identical score
    reopened = client.get(f"/api/simulations/{base_id}")
    assert reopened.status_code == 200
    assert (
        reopened.json()["impact_summary"]["overall_impact_score"]
        == base_body["impact_summary"]["overall_impact_score"]
    )

    # 5. Delete intervention run
    del_res = client.delete(f"/api/simulations/{iv_id}")
    assert del_res.status_code == 204
    assert client.get(f"/api/simulations/{iv_id}").status_code == 404
