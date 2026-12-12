# Life Disruption Engine (LDE)

A multi-environment infrastructure disruption simulation platform with a realistic 3D architectural digital-twin interface.

> **Disclaimer:** LDE is a decision-support and scenario-exploration tool. All initial demonstrations (starting with a University Campus) use synthetic, hypothetical data and transparent rule-based calculations—not real-time sensor telemetry or predictive machine learning.

---

## Repository Structure

```text
Life-Disruption-Engine-Project-/
├── docs/                  # Baseline SRS, architecture notes & simulation math rules
├── backend/               # Python + FastAPI + SQLAlchemy + NetworkX simulation API
├── frontend/              # React + TypeScript + Vite + Three.js (R3F) 3D workspace
├── DEVELOPMENT_LOG.md     # Chronological record of decisions, builds & test results
└── README.md              # Project overview and local setup instructions
```

---

## Development Approach

**Understand -> Plan -> Explain -> Implement -> Inspect -> Test -> Document**

We are building LDE in 7 small, testable phases. See [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) for current progress.

---

## Local Setup (Phase 1)

### 1. Backend (Python + FastAPI)
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Health check: `http://127.0.0.1:8000/api/health`  
Interactive API docs: `http://127.0.0.1:8000/docs`

### 2. Frontend (React + Vite + TypeScript)
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
*(Note: `npm.cmd` is used if Windows PowerShell execution policy blocks `npm.ps1`.)*  
App URL: `http://localhost:5173`
