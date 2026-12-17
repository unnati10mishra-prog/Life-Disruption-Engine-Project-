"""Transparent, deterministic NetworkX cascading simulation engine (v2.0)."""

import math
import networkx as nx

from app.simulation.models import (
    ImpactSummary,
    NodeImpactTrace,
    NodeStepState,
    RecoveryTimelinePoint,
    SimComponent,
    SimDependency,
    SimDisruption,
    SimIntervention,
    SimulationResult,
    SimulationStep,
)

RULE_VERSION = "v2.0"
AFFECTED_THRESHOLD = 0.85
DISRUPTED_THRESHOLD = 0.40
CONVERGENCE_EPSILON = 0.001
MAX_PROPAGATION_STEPS = 20
UPSTREAM_RECOVERY_WAIT_THRESHOLD = 0.50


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
            if graph.has_edge(dep.source_id, dep.dependent_id):
                existing = graph[dep.source_id][dep.dependent_id]["links"]
                existing.append(dep)
            else:
                graph.add_edge(dep.source_id, dep.dependent_id, links=[dep])

    return graph


def _compute_multi_source_hops(
    graph: nx.DiGraph, target_ids: list[str]
) -> dict[str, int]:
    """Return shortest directed hop distance from ANY initially disrupted target."""
    min_hops: dict[str, int] = {}
    for tid in target_ids:
        lengths = nx.shortest_path_length(graph, source=tid)
        for node_id, dist in lengths.items():
            if node_id not in min_hops or dist < min_hops[node_id]:
                min_hops[node_id] = dist
    return min_hops


def _estimate_recovery_hours(
    components: list[SimComponent],
    graph: nx.DiGraph,
    levels: dict[str, float],
    intervention_backup_by_id: dict[str, float],
) -> dict[str, float]:
    """
    Estimate rule-based recovery time (hours) per component.

    - Unaffected nodes (level >= 0.85) require 0.0 hours.
    - Degraded nodes incur own_repair = recovery_hours_base * loss * speedup_factor.
    - Downstream nodes also wait for degraded critical upstream suppliers (strength >= 0.50).
    - Bounded relaxation (max 20 passes) handles cyclic graphs safely.
    """
    own_repair: dict[str, float] = {}
    recovery_hours: dict[str, float] = {}

    for comp in components:
        loss = 1.0 - levels[comp.id]
        if levels[comp.id] >= AFFECTED_THRESHOLD:
            own_repair[comp.id] = 0.0
            recovery_hours[comp.id] = 0.0
            continue

        iv_backup = intervention_backup_by_id[comp.id]
        speedup_factor = max(0.60, 1.0 - iv_backup * 0.40)
        repair = round(comp.recovery_hours_base * loss * speedup_factor, 2)
        own_repair[comp.id] = repair
        recovery_hours[comp.id] = repair

    # Propagate upstream dependency recovery wait cleanly
    for _ in range(MAX_PROPAGATION_STEPS):
        changed = False
        for comp in components:
            cid = comp.id
            if levels[cid] >= AFFECTED_THRESHOLD:
                continue

            max_upstream_wait = 0.0
            for src_id, _dst_id, edge_data in graph.in_edges(cid, data=True):
                if levels[src_id] >= AFFECTED_THRESHOLD:
                    continue
                for link in edge_data["links"]:
                    if link.strength >= UPSTREAM_RECOVERY_WAIT_THRESHOLD:
                        wait = recovery_hours[src_id] * link.strength
                        if wait > max_upstream_wait:
                            max_upstream_wait = wait

            candidate = round(own_repair[cid] + max_upstream_wait, 2)
            if abs(candidate - recovery_hours[cid]) > 0.01:
                recovery_hours[cid] = candidate
                changed = True

        if not changed:
            break

    return recovery_hours


