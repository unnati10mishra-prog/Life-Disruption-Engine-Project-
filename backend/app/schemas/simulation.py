"""Pydantic schemas for running simulations and inspecting impact results (v2.0)."""

from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field, model_validator

DisruptionCategory = Literal[
    "power_outage",
    "water_shortage",
    "network_failure",
    "equipment_fault",
    "physical_access",
    "weather_stress",
]

InterventionCategory = Literal[
    "backup_power",
    "alternative_water",
    "backup_connectivity",
    "extra_storage",
    "alternate_transport",
]


class DisruptionInput(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    target_component_id: str
    disruption_type: DisruptionCategory = "power_outage"
    severity: float = Field(ge=0.05, le=1.0)
    start_step: int = Field(default=0, ge=0, le=10)
    duration_hours: float | None = Field(default=None, gt=0)
    description: str = Field(default="", max_length=1000)


class InterventionInput(BaseModel):
    id: str = "iv-temp"
    name: str = Field(min_length=2, max_length=160)
    target_component_id: str
    intervention_type: InterventionCategory = "backup_power"
    added_backup_capacity: float = Field(ge=0.0, le=1.0)
    notes: str = Field(default="", max_length=500)


class SimulationRunRequest(BaseModel):
    scenario_name: str = Field(
        default="Hypothetical Scenario", min_length=2, max_length=160
    )
    disruption: DisruptionInput | None = None
    disruptions: list[DisruptionInput] = Field(default_factory=list)
    interventions: list[InterventionInput] = Field(default_factory=list)
    save: bool = True
    baseline_simulation_id: str | None = None

    @model_validator(mode="after")
    def ensure_at_least_one_disruption(self) -> "SimulationRunRequest":
        if not self.disruptions and self.disruption is None:
            raise ValueError(
                "Provide either `disruption` or a non-empty `disruptions` list."
            )
        if not self.disruptions and self.disruption is not None:
            self.disruptions = [self.disruption]
        elif self.disruptions and self.disruption is None:
            self.disruption = self.disruptions[0]
        return self


class NodeStepStateRead(BaseModel):
    component_id: str
    code: str
    name: str
    category: str
    operational_level: float
    status: str
    hop_distance: int | None
    mitigated_by_intervention: bool


class SimulationStepRead(BaseModel):
    step_index: int
    label: str
    changed_component_ids: list[str]
    states: list[NodeStepStateRead]


class RecoveryTimelinePointRead(BaseModel):
    hour: float
    recovered_count: int
    affected_remaining_count: int
    operational_score: float


class NodeImpactTraceRead(BaseModel):
    component_id: str
    code: str
    name: str
    category: str
    criticality: int
    hop_distance: int | None
    effect_scope: str
    initial_level: float
    final_level: float
    loss: float
    final_status: str
    raw_incoming_stress: float
    base_backup_capacity: float
    intervention_backup_capacity: float
    effective_backup_capacity: float
    net_stress: float
    weighted_impact_contribution: float
    estimated_recovery_hours: float = 0.0
    mitigated_by_intervention: bool
    contributing_sources: list[str]
    explanation: str


class ImpactSummaryRead(BaseModel):
    total_components: int
    initially_disrupted_count: int
    directly_affected_count: int
    indirectly_affected_count: int
    total_affected_count: int
    mitigated_count: int
    critical_services_affected: list[str]
    weighted_loss: float
    max_possible_weight: float
    overall_impact_score: float
    severity_band: str
    estimated_full_recovery_hours: float = 0.0
    formula_summary: str


class SimulationResultRead(BaseModel):
    simulation_id: str | None = None
    created_at: datetime | None = None
    baseline_simulation_id: str | None = None
    rule_version: str
    is_hypothetical: bool
    disclaimer: str
    scenario_name: str
    environment_id: str
    disruption: DisruptionInput
    disruptions: list[DisruptionInput] = Field(default_factory=list)
    interventions: list[InterventionInput]
    steps: list[SimulationStepRead]
    node_traces: list[NodeImpactTraceRead]
    impact_summary: ImpactSummaryRead
    recovery_timeline: list[RecoveryTimelinePointRead] = Field(default_factory=list)
    methodology_notes: list[str]


class SimulationHistorySummary(BaseModel):
    id: str
    environment_id: str
    scenario_name: str
    rule_version: str
    baseline_simulation_id: str | None
    disruption_name: str
    severity: float
    intervention_count: int
    overall_impact_score: float
    total_affected_count: int
    total_components: int
    created_at: datetime
