r"""
Idempotent data migration script: copies LDE records from SQLite into PostgreSQL.

Usage (from backend/ directory):
    .\.venv\Scripts\python.exe -m scripts.migrate_sqlite_to_postgres ^
        --source sqlite:///./lde_dev.db ^
        --target postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/lde_db
"""

import argparse
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import normalize_database_url
from app.core.database import Base
from app.models.infrastructure import (
    Dependency,
    Environment,
    InfrastructureComponent,
)
from app.models.simulation import SimulationRecord


def copy_database_records(source_url: str, target_url: str) -> dict[str, int]:
    """
    Copy environments, components, dependencies, and simulations from source to target.

    Existing primary-key IDs in target are skipped so the script can be re-run safely.
    """
    src_url = normalize_database_url(source_url)
    dst_url = normalize_database_url(target_url)

    src_engine = create_engine(src_url)
    dst_engine = create_engine(dst_url)

    # Ensure target schema exists
    Base.metadata.create_all(bind=dst_engine)

    SrcSession = sessionmaker(bind=src_engine)
    DstSession = sessionmaker(bind=dst_engine)

    counts = {
        "environments": 0,
        "components": 0,
        "dependencies": 0,
        "simulations": 0,
    }

    with SrcSession() as src_db, DstSession() as dst_db:
        # 1. Environments
        existing_env_ids = set(dst_db.scalars(select(Environment.id)).all())
        for row in src_db.scalars(select(Environment)).all():
            if row.id in existing_env_ids:
                continue
            dst_db.add(
                Environment(
                    id=row.id,
                    name=row.name,
                    description=row.description,
                    environment_type=row.environment_type,
                    is_synthetic=row.is_synthetic,
                    created_at=row.created_at,
                    updated_at=row.updated_at,
                )
            )
            counts["environments"] += 1
        dst_db.flush()

        # 2. Infrastructure Components
        existing_comp_ids = set(
            dst_db.scalars(select(InfrastructureComponent.id)).all()
        )
        for row in src_db.scalars(select(InfrastructureComponent)).all():
            if row.id in existing_comp_ids:
                continue
            dst_db.add(
                InfrastructureComponent(
                    id=row.id,
                    environment_id=row.environment_id,
                    code=row.code,
                    name=row.name,
                    category=row.category,
                    description=row.description,
                    operational_status=row.operational_status,
                    criticality=row.criticality,
                    capacity_label=row.capacity_label,
                    backup_capacity=row.backup_capacity,
                    location_data=row.location_data,
                    created_at=row.created_at,
                )
            )
            counts["components"] += 1
        dst_db.flush()

        # 3. Dependencies
        existing_dep_ids = set(dst_db.scalars(select(Dependency.id)).all())
        for row in src_db.scalars(select(Dependency)).all():
            if row.id in existing_dep_ids:
                continue
            dst_db.add(
                Dependency(
                    id=row.id,
                    environment_id=row.environment_id,
                    source_id=row.source_id,
                    dependent_id=row.dependent_id,
                    dependency_type=row.dependency_type,
                    dependency_strength=row.dependency_strength,
                    description=row.description,
                    created_at=row.created_at,
                )
            )
            counts["dependencies"] += 1
        dst_db.flush()

        # 4. Simulations (insert baselines before runs referencing baseline_simulation_id)
        existing_sim_ids = set(dst_db.scalars(select(SimulationRecord.id)).all())
        all_sims = list(
            src_db.scalars(
                select(SimulationRecord).order_by(SimulationRecord.created_at.asc())
            ).all()
        )
        all_sims.sort(key=lambda s: (s.baseline_simulation_id is not None, s.created_at))

        for row in all_sims:
            if row.id in existing_sim_ids:
                continue
            dst_db.add(
                SimulationRecord(
                    id=row.id,
                    environment_id=row.environment_id,
                    scenario_name=row.scenario_name,
                    rule_version=row.rule_version,
                    baseline_simulation_id=row.baseline_simulation_id,
                    input_configuration=row.input_configuration,
                    simulation_results=row.simulation_results,
                    created_at=row.created_at,
                )
            )
            counts["simulations"] += 1

        dst_db.commit()

    src_engine.dispose()
    dst_engine.dispose()
    return counts


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Copy LDE data from SQLite to PostgreSQL."
    )
    parser.add_argument(
        "--source",
        default="sqlite:///./lde_dev.db",
        help="Source SQLAlchemy URL (default: sqlite:///./lde_dev.db)",
    )
    parser.add_argument(
        "--target",
        required=True,
        help="Target PostgreSQL URL (e.g. postgresql+psycopg://postgres:pass@localhost:5432/lde_db)",
    )
    args = parser.parse_args()

    copied = copy_database_records(args.source, args.target)
    print("Migration complete. Copied new records:")
    for table_name, count in copied.items():
        print(f"  - {table_name}: {count}")


if __name__ == "__main__":
    main()
