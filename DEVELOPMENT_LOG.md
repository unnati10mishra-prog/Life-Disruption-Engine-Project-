# Development Log — Life Disruption Engine (LDE)

This log records architectural decisions, implementation phases, verification checks, and any adjustments made relative to `docs/SRS.pdf` (v1.0).

---

## 2026-12-12 — Phase 0: Inspection & Planning (Approved)

### Workspace & Environment Inspection
- Local project directory was empty (no existing files or `.git` repository).
- Remote GitHub repository (`unnati10mishra-prog/Life-Disruption-Engine-Project-`) was reachable and empty.
- Local runtime tools observed: Git `2.51.1`, Node `v24.11.1`, `npm.cmd` `11.7.0` (`npm.ps1` blocked by PowerShell execution policy), Python `3.13.14`, `pip` `26.1.2`.
- PostgreSQL and Docker were not installed on the local machine.

### Key Baseline Decisions Approved
1. **7-Phase Incremental Roadmap** following `Understand -> Plan -> Explain -> Implement -> Inspect -> Test -> Document`.
2. **Database Strategy (Staged)**: Start with **SQLite via SQLAlchemy** in Phases 1–4 for zero-friction local setup, while keeping SQLAlchemy schemas compatible with **PostgreSQL** for later transition.
3. **Frontend Stack**: **React 18 + TypeScript + Vite**, pinning React 18 so Three.js / React Three Fiber (`@react-three/fiber` v8), React Flow, and charting libraries remain cleanly compatible.
4. **3D Asset Strategy**: Start with procedural architectural massing blocks (concrete/glass/steel/asphalt materials and natural shadows) in Phases 2–5, with optional Blender `.glb` swaps later.
5. **Visual Identity**: Strictly restrained architectural neutrals (graphite, charcoal, stone grey, warm grey, muted ivory) with sparse status colours (neutral grey, muted amber, subdued brick red, restrained green).

---

## 2026-12-12 — Phase 1: Foundation Setup (Completed & Verified)
- Initialized Git repository on `main` and connected `origin` remote (`https://github.com/unnati10mishra-prog/Life-Disruption-Engine-Project-.git`).
- Created project directory layout (`docs/`, `backend/`, `frontend/`), `.gitignore`, `README.md`, `docs/ARCHITECTURE.md`, and `docs/SIMULATION_RULES.md`.
- Created Python virtual environment (`backend/.venv`) and installed FastAPI, Uvicorn, Pydantic, SQLAlchemy, Pytest, and HTTPX.
- Implemented `GET /api/health` in `backend/app/main.py` with SQLite connectivity check via SQLAlchemy (`backend/app/core/database.py`).
- Created minimal React 18 + TypeScript + Vite frontend shell (`frontend/src/App.tsx`) with architectural colour tokens (`frontend/src/styles/tokens.css`).
- **Verification**:
  - `pytest -v` in `backend/`: `1 passed` (`test_health_endpoint_returns_ok`).
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded cleanly (`dist/` generated in 1.14s).
- **Git**: Committed as `e1b244e` on `main`.
- **Note**: Place a copy of the SRS PDF at `docs/SRS.pdf` to keep the baseline specification tracked alongside the codebase.

---

## 2026-12-12 — Phase 2: Architectural UI Shell & Placeholder 3D Scene (Implemented & Build-Verified)
- Installed `three`, `@types/three`, `@react-three/fiber@^8`, and `@react-three/drei@^9` in `frontend/`.
- Added domain types (`frontend/src/types/lde.ts`) and a clearly labelled synthetic University Campus placeholder dataset (`frontend/src/data/syntheticCampusPlaceholder.ts`, 10 components and 14 directed dependencies).
- Implemented the 5-zone Engineering Command Centre layout (`frontend/src/styles/workspace.css`, `TopBar.tsx`, `LeftSidebar.tsx`, `RightInspector.tsx`, `BottomBar.tsx`) and placeholder views for all 10 SRS screens (`PlaceholderScreen.tsx`).
- Built the interactive 3D campus scene (`CampusScene3D.tsx`, `CampusGround.tsx`, `BuildingMesh.tsx`, `DependencyOverlay3D.tsx`, `materials.ts`) with natural daylighting, soft shadows, stone/concrete/glass/steel/asphalt materials, camera presets, and restrained status previews.
- **Verification**:
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`636 modules transformed`, built in `9.01s`; re-verified `9.42s` after CSS wrap polish).
- **Git**: Committed as `c55e5d1` on `main`.

---

## 2026-12-12 — Phase 3: Database & Infrastructure / Dependency Management (Implemented & Tested)
- **Backend Models & DB**:
  - Enabled SQLite `PRAGMA foreign_keys=ON` in `backend/app/core/database.py` so `ON DELETE CASCADE` behaves like PostgreSQL.
  - Added `Environment`, `InfrastructureComponent`, and `Dependency` ORM models (`backend/app/models/infrastructure.py`) with check constraints (`criticality` 1–5, `backup_capacity` 0–1, `dependency_strength` 0–1, `source_id != dependent_id`) and uniqueness constraints.
  - Added Pydantic v2 schemas (`backend/app/schemas/infrastructure.py`) and REST endpoints (`environments.py`, `components.py`, `dependencies.py`).
  - Added clearly labelled synthetic campus auto-seeder (`backend/app/seeds/campus_seed.py`) triggered on startup when empty and via `POST /api/environments/seed-campus`.
