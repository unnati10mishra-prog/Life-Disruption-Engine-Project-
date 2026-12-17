"""Automated integration tests for Environment, Component, and Dependency APIs (Phase 3)."""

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
def test_client() -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient backed by an isolated in-memory SQLite DB."""
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(test_engine, "connect")
    def _enable_fk(dbapi_connection, _record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=test_engine
    )
    Base.metadata.create_all(bind=test_engine)

    def _override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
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


def test_environment_component_dependency_lifecycle(test_client: TestClient) -> None:
    """Verify full CRUD persistence, validation, and cascade deletion."""
    # 1. Create environment
    env_res = test_client.post(
        "/api/environments",
        json={
            "name": "Test Hospital Complex",
            "description": "Synthetic clinic test",
            "environment_type": "hospital",
            "is_synthetic": True,
        },
    )
    assert env_res.status_code == 201
    env_id = env_res.json()["id"]

    # 2. Add two components
    pwr_res = test_client.post(
        f"/api/environments/{env_id}/components",
        json={
            "code": "PWR-01",
            "name": "Main Transformer",
            "category": "power",
            "criticality": 5,
            "capacity_label": "5 MVA",
            "backup_capacity": 0.2,
            "location_data": {"x": -10, "y": 0, "z": 0, "width": 5, "depth": 5, "height": 3, "archetype": "substation"},
        },
    )
    assert pwr_res.status_code == 201
    pwr_id = pwr_res.json()["id"]

    icu_res = test_client.post(
        f"/api/environments/{env_id}/components",
        json={
            "code": "MED-01",
            "name": "ICU Wing",
            "category": "medical",
            "criticality": 5,
            "capacity_label": "30 beds",
            "backup_capacity": 0.6,
            "location_data": {"x": 5, "y": 0, "z": 0, "width": 8, "depth": 6, "height": 5, "archetype": "medical_clinic"},
        },
    )
    assert icu_res.status_code == 201
    icu_id = icu_res.json()["id"]

    # 3. Reject self-dependency
    bad_dep = test_client.post(
        f"/api/environments/{env_id}/dependencies",
        json={
            "source_id": pwr_id,
            "dependent_id": pwr_id,
            "dependency_type": "power_supply",
            "dependency_strength": 0.9,
        },
    )
    assert bad_dep.status_code == 422

    # 4. Create valid dependency and verify duplicate rejection
    dep_res = test_client.post(
        f"/api/environments/{env_id}/dependencies",
        json={
            "source_id": pwr_id,
            "dependent_id": icu_id,
            "dependency_type": "power_supply",
            "dependency_strength": 0.85,
            "description": "Primary feed",
        },
    )
    assert dep_res.status_code == 201
    dep_id = dep_res.json()["id"]

    dup_res = test_client.post(
        f"/api/environments/{env_id}/dependencies",
        json={
            "source_id": pwr_id,
            "dependent_id": icu_id,
            "dependency_type": "power_supply",
            "dependency_strength": 0.85,
        },
    )
    assert dup_res.status_code == 409

    # 5. Update dependency strength
    patch_dep = test_client.patch(
        f"/api/environments/{env_id}/dependencies/{dep_id}",
        json={"dependency_strength": 0.95},
    )
    assert patch_dep.status_code == 200
    assert patch_dep.json()["dependency_strength"] == 0.95

    # 6. Deleting source component cascades to dependency
    del_comp = test_client.delete(f"/api/environments/{env_id}/components/{pwr_id}")
    assert del_comp.status_code == 204
    deps_after = test_client.get(f"/api/environments/{env_id}/dependencies").json()
    assert deps_after == []

    # 7. Deleting environment returns 404 afterward
    del_env = test_client.delete(f"/api/environments/{env_id}")
    assert del_env.status_code == 204
    assert test_client.get(f"/api/environments/{env_id}").status_code == 404


def test_seed_synthetic_campus_endpoint(test_client: TestClient) -> None:
    """Verify the synthetic campus seed creates 10 components and 14 dependencies."""
    res = test_client.post("/api/environments/seed-campus")
    assert res.status_code == 201
    body = res.json()
    assert body["is_synthetic"] is True
    assert body["component_count"] == 10
    assert body["dependency_count"] == 14


def test_seed_multiple_environment_presets(test_client: TestClient) -> None:
    """Verify Hospital, City District, and Industrial presets seed cleanly and simulate."""
    for preset, min_comps in [("hospital", 8), ("city", 9), ("industrial", 7)]:
        res = test_client.post(f"/api/environments/seed/{preset}")
        assert res.status_code == 201
        env = res.json()
        assert env["environment_type"] == preset
        assert env["is_synthetic"] is True
        assert env["component_count"] >= min_comps
        assert env["dependency_count"] >= 9

        comps = test_client.get(f"/api/environments/{env['id']}/components").json()
        sim = test_client.post(
            f"/api/environments/{env['id']}/simulate",
            json={
                "scenario_name": f"{preset} preset smoke",
                "disruption": {
                    "name": "Primary Feeder Fault",
                    "target_component_id": comps[0]["id"],
                    "disruption_type": "power_outage",
                    "severity": 0.85,
                },
                "save": False,
            },
        )
        assert sim.status_code == 200


def test_component_custom_glb_and_rotation_persists(test_client: TestClient) -> None:
    """Verify optional modelUrl, modelScale, and rotationY persist in location_data."""
    env_id = test_client.post(
        "/api/environments",
        json={"name": "GLB Test Campus", "environment_type": "university_campus"},
    ).json()["id"]

    comp = test_client.post(
        f"/api/environments/{env_id}/components",
        json={
            "code": "LIB-1",
            "name": "Custom GLB Library",
            "category": "academic",
            "criticality": 4,
            "recovery_hours_base": 5.5,
            "location_data": {
                "x": 4.5,
                "y": 0,
                "z": -3.0,
                "width": 8,
                "depth": 6,
                "height": 6,
                "rotationY": 1.57,
                "archetype": "library",
                "modelUrl": "/models/library.glb",
                "modelScale": 1.25,
            },
        },
    )
    assert comp.status_code == 201
    loc = comp.json()["location_data"]
    assert loc["modelUrl"] == "/models/library.glb"
    assert loc["modelScale"] == 1.25
    assert loc["rotationY"] == 1.57
