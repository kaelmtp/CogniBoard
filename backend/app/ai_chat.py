import json
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.board import BoardData


MAX_HISTORY_MESSAGES = 10
CONVERSATION_HISTORY: dict[str, list["ChatMessage"]] = {}


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class AiChatRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    message: str = Field(min_length=1)
    board_id: int | None = Field(default=None, alias="boardId")


class StructuredAiResponse(BaseModel):
    message: str = Field(min_length=1)
    updated_board: BoardData | None = None
    change_summary: str | None = None


class AiChatApiResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    message: str
    board: BoardData | None = None
    change_summary: str | None = Field(default=None, alias="changeSummary")


def build_ai_prompt(
    board: BoardData | dict,
    user_message: str,
    history: list[ChatMessage],
) -> str:
    board_data = board.model_dump() if isinstance(board, BoardData) else board
    prompt_contract = {
        "current_board": board_data,
        "user_message": user_message,
        "recent_history": [message.model_dump() for message in history],
        "response_schema": {
            "message": "User-facing assistant message.",
            "updated_board": "Optional complete updated board JSON, or null.",
            "change_summary": "Optional short summary of board changes, or null.",
        },
    }
    return (
        "You are an AI assistant inside a project management Kanban app.\n"
        "You can answer normally, or update the board by returning a complete "
        "valid board JSON in updated_board.\n"
        "Return only valid JSON matching response_schema. Do not wrap it in "
        "markdown fences.\n\n"
        f"{json.dumps(prompt_contract, ensure_ascii=False, separators=(',', ':'))}"
    )


def parse_ai_chat_response(raw_response: str) -> StructuredAiResponse:
    try:
        data = json.loads(raw_response)
        return StructuredAiResponse.model_validate(data)
    except (json.JSONDecodeError, ValidationError, TypeError) as error:
        raise ValueError("Invalid AI response") from error


def get_recent_history(username: str) -> list[ChatMessage]:
    return CONVERSATION_HISTORY.get(username, [])[-MAX_HISTORY_MESSAGES:]


def append_chat_exchange(username: str, user_message: str, assistant_message: str) -> None:
    history = CONVERSATION_HISTORY.setdefault(username, [])
    history.extend(
        [
            ChatMessage(role="user", content=user_message),
            ChatMessage(role="assistant", content=assistant_message),
        ]
    )
    del history[:-MAX_HISTORY_MESSAGES]
