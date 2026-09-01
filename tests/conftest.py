"""Shared pytest fixtures: isolated in-memory DB, test client, auth helpers."""

import os
from typing import Generator

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-secret-key")
os.environ.setdefault("REDIS_URL", "redis://localhost:6379/0")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app
from models import Notification, PasswordResetToken, PriceHistory, Product, RefreshToken, User  # noqa: F401

engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def mock_emails(mocker):
    """No test should hit real SMTP — stub every email send to succeed instantly."""
    from unittest.mock import AsyncMock

    mocker.patch("services.email.send_email", new_callable=AsyncMock, return_value=True)


@pytest.fixture(autouse=True)
def mock_email_tasks(mocker):
    """Auth routes dispatch emails via Celery; stub .delay so tests don't need a broker."""
    mocker.patch("api.auth.send_welcome_email_task.delay")
    mocker.patch("api.auth.send_verification_email_task.delay")
    mocker.patch("api.auth.send_password_reset_email_task.delay")


@pytest.fixture(autouse=True)
def db_session() -> Generator:
    """Fresh schema for every test — full isolation, no cross-test state."""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client(db_session) -> Generator[TestClient, None, None]:
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    app.state.limiter.reset()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def registered_user(client: TestClient) -> dict:
    """Register a user and return their credentials + token pair."""
    payload = {"email": "user@example.com", "password": "password123"}
    res = client.post("/auth/register", json=payload)
    assert res.status_code == 201
    tokens = res.json()
    return {**payload, **tokens}


@pytest.fixture
def auth_headers(registered_user: dict) -> dict:
    return {"Authorization": f"Bearer {registered_user['access_token']}"}
