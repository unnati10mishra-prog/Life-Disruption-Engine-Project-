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
- **Git**: Committed as `5327a59` and pushed Phases 1–7 to `origin/main`.

---

## 2026-12-16 — Post-MVP Upgrade: PostgreSQL & Alembic Readiness (Implemented & Verified)
- Installed `alembic>=1.14.0,<2.0.0` and `psycopg[binary]>=3.2.0,<4.0.0` in `backend/.venv` and updated `backend/requirements.txt`.
- Added `normalize_database_url()` (`backend/app/core/config.py`) to auto-convert `postgres://` / `postgresql://` URLs to `postgresql+psycopg://` and updated `database.py` (`pool_pre_ping=True`).
- Added Alembic configuration (`backend/alembic.ini`, `backend/alembic/env.py`) and initial migration (`backend/alembic/versions/0001_initial_schema.py`) covering all 4 tables.
- Added idempotent data copy script (`backend/scripts/migrate_sqlite_to_postgres.py`) and updated `README.md` + `backend/.env.example`.
- **Verification**:
  - `pytest -v` in `backend/`: `12 passed` (including `test_normalize_database_url_variants`, `test_alembic_initial_migration_creates_expected_tables`, `test_copy_database_records_is_complete_and_idempotent`).

---

## 2026-12-16 — Frontend Upgrade: Realistic Architectural 3D Materials & Campus Environment
- Upgraded `frontend/src/scene3d/materials.ts` with rich natural architectural materials (terracotta brick, warm sandstone, ivory limestone, cedar timber, slate-blue steel, anodized graphite, bronze mullions, moss turf, travertine plaza, and reflecting water) plus offline procedural `CanvasTexture`s for curtain-wall glass mullions, masonry coursing, and turf variation.
- Upgraded `CampusGround.tsx` with landscaped grass quads, curbed asphalt roadways with dashed lane markings, travertine courtyard plaza, reflecting water pool, campus streetlamps, and multi-cluster trees.
- Upgraded `BuildingMesh.tsx` with distinct architectural geometry per archetype (colonade fins & glass skylight on Library, medical cross & triage canopy on Medical Centre, cedar timber balconies on Hostels, ceramic insulators & safety bollards on Substation, lattice water tower, cantilevered glass Transit Hub, and microwave dish on Network/Emergency hubs).
- Replaced sharp dependency polylines with smooth `QuadraticBezierLine` arcs (`DependencyOverlay3D.tsx`), added an offline atmospheric sky dome and `<Environment>` lightformers (`CampusScene3D.tsx`) for realistic glass/steel reflections.
- **Verification**:
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`670 modules transformed`, `9.38s`).
  - Live browser inspection on `http://localhost:5173/`: `0` console/WebGL errors, all API requests `200 OK`.

---

## 2026-12-16 — Frontend Command Centre Overhaul (Typography, HUDs, Meters & Auto-Cascade Playback)
- Upgraded typography (`Inter` + `JetBrains Mono`), deep layered charcoal/graphite palette, and brushed architectural brass/ivory hairline accents (`index.html`, `tokens.css`, `workspace.css`).
- Added custom minimalist 1.5px vector icons (`frontend/src/components/icons/ArchIcons.tsx`).
- Enhanced `TopBar.tsx`, `LeftSidebar.tsx` (5-pip criticality & health meters), `RightInspector.tsx` (operational & backup gauges + dependency strength bars), and `BottomBar.tsx` (**Play/Pause Cascade** step animation).
- Added pulsing disruption ground ring + rooftop solar panels in `BuildingMesh.tsx`, connecting pedestrian walkways in `CampusGround.tsx`, and a floating active-simulation HUD card + compass badge in `App.tsx`.
- Fixed TopBar selector spacing and defaulted initial asset selection to the highest-connectivity upstream hub (`PWR-01`).
- **Verification**:
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`671 modules transformed`, `10.82s`).
  - Live browser inspection on `http://localhost:5173/`: `0` console/network errors across 50 requests including live simulation run.

