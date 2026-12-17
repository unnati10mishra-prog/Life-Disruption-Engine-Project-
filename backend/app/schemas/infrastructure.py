"""Pydantic v2 request and response schemas for environments, components, and dependencies."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, model_validator

EnvironmentType = Literal["university_campus", "hospital", "city", "industrial"]

ComponentCategory = Literal[
    "power",
    "water",
    "network",
    "academic",
    "medical",
    "hostel",
    "transport",
    "emergency",
]

OperationalStatus = Literal["normal", "warning", "disrupted", "recovered"]

BuildingArchetype = Literal[
    "substation",
    "water_tower",
    "network_hub",
    "academic_block",
    "library",
    "hostel_wing",
    "medical_clinic",
    "transit_hub",
    "emergency_post",
]

DependencyType = Literal[
    "power_supply",
    "water_supply",
    "data_link",
    "physical_access",
    "operational",
]


class Location3DSchema(BaseModel):
    """3D architectural footprint, placement coordinates, and optional Blender .glb asset."""

    x: float = 0.0
    y: float = 0.0
    z: float = 0.0
    width: float = Field(default=6.0, gt=0.5, le=50.0)
    depth: float = Field(default=5.0, gt=0.5, le=50.0)
    height: float = Field(default=4.5, gt=0.5, le=60.0)
    rotationY: float = 0.0
    archetype: BuildingArchetype = "academic_block"
    modelUrl: str | None = Field(default=None, max_length=300)
    modelScale: float = Field(default=1.0, gt=0.05, le=20.0)


# --- Environment Schemas ---


class EnvironmentBase(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str = Field(default="", max_length=2000)
    environment_type: EnvironmentType = "university_campus"
    is_synthetic: bool = True


class EnvironmentCreate(EnvironmentBase):
    pass


class EnvironmentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    environment_type: EnvironmentType | None = None
    is_synthetic: bool | None = None


class EnvironmentRead(EnvironmentBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    created_at: datetime
    updated_at: datetime
    component_count: int = 0
    dependency_count: int = 0


# --- Infrastructure Component Schemas ---


class ComponentBase(BaseModel):
    code: str = Field(min_length=2, max_length=24)
    name: str = Field(min_length=2, max_length=160)
    category: ComponentCategory = "academic"
    description: str = Field(default="", max_length=2000)
    operational_status: OperationalStatus = "normal"
    criticality: int = Field(default=3, ge=1, le=5)
    capacity_label: str = Field(default="", max_length=80)
    backup_capacity: float = Field(default=0.0, ge=0.0, le=1.0)
    recovery_hours_base: float = Field(default=4.0, ge=0.25, le=240.0)
    location_data: Location3DSchema = Field(default_factory=Location3DSchema)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    code: str | None = Field(default=None, min_length=2, max_length=24)
    name: str | None = Field(default=None, min_length=2, max_length=160)
    category: ComponentCategory | None = None
    description: str | None = Field(default=None, max_length=2000)
    operational_status: OperationalStatus | None = None
    criticality: int | None = Field(default=None, ge=1, le=5)
    capacity_label: str | None = Field(default=None, max_length=80)
    backup_capacity: float | None = Field(default=None, ge=0.0, le=1.0)
    recovery_hours_base: float | None = Field(default=None, ge=0.25, le=240.0)
    location_data: Location3DSchema | None = None


class ComponentRead(ComponentBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    environment_id: str
    created_at: datetime


# --- Dependency Schemas ---


class DependencyBase(BaseModel):
    source_id: str
    dependent_id: str
    dependency_type: DependencyType = "operational"
    dependency_strength: float = Field(default=0.75, ge=0.0, le=1.0)
    description: str = Field(default="", max_length=1000)

    @model_validator(mode="after")
    def reject_self_dependency(self) -> "DependencyBase":
        if self.source_id == self.dependent_id:
            raise ValueError("A component cannot depend on itself (source_id == dependent_id).")
        return self


class DependencyCreate(DependencyBase):
    pass


class DependencyUpdate(BaseModel):
    dependency_type: DependencyType | None = None
    dependency_strength: float | None = Field(default=None, ge=0.0, le=1.0)
    description: str | None = Field(default=None, max_length=1000)


class DependencyRead(DependencyBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    environment_id: str
    created_at: datetime
