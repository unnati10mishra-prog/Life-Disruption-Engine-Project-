"""Add mfa_enabled and mfa_secret columns to users for TOTP MFA.

Revision ID: 0004_v2_mfa
Revises: 0003_v2_users_auth
Create Date: 2026-12-17
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0004_v2_mfa"
down_revision: Union[str, Sequence[str], None] = "0003_v2_users_auth"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("users") as batch_op:
        batch_op.add_column(
            sa.Column(
                "mfa_enabled",
                sa.Boolean(),
                nullable=False,
                server_default=sa.false(),
            )
        )
        batch_op.add_column(
            sa.Column("mfa_secret", sa.String(length=64), nullable=True)
        )


def downgrade() -> None:
    with op.batch_alter_table("users") as batch_op:
        batch_op.drop_column("mfa_secret")
        batch_op.drop_column("mfa_enabled")
