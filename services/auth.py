"""Authentication service: password hashing, JWT tokens, and user auth."""

import os
import secrets
from datetime import datetime, timezone, timedelta
from typing import Annotated

from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from database import get_db
from models.password_reset_token import PasswordResetToken
from models.refresh_token import RefreshToken
from models.user import User
from schemas.auth import TokenData
from schemas.user import UserCreate

load_dotenv()

SECRET_KEY: str = os.environ.get("SECRET_KEY", "change-me-in-production")
ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.environ.get("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
REFRESH_TOKEN_EXPIRE_DAYS: int = int(os.environ.get("REFRESH_TOKEN_EXPIRE_DAYS", "30"))
EMAIL_VERIFICATION_EXPIRE_HOURS: int = 24
PASSWORD_RESET_EXPIRE_HOURS: int = 1
ALGORITHM: str = "HS256"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


def _is_expired(expires_at: datetime | None) -> bool:
    """
    Compare a stored expiry timestamp against now, tolerating naive datetimes
    (e.g. SQLite in tests/dev, which drops tzinfo) alongside aware ones (Postgres).
    """
    if expires_at is None:
        return False
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    return expires_at < datetime.now(timezone.utc)


# ---------------------------------------------------------------------------
# Password hashing
# ---------------------------------------------------------------------------


def get_password_hash(password: str) -> str:
    """Hash a plain-text password using bcrypt."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain-text password against a bcrypt hash."""
    return pwd_context.verify(plain_password, hashed_password)


# ---------------------------------------------------------------------------
# JWT tokens
# ---------------------------------------------------------------------------


def create_access_token(data: dict) -> str:
    """
    Create a JWT access token with expiration.
    Expects data to include at least the subject (e.g. 'sub' with email).
    Adds 'exp' claim using ACCESS_TOKEN_EXPIRE_MINUTES.
    """
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode["exp"] = int(expire.timestamp())
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> TokenData:
    """
    Decode and verify a JWT token.
    Returns TokenData with email (from 'sub' claim).
    Raises HTTPException 401 for expired or invalid tokens.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str | None = payload.get("sub")
        if email is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )
        return TokenData(email=email)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )


# ---------------------------------------------------------------------------
# FastAPI dependency
# ---------------------------------------------------------------------------


def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    """
    FastAPI dependency: extract JWT from Authorization header, decode it,
    load user by email from DB. Raises 401 if token invalid or user not found.
    """
    token_data = decode_access_token(token)
    user = db.query(User).filter(User.email == token_data.email).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    return user


# ---------------------------------------------------------------------------
# Registration and login
# ---------------------------------------------------------------------------


def register_user(user_data: UserCreate, db: Session) -> User:
    """
    Register a new user: check email uniqueness, hash password, create user.
    Raises HTTPException 409 if email already exists.
    """
    existing = db.query(User).filter(User.email == user_data.email).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )
    hashed = get_password_hash(user_data.password)
    user = User(
        email=user_data.email,
        hashed_password=hashed,
        is_verified=False,
        email_verification_token=secrets.token_urlsafe(32),
        email_verification_expires=datetime.now(timezone.utc)
        + timedelta(hours=EMAIL_VERIFICATION_EXPIRE_HOURS),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# ---------------------------------------------------------------------------
# Refresh tokens
# ---------------------------------------------------------------------------


def create_refresh_token(user: User, db: Session) -> str:
    """Issue a new opaque refresh token for the user and persist it."""
    token = secrets.token_urlsafe(48)
    db.add(
        RefreshToken(
            user_id=user.id,
            token=token,
            expires_at=datetime.now(timezone.utc)
            + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
        )
    )
    db.commit()
    return token


def rotate_refresh_token(token: str, db: Session) -> tuple[str, str]:
    """
    Exchange a valid refresh token for a fresh access + refresh token pair.
    Revokes the old token. Raises 401 if the token is invalid, expired, or used.
    """
    record = db.query(RefreshToken).filter(RefreshToken.token == token).first()
    if record is None or record.revoked or _is_expired(record.expires_at):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    user = db.query(User).filter(User.id == record.user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    record.revoked = True
    db.commit()

    access_token = create_access_token(data={"sub": user.email})
    new_refresh = create_refresh_token(user, db)
    return access_token, new_refresh


def revoke_all_refresh_tokens(user: User, db: Session) -> None:
    """Revoke every outstanding refresh token for a user (logout everywhere)."""
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id,
        RefreshToken.revoked.is_(False),
    ).update({"revoked": True})
    db.commit()


# ---------------------------------------------------------------------------
# Email verification
# ---------------------------------------------------------------------------


def verify_email_token(token: str, db: Session) -> User:
    """Mark a user verified given a valid verification token. Raises 400 otherwise."""
    user = db.query(User).filter(User.email_verification_token == token).first()
    if user is None or _is_expired(user.email_verification_expires):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification token",
        )
    user.is_verified = True
    user.email_verification_token = None
    user.email_verification_expires = None
    db.commit()
    db.refresh(user)
    return user


# ---------------------------------------------------------------------------
# Password management
# ---------------------------------------------------------------------------


def change_password(user: User, current_password: str, new_password: str, db: Session) -> None:
    """Update a logged-in user's password after verifying the current one."""
    if not verify_password(current_password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Current password is incorrect",
        )
    user.hashed_password = get_password_hash(new_password)
    db.commit()
    revoke_all_refresh_tokens(user, db)


def create_password_reset_token(email: str, db: Session) -> tuple[User, str] | None:
    """
    Create a password reset token for the given email.
    Returns None if no such user — callers should still respond generically
    so the endpoint doesn't leak which emails are registered.
    """
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        return None
    token = secrets.token_urlsafe(32)
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token=token,
            expires_at=datetime.now(timezone.utc)
            + timedelta(hours=PASSWORD_RESET_EXPIRE_HOURS),
        )
    )
    db.commit()
    return user, token


def reset_password_with_token(token: str, new_password: str, db: Session) -> None:
    """Complete a password reset. Raises 400 if the token is invalid, used, or expired."""
    record = db.query(PasswordResetToken).filter(PasswordResetToken.token == token).first()
    if record is None or record.used or _is_expired(record.expires_at):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )

    user = db.query(User).filter(User.id == record.user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )

    user.hashed_password = get_password_hash(new_password)
    record.used = True
    db.commit()
    revoke_all_refresh_tokens(user, db)


def authenticate_user(email: str, password: str, db: Session) -> User | None:
    """
    Authenticate user by email and password.
    Returns User if valid, None if not found or password wrong.
    """
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user
