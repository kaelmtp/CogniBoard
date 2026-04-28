from fastapi.testclient import TestClient

from app.main import create_app


def test_login_accepts_hardcoded_credentials_and_sets_cookie(tmp_path):
    client = TestClient(create_app(static_dir=tmp_path))

    response = client.post(
        "/api/auth/login",
        json={"username": "user", "password": "password"},
    )

    assert response.status_code == 200
    assert response.json() == {"username": "user"}
    cookie_header = response.headers["set-cookie"]
    assert "pm_session=" in cookie_header
    assert "HttpOnly" in cookie_header


def test_login_rejects_invalid_credentials(tmp_path):
    client = TestClient(create_app(static_dir=tmp_path))

    response = client.post(
        "/api/auth/login",
        json={"username": "user", "password": "wrong"},
    )

    assert response.status_code == 401
    assert "pm_session" not in response.headers.get("set-cookie", "")


def test_me_requires_session_cookie(tmp_path):
    client = TestClient(create_app(static_dir=tmp_path))

    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_me_returns_current_user_after_login(tmp_path):
    client = TestClient(create_app(static_dir=tmp_path))
    client.post("/api/auth/login", json={"username": "user", "password": "password"})

    response = client.get("/api/auth/me")

    assert response.status_code == 200
    assert response.json() == {"username": "user"}


def test_logout_clears_session_cookie(tmp_path):
    client = TestClient(create_app(static_dir=tmp_path))
    client.post("/api/auth/login", json={"username": "user", "password": "password"})

    response = client.post("/api/auth/logout")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    assert "pm_session=" in response.headers["set-cookie"]
    assert "Max-Age=0" in response.headers["set-cookie"]
    assert client.get("/api/auth/me").status_code == 401
