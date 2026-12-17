"""Tests for PostgreSQL URL normalization, Alembic migrations, and SQLite->Postgres copy."""

from pathlib import Path
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import Session

from app.core.config import Settings, normalize_database_url
from app.core.database import Base
from app.models.infrastructure import Environment
from app.models.simulation import SimulationRecord
from app.seeds.campus_seed import seed_synthetic_campus
from scripts.migrate_sqlite_to_postgres import copy_database_records


def test_normalize_database_url_variants() -> None:
    """Verify postgres:// and postgresql:// normalize cleanly to postgresql+psycopg://."""
    assert (
        normalize_database_url("postgres://user:pass@localhost:5432/lde")
        == "postgresql+psycopg://user:pass@localhost:5432/lde"
    )
    assert (
        normalize_database_url("postgresql://user:pass@localhost:5432/lde")
        == "postgresql+psycopg://user:pass@localhost:5432/lde"
    )
    assert (
        normalize_database_url("postgresql+psycopg://user:pass@localhost:5432/lde")
        == "postgresql+psycopg://user:pass@localhost:5432/lde"
    )
    assert normalize_database_url("sqlite:///./lde_dev.db") == "sqlite:///./lde_dev.db"


def test_alembic_initial_migration_creates_expected_tables(tmp_path: Path) -> None:
    """Run Alembic upgrade head against a fresh DB and verify all v2.0 tables and columns exist."""
    db_file = tmp_path / "alembic_test.db"
    db_url = f"sqlite:///{db_file.as_posix()}"

    backend_dir = Path(__file__).resolve().parent.parent
    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    alembic_cfg.set_main_option("sqlalchemy.url", db_url)

    command.upgrade(alembic_cfg, "head")

    engine = create_engine(db_url)
    insp = inspect(engine)
    tables = set(insp.get_table_names())
    assert {
        "environments",
        "infrastructure_components",
        "dependencies",
        "simulations",
        "users",
        "alembic_version",
    }.issubset(tables)
    comp_cols = {col["name"] for col in insp.get_columns("infrastructure_components")}
    assert "recovery_hours_base" in comp_cols
    user_cols = {col["name"] for col in insp.get_columns("users")}
    assert {"mfa_enabled", "mfa_secret"}.issubset(user_cols)
    engine.dispose()


def test_settings_accepts_comma_separated_cors_origins() -> None:
    """Verify CORS_ORIGINS env values accept comma-separated strings for PaaS hosting."""
    parsed = Settings(cors_origins="https://app.example.com, http://localhost:5173")
    assert parsed.cors_origins == ["https://app.example.com", "http://localhost:5173"]


def test_copy_database_records_is_complete_and_idempotent(tmp_path: Path) -> None:
    """Verify copying seeded data and simulation records between two DBs works safely."""
    src_url = f"sqlite:///{(tmp_path / 'src.db').as_posix()}"
    dst_url = f"sqlite:///{(tmp_path / 'dst.db').as_posix()}"

    src_engine = create_engine(src_url)
    Base.metadata.create_all(bind=src_engine)
    with Session(src_engine) as db:
        env = seed_synthetic_campus(db)
        base_sim = SimulationRecord(
            environment_id=env.id,
            scenario_name="Base Run",
            rule_version="v1.0",
            input_configuration={"disruption": {"severity": 0.8}},
            simulation_results={"impact_summary": {"overall_impact_score": 40.0}},
        )
        db.add(base_sim)
        db.flush()
        iv_sim = SimulationRecord(
            environment_id=env.id,
            scenario_name="Intervention Run",
            rule_version="v1.0",
            baseline_simulation_id=base_sim.id,
            input_configuration={"interventions": [{"name": "Backup"}]},
            simulation_results={"impact_summary": {"overall_impact_score": 20.0}},
        )
        db.add(iv_sim)
        db.commit()
    src_engine.dispose()

    first_pass = copy_database_records(src_url, dst_url)
    assert first_pass == {
        "environments": 1,
        "components": 10,
        "dependencies": 14,
        "simulations": 2,
    }

    # Re-running copy must skip existing rows cleanly without duplicates
    second_pass = copy_database_records(src_url, dst_url)
    assert second_pass == {
        "environments": 0,
        "components": 0,
        "dependencies": 0,
        "simulations": 0,
    }

    dst_engine = create_engine(dst_url)
    with dst_engine.connect() as conn:
        env_count = conn.execute(text("SELECT COUNT(*) FROM environments")).scalar()
        sim_count = conn.execute(text("SELECT COUNT(*) FROM simulations")).scalar()
    assert env_count == 1
    assert sim_count == 2
    dst_engine.dispose()
