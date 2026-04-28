import json
import os
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable


AI_BASE_URL = "https://apikey.click/v1"
AI_MODEL = "gpt-5.5"
AI_REASONING_EFFORT = "medium"
AI_USER_AGENT = "curl/8.0.1"

JsonObject = dict[str, Any]
Transport = Callable[[str, dict[str, str], JsonObject], JsonObject]


class AiConfigurationError(RuntimeError):
    pass


class AiProviderError(RuntimeError):
    pass


def load_api_key(start_dir: Path | None = None) -> str:
    api_key = os.environ.get("API_KEY")
    if api_key:
        return api_key

    for directory in _candidate_directories(start_dir or Path.cwd()):
        dotenv_path = directory / ".env"
        if not dotenv_path.exists():
            continue
        dotenv_key = _read_dotenv_value(dotenv_path, "API_KEY")
        if dotenv_key:
            return dotenv_key

    raise AiConfigurationError("API_KEY is required for AI calls")


def _candidate_directories(start_dir: Path) -> list[Path]:
    current = start_dir.resolve()
    if current.is_file():
        current = current.parent
    return [current, *current.parents]


def _read_dotenv_value(path: Path, key: str) -> str | None:
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        name, value = stripped.split("=", 1)
        if name.strip() == key:
            return value.strip().strip('"').strip("'")
    return None


@dataclass
class AiClient:
    api_key: str
    base_url: str = AI_BASE_URL
    model: str = AI_MODEL
    reasoning_effort: str = AI_REASONING_EFFORT
    user_agent: str = AI_USER_AGENT
    transport: Transport | None = None

    def ask(self, prompt: str, max_output_tokens: int | None = None) -> str:
        payload: JsonObject = {
            "model": self.model,
            "input": prompt,
            "reasoning": {"effort": self.reasoning_effort},
        }
        if max_output_tokens is not None:
            payload["max_output_tokens"] = max_output_tokens

        response = self._post("/responses", payload)
        return parse_response_text(response)

    def _post(self, path: str, payload: JsonObject) -> JsonObject:
        url = f"{self.base_url}{path}"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "User-Agent": self.user_agent,
            "Accept": "*/*",
        }
        if self.transport:
            return self.transport(url, headers, payload)
        return _post_json(url, headers, payload)


def get_ai_client() -> AiClient:
    return AiClient(api_key=load_api_key())


def parse_response_text(response: JsonObject) -> str:
    output_text = response.get("output_text")
    if isinstance(output_text, str) and output_text:
        return output_text

    texts: list[str] = []
    for item in response.get("output", []):
        if not isinstance(item, dict):
            continue
        for content in item.get("content", []) or []:
            if isinstance(content, dict) and isinstance(content.get("text"), str):
                texts.append(content["text"])

    if texts:
        return "\n".join(texts)

    raise AiProviderError("AI response did not include output text")


def _post_json(url: str, headers: dict[str, str], payload: JsonObject) -> JsonObject:
    request = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            response_body = response.read().decode("utf-8")
    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", errors="replace")
        raise AiProviderError(f"AI provider returned {error.code}: {body}") from error
    except urllib.error.URLError as error:
        raise AiProviderError(f"AI provider request failed: {error.reason}") from error

    return json.loads(response_body)