def _build_recovery_timeline(
    components: list[SimComponent],
    levels: dict[str, float],
    recovery_hours: dict[str, float],
) -> list[RecoveryTimelinePoint]:
    """Sample operational recovery curve from hour 0 through full restoration."""
    max_hours = max(recovery_hours.values(), default=0.0)
    total_weight = float(sum(c.criticality for c in components)) or 1.0

    if max_hours <= 0.0:
        return [
            RecoveryTimelinePoint(
                hour=0.0,
                recovered_count=len(components),
                affected_remaining_count=0,
                operational_score=100.0,
            )
        ]

    checkpoints = sorted(
        {
            0.0,
            *[round(max_hours * (i / 8.0), 2) for i in range(1, 8)],
            round(max_hours, 2),
        }
    )

    timeline: list[RecoveryTimelinePoint] = []
    for hr in checkpoints:
        remaining_weighted_loss = 0.0
        affected_remaining = 0
        for comp in components:
            cid = comp.id
            node_rec = recovery_hours[cid]
            if levels[cid] >= AFFECTED_THRESHOLD or hr >= node_rec:
                lvl_at_hr = 1.0
            elif node_rec > 0:
                progress = _clamp(hr / node_rec)
                lvl_at_hr = levels[cid] + (1.0 - levels[cid]) * progress
            else:
                lvl_at_hr = 1.0

            if lvl_at_hr < AFFECTED_THRESHOLD:
                affected_remaining += 1
            remaining_weighted_loss += (1.0 - lvl_at_hr) * comp.criticality

        op_score = round(
            (1.0 - remaining_weighted_loss / total_weight) * 100.0, 2
        )
        timeline.append(
            RecoveryTimelinePoint(
                hour=hr,
                recovered_count=len(components) - affected_remaining,
                affected_remaining_count=affected_remaining,
                operational_score=op_score,
            )
        )

    return timeline


