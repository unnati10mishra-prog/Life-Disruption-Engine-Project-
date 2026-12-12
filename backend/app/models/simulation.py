"""ORM model for persisted Simulation runs and frozen scenario snapshots (SRS Section 9)."""

import uuid
from datetime import datetime, timezone
from sqlalchemy import DateTime, ForeignKey, JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _new_uuid() -> str:
    return str(uuid.uuid4())


class SimulationRecord(Base):
    """Saved simulation run with immutable input and result snapshots for reproducibility."""

    __tablename__ = "simulations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    environment_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("environments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    scenario_name: Mapped[str] = mapped_column(String(160), nullable=False)
    rule_version: Mapped[str] = mapped_column(String(24), default="v1.0", nullable=False)
    baseline_simulation_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("simulations.id", ondelete="SET NULL"),
        nullable=True,
    )
    input_configuration: Mapped[dict] = mapped_column(JSON, nullable=False)
    simulation_results: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False, index=True
    )
