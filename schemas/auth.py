"""Authentication-related Pydantic schemas (tokens, token payload)."""

from typing import Optional

from pydantic import BaseModel, Field


class Token(BaseModel):
    """Schema for JWT access token returned after login."""

    access_token: str
    token_type: str = Field(default="bearer", description="Token type (e.g. bearer)")


class TokenPair(BaseModel):
    """Access token plus a long-lived refresh token."""

    access_token: str
    refresh_token: str
    token_type: str = Field(default="bearer")


class RefreshRequest(BaseModel):
    """Schema for exchanging a refresh token for a new access token."""

    refresh_token: str


class TokenData(BaseModel):
    """Schema for decoded token payload (e.g. email for current user)."""

    email: Optional[str] = None
