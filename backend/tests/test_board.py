from fastapi.testclient import TestClient

from app.main import create_app


def sign_in(client: TestClient) -> None:
    response = client.post(
        "/api/auth/login",
        json={"username": "user", "password": "password"},
    )
    assert response.status_code == 200


def board_payload() -> dict:
    return {
        "columns": [
            {"id": "col-backlog", "title": "Backlog", "cardIds": ["card-1"]},
            {"id": "col-done", "title": "Done", "cardIds": []},
        ],
        "cards": {
            "card-1": {
                "id": "card-1",
                "title": "Write tests",
                "details": "Cover persistence before implementation.",
            }
        },
    }


def test_board_requires_session(tmp_path, monkeypatch):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    client = TestClient(create_app(static_dir=tmp_path))

    response = client.get("/api/board")

    assert response.status_code == 401


def test_get_board_creates_database_user_and_default_board(tmp_path, monkeypatch):
    database_path = tmp_path / "pm.sqlite"
    monkeypatch.setenv("PM_DATABASE_PATH", str(database_path))
    client = TestClient(create_app(static_dir=tmp_path))
    sign_in(client)

    response = client.get("/api/board")

    assert response.status_code == 200
    data = response.json()
    assert database_path.exists()
    assert [column["id"] for column in data["columns"]] == [
        "col-backlog",
        "col-discovery",
        "col-progress",
        "col-review",
        "col-done",
    ]
    assert data["cards"]["card-1"]["title"] == "Align roadmap themes"


def test_put_board_replaces_signed_in_users_board(tmp_path, monkeypatch):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    client = TestClient(create_app(static_dir=tmp_path))
    sign_in(client)

    response = client.put("/api/board", json=board_payload())

    assert response.status_code == 200
    assert response.json() == board_payload()
    assert client.get("/api/board").json() == board_payload()


def test_put_board_rejects_invalid_json_without_overwriting_saved_board(
    tmp_path, monkeypatch
):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    client = TestClient(create_app(static_dir=tmp_path))
    sign_in(client)
    client.put("/api/board", json=board_payload())

    response = client.put(
        "/api/board",
        json={
            "columns": [
                {"id": "col-backlog", "title": "Backlog", "cardIds": ["missing"]}
            ],
            "cards": {},
        },
    )

    assert response.status_code == 422
    assert client.get("/api/board").json() == board_payload()


def test_board_data_persists_across_app_reinitialization(tmp_path, monkeypatch):
    database_path = tmp_path / "pm.sqlite"
    monkeypatch.setenv("PM_DATABASE_PATH", str(database_path))
    first_client = TestClient(create_app(static_dir=tmp_path))
    sign_in(first_client)
    first_client.put("/api/board", json=board_payload())

    second_client = TestClient(create_app(static_dir=tmp_path))
    sign_in(second_client)
    response = second_client.get("/api/board")

    assert response.status_code == 200
    assert response.json() == board_payload()
