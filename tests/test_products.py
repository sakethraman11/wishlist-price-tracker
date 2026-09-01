"""Tests for product CRUD, ownership isolation, and the per-user product limit."""

import pytest
from fastapi.testclient import TestClient


@pytest.fixture(autouse=True)
def mock_celery_tasks(mocker):
    """Products endpoints queue Celery tasks; stub them out so tests don't need a broker."""
    mocker.patch("api.products.check_single_product.delay")
    mocker.patch("api.products.send_price_alert_email.delay")


@pytest.fixture
def other_user_headers(client: TestClient) -> dict:
    client.post("/auth/register", json={"email": "other@example.com", "password": "password123"})
    res = client.post("/auth/login", data={"username": "other@example.com", "password": "password123"})
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def _create_product(client: TestClient, headers: dict, **overrides) -> dict:
    payload = {"url": "https://example.com/product", "name": "Test Product", "target_price": 50.0}
    payload.update(overrides)
    res = client.post("/products", json=payload, headers=headers)
    assert res.status_code == 201
    return res.json()


class TestCreateProduct:
    def test_create_product(self, client: TestClient, auth_headers: dict):
        product = _create_product(client, auth_headers)
        assert product["name"] == "Test Product"
        assert product["currency"] == "USD"
        assert product["current_price"] is None

    def test_create_product_seeds_current_price(self, client: TestClient, auth_headers: dict):
        product = _create_product(client, auth_headers, current_price=249.99)
        assert product["current_price"] == 249.99

    def test_create_product_seed_price_appears_in_history(self, client: TestClient, auth_headers: dict):
        product = _create_product(client, auth_headers, current_price=249.99)
        res = client.get(f"/products/{product['id']}", headers=auth_headers)
        history = res.json()["price_history"]
        assert len(history) == 1
        assert history[0]["price"] == 249.99

    def test_create_product_triggers_immediate_scrape(self, client: TestClient, auth_headers: dict, mocker):
        _create_product(client, auth_headers)
        from api.products import check_single_product

        check_single_product.delay.assert_called_once()

    def test_negative_target_price_rejected(self, client: TestClient, auth_headers: dict):
        res = client.post(
            "/products",
            json={"url": "https://example.com/product", "name": "Test", "target_price": -10},
            headers=auth_headers,
        )
        assert res.status_code == 422

    def test_zero_target_price_rejected(self, client: TestClient, auth_headers: dict):
        res = client.post(
            "/products",
            json={"url": "https://example.com/product", "name": "Test", "target_price": 0},
            headers=auth_headers,
        )
        assert res.status_code == 422

    def test_create_product_requires_auth(self, client: TestClient):
        res = client.post(
            "/products", json={"url": "https://example.com", "name": "X", "target_price": 10}
        )
        assert res.status_code == 401

    def test_create_product_invalid_url_returns_422(self, client: TestClient, auth_headers: dict):
        res = client.post(
            "/products",
            json={"url": "not-a-url", "name": "X", "target_price": 10},
            headers=auth_headers,
        )
        assert res.status_code == 422


class TestListProducts:
    def test_list_returns_only_own_products(
        self, client: TestClient, auth_headers: dict, other_user_headers: dict
    ):
        _create_product(client, auth_headers, name="Mine")
        _create_product(client, other_user_headers, name="Theirs")

        res = client.get("/products", headers=auth_headers)
        assert res.status_code == 200
        names = [p["name"] for p in res.json()]
        assert names == ["Mine"]

    def test_list_empty_for_new_user(self, client: TestClient, auth_headers: dict):
        res = client.get("/products", headers=auth_headers)
        assert res.status_code == 200
        assert res.json() == []


