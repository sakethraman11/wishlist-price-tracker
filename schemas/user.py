"""User-related Pydantic schemas for request/response validation."""

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, ConfigDict


class UserCreate(BaseModel):
    """Schema for creating a new user (registration)."""

    email: EmailStr
    password: str = Field(..., min_length=8, description="Password must be at least 8 characters")


class UserLogin(BaseModel):
    """Schema for user login (email and password)."""

    email: EmailStr
    password: str


class PasswordChange(BaseModel):
    """Schema for changing password while logged in."""

    current_password: str
    new_password: str = Field(..., min_length=8)


class PasswordResetRequest(BaseModel):
    """Schema for requesting a password reset email."""

    email: EmailStr


class PasswordResetConfirm(BaseModel):
    """Schema for completing a password reset with a token."""

    token: str
    new_password: str = Field(..., min_length=8)


class UserResponse(BaseModel):
    """Schema for user data returned in API responses (excludes password)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    is_verified: bool
    created_at: datetime