def run_cascading_simulation(
    components: list[SimComponent],
    dependencies: list[SimDependency],
    disruption: SimDisruption | None = None,
    interventions: list[SimIntervention] | None = None,
    disruptions: list[SimDisruption] | None = None,
) -> SimulationResult:
    """
    Execute a deterministic, transparent rule-based cascading simulation.

    Accepts either a single `disruption` or a list of simultaneous `disruptions`.
    """
    active_disruptions: list[SimDisruption] = list(disruptions or [])
    if disruption is not None and not active_disruptions:
        active_disruptions = [disruption]
    if not active_disruptions:
        raise ValueError("At least one disruption must be provided.")

    primary_disruption = active_disruptions[0]
    active_interventions = interventions or []
    graph = build_dependency_graph(components, dependencies)
    comp_by_id = {c.id: c for c in components}

    for d in active_disruptions:
        if d.target_component_id not in comp_by_id:
            raise ValueError(
                f"Target component '{d.target_component_id}' does not exist."
            )

    # Sum intervention backup capacity per target component
    intervention_backup_by_id: dict[str, float] = {c.id: 0.0 for c in components}
    for iv in active_interventions:
        if iv.target_component_id in intervention_backup_by_id:
            intervention_backup_by_id[iv.target_component_id] = _clamp(
                intervention_backup_by_id[iv.target_component_id]
                + iv.added_backup_capacity
            )

    # Combine simultaneous direct hits on the same target via Noisy-OR
    direct_survival_by_target: dict[str, float] = {}
    disruption_names_by_target: dict[str, list[str]] = {}
    for d in active_disruptions:
        tid = d.target_component_id
        sev = _clamp(d.severity)
        direct_survival_by_target[tid] = (
            direct_survival_by_target.get(tid, 1.0) * (1.0 - sev)
        )
        disruption_names_by_target.setdefault(tid, []).append(
            f"{d.name} ({sev:.2f})"
        )

    target_ids = list(direct_survival_by_target.keys())
    hop_distances = _compute_multi_source_hops(graph, target_ids)

    levels: dict[str, float] = {c.id: 1.0 for c in components}
    raw_stress_by_node: dict[str, float] = {c.id: 0.0 for c in components}
    net_stress_by_node: dict[str, float] = {c.id: 0.0 for c in components}
    sources_by_node: dict[str, list[str]] = {c.id: [] for c in components}
    mitigated_flags: dict[str, bool] = {c.id: False for c in components}
    direct_floor_loss_by_id: dict[str, float] = {c.id: 0.0 for c in components}

    # --- Step 0: Apply all initial disruptions simultaneously ---
    for tid, survival in direct_survival_by_target.items():
        raw_initial_loss = _clamp(1.0 - survival)
        target_iv_backup = intervention_backup_by_id[tid]
        effective_initial_loss = max(0.0, raw_initial_loss - target_iv_backup)

        if target_iv_backup > 0.0 and raw_initial_loss > 0.0:
            mitigated_flags[tid] = True

        direct_floor_loss_by_id[tid] = effective_initial_loss
        levels[tid] = round(1.0 - effective_initial_loss, 4)
        raw_stress_by_node[tid] = round(raw_initial_loss, 4)
        net_stress_by_node[tid] = round(effective_initial_loss, 4)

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

    target_codes = ", ".join(comp_by_id[tid].code for tid in target_ids)
    steps: list[SimulationStep] = [
        SimulationStep(
            step_index=0,
            label=f"Step 0 — Initial disruption on {target_codes}",
            changed_component_ids=target_ids,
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

            direct_floor = direct_floor_loss_by_id[cid]
            final_loss = _clamp(max(direct_floor, net_stress))
            candidate_level = round(1.0 - final_loss, 4)

            if iv_backup > 0.0 and combined_raw_stress > 0.0:
                mitigated_flags[cid] = True

            raw_stress_by_node[cid] = round(
                max(direct_floor, combined_raw_stress), 4
            )
            net_stress_by_node[cid] = round(max(direct_floor, net_stress), 4)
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

    # --- Recovery-time estimation & timeline curve (v2.0) ---
    recovery_hours = _estimate_recovery_hours(
        components=components,
        graph=graph,
        levels=levels,
        intervention_backup_by_id=intervention_backup_by_id,
    )
    recovery_timeline = _build_recovery_timeline(
        components=components,
        levels=levels,
        recovery_hours=recovery_hours,
    )
    estimated_full_recovery = round(max(recovery_hours.values(), default=0.0), 2)

    # --- Build transparent per-node traces & overall impact metrics ---
    node_traces: list[NodeImpactTrace] = []
    initially_disrupted_count = 0
    directly_affected_count = 0
    indirectly_affected_count = 0
    mitigated_count = 0
    critical_services_affected: list[str] = []
    weighted_loss = 0.0
    max_possible_weight = float(sum(c.criticality for c in components)) or 1.0
    target_set = set(target_ids)

    for comp in components:
        cid = comp.id
        final_level = levels[cid]
        loss = round(1.0 - final_level, 4)
        hop = hop_distances.get(cid)
        iv_backup = intervention_backup_by_id[cid]
        eff_backup = _clamp(
            iv_backup if cid in target_set else comp.backup_capacity + iv_backup
        )
        mitigated = mitigated_flags[cid]
        status = classify_status(final_level, mitigated)
        is_affected = final_level < AFFECTED_THRESHOLD

        if cid in target_set and is_affected:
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
        est_rec = recovery_hours[cid]

        if cid in target_set:
            hit_list = ", ".join(disruption_names_by_target[cid])
            explanation = (
                f"Initial target of [{hit_list}] (intervention buffer {iv_backup:.2f}) "
                f"-> net loss {loss:.2f}, est. recovery {est_rec:.1f}h."
            )
        elif sources_by_node[cid]:
            explanation = (
                f"Hop {hop}: raw incoming stress {raw_stress_by_node[cid]:.2f} "
                f"minus effective backup {eff_backup:.2f} (base {comp.backup_capacity:.2f} + "
                f"intervention {iv_backup:.2f}) -> net stress {net_stress_by_node[cid]:.2f}, "
                f"level {final_level:.2f}, est. recovery {est_rec:.1f}h."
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
                estimated_recovery_hours=est_rec,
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
        estimated_full_recovery_hours=estimated_full_recovery,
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
        disruption=primary_disruption,
        disruptions=active_disruptions,
        interventions=active_interventions,
        steps=steps,
        node_traces=node_traces,
        impact_summary=impact_summary,
        recovery_timeline=recovery_timeline,
        methodology_notes=[
            "Step 0 applies all configured disruptions simultaneously (combining multiple hits on the same node via Noisy-OR, reduced by direct intervention backup).",
            "Each subsequent step combines incoming dependency stresses via bounded Noisy-OR: 1 - prod(1 - source_loss * strength).",
            "Component effective backup (base_backup_capacity + intervention_backup) is subtracted before updating operational level.",
            "Estimated recovery hours combine component repair effort (recovery_hours_base × loss × intervention speedup) plus upstream dependency wait for links with strength >= 0.50.",
        ],
    )
