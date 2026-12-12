"""Transparent, deterministic NetworkX cascading simulation engine (Phase 4)."""

import math
import networkx as nx

from app.simulation.models import (
    ImpactSummary,
    NodeImpactTrace,
    NodeStepState,
    SimComponent,
    SimDependency,
    SimDisruption,
    SimIntervention,
    SimulationResult,
    SimulationStep,
)

RULE_VERSION = "v1.0"
AFFECTED_THRESHOLD = 0.85
DISRUPTED_THRESHOLD = 0.40
CONVERGENCE_EPSILON = 0.001
MAX_PROPAGATION_STEPS = 20


def _clamp(value: float, low: float = 0.0, high: float = 1.0) -> float:
    return max(low, min(high, value))


def classify_status(
    operational_level: float,
    mitigated_by_intervention: bool = False,
) -> str:
    """Map continuous operational level [0..1] to restrained LDE status."""
    if mitigated_by_intervention and operational_level >= AFFECTED_THRESHOLD:
        return "recovered"
    if operational_level >= AFFECTED_THRESHOLD:
        return "normal"
    if operational_level >= DISRUPTED_THRESHOLD:
        return "warning"
    return "disrupted"


def classify_severity_band(score: float) -> str:
    if score >= 60.0:
        return "Severe"
    if score >= 30.0:
        return "Substantial"
    if score >= 10.0:
        return "Moderate"
    if score > 0.0:
        return "Localized"
    return "Minimal"


def build_dependency_graph(
    components: list[SimComponent],
    dependencies: list[SimDependency],
) -> nx.DiGraph:
    """Construct a directed NetworkX graph from infrastructure components and links."""
    graph = nx.DiGraph()
    for comp in components:
        graph.add_node(comp.id, component=comp)

    for dep in dependencies:
        if dep.source_id in graph and dep.dependent_id in graph:
            # Support multiple edge types between two nodes by aggregating or storing list
            if graph.has_edge(dep.source_id, dep.dependent_id):
                existing = graph[dep.source_id][dep.dependent_id]["links"]
                existing.append(dep)
            else:
                graph.add_edge(dep.source_id, dep.dependent_id, links=[dep])

    return graph