---

## 2026-12-16 — Multi-Environment Presets (Hospital, City District, Industrial Zone)
- Refactored synthetic seeding into `backend/app/seeds/presets.py` with 4 complete, clearly labelled synthetic environments:
  - `university_campus` (10 assets, 14 links)
  - `hospital` (8 assets, 12 links)
  - `city` (9 assets, 12 links)
  - `industrial` (7 assets, 9 links)
- Added `POST /api/environments/seed/{preset}` in `backend/app/api/environments.py` and seeded all 4 presets on empty DB startup (`backend/app/main.py`).
- Upgraded `EnvironmentsPage.tsx` with 1-click preset generation cards for all 4 domains.
- **Verification**:
  - `pytest -v` in `backend/`: `13 passed` (`4.28s`), including `test_seed_multiple_environment_presets`.
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`671 modules transformed`, `9.46s`).
- **Git**: Committed as `00e32ee` and pushed to `origin/main`.

---

## 2026-12-17 — v2.0 Phase A: Recovery-Time Modeling & Multi-Disruption Engine (Implemented & Verified)
- Added `recovery_hours_base` to `InfrastructureComponent` (`backend/app/models/infrastructure.py`), Alembic migration `0002_v2_recovery_hours.py`, and safe additive SQLite column upgrade in `init_db()`.
- Upgraded simulation engine (`backend/app/simulation/engine.py`, `models.py`, `docs/SIMULATION_RULES.md` to `v2.0`) to support simultaneous multi-disruption scenarios and transparent rule-based recovery-time estimation (`own_repair + max_upstream_wait`, plus hourly `recovery_timeline` checkpoints).
- Upgraded `DisruptionPage.tsx` (stage multiple simultaneous disruptions), `InfrastructurePage.tsx` (`Base Recovery hrs`), `RightInspector.tsx`, `ImpactPage.tsx`, and `ComparisonPage.tsx` with `RecoveryTimelineChart.tsx` (SVG recovery curve & baseline-vs-intervention recovery comparison).
- **Verification**:
  - `pytest -v` in `backend/`: `16 passed` (`6.39s`), including `test_hand_calculated_recovery_time_with_upstream_wait`, `test_simultaneous_multi_disruption_and_intervention_recovery_speedup`, and `test_multi_disruption_endpoint_returns_recovery_timeline`.
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`672 modules transformed`, `12.79s`).
- **Git**: Committed as `2e4896a` and pushed to `origin/main`.

---

## 2026-12-17 — v2.0 Phase B: Interactive 3D Placement & Custom Blender (.glb) Support (Implemented & Verified)
- Extended `Location3DSchema` (`backend/app/schemas/infrastructure.py`) and `Location3D` (`frontend/src/types/lde.ts`) with optional `modelUrl` and `modelScale`.
- Created safe `GlbBuildingModel.tsx` (`ErrorBoundary` + `Suspense` + shadow-enabled `useGLTF` cloning) with automatic architectural massing fallback, plus `frontend/public/models/README.md` Blender export guide.
- Added **Edit 3D Layout** mode (`Move` / `Rotate` `<TransformControls>` gizmo with 0.5m / 15° snap and `OrbitControls` lock while dragging) in `CampusScene3D.tsx`, `BuildingMesh.tsx`, and `App.tsx`, plus exact coordinate/rotation/`.glb` editor in `RightInspector.tsx` and `InfrastructurePage.tsx`.
- **Verification**:
  - `pytest -v` in `backend/`: `17 passed` (`5.87s`), including `test_component_custom_glb_and_rotation_persists`.
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`673 modules transformed`, `12.72s`).
- **Git**: Committed as `14b5013` and pushed to `origin/main`.

---

