"""Tests for registration, login, refresh rotation, verification, and password flows."""

from fastapi.testclient import TestClient


class TestRegister:
    def test_register_returns_token_pair(self, client: TestClient):
        res = client.post(
            "/auth/register",
            json={"email": "new@example.com", "password": "password123"},
        )
        assert res.status_code == 201
        body = res.json()
        assert "access_token" in body
        assert "refresh_token" in body
        assert body["token_type"] == "bearer"

    def test_register_duplicate_email_returns_409(self, client: TestClient, registered_user: dict):
        res = client.post(
            "/auth/register",
            json={"email": registered_user["email"], "password": "password123"},
        )
        assert res.status_code == 409

    def test_register_short_password_returns_422(self, client: TestClient):
        res = client.post(
            "/auth/register",
            json={"email": "short@example.com", "password": "short"},
        )
        assert res.status_code == 422

    def test_new_user_is_not_verified(self, client: TestClient, auth_headers: dict):
        res = client.get("/users/me", headers=auth_headers)
        assert res.status_code == 200
        assert res.json()["is_verified"] is False


class TestLogin:
    def test_login_with_correct_credentials(self, client: TestClient, registered_user: dict):
        res = client.post(
            "/auth/login",
            data={"username": registered_user["email"], "password": registered_user["password"]},
        )
        assert res.status_code == 200
        body = res.json()
        assert "access_token" in body
        assert "refresh_token" in body

    def test_login_with_wrong_password_returns_401(self, client: TestClient, registered_user: dict):
        res = client.post(
            "/auth/login",
            data={"username": registered_user["email"], "password": "wrong-password"},
        )
        assert res.status_code == 401

    def test_login_with_unknown_email_returns_401(self, client: TestClient):
        res = client.post(
            "/auth/login",
            data={"username": "nobody@example.com", "password": "password123"},
        )
        assert res.status_code == 401


class TestProtectedRoutes:
    def test_no_token_returns_401(self, client: TestClient):
        res = client.get("/users/me")
        assert res.status_code == 401

    def test_invalid_token_returns_401(self, client: TestClient):
        res = client.get("/users/me", headers={"Authorization": "Bearer garbage"})
        assert res.status_code == 401

    def test_valid_token_returns_user(self, client: TestClient, auth_headers: dict, registered_user: dict):
        res = client.get("/users/me", headers=auth_headers)
        assert res.status_code == 200
        assert res.json()["email"] == registered_user["email"]


class TestRefreshTokenRotation:
    def test_refresh_returns_new_token_pair(self, client: TestClient, registered_user: dict):
        res = client.post("/auth/refresh", json={"refresh_token": registered_user["refresh_token"]})
        assert res.status_code == 200
        body = res.json()
        assert "access_token" in body
        assert "refresh_token" in body
        assert body["refresh_token"] != registered_user["refresh_token"]

    def test_reusing_a_rotated_refresh_token_fails(self, client: TestClient, registered_user: dict):
        old_refresh = registered_user["refresh_token"]
        first = client.post("/auth/refresh", json={"refresh_token": old_refresh})
        assert first.status_code == 200

        second = client.post("/auth/refresh", json={"refresh_token": old_refresh})
        assert second.status_code == 401

    def test_invalid_refresh_token_returns_401(self, client: TestClient):
        res = client.post("/auth/refresh", json={"refresh_token": "not-a-real-token"})
        assert res.status_code == 401

    def test_new_access_token_from_refresh_is_usable(self, client: TestClient, registered_user: dict):
        refreshed = client.post("/auth/refresh", json={"refresh_token": registered_user["refresh_token"]})
        new_access = refreshed.json()["access_token"]

        res = client.get("/users/me", headers={"Authorization": f"Bearer {new_access}"})
        assert res.status_code == 200


class TestPasswordChange:
    def test_change_password_with_correct_current_password(
        self, client: TestClient, auth_headers: dict
    ):
        res = client.post(
            "/auth/password/change",
            headers=auth_headers,
            json={"current_password": "password123", "new_password": "newpassword456"},
        )
        assert res.status_code == 200

    def test_change_password_with_wrong_current_password_returns_401(
        self, client: TestClient, auth_headers: dict
    ):
        res = client.post(
            "/auth/password/change",
            headers=auth_headers,
            json={"current_password": "totally-wrong", "new_password": "newpassword456"},
        )
        assert res.status_code == 401

    def test_password_change_allows_login_with_new_password(
        self, client: TestClient, auth_headers: dict, registered_user: dict
    ):
        client.post(
            "/auth/password/change",
            headers=auth_headers,
            json={"current_password": "password123", "new_password": "newpassword456"},
        )
        res = client.post(
            "/auth/login",
            data={"username": registered_user["email"], "password": "newpassword456"},
        )
        assert res.status_code == 200

    def test_password_change_revokes_existing_refresh_tokens(
        self, client: TestClient, auth_headers: dict, registered_user: dict
    ):
        client.post(
            "/auth/password/change",
            headers=auth_headers,
            json={"current_password": "password123", "new_password": "newpassword456"},
        )
        res = client.post("/auth/refresh", json={"refresh_token": registered_user["refresh_token"]})
        assert res.status_code == 401


class TestPasswordReset:
    def test_reset_request_for_known_email_returns_generic_message(
        self, client: TestClient, registered_user: dict
    ):
        res = client.post("/auth/password/reset-request", json={"email": registered_user["email"]})
        assert res.status_code == 200
        assert "message" in res.json()

    def test_reset_request_for_unknown_email_returns_same_generic_message(self, client: TestClient):
        res = client.post("/auth/password/reset-request", json={"email": "ghost@example.com"})
        assert res.status_code == 200
        assert "message" in res.json()

    def test_reset_confirm_with_invalid_token_returns_400(self, client: TestClient):
        res = client.post(
            "/auth/password/reset-confirm",
            json={"token": "not-a-real-token", "new_password": "brandnew123"},
        )
        assert res.status_code == 400


class TestEmailVerification:
    def test_verify_with_invalid_token_returns_400(self, client: TestClient):
        res = client.post("/auth/verify-email/not-a-real-token")
        assert res.status_code == 400


class TestAccountDeletion:
    def test_delete_own_account(self, client: TestClient, auth_headers: dict):
        res = client.delete("/users/me", headers=auth_headers)
        assert res.status_code == 200

    def test_deleted_account_cannot_login(self, client: TestClient, auth_headers: dict, registered_user: dict):
        client.delete("/users/me", headers=auth_headers)
        res = client.post(
            "/auth/login",
            data={"username": registered_user["email"], "password": registered_user["password"]},
        )
        assert res.status_code == 401

    def test_delete_requires_auth(self, client: TestClient):
        res = client.delete("/users/me")
        assert res.status_code == 401
