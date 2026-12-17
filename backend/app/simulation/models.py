"""Plain Python dataclasses for the simulation engine (no DB or HTTP coupling)."""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class SimComponent:
    id: str
    code: str
    name: str
    category: str
    criticality: int
    backup_capacity: float
    recovery_hours_base: float = 4.0


@dataclass(frozen=True)
class SimDependency:
    id: str
    source_id: str
    dependent_id: str
    dependency_type: str
    strength: float


@dataclass(frozen=True)
class SimDisruption:
    name: str
    target_component_id: str
    disruption_type: str
    severity: float
    start_step: int = 0
    duration_hours: float | None = None
    description: str = ""


@dataclass(frozen=True)
class SimIntervention:
    id: str
    name: str
    target_component_id: str
    intervention_type: str
    added_backup_capacity: float = 0.0
    notes: str = ""


@dataclass
class NodeStepState:
    component_id: str
    code: str
    name: str
    category: str
    operational_level: float
    status: str
    hop_distance: int | None
    mitigated_by_intervention: bool


@dataclass
class SimulationStep:
    step_index: int
    label: str
    changed_component_ids: list[str]
    states: list[NodeStepState]


@dataclass
class RecoveryTimelinePoint:
    hour: float
    recovered_count: int
    affected_remaining_count: int
    operational_score: float


@dataclass
class NodeImpactTrace:
    component_id: str
    code: str
    name: str
    category: str
    criticality: int
    hop_distance: int | None
    effect_scope: str  # "initial" | "direct" | "indirect" | "unaffected" | "mitigated"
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
    estimated_recovery_hours: float
    mitigated_by_intervention: bool
    contributing_sources: list[str]
    explanation: str


@dataclass
class ImpactSummary:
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
    estimated_full_recovery_hours: float
    formula_summary: str


@dataclass
class SimulationResult:
    rule_version: str
    is_hypothetical: bool
    disclaimer: str
    disruption: SimDisruption
    disruptions: list[SimDisruption]
    interventions: list[SimIntervention]
    steps: list[SimulationStep]
    node_traces: list[NodeImpactTrace]
    impact_summary: ImpactSummary
    recovery_timeline: list[RecoveryTimelinePoint]
    methodology_notes: list[str] = field(default_factory=list)