## 2026-12-17 — v2.0 Phase C: User Accounts & SRS Role Permissions (Implemented & Verified)
- Installed `PyJWT>=2.9.0,<3.0.0` and added salted PBKDF2-HMAC-SHA256 password hashing + JWT auth & RBAC dependencies (`backend/app/core/security.py`).
- Added `User` ORM model (`backend/app/models/user.py`), Alembic migration `0003_v2_users_auth.py`, auth schemas (`backend/app/schemas/auth.py`), `/api/auth/*` + `/api/users` endpoints (`backend/app/api/auth.py`), and demo role seeder (`backend/app/seeds/user_seed.py`).
- Enforced SRS Section 2 permissions across all routers (`admin` for Environment/Component/Dependency CRUD & role updates; `admin`/`analyst` for simulations & history writes; all signed-in roles including `decision_maker` for read-only inspection).
- Added `LoginPage.tsx` (with 1-click Demo Role sign-in + self-registration), role badge & Sign Out in `TopBar.tsx`, Admin Team Role Manager in `EnvironmentsPage.tsx`, and token injection in `api/client.ts`.
- **Verification**:
  - `pytest -v` in `backend/`: `20 passed` (`10.41s`), including `test_unauthenticated_requests_rejected_while_health_is_public`, `test_registration_rejects_admin_escalation_and_allows_analyst`, and `test_role_permissions_enforced_across_admin_analyst_and_decision_maker`.
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`674 modules transformed`, `9.70s`).
- **Git**: Committed as `561b079` and pushed to `origin/main`.

---

## 2026-12-17 — v2.0 Phase D: PostgreSQL & Cloud Deployment Packaging (Completed & Verified)
- Added `VITE_API_BASE_URL` support (`frontend/src/api/client.ts`, `frontend/src/vite-env.d.ts`, `frontend/.env.example`) and comma-separated `CORS_ORIGINS` parsing (`backend/app/core/config.py`) for split static/API deployments.
- Added containerized deployment files (`backend/Dockerfile`, `backend/.dockerignore`, `frontend/Dockerfile`, `frontend/.dockerignore`, `frontend/nginx.conf`, `docker-compose.yml` with PostgreSQL 16 + Alembic startup).
- Added Render Blueprint (`render.yaml`) and complete deployment guide (`docs/DEPLOYMENT.md`), and updated `README.md` and `backend/.env.example`.
- **Verification (after all final edits)**:
  - `pytest -v` in `backend/`: `21 passed` (`7.93s`), including Alembic full `0001 -> 0003` migration verification (`users`, `environments`, `infrastructure_components.recovery_hours_base`, `dependencies`, `simulations`) and comma-separated `CORS_ORIGINS` parsing.
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`674 modules transformed`, `16.17s`).
- **Git**: Committed as `e2f5643` and pushed to `origin/main`.

---

## 2026-12-17 — Auth Upgrade: Live Password Strength & TOTP MFA (Implemented & Verified)
- Installed `qrcode>=8.0,<9.0` and implemented RFC 6238 TOTP + SVG QR code generation (`backend/app/core/mfa.py`).
- Added `mfa_enabled` and `mfa_secret` on `User` (`backend/app/models/user.py`), Alembic migration `0004_v2_mfa.py`, and safe SQLite column upgrade in `init_db()`.
- Enforced password complexity (`>= 8` chars + letters + digits) on registration (`backend/app/schemas/auth.py`), token scope separation (`access` vs `mfa_pending` in `security.py`), and `/auth/mfa/setup`, `/enable`, `/verify`, `/disable` endpoints (`backend/app/api/auth.py`).
- Added live 4-segment Password Strength meter + 5-criteria checklist (`utils/passwordStrength.ts`, `LoginPage.tsx`), Show/Hide toggle, 2-step MFA code screen on login, and `MfaSecurityModal.tsx` accessible from `TopBar.tsx` (`MFA: ON/OFF`).
- **Verification**:
  - `pytest -v` in `backend/`: `23 passed` (`13.70s`), including `test_registration_enforces_password_complexity`, `test_totp_mfa_setup_enable_2step_login_and_disable`, and `0004_v2_mfa` migration check.
  - `npm.cmd --prefix frontend run build`: `tsc -b && vite build` succeeded (`676 modules transformed`, `17.52s`).
