def run_cascading_simulation(
    components: list[SimComponent],
    dependencies: list[SimDependency],
    disruption: SimDisruption,
    interventions: list[SimIntervention] | None = None,
) -> SimulationResult:
    """
    Execute a deterministic, transparent rule-based cascading simulation.

    Same inputs and rule version always produce identical, traceable results.
    """
    active_interventions = interventions or []
    graph = build_dependency_graph(components, dependencies)
    comp_by_id = {c.id: c for c in components}

    if disruption.target_component_id not in comp_by_id:
        raise ValueError(
            f"Target component '{disruption.target_component_id}' does not exist."
        )

    # Sum intervention backup capacity per target component
    intervention_backup_by_id: dict[str, float] = {c.id: 0.0 for c in components}
    for iv in active_interventions:
        if iv.target_component_id in intervention_backup_by_id:
            intervention_backup_by_id[iv.target_component_id] = _clamp(
                intervention_backup_by_id[iv.target_component_id]
                + iv.added_backup_capacity
            )

    # Shortest directed hop distance from initial disruption target
    hop_distances: dict[str, int] = nx.shortest_path_length(
        graph, source=disruption.target_component_id
    )

    # Track continuous operational levels and diagnostics per node
    levels: dict[str, float] = {c.id: 1.0 for c in components}
    raw_stress_by_node: dict[str, float] = {c.id: 0.0 for c in components}
    net_stress_by_node: dict[str, float] = {c.id: 0.0 for c in components}
    sources_by_node: dict[str, list[str]] = {c.id: [] for c in components}
    mitigated_flags: dict[str, bool] = {c.id: False for c in components}

    # --- Step 0: Apply initial disruption to target ---
    target_id = disruption.target_component_id
    raw_initial_loss = _clamp(disruption.severity)
    target_iv_backup = intervention_backup_by_id[target_id]
    effective_initial_loss = max(0.0, raw_initial_loss - target_iv_backup)

    if target_iv_backup > 0.0 and raw_initial_loss > 0.0:
        mitigated_flags[target_id] = True

    levels[target_id] = round(1.0 - effective_initial_loss, 4)
    raw_stress_by_node[target_id] = round(raw_initial_loss, 4)
    net_stress_by_node[target_id] = round(effective_initial_loss, 4)

    def _snapshot_states() -> list[NodeStepState]:
        return [
            NodeStepState(
                component_id=c.id,
                code=c.code,
                name=c.name,
                category=c.category,
                operational_level=levels[c.id],
                status=classify_status(levels[c.id], mitigated_flags[c.id]),
                hop_distance=hop_distances.get(c.id),
                mitigated_by_intervention=mitigated_flags[c.id],
            )
            for c in components
        ]

    steps: list[SimulationStep] = [
        SimulationStep(
            step_index=0,
            label=f"Step 0 — Initial disruption on {comp_by_id[target_id].code}",
            changed_component_ids=[target_id],
            states=_snapshot_states(),
        )
    ]

    # --- Steps 1..N: Synchronous wave propagation until convergence ---
    for step_idx in range(1, MAX_PROPAGATION_STEPS + 1):
        next_levels = dict(levels)
        changed_ids: list[str] = []

        for comp in components:
            cid = comp.id
            incoming_edges = list(graph.in_edges(cid, data=True))
            if not incoming_edges:
                continue

            # Bounded Noisy-OR combination of all incoming edge stresses
            survival_product = 1.0
            contributing: list[str] = []

            for src_id, _dst_id, edge_data in incoming_edges:
                src_loss = 1.0 - levels[src_id]
                if src_loss <= 0.0:
                    continue
                for link in edge_data["links"]:
                    edge_stress = _clamp(src_loss * link.strength)
                    if edge_stress > 0.0:
                        survival_product *= 1.0 - edge_stress
                        src_comp = comp_by_id[src_id]
                        contributing.append(
                            f"{src_comp.code} ({link.dependency_type}, "
                            f"loss {src_loss:.2f} × strength {link.strength:.2f} = {edge_stress:.2f})"
                        )

            combined_raw_stress = _clamp(1.0 - survival_product)
            iv_backup = intervention_backup_by_id[cid]
            effective_backup = _clamp(comp.backup_capacity + iv_backup)
            net_stress = max(0.0, combined_raw_stress - effective_backup)

            # Preserve direct hit if target is also part of a cycle
            direct_floor_loss = effective_initial_loss if cid == target_id else 0.0
            final_loss = _clamp(max(direct_floor_loss, net_stress))
            candidate_level = round(1.0 - final_loss, 4)

            if iv_backup > 0.0 and combined_raw_stress > 0.0:
                mitigated_flags[cid] = True

            raw_stress_by_node[cid] = round(combined_raw_stress, 4)
            net_stress_by_node[cid] = round(net_stress, 4)
            sources_by_node[cid] = contributing

            if not math.isclose(
                candidate_level, levels[cid], abs_tol=CONVERGENCE_EPSILON
            ):
                next_levels[cid] = candidate_level
                changed_ids.append(cid)

        levels = next_levels
        if not changed_ids:
            break

        steps.append(
            SimulationStep(
                step_index=step_idx,
                label=f"Step {step_idx} — Cascading propagation ({len(changed_ids)} updated)",
                changed_component_ids=changed_ids,
                states=_snapshot_states(),
            )
        )

    # --- Build transparent per-node traces & overall impact metrics ---
    node_traces: list[NodeImpactTrace] = []
    initially_disrupted_count = 0
    directly_affected_count = 0
    indirectly_affected_count = 0
    mitigated_count = 0
    critical_services_affected: list[str] = []
    weighted_loss = 0.0
    max_possible_weight = float(sum(c.criticality for c in components)) or 1.0

    for comp in components:
        cid = comp.id
        final_level = levels[cid]
        loss = round(1.0 - final_level, 4)
        hop = hop_distances.get(cid)
        iv_backup = intervention_backup_by_id[cid]
        eff_backup = _clamp(
            iv_backup if cid == target_id else comp.backup_capacity + iv_backup
        )
        mitigated = mitigated_flags[cid]
        status = classify_status(final_level, mitigated)
        is_affected = final_level < AFFECTED_THRESHOLD

        if cid == target_id and is_affected:
            scope = "initial"
            initially_disrupted_count += 1
        elif hop == 1 and is_affected:
            scope = "direct"
            directly_affected_count += 1
        elif hop is not None and hop >= 2 and is_affected:
            scope = "indirect"
            indirectly_affected_count += 1
        elif mitigated:
            scope = "mitigated"
        else:
            scope = "unaffected"

        if mitigated:
            mitigated_count += 1

        if is_affected and comp.criticality >= 4:
            critical_services_affected.append(f"{comp.code} ({comp.name})")

        weighted_contrib = round(loss * comp.criticality, 4)
        weighted_loss += weighted_contrib

        if cid == target_id:
            explanation = (
                f"Initial target of '{disruption.name}' (severity {raw_initial_loss:.2f}, "
                f"intervention buffer {iv_backup:.2f}) -> net loss {loss:.2f}."
            )
        elif sources_by_node[cid]:
            explanation = (
                f"Hop {hop}: raw incoming stress {raw_stress_by_node[cid]:.2f} "
                f"minus effective backup {eff_backup:.2f} (base {comp.backup_capacity:.2f} + "
                f"intervention {iv_backup:.2f}) -> net stress {net_stress_by_node[cid]:.2f}, "
                f"operational level {final_level:.2f}."
            )
        else:
            explanation = "No upstream disruption stress reached this component."

        node_traces.append(
            NodeImpactTrace(
                component_id=cid,
                code=comp.code,
                name=comp.name,
                category=comp.category,
                criticality=comp.criticality,
                hop_distance=hop,
                effect_scope=scope,
                initial_level=1.0,
                final_level=final_level,
                loss=loss,
                final_status=status,
                raw_incoming_stress=raw_stress_by_node[cid],
                base_backup_capacity=round(comp.backup_capacity, 4),
                intervention_backup_capacity=round(iv_backup, 4),
                effective_backup_capacity=round(eff_backup, 4),
                net_stress=net_stress_by_node[cid],
                weighted_impact_contribution=weighted_contrib,
                mitigated_by_intervention=mitigated,
                contributing_sources=sources_by_node[cid],
                explanation=explanation,
            )
        )

    overall_score = round((weighted_loss / max_possible_weight) * 100.0, 2)
    total_affected = (
        initially_disrupted_count
        + directly_affected_count
        + indirectly_affected_count
    )

    impact_summary = ImpactSummary(
        total_components=len(components),
        initially_disrupted_count=initially_disrupted_count,
        directly_affected_count=directly_affected_count,
        indirectly_affected_count=indirectly_affected_count,
        total_affected_count=total_affected,
        mitigated_count=mitigated_count,
        critical_services_affected=critical_services_affected,
        weighted_loss=round(weighted_loss, 4),
        max_possible_weight=max_possible_weight,
        overall_impact_score=overall_score,
        severity_band=classify_severity_band(overall_score),
        formula_summary=(
            f"Overall Impact Score = (weighted_loss {weighted_loss:.2f} / "
            f"total_criticality_weight {max_possible_weight:.0f}) × 100 = {overall_score:.2f}%"
        ),
    )

    return SimulationResult(
        rule_version=RULE_VERSION,
        is_hypothetical=True,
        disclaimer=(
            "HYPOTHETICAL SIMULATION OUTPUT — Generated from modeled dependency rules "
            "and synthetic/user-entered parameters. Not a real-time sensor alert or "
            "scientifically validated prediction."
        ),
        disruption=disruption,
        interventions=active_interventions,
        steps=steps,
        node_traces=node_traces,
        impact_summary=impact_summary,
        methodology_notes=[
            "Step 0 applies disruption severity to the target component (reduced by any direct intervention backup).",
            "Each subsequent step combines incoming dependency stresses via bounded Noisy-OR: 1 - prod(1 - source_loss * strength).",
            "Component effective backup (base_backup_capacity + intervention_backup) is subtracted before updating operational level.",
            "Propagation halts automatically when operational levels stabilize (< 0.001 delta) or after 20 steps, preventing cycle loops.",
        ],
    )
