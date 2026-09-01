import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from api import auth_router, products_router, users_router
from services.rate_limit import limiter

app = FastAPI(
    title="Dealio API",
    description="Track product prices and get alerts when they drop",
    version="1.0.0",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Comma-separated list of allowed origins, e.g. "https://dealio.com,https://www.dealio.com".
# Defaults to common local dev origins so nothing breaks outside production.
_cors_origins_env = os.environ.get("CORS_ORIGINS", "")
ALLOWED_ORIGINS = (
    [origin.strip() for origin in _cors_origins_env.split(",") if origin.strip()]
    if _cors_origins_env
    else ["http://localhost:3000", "http://127.0.0.1:3000"]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(products_router)
app.include_router(users_router)


@app.get("/health")
def health_check():
    return {"status": "healthy"}
