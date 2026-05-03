from fastapi.testclient import TestClient

from app.main import create_app


def sign_in(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={"username": "user", "password": "password"},
    )
    assert response.status_code == 200


def test_user_management_requires_session(tmp_path, monkeypatch):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    client = TestClient(create_app(static_dir=tmp_path))

    assert client.get("/api/users").status_code == 401
    assert (
        client.post(
            "/api/users",
            json={"username": "ada", "password": "lovelace"},
        ).status_code
        == 401
    )


def test_signed_in_user_can_list_and_create_users(tmp_path, monkeypatch):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    client = TestClient(create_app(static_dir=tmp_path))
    sign_in(client)

    create_response = client.post(
        "/api/users",
        json={
            "username": "ada",
            "password": "lovelace",
            "displayName": "Ada Lovelace",
        },
    )
    list_response = client.get("/api/users")

    assert create_response.status_code == 200
    assert create_response.json() == {
        "username": "ada",
        "displayName": "Ada Lovelace",
        "isAdmin": False,
    }
    assert list_response.status_code == 200
    assert list_response.json() == [
        {"username": "user", "displayName": "Project Admin", "isAdmin": True},
        {"username": "ada", "displayName": "Ada Lovelace", "isAdmin": False},
    ]


def test_duplicate_username_is_rejected(tmp_path, monkeypatch):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    client = TestClient(create_app(static_dir=tmp_path))
    sign_in(client)

    first_response = client.post(
        "/api/users",
        json={"username": "ada", "password": "lovelace"},
    )
    second_response = client.post(
        "/api/users",
        json={"username": "ada", "password": "different"},
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 409
