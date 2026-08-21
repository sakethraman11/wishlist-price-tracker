# Interview Q&A — Honest Answers (Wishlist Project)

Use these as your real answers when asked. You can add a short "what I'd do next" to show you've thought about production readiness.

---

## Did you run any load testing or stress testing on the API?

**No.** There's no load or stress testing in the repo—no Locust, k6, or artillery, and no informal script that hammers the API with many concurrent requests. I ran the API locally and tried a few requests by hand.

**If asked how you'd add it:** "I'd add a small Locust or k6 script that hits `/health`, `/auth/login`, and maybe GET/POST `/products` with a few concurrent users and ramp-up, then run it before calling the API 'stress tested.' I'd track latency percentiles and error rate."

---

## How many products can a user track? Is there a limit?

**There is no limit in the code.** `POST /products` only checks that the user is authenticated and the body is valid; it doesn't check how many products that user already has. So in practice a user could create as many products as the DB allows.

**If asked how you'd add a limit:** "I'd add a configurable cap (e.g. 50 or 100 per user). In `create_product` I'd do a count of products for `current_user.id` and return 429 or 400 with a clear message if they're at the limit."

---

## When Celery fans out tasks every 6 hours, roughly how many concurrent tasks could that spin up? Is there a limit on workers?

**No limit in application code.** Every 6 hours Beat runs `check_all_products`, which enqueues **one task per product** (`check_single_product.delay(product.id)`). So if there are 10,000 products, 10,000 tasks go into Redis. How many run at once is entirely determined by **how you run Celery**: number of worker processes and `--concurrency` per worker (e.g. one worker with `--concurrency=4` runs 4 tasks at a time). There's no throttling or max-tasks-per-user in the code.

**Good answer:** "We enqueue one task per product every 6 hours. Concurrency is controlled by how many Celery workers and what concurrency we start them with, not by the app. For production I'd consider rate-limiting per domain so we don't hammer one site with hundreds of concurrent scrapes."

---

## What percentage of the time did meta tags work vs needing the regex fallback? Did you track that?

**We don't track it.** The scraper doesn't record which strategy succeeded (meta, selector, data-price, or regex). It just returns the first price found and logs only on failure or when no price is found. So there's no data to say "meta tags worked X% of the time."

**If asked how you'd add it:** "I'd add an optional return or log that indicates which strategy succeeded (e.g. an enum or string like 'meta' / 'selector' / 'regex'). Then I could log it or store it in a simple stats table and later report on it."

---

## Did you containerize this with Docker? Was it mentioned in the project?

**No.** There's no Dockerfile or docker-compose in the repo. The project overview and README describe running the API, Redis, PostgreSQL, and Celery manually (e.g. `uvicorn`, `celery`, local Redis/Postgres). So it wasn't containerized; Docker wasn't part of this project's scope.

**If asked:** "I'm comfortable with Docker from other work, but for this project I focused on the API, worker, and scraping logic and ran everything locally. The natural next step would be a Dockerfile for the app and a docker-compose that brings up API, worker, beat, Redis, and Postgres so anyone can run it with one command."

---

## Did you write meaningful tests? What does the tests folder actually cover—unit tests, integration tests, or both?

**Not really.** The `tests/` directory only has `__init__.py`; there are no pytest files, no `test_*.py` under `tests/`, and no test configuration. There is a `test_scraper.py` in the project root, but it's a small **manual script** that calls `scrape_price` on a couple of URLs and prints results—it's not an automated unit or integration test (no assertions, no pytest).

So: **no unit tests, no integration tests** in the normal sense. The project has dev dependencies like pytest, pytest-asyncio, pytest-cov, and httpx (for TestClient), but they weren't used to add a test suite.

**Good answer:** "I didn't add a full test suite; the tests folder is effectively empty and the only 'test' is a small manual script for the scraper. If I were to add tests, I'd start with: (1) unit tests for `clean_price`, auth helpers, and maybe the price-drop logic in the API/Celery task, and (2) integration tests with a test DB and FastAPI TestClient for auth and product CRUD and the manual price-update endpoint."

---

## Was this deployed anywhere, even locally with Docker Compose, or just run locally?

**Just run locally.** There's no deployment config (no Docker Compose, no Kubernetes, no cloud config). The app is intended to be run on a dev machine: start Postgres and Redis (e.g. locally), run `uvicorn`, run Celery worker (and optionally beat) in separate terminals. So it wasn't deployed anywhere—no Docker Compose, no staging/production environment.

**If asked:** "I ran it locally with Postgres, Redis, uvicorn, and Celery. I didn't deploy it. The next step would be either a local docker-compose stack or a simple cloud deploy (e.g. Railway, Render, or a small VPS) with the same components."

---

## How long did the project take you to build end-to-end?

**You should answer this from your own experience.** The doc and code don't contain any timeline. You can say something like: "Roughly X days/weeks, focusing on the API, auth, scraper, and Celery flow first, then adding the manual price endpoint and email," and adjust to what's true for you.

---

## Summary table

| Topic                 | Current state              | In code? |
|------------------------|----------------------------|----------|
| Load/stress testing    | None                       | No       |
| Product limit per user | No limit                   | No       |
| Celery task limit      | No app limit               | No       |
| Scraper strategy stats | Not tracked                | No       |
| Docker                 | Not used                   | No       |
| Automated tests        | None (only manual script)  | No       |
| Deployment             | Local only                 | No       |
| Build time             | N/A                        | You answer |

Use this doc when interviewers ask about testing, limits, Docker, or deployment so you can answer honestly and then pivot to what you'd do next.