class TestOwnershipIsolation:
    def test_cannot_get_other_users_product(
        self, client: TestClient, auth_headers: dict, other_user_headers: dict
    ):
        product = _create_product(client, other_user_headers)
        res = client.get(f"/products/{product['id']}", headers=auth_headers)
        assert res.status_code == 404

    def test_cannot_update_other_users_product(
        self, client: TestClient, auth_headers: dict, other_user_headers: dict
    ):
        product = _create_product(client, other_user_headers)
        res = client.put(
            f"/products/{product['id']}", json={"name": "Hijacked"}, headers=auth_headers
        )
        assert res.status_code == 404

    def test_cannot_delete_other_users_product(
        self, client: TestClient, auth_headers: dict, other_user_headers: dict
    ):
        product = _create_product(client, other_user_headers)
        res = client.delete(f"/products/{product['id']}", headers=auth_headers)
        assert res.status_code == 404

    def test_cannot_refresh_other_users_product(
        self, client: TestClient, auth_headers: dict, other_user_headers: dict
    ):
        product = _create_product(client, other_user_headers)
        res = client.post(f"/products/{product['id']}/refresh", headers=auth_headers)
        assert res.status_code == 404

    def test_cannot_price_update_other_users_product(
        self, client: TestClient, auth_headers: dict, other_user_headers: dict
    ):
        product = _create_product(client, other_user_headers)
        res = client.patch(
            f"/products/{product['id']}/price", json={"price": 10.0}, headers=auth_headers
        )
        assert res.status_code == 404


class TestUpdateProduct:
    def test_update_target_price(self, client: TestClient, auth_headers: dict):
        product = _create_product(client, auth_headers)
        res = client.put(
            f"/products/{product['id']}", json={"target_price": 25.0}, headers=auth_headers
        )
        assert res.status_code == 200
        assert res.json()["target_price"] == 25.0

    def test_update_negative_target_price_rejected(self, client: TestClient, auth_headers: dict):
        product = _create_product(client, auth_headers)
        res = client.put(
            f"/products/{product['id']}", json={"target_price": -5.0}, headers=auth_headers
        )
        assert res.status_code == 422

    def test_update_missing_product_returns_404(self, client: TestClient, auth_headers: dict):
        res = client.put("/products/99999", json={"name": "X"}, headers=auth_headers)
        assert res.status_code == 404


class TestPriceUpdate:
    def test_price_update_appends_history(self, client: TestClient, auth_headers: dict):
        product = _create_product(client, auth_headers)
        res = client.patch(
            f"/products/{product['id']}/price", json={"price": 99.99}, headers=auth_headers
        )
        assert res.status_code == 200
        assert res.json()["product"]["current_price"] == 99.99

    def test_significant_price_drop_triggers_notification_email(
        self, client: TestClient, auth_headers: dict
    ):
        product = _create_product(client, auth_headers)
        client.patch(f"/products/{product['id']}/price", json={"price": 100.0}, headers=auth_headers)
        res = client.patch(f"/products/{product['id']}/price", json={"price": 80.0}, headers=auth_headers)

        assert res.status_code == 200
        assert "drop" in res.json()["message"].lower()

        from api.products import send_price_alert_email

        send_price_alert_email.delay.assert_called_once()

    def test_small_price_drop_does_not_trigger_notification(
        self, client: TestClient, auth_headers: dict
    ):
        product = _create_product(client, auth_headers)
        client.patch(f"/products/{product['id']}/price", json={"price": 100.0}, headers=auth_headers)
        res = client.patch(f"/products/{product['id']}/price", json={"price": 99.0}, headers=auth_headers)

        assert res.status_code == 200
        assert "drop" not in res.json()["message"].lower()

    def test_negative_price_rejected(self, client: TestClient, auth_headers: dict):
        product = _create_product(client, auth_headers)
        res = client.patch(
            f"/products/{product['id']}/price", json={"price": -5.0}, headers=auth_headers
        )
        assert res.status_code == 422


class TestDeleteProduct:
    def test_delete_product(self, client: TestClient, auth_headers: dict):
        product = _create_product(client, auth_headers)
        res = client.delete(f"/products/{product['id']}", headers=auth_headers)
        assert res.status_code == 200

        follow_up = client.get(f"/products/{product['id']}", headers=auth_headers)
        assert follow_up.status_code == 404


class TestProductLimit:
    def test_exceeding_product_limit_returns_400(self, client: TestClient, auth_headers: dict):
        from main import app

        for i in range(50):
            # This test exercises the 50-product business limit, not the create
            # rate limit — reset it periodically so it doesn't trip first.
            if i % 15 == 0:
                app.state.limiter.reset()
            _create_product(client, auth_headers, name=f"Product {i}")

        app.state.limiter.reset()
        res = client.post(
            "/products",
            json={"url": "https://example.com/over-limit", "name": "One too many", "target_price": 10},
            headers=auth_headers,
        )
        assert res.status_code == 400
