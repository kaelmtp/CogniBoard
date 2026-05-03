import json

from fastapi.testclient import TestClient

from app.ai_chat import (
    ChatMessage,
    build_ai_prompt,
    parse_ai_chat_response,
)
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


def board_with_created_card() -> dict:
    board = board_payload()
    board["columns"][0]["cardIds"].append("card-2")
    board["cards"]["card-2"] = {
        "id": "card-2",
        "title": "Draft release notes",
        "details": "Prepare concise notes for the MVP update.",
    }
    return board


def board_with_moved_card() -> dict:
    board = board_payload()
    board["columns"][0]["cardIds"] = []
    board["columns"][1]["cardIds"] = ["card-1"]
    return board


class FakeAiClient:
    def __init__(self, response_text: str):
        self.response_text = response_text
        self.prompts: list[str] = []

    def ask(self, prompt: str) -> str:
        self.prompts.append(prompt)
        return self.response_text


def test_build_ai_prompt_includes_board_message_and_recent_history():
    prompt = build_ai_prompt(
        board=board_payload(),
        user_message="Move card-1 to Done",
        history=[
            ChatMessage(role="user", content="What is on my board?"),
            ChatMessage(role="assistant", content="You have one card."),
        ],
    )

    assert "Return only valid JSON" in prompt
    assert '"current_board"' in prompt
    assert '"recent_history"' in prompt
    assert "Move card-1 to Done" in prompt
    assert "You have one card." in prompt
    assert "updated_board" in prompt


def test_parse_ai_chat_response_allows_conversation_without_board_update():
    response = parse_ai_chat_response(
        json.dumps(
            {
                "message": "No board changes needed.",
                "updated_board": None,
                "change_summary": None,
            }
        )
    )

    assert response.message == "No board changes needed."
    assert response.updated_board is None
    assert response.change_summary is None


def test_parse_ai_chat_response_validates_updated_board():
    response = parse_ai_chat_response(
        json.dumps(
            {
                "message": "Created a card.",
                "updated_board": board_with_created_card(),
                "change_summary": "Added card-2 to Backlog.",
            }
        )
    )

    assert response.updated_board is not None
    assert response.updated_board.cards["card-2"].title == "Draft release notes"
    assert response.change_summary == "Added card-2 to Backlog."


def test_ai_chat_requires_session(tmp_path, monkeypatch):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    client = TestClient(create_app(static_dir=tmp_path))

    response = client.post("/api/ai/chat", json={"message": "Hello"})

    assert response.status_code == 401


def test_ai_chat_returns_assistant_message_without_board_update(
    tmp_path, monkeypatch
):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    fake_ai = FakeAiClient(
        json.dumps(
            {
                "message": "I can help with that.",
                "updated_board": None,
                "change_summary": None,
            }
        )
    )
    monkeypatch.setattr("app.main.get_ai_client", lambda: fake_ai)
    client = TestClient(create_app(static_dir=tmp_path))
    sign_in(client)

    response = client.post("/api/ai/chat", json={"message": "What can you do?"})

    assert response.status_code == 200
    assert response.json() == {
        "message": "I can help with that.",
        "board": None,
        "changeSummary": None,
    }
    assert len(fake_ai.prompts) == 1
    assert "What can you do?" in fake_ai.prompts[0]


def test_ai_chat_persists_valid_created_card_update(tmp_path, monkeypatch):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    fake_ai = FakeAiClient(
        json.dumps(
            {
                "message": "Created the card.",
                "updated_board": board_with_created_card(),
                "change_summary": "Added card-2 to Backlog.",
            }
        )
    )
    monkeypatch.setattr("app.main.get_ai_client", lambda: fake_ai)
    client = TestClient(create_app(static_dir=tmp_path))
    sign_in(client)
    client.put("/api/board", json=board_payload())

    response = client.post(
        "/api/ai/chat",
        json={"message": "Create a release notes card in Backlog"},
    )

    assert response.status_code == 200
    assert response.json()["message"] == "Created the card."
    assert response.json()["board"] == board_with_created_card()
    assert response.json()["changeSummary"] == "Added card-2 to Backlog."
    assert client.get("/api/board").json() == board_with_created_card()


def test_ai_chat_persists_valid_moved_card_update(tmp_path, monkeypatch):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    fake_ai = FakeAiClient(
        json.dumps(
            {
                "message": "Moved the card.",
                "updated_board": board_with_moved_card(),
                "change_summary": "Moved card-1 to Done.",
            }
        )
    )
    monkeypatch.setattr("app.main.get_ai_client", lambda: fake_ai)
    client = TestClient(create_app(static_dir=tmp_path))
    sign_in(client)
    client.put("/api/board", json=board_payload())

    response = client.post("/api/ai/chat", json={"message": "Move card-1 to Done"})

    assert response.status_code == 200
    assert response.json()["board"] == board_with_moved_card()
    assert client.get("/api/board").json() == board_with_moved_card()


def test_ai_chat_updates_the_selected_board_only(tmp_path, monkeypatch):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    fake_ai = FakeAiClient(
        json.dumps(
            {
                "message": "Created the card.",
                "updated_board": board_with_created_card(),
                "change_summary": "Added card-2 to Backlog.",
            }
        )
    )
    monkeypatch.setattr("app.main.get_ai_client", lambda: fake_ai)
    client = TestClient(create_app(static_dir=tmp_path))
    sign_in(client)
    first_board_id = client.post("/api/boards", json={"title": "First"}).json()["id"]
    second_board_id = client.post("/api/boards", json={"title": "Second"}).json()["id"]
    client.put(f"/api/boards/{first_board_id}", json=board_payload())
    client.put(f"/api/boards/{second_board_id}", json=board_payload())

    response = client.post(
        "/api/ai/chat",
        json={
            "message": "Create a release notes card in Backlog",
            "boardId": second_board_id,
        },
    )

    assert response.status_code == 200
    assert response.json()["board"] == board_with_created_card()
    assert client.get(f"/api/boards/{second_board_id}").json()["cards"] == (
        board_with_created_card()["cards"]
    )
    assert client.get(f"/api/boards/{first_board_id}").json()["cards"] == (
        board_payload()["cards"]
    )


def test_ai_chat_rejects_invalid_board_update_without_overwriting_saved_board(
    tmp_path, monkeypatch
):
    monkeypatch.setenv("PM_DATABASE_PATH", str(tmp_path / "pm.sqlite"))
    invalid_board = board_payload()
    invalid_board["columns"][0]["cardIds"] = ["missing-card"]
    fake_ai = FakeAiClient(
        json.dumps(
            {
                "message": "I updated the board.",
                "updated_board": invalid_board,
                "change_summary": "Invalid update.",
            }
        )
    )
    monkeypatch.setattr("app.main.get_ai_client", lambda: fake_ai)
    client = TestClient(create_app(static_dir=tmp_path))
    sign_in(client)
    client.put("/api/board", json=board_payload())

    response = client.post("/api/ai/chat", json={"message": "Make a bad update"})

    assert response.status_code == 502
    assert "Invalid AI response" in response.json()["detail"]
    assert client.get("/api/board").json() == board_payload()
