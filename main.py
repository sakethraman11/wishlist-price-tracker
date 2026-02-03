from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import auth_router, products_router

app = FastAPI(
    title="Wishlist - Price Tracking API",
    description="Track product prices and get alerts when prices drop",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(products_router)


@app.get("/health")
def health_check():
    """Health check endpoint for load balancers and monitoring."""
    return {"status": "healthy"}
