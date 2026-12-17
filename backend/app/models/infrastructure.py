"""ORM models for Environments, Infrastructure Components, and Dependencies (SRS Section 9)."""

import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _new_uuid() -> str:
    return str(uuid.uuid4())


class Environment(Base):
    """A modeled real or synthetic system (e.g., university campus, hospital, city)."""

    __tablename__ = "environments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    environment_type: Mapped[str] = mapped_column(
        String(50), default="university_campus", nullable=False
    )
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    components: Mapped[list["InfrastructureComponent"]] = relationship(
        back_populates="environment",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    dependencies: Mapped[list["Dependency"]] = relationship(
        back_populates="environment",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class InfrastructureComponent(Base):
    """An individual service, utility, or facility inside an environment."""

    __tablename__ = "infrastructure_components"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    environment_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("environments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    code: Mapped[str] = mapped_column(String(24), nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    operational_status: Mapped[str] = mapped_column(
        String(24), default="normal", nullable=False
    )
    criticality: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    capacity_label: Mapped[str] = mapped_column(String(80), default="", nullable=False)
    backup_capacity: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    recovery_hours_base: Mapped[float] = mapped_column(Float, default=4.0, nullable=False)
    location_data: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )

    environment: Mapped["Environment"] = relationship(back_populates="components")

    __table_args__ = (
        CheckConstraint("criticality >= 1 AND criticality <= 5", name="ck_criticality_range"),
        CheckConstraint("backup_capacity >= 0.0 AND backup_capacity <= 1.0", name="ck_backup_range"),
        CheckConstraint("recovery_hours_base >= 0.25", name="ck_recovery_hours_positive"),
    )


class Dependency(Base):
    """A directed relationship where `dependent` relies on `source`."""

    __tablename__ = "dependencies"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_uuid)
    environment_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("environments.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    source_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("infrastructure_components.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    dependent_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("infrastructure_components.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    dependency_type: Mapped[str] = mapped_column(
        String(40), default="operational", nullable=False
    )
    dependency_strength: Mapped[float] = mapped_column(
        Float, default=0.75, nullable=False
    )
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )

    environment: Mapped["Environment"] = relationship(back_populates="dependencies")

    __table_args__ = (
        CheckConstraint("source_id != dependent_id", name="ck_no_self_dependency"),
        CheckConstraint(
            "dependency_strength >= 0.0 AND dependency_strength <= 1.0",
            name="ck_strength_range",
        ),
        UniqueConstraint(
            "environment_id",
            "source_id",
            "dependent_id",
            "dependency_type",
            name="uq_env_source_dep_type",
        ),
    )
