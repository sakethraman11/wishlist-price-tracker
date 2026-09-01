# Dealio 🏷️

A price-tracking wishlist app. Paste a product URL, set a target price, and Dealio watches it for you — checking automatically every 6 hours and emailing you the moment the price drops.

**Live:** [dealio-pearl.vercel.app](https://dealio-pearl.vercel.app)

## What it does

- Add any product URL, optionally with a target price
- Price is scraped immediately on add, then re-checked every 6 hours in the background
- Email alert when the price hits your target or drops 5% or more
- Full price history chart per product
- Manual "refresh now" for an on-demand check
- Account management: registration, login, JWT refresh tokens, email verification, password reset, change password, delete account

## Tech stack

**Backend** — FastAPI · PostgreSQL (SQLAlchemy + Alembic) · Celery + Redis · Playwright (headless Chromium scraper) · JWT auth · pytest

**Frontend** — React + TypeScript + Vite · Tailwind CSS · TanStack Query · Zustand · Recharts

**Infra** — Docker Compose (local) · Railway (API, worker, beat, Postgres, Redis) · Vercel (frontend) · GitHub Actions CI

## Architecture

The backend and frontend are deployed independently and only ever communicate over HTTPS/JSON. The backend is a single Docker image running as three separate services — `api`, `worker`, and `beat` — differentiated by a `SERVICE_ROLE` environment variable that `docker-entrypoint.sh` reads to pick the right process.

```
React (Vercel)  →  FastAPI (Railway)  →  Postgres
                          │
                          ↓
                   Redis  ←→  Celery worker (scrapes, sends email)
                          ↑
                   Celery beat (fires every 6h)
```

The scraper itself is deterministic, not ML-based: it loads the page with headless Chromium (so JS-rendered prices are visible), then tries four extraction strategies in order — meta tags, known CSS selectors, `data-price` attributes, then a regex fallback — stopping at the first match.

## Project structure

```
api/          route handlers (auth, products, users)
models/       SQLAlchemy tables
schemas/      Pydantic request/response contracts
services/     auth logic, email sending, rate limiting
scraper/      Playwright-based price extraction
worker/       Celery app + tasks
alembic/      DB migrations
tests/        pytest suite (66 tests)
frontend-react/   React app (pages, components, api client, store)
```

## Local development

```bash
cp .env.example .env        # fill in SECRET_KEY, SMTP creds, etc.
docker compose up --build
docker compose exec api alembic upgrade head
```

API runs at `http://localhost:8000` (docs at `/docs`). For the frontend:

```bash
cd frontend-react
npm install
npm run dev
```

Runs at `http://localhost:3000`, proxying API calls to `localhost:8000`.

## Tests

```bash
poetry run pytest tests/ -v
```

66 tests covering auth flows, ownership isolation, rate limiting, and the scraper's price-parsing logic. CI runs this plus a frontend build on every push.

## Deployment

Production uses `docker-compose.prod.yml` as an override on Railway (no hot-reload, no bind mounts, restart policies):

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

The frontend is a static Vite build on Vercel, pointed at the Railway API via `VITE_API_URL`. CORS on the backend is locked to the deployed frontend's origin via `CORS_ORIGINS`.
