# LDE Simulation Rules Specification (Draft v1.0)

This document defines the transparent, rule-based cascading logic to be implemented in **Phase 4** inside `backend/app/simulation/`. Nothing is hardcoded or hidden behind machine learning.

## 1. Component Health & Status Mapping
Each infrastructure component tracks a continuous `operational_level` in `[0.0, 1.0]`:
- `0.85 - 1.00`: **Normal** (neutral grey)
- `0.40 - 0.84`: **Warning / Degraded** (muted amber)
- `0.00 - 0.39`: **Disrupted** (subdued brick red)
- `mitigated_by_intervention = true` (when an intervention buffers loss): **Recovered / Mitigated** (restrained green)

## 2. Initial Disruption (Step 0)
- Target component receives `initial_loss = severity` (where `severity` is in `[0.0, 1.0]`).
- Resulting level at Step 0: `max(0.0, 1.0 - initial_loss)`.

## 3. Dependency Propagation (Steps 1..N)
For each directed edge `source -> dependent` with `dependency_strength` in `[0.0, 1.0]`:
- `source_loss = 1.0 - source.operational_level`
- `raw_transmitted_stress = source_loss * dependency_strength`
- Note: A dependency alone does **not** guarantee total failure—a `0.5` strength link transmits at most half of the source's loss.

## 4. Backup Capacity & Interventions
Each component has `effective_backup = base_backup_capacity + intervention_backup_capacity` (clamped to `[0.0, 1.0]`):
- `net_stress = max(0.0, raw_transmitted_stress - effective_backup)`
- When a node has multiple incoming disrupted dependencies, stresses combine transparently (documented max/bounded combination rule in Phase 4) and clamp `operational_level` to `[0.0, 1.0]`.

## 5. Impact Analysis Metrics
- **Initially Disrupted Count**: Nodes targeted directly at Step 0.
- **Directly Affected Count**: Immediate neighbors (`hop = 1`) whose level dropped below `0.85`.
- **Indirectly Affected Count**: Downstream nodes (`hop >= 2`) whose level dropped below `0.85`.
- **Weighted Impact Score**: Sum of `(component_loss * criticality)` normalized transparently against total environment criticality weight, with every component's contribution printed in the trace.
