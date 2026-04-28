from secrets import token_urlsafe

from fastapi import Cookie, HTTPException, Response
from pydantic import BaseModel


SESSION_COOKIE = "pm_session"
SESSION_TOKENS: dict[str, str] = {}


class LoginRequest(BaseModel):
    username: str
    password: str


def create_session(username: str) -> str:
    token = token_urlsafe(32)
    SESSION_TOKENS[token] = username
    return token


def get_session_user(token: str | None) -> str:
    if not token or token not in SESSION_TOKENS:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return SESSION_TOKENS[token]


def clear_session(response: Response, token: str | None) -> None:
    if token:
        SESSION_TOKENS.pop(token, None)
    response.delete_cookie(SESSION_COOKIE, path="/")


def require_user(pm_session: str | None = Cookie(default=None)) -> str:
    return get_session_user(pm_session)
