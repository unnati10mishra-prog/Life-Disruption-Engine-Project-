# Life Disruption Engine (LDE)

A multi-environment infrastructure disruption simulation platform with a realistic **3D architectural digital-twin interface**, transparent **NetworkX** cascading rule engine, intervention modelling, and analytical reporting.

> **Disclaimer:** LDE is a decision-support and scenario-exploration tool. All initial demonstrations (starting with Northbridge University Campus) use synthetic, hypothetical data and transparent deterministic rules—not real-time sensor telemetry or predictive machine learning.

---

## Core Capabilities (MVP Complete)

- **Environment Management (FR-01):** Create, edit, open, and delete multi-environment models (University Campus, Hospital, City, Industrial), plus one-click synthetic campus seeding.
- **Infrastructure & Dependency Modelling (FR-02 / FR-03):** Manage assets with criticality (`1–5`), backup buffers (`0–100%`), and 3D footprints; define directed dependencies with strength (`0.0–1.0`) and inspect them on an interactive **2D Dependency Graph** (React Flow) and **3D Workspace**.
- **Transparent Cascading Simulation (FR-04 / FR-05 / FR-06):** Configure hypothetical disruptions, propagate direct and indirect effects via bounded Noisy-OR rules in NetworkX, scrub step-by-step cascades (`Step 0..N`) in 3D, and audit every formula input.
- **Verification & Cloud Deployment (v2.0):**
  - Role-based access (`admin`, `analyst`, `decision_maker`) with JWT authentication
  - Recovery-time curves & multi-disruption simulation engine (`v2.0`)
  - Interactive 3D layout gizmos (`Edit 3D Layout`) and Blender `.glb` model support
  - Docker Compose (`docker-compose.yml`), Render Blueprint (`render.yaml`), and Alembic migrations — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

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

1. Install PostgreSQL locally (Windows installer: https://www.postgresql.org/download/windows/) or create a managed PostgreSQL database, and create an empty database named `lde_db`.
2. Copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`:
   ```env
   DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/lde_db
   ```
   *(Standard `postgresql://...` or `postgres://...` URLs are also normalized automatically to `postgresql+psycopg://`.)*
3. Apply Alembic database migrations from `backend/`:
   ```powershell
   .\.venv\Scripts\alembic.exe upgrade head
   ```
4. *(Optional)* Copy existing local SQLite data (`lde_dev.db`) into PostgreSQL:
   ```powershell
   .\.venv\Scripts\python.exe -m scripts.migrate_sqlite_to_postgres --target "postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/lde_db"
   ```
5. Restart `uvicorn app.main:app` and verify `http://127.0.0.1:8000/api/health` shows `"database_dialect": "postgresql"` and `"database_connected": true`.
