"""Price history Pydantic schemas for response validation."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class PriceHistoryResponse(BaseModel):
    """Schema for a single price history record in API responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    price: float
    scraped_at: datetime
