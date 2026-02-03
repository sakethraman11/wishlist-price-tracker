"""API routers."""

from api.auth import router as auth_router
from api.products import router as products_router

__all__ = ["auth_router", "products_router"]
