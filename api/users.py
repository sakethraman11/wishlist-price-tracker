"""Users API: current user profile and account deletion."""

from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from schemas.user import UserResponse
from services.auth import get_current_user

router = APIRouter(prefix="/users", tags=["users"])


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current user profile",
)
def get_me(
    current_user: Annotated[User, Depends(get_current_user)],
) -> UserResponse:
    return current_user


@router.delete(
    "/me",
    status_code=status.HTTP_200_OK,
    summary="Delete current user account",
)
def delete_me(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, str]:
    """
    Permanently delete the current user's account.
    Cascades to their products, price history, and notifications.
    """
    db.delete(current_user)
    db.commit()
    return {"message": "Account deleted successfully"}
