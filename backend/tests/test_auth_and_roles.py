"""Real JWT authentication & RBAC permission tests (v2.0 Phase C)."""

from collections.abc import Generator
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.mfa import compute_totp_code
from app.main import app
from app.seeds.presets import seed_university_campus
from app.seeds.user_seed import seed_demo_users


@pytest.fixture()
def auth_client() -> Generator[TestClient, None, None]:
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

    with TestingSession() as db:
        seed_university_campus(db)
        seed_demo_users(db)

    def _override() -> Generator[Session, None, None]:
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


def _login(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.json()["access_token"]


def test_unauthenticated_requests_rejected_while_health_is_public(
    auth_client: TestClient,
) -> None:
    """Health remains public, while /api/environments requires Bearer authentication."""
    assert auth_client.get("/api/health").status_code == 200
    assert auth_client.get("/api/environments").status_code == 401


def test_registration_rejects_admin_escalation_and_allows_analyst(
    auth_client: TestClient,
) -> None:
    """Public /register cannot claim admin role, but can register analyst."""
    bad = auth_client.post(
        "/api/auth/register",
        json={
            "email": "hacker@lde.local",
            "full_name": "Attempt",
            "password": "Password123",
            "role": "admin",
        },
    )
    assert bad.status_code == 403

    ok = auth_client.post(
        "/api/auth/register",
        json={
            "email": "new.analyst@lde.local",
            "full_name": "New Analyst",
            "password": "Password123",
            "role": "analyst",
        },
    )
    assert ok.status_code == 201
    assert ok.json()["user"]["role"] == "analyst"


def test_role_permissions_enforced_across_admin_analyst_and_decision_maker(
    auth_client: TestClient,
) -> None:
    """Verify SRS role boundaries: Admin (CRUD), Analyst (Simulate), Decision Maker (Read-only)."""
    admin_tok = _login(auth_client, "admin@lde.local", "Admin@123")
    analyst_tok = _login(auth_client, "analyst@lde.local", "Analyst@123")
    viewer_tok = _login(auth_client, "decision@lde.local", "Decision@123")

    admin_hdr = {"Authorization": f"Bearer {admin_tok}"}
    analyst_hdr = {"Authorization": f"Bearer {analyst_tok}"}
    viewer_hdr = {"Authorization": f"Bearer {viewer_tok}"}

    envs = auth_client.get("/api/environments", headers=viewer_hdr).json()
    env_id = envs[0]["id"]
    comps = auth_client.get(
        f"/api/environments/{env_id}/components", headers=viewer_hdr
    ).json()
    target_id = comps[0]["id"]

    # 1. Decision Maker CANNOT create environments or run simulations (403)
    assert (
        auth_client.post(
            "/api/environments",
            headers=viewer_hdr,
            json={"name": "Blocked", "environment_type": "city"},
        ).status_code
        == 403
    )
    assert (
        auth_client.post(
            f"/api/environments/{env_id}/simulate",
            headers=viewer_hdr,
            json={
                "scenario_name": "Blocked Sim",
                "disruption": {
                    "name": "Fault",
                    "target_component_id": target_id,
                    "severity": 0.7,
                },
            },
        ).status_code
        == 403
    )

    # 2. Analyst CANNOT create environments (403) but CAN run simulations (200)
    assert (
        auth_client.post(
            "/api/environments",
            headers=analyst_hdr,
            json={"name": "Blocked Analyst Env", "environment_type": "city"},
        ).status_code
        == 403
    )
    sim_res = auth_client.post(
        f"/api/environments/{env_id}/simulate",
        headers=analyst_hdr,
        json={
            "scenario_name": "Analyst Scenario",
            "disruption": {
                "name": "Outage",
                "target_component_id": target_id,
                "severity": 0.8,
            },
        },
    )
    assert sim_res.status_code == 200

    # 3. Admin CAN create environments and update user roles
    create_env = auth_client.post(
        "/api/environments",
        headers=admin_hdr,
        json={"name": "Admin Created Env", "environment_type": "hospital"},
    )
    assert create_env.status_code == 201

    users = auth_client.get("/api/users", headers=admin_hdr).json()
    viewer_user = next(u for u in users if u["email"] == "decision@lde.local")
    promoted = auth_client.patch(
        f"/api/users/{viewer_user['id']}/role",
        headers=admin_hdr,
        json={"role": "analyst"},
    )
    assert promoted.status_code == 200
    assert promoted.json()["role"] == "analyst"


def test_registration_enforces_password_complexity(auth_client: TestClient) -> None:
    """Reject weak passwords lacking 8+ chars or digits during registration."""
    weak = auth_client.post(
        "/api/auth/register",
        json={
            "email": "weak@lde.local",
            "full_name": "Weak User",
            "password": "onlyletters",
            "role": "analyst",
        },
    )
    assert weak.status_code == 422


def test_totp_mfa_setup_enable_2step_login_and_disable(auth_client: TestClient) -> None:
    """Verify full TOTP MFA lifecycle: setup QR, enable, 2-step login challenge, and disable."""
    token = _login(auth_client, "analyst@lde.local", "Analyst@123")
    hdr = {"Authorization": f"Bearer {token}"}

    # 1. Start MFA setup
    setup_res = auth_client.post("/api/auth/mfa/setup", headers=hdr)
    assert setup_res.status_code == 200
    setup_data = setup_res.json()
    secret = setup_data["secret"]
    assert setup_data["otpauth_uri"].startswith("otpauth://totp/")
    assert setup_data["qr_svg_data_uri"].startswith("data:image/svg+xml;base64,")

    # 2. Reject invalid 6-digit code
    bad_enable = auth_client.post(
        "/api/auth/mfa/enable",
        headers=hdr,
        json={"code": "000000"},
    )
    assert bad_enable.status_code == 400

    # 3. Enable with valid TOTP code
    valid_code = compute_totp_code(secret)
    ok_enable = auth_client.post(
        "/api/auth/mfa/enable",
        headers=hdr,
        json={"code": valid_code},
    )
    assert ok_enable.status_code == 200
    assert ok_enable.json()["mfa_enabled"] is True

    # 4. Subsequent login returns MFA challenge instead of full access token
    step1 = auth_client.post(
        "/api/auth/login",
        json={"email": "analyst@lde.local", "password": "Analyst@123"},
    )
    assert step1.status_code == 200
    step1_data = step1.json()
    assert step1_data["mfa_required"] is True
    assert step1_data["access_token"] is None
    challenge_token = step1_data["mfa_challenge_token"]

    # Challenge token must NOT bypass protected API endpoints
    assert (
        auth_client.get(
            "/api/environments",
            headers={"Authorization": f"Bearer {challenge_token}"},
        ).status_code
        == 401
    )

    # 5. Complete step-2 MFA verification to obtain real access token
    step2 = auth_client.post(
        "/api/auth/mfa/verify",
        json={"mfa_challenge_token": challenge_token, "code": compute_totp_code(secret)},
    )
    assert step2.status_code == 200
    final_token = step2.json()["access_token"]
    assert final_token is not None
    assert (
        auth_client.get(
            "/api/environments",
            headers={"Authorization": f"Bearer {final_token}"},
        ).status_code
        == 200
    )

    # 6. Disable MFA after confirming password
    dis = auth_client.post(
        "/api/auth/mfa/disable",
        headers={"Authorization": f"Bearer {final_token}"},
        json={"password": "Analyst@123"},
    )
    assert dis.status_code == 200
    assert dis.json()["mfa_enabled"] is False
