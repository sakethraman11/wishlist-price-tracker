# Wishlist – Price Tracking API: Project Overview for Interviews

Use this document to explain the project in interviews: what it is, what tech you used, and how it works end-to-end.

---

## 1. What Is This Project?

**Wishlist** is a **REST API** that lets users:

- **Track product prices** by adding product URLs (e.g. from Amazon, other stores).
- **Get email alerts** when a price drops enough (e.g. below a target price or by at least 5%).
- **See price history** per product and update prices manually or automatically via a background scraper.

In one sentence: *“A FastAPI backend that tracks product URLs, scrapes prices on a schedule, and sends email alerts when prices drop.”*

---

## 2. Tech Stack (and Why Each Is Used)

| Technology | Role | Why we use it |
|------------|------|----------------|
| **Python 3.11** | Runtime | Modern typing, performance. |
| **FastAPI** | Web framework | Async-ready, automatic OpenAPI docs, Pydantic validation, dependency injection. |
| **PostgreSQL** | Database | Relational data (users, products, history, notifications), ACID, good for reporting. |
| **SQLAlchemy 2.0** | ORM | Declarative models, relationships, session management, type hints. |
| **Alembic** | Migrations | Versioned schema changes, autogenerate from models. |
| **Redis** | Broker + result backend | Celery message queue and task results. |
| **Celery** | Background jobs | Periodic scraping (every 6h), per-product checks, sending emails off the request path. |
| **Pydantic** | Validation & schemas | Request/response models, email/URL validation, `from_attributes` for ORM serialization. |
| **python-jose** | JWT | Encode/decode access tokens (HS256), exp claim. |
| **passlib (bcrypt)** | Passwords | Hashing and verification. |
| **BeautifulSoup + requests** | Scraping | Fetch HTML, parse and extract price/currency from meta tags and DOM. |
| **aiosmtplib** | Email | Async SMTP (e.g. Gmail) for price-drop emails. |
| **Poetry** | Dependencies | Lockfile, envs, script running. |

---

## 3. Project Structure

```
wishlist/
├── main.py              # FastAPI app, CORS, routers, /health
├── database.py          # SQLAlchemy engine, SessionLocal, get_db, Base
├── api/
│   ├── __init__.py      # Exports auth_router, products_router
│   ├── auth.py          # POST /auth/register, POST /auth/login
│   └── products.py      # CRUD + PATCH .../price for products
├── models/              # SQLAlchemy models (User, Product, PriceHistory, Notification)
├── schemas/             # Pydantic request/response (UserCreate, ProductResponse, etc.)
├── services/
│   ├── auth.py          # Password hash/verify, JWT create/decode, get_current_user, register/login
│   └── email.py         # send_email (async SMTP), send_price_drop_alert
├── scraper/
│   └── base_scraper.py  # scrape_price(url), clean_price, meta/selector/regex strategies
├── worker/
│   ├── celery_app.py    # Celery app, Redis broker/backend, beat_schedule (every 6h)
│   └── tasks.py         # check_all_products, check_single_product, send_price_alert_email
├── alembic/             # Migrations (env.py uses our Base + models, DATABASE_URL)
├── tests/
├── .env / .env.example
└── pyproject.toml       # Poetry, deps
```

