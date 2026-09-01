"""Authentication API: register, login, refresh, verification, and password management."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from schemas.auth import RefreshRequest, Token, TokenPair
from schemas.user import (
    PasswordChange,
    PasswordResetConfirm,
    PasswordResetRequest,
    UserCreate,
)
from services.auth import (
    authenticate_user,
    change_password,
    create_access_token,
    create_password_reset_token,
    create_refresh_token,
    get_current_user,
    register_user,
    reset_password_with_token,
    rotate_refresh_token,
    verify_email_token,
)
from services.rate_limit import limiter
from worker.tasks import (
    send_password_reset_email_task,
    send_verification_email_task,
    send_welcome_email_task,
)

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post(
    "/register",
    response_model=TokenPair,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user",
)
@limiter.limit("5/minute")
def register(
    request: Request,
    user_data: UserCreate,
    db: Annotated[Session, Depends(get_db)],
) -> TokenPair:
    user = register_user(user_data, db)
    access_token = create_access_token(data={"sub": user.email})
    refresh_token = create_refresh_token(user, db)
    send_welcome_email_task.delay(user.email)
    if user.email_verification_token:
        send_verification_email_task.delay(user.email, user.email_verification_token)
    return TokenPair(access_token=access_token, refresh_token=refresh_token)


@router.post(
    "/login",
    response_model=TokenPair,
    status_code=status.HTTP_200_OK,
    summary="Login (get access + refresh token)",
)
@limiter.limit("10/minute")
def login(
    request: Request,
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: Annotated[Session, Depends(get_db)],
) -> TokenPair:
    user = authenticate_user(form_data.username, form_data.password, db)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    access_token = create_access_token(data={"sub": user.email})
    refresh_token = create_refresh_token(user, db)
    return TokenPair(access_token=access_token, refresh_token=refresh_token)


@router.post(
    "/refresh",
    response_model=TokenPair,
    status_code=status.HTTP_200_OK,
    summary="Exchange a refresh token for a new access + refresh token",
)
def refresh(
    body: RefreshRequest,
    db: Annotated[Session, Depends(get_db)],
) -> TokenPair:
    access_token, new_refresh_token = rotate_refresh_token(body.refresh_token, db)
    return TokenPair(access_token=access_token, refresh_token=new_refresh_token)


@router.post(
    "/verify-email/{token}",
    status_code=status.HTTP_200_OK,
    summary="Verify email address",
)
def verify_email(
    token: str,
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, str]:
    verify_email_token(token, db)
    return {"message": "Email verified successfully"}


@router.post(
    "/password/change",
    status_code=status.HTTP_200_OK,
    summary="Change password (logged in)",
)
def change_password_route(
    body: PasswordChange,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, str]:
    change_password(current_user, body.current_password, body.new_password, db)
    return {"message": "Password changed successfully"}


@router.post(
    "/password/reset-request",
    status_code=status.HTTP_200_OK,
    summary="Request a password reset email",
)
@limiter.limit("5/minute")
def request_password_reset(
    request: Request,
    body: PasswordResetRequest,
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, str]:
    result = create_password_reset_token(body.email, db)
    if result is not None:
        user, token = result
        send_password_reset_email_task.delay(user.email, token)
    # Always return the same generic message so we don't leak which emails exist.
    return {"message": "If that email is registered, a reset link has been sent."}


@router.post(
    "/password/reset-confirm",
    status_code=status.HTTP_200_OK,
    summary="Complete a password reset",
)
def confirm_password_reset(
    body: PasswordResetConfirm,
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, str]:
    reset_password_with_token(body.token, body.new_password, db)
    return {"message": "Password reset successfully"}
