from pathlib import Path

from fastapi import Cookie, Depends, FastAPI, HTTPException, Response
from fastapi.staticfiles import StaticFiles

from app.auth import (
    SESSION_COOKIE,
    LoginRequest,
    clear_session,
    create_session,
    require_user,
)
from app.board import BoardData
from app.database import connect, get_or_create_board, replace_board


BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"


def create_app(static_dir: Path = STATIC_DIR) -> FastAPI:
    app = FastAPI(title="Project Management MVP")

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.get("/api/hello")
    def hello() -> dict[str, str]:
        return {"message": "hello from FastAPI"}

    @app.post("/api/auth/login")
    def login(request: LoginRequest, response: Response) -> dict[str, str]:
        if request.username != "user" or request.password != "password":
            raise HTTPException(status_code=401, detail="Invalid credentials")
        token = create_session(request.username)
        response.set_cookie(
            SESSION_COOKIE,
            token,
            httponly=True,
            samesite="lax",
            path="/",
        )
        return {"username": request.username}

    @app.post("/api/auth/logout")
    def logout(response: Response, pm_session: str | None = Cookie(default=None)) -> dict[str, str]:
        clear_session(response, pm_session)
        return {"status": "ok"}

    @app.get("/api/auth/me")
    def me(username: str = Depends(require_user)) -> dict[str, str]:
        return {"username": username}

    @app.get("/api/board")
    def get_board(username: str = Depends(require_user)) -> dict:
        with connect() as connection:
            board = get_or_create_board(connection, username)
        return board.model_dump()

    @app.put("/api/board")
    def put_board(
        board: BoardData,
        username: str = Depends(require_user),
    ) -> dict:
        with connect() as connection:
            saved_board = replace_board(connection, username, board)
        return saved_board.model_dump()

    app.mount("/", StaticFiles(directory=static_dir, html=True), name="frontend")
    return app


app = create_app()