- **api/** = HTTP entrypoints (auth + products).
- **models/** = DB tables and relationships.
- **schemas/** = Validation and serialization (no DB).
- **services/** = Business logic (auth, email) reused by API and workers.
- **scraper/** = Price extraction from a URL.
- **worker/** = Celery app and tasks (scrape + email).

---

## 4. Data Model (Database)

- **users**  
  - `id`, `email` (unique), `hashed_password`, `is_verified`, `created_at`.  
  - One user has many products.

- **products**  
  - `id`, `user_id` (FK → users, CASCADE delete), `url`, `name`, `current_price`, `target_price`, `currency`, `last_checked`, `created_at`.  
  - Belongs to one user; has many price_history and many notifications.

- **price_history**  
  - `id`, `product_id` (FK → products, CASCADE), `price`, `scraped_at`.  
  - Append-only log of prices (from scraper or manual update).

- **notifications**  
  - `id`, `product_id` (FK → products, CASCADE), `old_price`, `new_price`, `sent_at`.  
  - Record that we sent (or attempted) a price-drop alert.

Relationships use SQLAlchemy `relationship()` and `back_populates`; FKs use `ondelete="CASCADE"` so deleting a user/product cleans up related rows.

---

## 5. Authentication (How It Works)

- **Registration (POST /auth/register)**  
  - Body: `UserCreate` (email, password min 8 chars).  
  - Service checks email not already in DB; hashes password with **bcrypt** (`passlib.CryptContext`); creates user; returns **JWT** (`create_access_token(data={"sub": user.email})`).  
  - Status 201; 409 if email exists.

- **Login (POST /auth/login)**  
  - Body: OAuth2 form (username = email, password).  
  - Service finds user by email, verifies password with `verify_password`; if OK, returns JWT.  
  - 401 if wrong email/password.

- **JWT**  
  - Created with **python-jose** (HS256), `exp` = now + `ACCESS_TOKEN_EXPIRE_MINUTES` (env, default 30).  
  - Stored in `Authorization: Bearer <token>`.  
  - `get_current_user` dependency: extracts token via `OAuth2PasswordBearer(tokenUrl="auth/login")`, decodes with `decode_access_token`, loads user by email; 401 if invalid or user missing.

- **Protected routes**  
  - Use `current_user: User = Depends(get_current_user)` so only authenticated users can access products.

---

## 6. Products API (How It Works)

All product endpoints (except listing/creating) take `product_id` and enforce **ownership**: product must have `user_id == current_user.id` (helper `_get_product_or_404`), else 404.

- **POST /products**  
  - Body: `ProductCreate` (url, name, optional target_price).  
  - Creates product with `user_id=current_user.id`, `currency="USD"`.  
  - Returns `ProductResponse`; 201.

- **GET /products**  
  - Returns list of current user’s products (`Product.user_id == current_user.id`).  
  - Response: `list[ProductResponse]`.

- **GET /products/{product_id}**  
  - Returns single product with **price_history** (eager load `joinedload(Product.price_history)`).  
  - Response: `ProductWithHistory`; 404 if not found or not owner.

- **PUT /products/{product_id}**  
  - Body: `ProductUpdate` (optional target_price, name).  
  - Updates only provided fields; 404 if not owner.

- **PATCH /products/{product_id}/price**  
  - Body: `PriceUpdate` (price > 0).  
  - Updates `product.current_price` and `product.last_checked`; always appends a **PriceHistory** row.  
  - **Price-drop logic:**  
    - If there was an old price and `new_price < old_price`:  
      - If “target reached” (target_price set and new_price ≤ target_price) **or** drop ≥ 5%:  
        - Inserts **Notification** row.  
        - Commits, then queues **send_price_alert_email.delay(product.id, old_price, new_price)** so Celery sends the email.  
  - Response: `PriceUpdateResponse` (product + message); 200.

- **DELETE /products/{product_id}**  
  - Deletes product (ownership checked); 200 with `{"message": "Product deleted successfully"}`.

---

## 7. Scraper (How Price Extraction Works)

- **scrape_price(url) → (price, currency) or (None, None)**  
  - Uses **requests** with a browser-like **User-Agent** and 10s timeout.  
  - Parses HTML with **BeautifulSoup**.  
  - Tries, in order:  
    1. **Meta tags:** `og:price:amount`, `twitter:data1`, `product:price:amount`.  
    2. **CSS selectors:** `.price`, `.a-price-whole`, `.sale-price`, `#priceblock_ourprice`.  
    3. **data-price** attribute on any element.  
    4. **Regex** `\$?\d+[,.]?\d*\.?\d{2}` on likely elements (e.g. class/id containing “price”).  
  - Currency from meta `og:price:currency` / `product:price:currency`; default **"USD"**.  
  - On request/parsing error or no price found: returns `(None, None)` and logs.

- **clean_price(price_str)**  
  - Strips `$`, `€`, `£`, commas; converts to float; returns None for invalid/negative.

---

## 8. Celery Worker (Background Tasks)

- **Celery app** (`worker/celery_app.py`):  
  - Name `wishlist_worker`, broker and result backend = **REDIS_URL**.  
  - Timezone UTC.  
  - **Beat schedule:** `worker.tasks.check_all_products` every **6 hours** (`crontab(hour="*/6")`).

- **check_all_products**  
  - Opens DB session; fetches all products; for each calls `check_single_product.delay(product.id)`; closes session.  
  - So every 6 hours we enqueue one task per product.

- **check_single_product(product_id)**  
  - Opens its own DB session (each task gets a fresh session).  
  - Loads product; calls **scrape_price(product.url)**.  
  - If no price: log and return.  
  - If price found:  
    - Updates `product.current_price`, `product.last_checked`, `product.currency`.  
    - Inserts **PriceHistory**.  
    - If price drop (new < old) and (target reached or ≥5% drop): inserts **Notification**, commits, then **send_price_alert_email.delay(product_id, old_price, new_price)**.  
  - Uses try/except and **finally** to always close the session; rollback on error.

- **send_price_alert_email(product_id, old_price, new_price)**  
  - Opens DB session; loads product with user (`joinedload(Product.user)`).  
  - Calls **services.email.send_price_drop_alert(...)** (subject, body with product name, old/new price, savings, URL).  
  - That uses **aiosmtplib** (async SMTP, STARTTLS) to send the email.  
  - Logs success/failure; closes session in finally.

So: **Beat** triggers “check all products” every 6h → each product gets **check_single_product** → scraper updates DB and may enqueue **send_price_alert_email**.

---

## 9. Email Service

- **send_email(to_email, subject, body)** (async):  
  - Builds `MIMEMultipart`, sets From/To/Subject, attaches plain-text body.  
  - Connects to SMTP (host/port from env), STARTTLS, login, send_message, quit.  
  - Returns True/False; logs errors.

