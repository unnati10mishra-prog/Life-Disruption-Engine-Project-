# Life Disruption Engine (LDE)

A multi-environment infrastructure disruption simulation platform with a realistic **3D architectural digital-twin interface**, transparent **NetworkX** cascading rule engine, intervention modelling, and analytical reporting.

> **Disclaimer:** LDE is a decision-support and scenario-exploration tool. All initial demonstrations (starting with Northbridge University Campus) use synthetic, hypothetical data and transparent deterministic rules—not real-time sensor telemetry or predictive machine learning.

---

## Core Capabilities (MVP Complete)

- **Environment Management (FR-01):** Create, edit, open, and delete multi-environment models (University Campus, Hospital, City, Industrial), plus one-click synthetic campus seeding.
- **Infrastructure & Dependency Modelling (FR-02 / FR-03):** Manage assets with criticality (`1–5`), backup buffers (`0–100%`), and 3D footprints; define directed dependencies with strength (`0.0–1.0`) and inspect them on an interactive **2D Dependency Graph** (React Flow) and **3D Workspace**.
- **Transparent Cascading Simulation (FR-04 / FR-05 / FR-06):** Configure hypothetical disruptions, propagate direct and indirect effects via bounded Noisy-OR rules in NetworkX, scrub step-by-step cascades (`Step 0..N`) in 3D, and audit every formula input.
- **Interventions, Comparison & History (FR-07 / FR-08 / FR-09 / FR-10):** Test mitigation measures (backup power, water, connectivity, storage, transport), compare Baseline vs. Intervention runs side-by-side, reopen frozen historical snapshots, and export/print clearly labelled Markdown reports.

---

## Repository Structure

```text
Life-Disruption-Engine-Project-/
├── docs/
│   ├── ARCHITECTURE.md        # System layer boundaries & data flow
│   ├── SIMULATION_RULES.md    # Documented mathematical propagation rules
│   └── SRS.pdf                # Place baseline SRS v1.0 PDF here
├── backend/
│   ├── .env.example           # SQLite (dev) and PostgreSQL (prod) config template
│   ├── requirements.txt       # Python dependencies
│   ├── app/
│   │   ├── api/               # FastAPI REST endpoints
│   │   ├── core/              # Settings & SQLAlchemy engine
│   │   ├── models/            # Environment, Component, Dependency, Simulation tables
│   │   ├── schemas/           # Pydantic v2 validation schemas
│   │   ├── seeds/             # Synthetic University Campus seeder
│   │   └── simulation/        # Pure Python + NetworkX simulation engine
│   └── tests/                 # Automated pytest suite
├── frontend/
│   ├── src/
│   │   ├── api/               # Typed FastAPI client
│   │   ├── components/layout/ # 5-zone Engineering Command Centre UI
│   │   ├── pages/             # All 10 SRS screens
│   │   ├── scene3d/           # Three.js / React Three Fiber architectural 3D scene
│   │   ├── styles/            # Restrained architectural tokens & layout CSS
│   │   ├── types/             # Shared TypeScript domain interfaces
│   │   └── utils/             # Analytical Markdown report generator
└── DEVELOPMENT_LOG.md         # Chronological record of phases, decisions & tests
```

---

## Local Setup & Running

### 1. Backend (Python + FastAPI)
```powershell
cd "D:\Important document\Life Disruption engine Project\backend"
.\.venv\Scripts\uvicorn.exe app.main:app --reload
```
- Health check: `http://127.0.0.1:8000/api/health`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`

### 2. Frontend (React + TypeScript + Vite)
```powershell
cd "D:\Important document\Life Disruption engine Project\frontend"
npm.cmd run dev
```
- App URL: `http://localhost:5173`

---

## Running Automated Tests & Production Build

### Backend Tests (`pytest`)
```powershell
cd "D:\Important document\Life Disruption engine Project\backend"
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Type-Check & Production Build
```powershell
cd "D:\Important document\Life Disruption engine Project\frontend"
npm.cmd run build
```

---

## Switching to PostgreSQL for Deployment

1. Provision a PostgreSQL database and install `psycopg[binary]` inside `backend/.venv`.
2. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL=postgresql+psycopg://user:password@host:5432/lde_db`.
3. Run `uvicorn app.main:app` — SQLAlchemy automatically initializes the schema on startup.
