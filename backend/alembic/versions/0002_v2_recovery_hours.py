"""Add recovery_hours_base to infrastructure_components for v2.0 recovery modeling.

Revision ID: 0002_v2_recovery_hours
Revises: 0001_initial_schema
Create Date: 2026-12-17
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0002_v2_recovery_hours"
down_revision: Union[str, Sequence[str], None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("infrastructure_components") as batch_op:
        batch_op.add_column(
            sa.Column(
                "recovery_hours_base",
                sa.Float(),
                nullable=False,
                server_default="4.0",
            )
        )


def downgrade() -> None:
    with op.batch_alter_table("infrastructure_components") as batch_op:
        batch_op.drop_column("recovery_hours_base")