- **send_price_drop_alert(...)** (sync):  
  - Computes savings amount and percent; builds subject “Price Drop Alert! {name}” and body (greeting, old → new price, savings, URL).  
  - Calls `asyncio.run(send_email(...))` and returns the result.  
  - Used by the Celery task **send_price_alert_email** after loading product and user.

---

## 10. Database and Migrations

- **database.py**  
  - Loads **DATABASE_URL** from env (`python-dotenv`).  
  - Creates engine (`pool_pre_ping=True`), **SessionLocal**, **Base**.  
  - **get_db()** yields a session and closes it in `finally` (used as FastAPI dependency).

- **Alembic**  
  - **env.py** adds project root to path, loads `.env`, imports **Base** and all **models** (so autogenerate sees full schema).  
  - Uses same engine/URL as the app; `target_metadata = Base.metadata`.  
  - Offline: generate SQL from URL; online: run migrations with engine.  
  - **alembic.ini**: no hardcoded `sqlalchemy.url`; URL comes from env.

---

## 11. Main App and CORS

- **main.py**  
  - Creates FastAPI app (title, description, version).  
  - Adds **CORSMiddleware** (allow_origins `["*"]` for dev; allow_credentials, methods, headers).  
  - Includes **auth_router** and **products_router**.  
  - **GET /health** returns `{"status": "healthy"}` for load balancers/monitoring.

---

## 12. Design Decisions You Can Mention in Interviews

- **JWT with “sub” = email:** Stateless auth; we only need to identify the user (email) and load from DB in `get_current_user`.  
- **Ownership on every product operation:** `_get_product_or_404` ensures users only see/edit/delete their own products.  
- **Price-drop rules:** Notify only when (1) target price is set and met, or (2) drop ≥ 5%, to avoid spam.  
- **Celery for scraping and email:** Keeps HTTP response fast; scraping and SMTP run in workers; Redis as broker scales.  
- **Scraper fallback chain:** Meta tags first (structured), then selectors, then regex, to support many sites.  
- **Separate DB session per Celery task:** Avoids sharing sessions across threads/processes; each task opens and closes its own.  
- **Pydantic for input/output:** Validation at the boundary; response models document API and protect from leaking internal fields (e.g. hashed_password).  
- **Alembic with env-based URL:** Same config as app; no credentials in alembic.ini.

---

## 13. Environment Variables

From `.env.example`:

- **DATABASE_URL** – PostgreSQL connection string.  
- **SECRET_KEY** – JWT signing key.  
- **REDIS_URL** – Celery broker and result backend.  
- **SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD** – Email (e.g. Gmail).  
- **ACCESS_TOKEN_EXPIRE_MINUTES** – JWT expiry (default 30).

---

## 14. How to Run (Recap)

1. **Env:** Copy `.env.example` to `.env`, set real values.  
2. **DB:** Create PostgreSQL DB; run `alembic upgrade head`.  
3. **API:** `poetry run uvicorn main:app --reload`.  
4. **Redis:** Run Redis locally (or use a service).  
5. **Worker:** `celery -A worker.celery_app worker --loglevel=info`.  
6. **Beat (optional):** `celery -A worker.celery_app beat --loglevel=info` (or `worker --beat` in dev).

---

## 15. Short Interview Answers

- **“What is this project?”**  
  A REST API for tracking product prices by URL. Users add products, we scrape prices on a schedule and optionally when they update manually. When a price drops below a target or by 5%+, we send an email alert.

- **“Why FastAPI?”**  
  Async support, automatic OpenAPI docs, Pydantic validation, and dependency injection (e.g. `get_db`, `get_current_user`) make it quick to build a clear, type-safe API.

- **“How is auth implemented?”**  
  Register/login with email and password; passwords hashed with bcrypt. We issue a JWT (HS256, exp claim); protected routes use a dependency that decodes the token and loads the user from the DB.

- **“How do you avoid blocking the API on scraping?”**  
  Scraping runs in Celery workers. The API only enqueues tasks (e.g. manual price update can trigger an email task with `.delay()`). Periodic scraping is triggered by Celery Beat every 6 hours.

- **“How do you extract price from a page?”**  
  We fetch HTML with requests, parse with BeautifulSoup, then try meta tags (og:price:amount, etc.), then common CSS selectors, then data-price attribute, then regex on likely elements. We normalize the string (strip symbols, commas) and parse to float.

- **“How do you ensure users only see their own products?”**  
  Every product endpoint that takes a product_id uses a helper that queries with both `product_id` and `user_id == current_user.id`; if no row, we return 404 so we don’t leak existence of other users’ products.

Use this overview together with the code to walk through flows (e.g. “User adds product → Celery runs check_single_product → scraper updates DB → if price drop, Notification + send_price_alert_email”) and you’ll be able to explain the project clearly in interviews.

---
## 16. More interview Q&A (load testing, limits, Docker, tests, deployment)

See **INTERVIEW_QA.md** for honest answers to: load/stress testing, product limits, Celery concurrency, scraper strategy stats, Docker, test coverage, deployment, and build time.
