"""Product-related Pydantic schemas for request/response validation."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, HttpUrl

from schemas.price_history import PriceHistoryResponse


class PriceUpdate(BaseModel):
    """Schema for manually updating a product's current price (must be positive)."""

    price: float = Field(..., gt=0, description="New current price (must be positive)")


class ProductCreate(BaseModel):
    """Schema for creating a new product to track."""

    url: HttpUrl
    name: str
    target_price: Optional[float] = Field(default=None, gt=0, description="Must be positive")
    current_price: Optional[float] = Field(
        default=None, gt=0, description="Seed price shown until the first scrape completes"
    )


class ProductUpdate(BaseModel):
    """Schema for updating an existing product (all fields optional)."""

    target_price: Optional[float] = Field(default=None, gt=0, description="Must be positive")
    name: Optional[str] = None


class ProductResponse(BaseModel):
    """Schema for product data returned in API responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    url: str
    name: str
    current_price: Optional[float] = None
    target_price: Optional[float] = None
    currency: str
    last_checked: Optional[datetime] = None
    created_at: datetime


class ProductWithHistory(ProductResponse):
    """Schema for product with its price history list (e.g. detail view)."""

    price_history: list[PriceHistoryResponse] = []


class PriceUpdateResponse(BaseModel):
    """Response for PATCH /products/{id}/price: updated product and status message."""

    product: ProductResponse
    message: str
