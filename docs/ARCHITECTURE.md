# LDE System Architecture

## Overview

Life Disruption Engine (LDE) separates responsibilities into four independent layers so that UI, 3D rendering, API persistence, and graph simulation math can evolve and be tested independently.

```text
+-------------------------------------------------------------------+
|  FRONTEND (React + TypeScript + Vite)                             |
|  - Command centre layout, forms, 2D dependency graph, reports     |
|  - 3D Workspace (Three.js + React Three Fiber)                    |
+-------------------------------------------------------------------+
                     |  HTTP / JSON (REST API)
                     v
+-------------------------------------------------------------------+
|  BACKEND API (Python + FastAPI)                                   |
|  - Pydantic validation, REST endpoints, service orchestration     |
+-------------------------------------------------------------------+
          |                                   |
          v                                   v
+------------------------+      +-----------------------------------+
|  SIMULATION ENGINE     |      |  DATABASE (SQLAlchemy ORM)        |
|  (Pure Python+NetworkX)|      |  SQLite (Phases 1-4) -> Postgres  |
|  No HTTP / DB coupling |      |  Snapshots inputs & results       |
+------------------------+      +-----------------------------------+
```

## Communication Contracts
1. **Frontend -> Backend**: JSON over HTTP (`/api/...`). Frontend never talks directly to the database or calculates simulation outcomes locally.
2. **Backend -> Simulation Engine**: Backend converts database models into plain Python dataclasses/dicts and calls pure simulation functions. This guarantees the engine can be unit-tested without starting FastAPI or a database.
3. **Backend -> Database**: SQLAlchemy ORM models with Alembic migrations (to be introduced in Phase 3) and immutable JSON snapshots for `simulations` so historical runs stay reproducible.
