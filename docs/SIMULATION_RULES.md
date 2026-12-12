# LDE Simulation Rules Specification (v1.0 — Implemented in Phase 4)

This document defines the transparent, deterministic, rule-based cascading logic implemented in `backend/app/simulation/engine.py`. Nothing is hardcoded or hidden behind machine learning.

> **Disclaimer:** Every simulation result is a **hypothetical scenario output** based on modeled assumptions—not a verified real-world forecast.

## 1. Component Health & Status Mapping
Each infrastructure component tracks `operational_level` in `[0.0, 1.0]` (where `loss = 1.0 - operational_level`):
- `0.85 - 1.00`: **`normal`** (neutral grey)
- `0.40 - 0.84`: **`warning`** (muted amber)
- `0.00 - 0.39`: **`disrupted`** (subdued brick red)
- **`recovered`** (restrained green): Assigned when an active intervention buffers stress on a component so that it stays at or returns to `operational_level >= 0.85` (or visibly improves its status relative to baseline).

## 2. Initial Disruption (Step 0)
- Target component `T` receives `initial_loss = clamp(disruption.severity, 0.0, 1.0)`.
- If an active intervention directly targets `T` (e.g., emergency generator on `T`), `effective_direct_loss = max(0.0, initial_loss - intervention_backup_on_T)`.
- `T.operational_level = round(1.0 - effective_direct_loss, 4)`.

## 3. Dependency Propagation (Steps 1..N)
Using a directed graph `G(V, E)` built with **NetworkX**:
- For each incoming dependency `(u -> v)` with `strength` in `[0.0, 1.0]`:
  - `u_loss = 1.0 - u.operational_level`
  - `edge_stress = u_loss * strength`
- Multiple incoming stresses on node `v` combine via bounded **Noisy-OR union**:
  - `combined_raw_stress = 1.0 - prod(1.0 - edge_stress for each incoming edge)`
  - Notice: for 1 incoming edge, `combined_raw_stress == edge_stress` exactly; for multiple failing inputs, stress compounds monotonically without ever exceeding `1.0`.
- Backup capacity absorption:
  - `effective_backup = clamp(v.base_backup_capacity + intervention_backup_on_v, 0.0, 1.0)`
  - `net_stress = max(0.0, combined_raw_stress - effective_backup)`
- Node `v` takes `new_loss = max(direct_loss_on_v, net_stress)` and `operational_level = round(1.0 - new_loss, 4)`.
- Propagation repeats step-by-step until convergence (`max change < 0.001`) or `max_steps = 20`, guaranteeing finite termination even when dependency cycles exist.

## 4. Direct vs. Indirect Effect Classification
Using `nx.shortest_path_length(G, source=target_id)`:
- `hop == 0`: **Initially Disrupted** (`target_component_id`)
- `hop == 1` and `operational_level < 0.85`: **Directly Affected**
- `hop >= 2` and `operational_level < 0.85`: **Indirectly Affected**

## 5. Overall Impact Score (`0.0 – 100.0`)
- `weighted_loss = sum((1.0 - node.operational_level) * node.criticality for node in V)`
- `max_weight = sum(node.criticality for node in V)`
- `overall_impact_score = round((weighted_loss / max_weight) * 100.0, 2)`
- Every node's exact formula terms (`combined_raw_stress`, `effective_backup`, `net_stress`, contributing edges, and weighted contribution) are returned in the API trace.
