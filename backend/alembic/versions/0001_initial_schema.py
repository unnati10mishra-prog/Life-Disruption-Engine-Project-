"""Initial LDE schema covering environments, components, dependencies, and simulations.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-16
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "environments",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("environment_type", sa.String(length=50), nullable=False),
        sa.Column("is_synthetic", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "infrastructure_components",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("environment_id", sa.String(length=36), nullable=False),
        sa.Column("code", sa.String(length=24), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("category", sa.String(length=40), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("operational_status", sa.String(length=24), nullable=False),
        sa.Column("criticality", sa.Integer(), nullable=False),
        sa.Column("capacity_label", sa.String(length=80), nullable=False),
        sa.Column("backup_capacity", sa.Float(), nullable=False),
        sa.Column("location_data", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "criticality >= 1 AND criticality <= 5",
            name="ck_criticality_range",
        ),
        sa.CheckConstraint(
            "backup_capacity >= 0.0 AND backup_capacity <= 1.0",
            name="ck_backup_range",
        ),
        sa.ForeignKeyConstraint(
            ["environment_id"],
            ["environments.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_infrastructure_components_category"),
        "infrastructure_components",
        ["category"],
        unique=False,
    )
    op.create_index(
        op.f("ix_infrastructure_components_environment_id"),
        "infrastructure_components",
        ["environment_id"],
        unique=False,
    )

    op.create_table(
        "dependencies",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("environment_id", sa.String(length=36), nullable=False),
        sa.Column("source_id", sa.String(length=36), nullable=False),
        sa.Column("dependent_id", sa.String(length=36), nullable=False),
        sa.Column("dependency_type", sa.String(length=40), nullable=False),
        sa.Column("dependency_strength", sa.Float(), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "source_id != dependent_id",
            name="ck_no_self_dependency",
        ),
        sa.CheckConstraint(
            "dependency_strength >= 0.0 AND dependency_strength <= 1.0",
            name="ck_strength_range",
        ),
        sa.ForeignKeyConstraint(
            ["dependent_id"],
            ["infrastructure_components.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["environment_id"],
            ["environments.id"],
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["source_id"],
            ["infrastructure_components.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "environment_id",
            "source_id",
            "dependent_id",
            "dependency_type",
            name="uq_env_source_dep_type",
        ),
    )
    op.create_index(
        op.f("ix_dependencies_dependent_id"),
        "dependencies",
        ["dependent_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_dependencies_environment_id"),
        "dependencies",
        ["environment_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_dependencies_source_id"),
        "dependencies",
        ["source_id"],
        unique=False,
    )

    op.create_table(
        "simulations",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("environment_id", sa.String(length=36), nullable=False),
        sa.Column("scenario_name", sa.String(length=160), nullable=False),
        sa.Column("rule_version", sa.String(length=24), nullable=False),
        sa.Column("baseline_simulation_id", sa.String(length=36), nullable=True),
        sa.Column("input_configuration", sa.JSON(), nullable=False),
        sa.Column("simulation_results", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["baseline_simulation_id"],
            ["simulations.id"],
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["environment_id"],
            ["environments.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_simulations_created_at"),
        "simulations",
        ["created_at"],
        unique=False,
    )
    op.create_index(
        op.f("ix_simulations_environment_id"),
        "simulations",
        ["environment_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_simulations_environment_id"), table_name="simulations")
    op.drop_index(op.f("ix_simulations_created_at"), table_name="simulations")
    op.drop_table("simulations")

    op.drop_index(op.f("ix_dependencies_source_id"), table_name="dependencies")
    op.drop_index(op.f("ix_dependencies_environment_id"), table_name="dependencies")
    op.drop_index(op.f("ix_dependencies_dependent_id"), table_name="dependencies")
    op.drop_table("dependencies")

    op.drop_index(
        op.f("ix_infrastructure_components_environment_id"),
        table_name="infrastructure_components",
    )
    op.drop_index(
        op.f("ix_infrastructure_components_category"),
        table_name="infrastructure_components",
    )
    op.drop_table("infrastructure_components")

    op.drop_table("environments")
