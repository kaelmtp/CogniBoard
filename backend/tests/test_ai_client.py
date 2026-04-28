import pytest

from app.ai_client import AiClient, AiConfigurationError, load_api_key


def test_ai_client_builds_responses_request_payload():
    captured = {}

    def transport(url, headers, payload):
        captured["url"] = url
        captured["headers"] = headers
        captured["payload"] = payload
        return {
            "output": [
                {
                    "type": "message",
                    "content": [{"type": "output_text", "text": "4"}],
                }
            ]
        }

    client = AiClient(api_key="test-key", transport=transport)

    response_text = client.ask("2+2?", max_output_tokens=8)

    assert response_text == "4"
    assert captured["url"] == "https://apikey.click/v1/responses"
    assert captured["headers"] == {
        "Authorization": "Bearer test-key",
        "Content-Type": "application/json",
        "User-Agent": "curl/8.0.1",
        "Accept": "*/*",
    }
    assert captured["payload"] == {
        "model": "gpt-5.5",
        "input": "2+2?",
        "reasoning": {"effort": "medium"},
        "max_output_tokens": 8,
    }


def test_ai_client_parses_message_text_after_reasoning_items():
    def transport(url, headers, payload):
        return {
            "output": [
                {"type": "reasoning", "encrypted_content": "opaque"},
                {
                    "type": "message",
                    "content": [{"type": "output_text", "text": "pong"}],
                },
            ]
        }

    client = AiClient(api_key="test-key", transport=transport)

    assert client.ask("Say pong only") == "pong"


def test_load_api_key_reads_parent_dotenv(tmp_path, monkeypatch):
    project_root = tmp_path / "project"
    backend_dir = project_root / "backend"
    backend_dir.mkdir(parents=True)
    (project_root / ".env").write_text("API_KEY=from-dotenv\n", encoding="utf-8")
    monkeypatch.delenv("API_KEY", raising=False)

    assert load_api_key(start_dir=backend_dir) == "from-dotenv"


def test_load_api_key_prefers_environment(monkeypatch, tmp_path):
    (tmp_path / ".env").write_text("API_KEY=from-dotenv\n", encoding="utf-8")
    monkeypatch.setenv("API_KEY", "from-env")

    assert load_api_key(start_dir=tmp_path) == "from-env"


def test_load_api_key_raises_clear_error_when_missing(monkeypatch, tmp_path):
    monkeypatch.delenv("API_KEY", raising=False)

    with pytest.raises(AiConfigurationError, match="API_KEY"):
        load_api_key(start_dir=tmp_path)
