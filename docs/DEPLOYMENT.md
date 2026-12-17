# LDE Deployment Guide (Docker + PostgreSQL & Cloud Hosting)

## Option 1 — Full-Stack Docker Compose (Recommended Self-Hosted)

Starts **PostgreSQL 16**, **FastAPI + Alembic**, and **React + Nginx** in one command:

```bash
docker compose up --build -d
```

- Web UI: `http://localhost:8080`
- Backend API & Swagger: `http://localhost:8000/docs`
- Note: Before exposing publicly, replace `JWT_SECRET` in `docker-compose.yml` with a strong random secret and update demo user passwords.

---

## Option 2 — Cloud Deployment via Render Blueprint (`render.yaml`)

1. Push your latest `main` branch to GitHub (`unnati10mishra-prog/Life-Disruption-Engine-Project-`).
2. In [Render](https://render.com), choose **New → Blueprint** and connect your GitHub repository.
3. Render reads `render.yaml` and automatically provisions:
   - `lde-postgres` (PostgreSQL database)
   - `lde-backend` (runs `alembic upgrade head` then `uvicorn`)
   - `lde-frontend` (builds Vite static bundle)
4. After creation, verify `VITE_API_BASE_URL` on `lde-frontend` matches your backend URL and `CORS_ORIGINS` on `lde-backend` matches your frontend URL.

---

## Option 3 — Separate Vercel (Frontend) + Render/Railway (Backend + Postgres)

1. Deploy `backend/` to Render/Railway with:
   - `DATABASE_URL` = your PostgreSQL connection string (`postgresql://...` auto-normalizes to `postgresql+psycopg://...`)
   - `JWT_SECRET` = strong random secret
   - `CORS_ORIGINS` = `https://your-app.vercel.app`
   - Start command: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
2. Deploy `frontend/` to Vercel with:
   - Root directory: `frontend`
   - Environment variable: `VITE_API_BASE_URL=https://your-backend-url`