- **Frontend Persistence & 2D Graph**:
  - Installed `reactflow@^11` and created typed API client (`frontend/src/api/client.ts`).
  - Replaced static frontend placeholder loading with live database reads/writes across `TopBar.tsx`, `OverviewPage.tsx`, `EnvironmentsPage.tsx`, `InfrastructurePage.tsx`, `DependenciesPage.tsx`, and the `3D Workspace`.
- **Verification**:
  - `pytest -v` in `backend/`: `3 passed` (`test_health_endpoint_returns_ok`, `test_environment_component_dependency_lifecycle`, `test_seed_synthetic_campus_endpoint`).
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`665 modules transformed`, built in `16.91s`).
- **Git**: Committed as `b34f3f6` on `main`.

---

## 2026-12-12 — Phase 4: Transparent Simulation Engine (Implemented & Verified)
- Installed `networkx>=3.3,<4.0` in `backend/.venv` and updated `backend/requirements.txt`.
- Finalized transparent propagation math in `docs/SIMULATION_RULES.md` (bounded Noisy-OR multi-source stress combination, effective backup subtraction, step-by-step convergence, hop-based direct vs. indirect classification, and weighted criticality scoring).
- Implemented pure Python + NetworkX engine (`backend/app/simulation/models.py`, `backend/app/simulation/engine.py`) with zero database or HTTP coupling.
- Added Pydantic simulation schemas (`backend/app/schemas/simulation.py`) and `POST /api/environments/{env_id}/simulate` (`backend/app/api/simulations.py`).
- **Verification**:
  - `pytest -v` in `backend/`: `8 passed` (verified hand-calculated `A -> B -> C` values, soft-dependency non-failure, multi-source Noisy-OR + intervention mitigation, cycle convergence, reproducibility, and `/simulate` endpoint on the seeded campus).
- **Git**: Committed as `8fb46dd` on `main`.

---

## 2026-12-12 — Phase 5: 3D Integration & Live Simulation Visualisation (Implemented & Build-Verified)
- Extended `frontend/src/types/lde.ts` and `frontend/src/api/client.ts` with `runSimulation()` (`POST /api/environments/{id}/simulate`) and full simulation step/trace types.
- Implemented `DisruptionPage.tsx` (FR-04), `SimulationPage.tsx` (FR-05), and `ImpactPage.tsx` (FR-06) with mandatory hypothetical simulation disclaimers and full formula transparency.
- Integrated live step-by-step cascade playback (`Step 0..N`) into `BottomBar.tsx`, `RightInspector.tsx` (displaying exact rule explanations and contributing sources), and `CampusScene3D` via `App.tsx`.
- **Verification**:
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`668 modules transformed`, built in `15.02s`).
- **Git**: Committed as `3ebae5b` on `main`.

---

## 2026-12-12 — Phase 6: Interventions, Scenario Comparison, History & Reports (Implemented & Verified)
- Added `SimulationRecord` ORM model (`backend/app/models/simulation.py`) storing immutable input and result snapshots with `rule_version` and optional `baseline_simulation_id`.
- Extended `backend/app/api/simulations.py` with history saving on `/simulate`, `GET /api/environments/{env_id}/simulations`, `GET /api/simulations/{sim_id}`, and `DELETE /api/simulations/{sim_id}`.
- Added optional Intervention configuration to `DisruptionPage.tsx` (FR-07), implemented `ComparisonPage.tsx` (FR-08 side-by-side baseline vs. intervention rerun & comparison), `HistoryPage.tsx` (FR-09 reopen saved runs), and `buildAnalyticalReportMarkdown` (`frontend/src/utils/reportGenerator.ts`) for downloadable/printable reports (FR-10).
- **Verification**:
  - `pytest -v` in `backend/`: `9 passed` (including `test_save_reopen_and_compare_intervention_runs`).
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`670 modules transformed`, built in `19.88s`).
- **Git**: Committed as `90d2aaa` on `main`.

---

## 2026-12-12 — Phase 7: Final Testing, UI/Accessibility Polish & Documentation (Completed)
- Added `:focus-visible` keyboard outlines, responsive layout breakpoints (`max-width: 1100px`, `820px`), and `@media print` report styling in `frontend/src/styles/workspace.css`.
- Added vendor chunk splitting in `frontend/vite.config.ts` (`react-vendor`, `three-vendor`, `graph-vendor`).
- Added `backend/.env.example` (SQLite dev default & PostgreSQL production example) and updated `README.md` with full setup, test, and deployment instructions.
- **Final Verification (after all edits)**:
  - `pytest -v` in `backend/`: `9 passed` (`5.83s`) — covers `/api/health`, environment/component/dependency CRUD & cascades, campus seed, hand-calculated chain math, soft dependencies, Noisy-OR + interventions, cycle termination, and simulation history persistence/reopening.
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` passed with zero TypeScript errors (`670 modules transformed`, built in `14.34s`).







