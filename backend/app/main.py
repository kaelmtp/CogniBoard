from contextlib import closing
from pathlib import Path

from fastapi import Cookie, Depends, FastAPI, HTTPException, Response
from fastapi.staticfiles import StaticFiles

from app.ai_chat import (
    AiChatApiResponse,
    AiChatRequest,
    append_chat_exchange,
    build_ai_prompt,
    get_recent_history,
    parse_ai_chat_response,
)
from app.ai_client import AiProviderError, get_ai_client
from app.auth import (
    CreateUserRequest,
    SESSION_COOKIE,
    LoginRequest,
    clear_session,
    create_session,
    require_user,
)
from app.board import BoardCreateRequest, BoardData
from app.database import (
    connect,
    create_board,
    create_user,
    get_board_by_id,
    get_or_create_board,
    get_user_by_credentials,
    list_boards,
    list_users,
    replace_board,
    replace_board_by_id,
)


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
    def login(request: LoginRequest, response: Response) -> dict:
        with closing(connect()) as connection:
            user = get_user_by_credentials(
                connection,
                request.username,
                request.password,
            )
        if user is None:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        token = create_session(request.username)
        response.set_cookie(
            SESSION_COOKIE,
            token,
            httponly=True,
            samesite="lax",
            path="/",
        )
        return user.model_dump(by_alias=True)

    @app.post("/api/auth/logout")
    def logout(response: Response, pm_session: str | None = Cookie(default=None)) -> dict[str, str]:
        clear_session(response, pm_session)
        return {"status": "ok"}

    @app.get("/api/auth/me")
    def me(username: str = Depends(require_user)) -> dict:
        with closing(connect()) as connection:
            users = list_users(connection)
        user = next(user for user in users if user.username == username)
        return user.model_dump(by_alias=True)

    @app.get("/api/users")
    def get_users(username: str = Depends(require_user)) -> list[dict]:
        with closing(connect()) as connection:
            users = list_users(connection)
        return [user.model_dump(by_alias=True) for user in users]

    @app.post("/api/users")
    def post_user(
        request: CreateUserRequest,
        username: str = Depends(require_user),
    ) -> dict:
        try:
            with closing(connect()) as connection:
                user = create_user(
                    connection,
                    request.username,
                    request.password,
                    request.display_name,
                )
        except ValueError as error:
            raise HTTPException(status_code=409, detail="Username already exists") from error
        return user.model_dump(by_alias=True)

    @app.get("/api/board")
    def get_board(username: str = Depends(require_user)) -> dict:
        with closing(connect()) as connection:
            board = get_or_create_board(connection, username)
        return board.model_dump()

    @app.put("/api/board")
    def put_board(
        board: BoardData,
        username: str = Depends(require_user),
    ) -> dict:
        with closing(connect()) as connection:
            saved_board = replace_board(connection, username, board)
        return saved_board.model_dump()

    @app.get("/api/boards")
    def get_boards(username: str = Depends(require_user)) -> list[dict]:
        with closing(connect()) as connection:
            boards = list_boards(connection, username)
        return [board.model_dump(by_alias=True) for board in boards]

    @app.post("/api/boards")
    def post_board(
        request: BoardCreateRequest,
        username: str = Depends(require_user),
    ) -> dict:
        with closing(connect()) as connection:
            board = create_board(connection, username, request.title)
        return board.model_dump()

    @app.get("/api/boards/{board_id}")
    def get_named_board(
        board_id: int,
        username: str = Depends(require_user),
    ) -> dict:
        with closing(connect()) as connection:
            board = get_board_by_id(connection, username, board_id)
        if board is None:
            raise HTTPException(status_code=404, detail="Board not found")
        return board.model_dump()

    @app.put("/api/boards/{board_id}")
    def put_named_board(
        board_id: int,
        board: BoardData,
        username: str = Depends(require_user),
    ) -> dict:
        try:
            with closing(connect()) as connection:
                saved_board = replace_board_by_id(connection, username, board_id, board)
        except LookupError as error:
            raise HTTPException(status_code=404, detail="Board not found") from error
        return saved_board.model_dump()

    @app.post("/api/ai/chat")
    def ai_chat(
        request: AiChatRequest,
        username: str = Depends(require_user),
    ) -> dict:
        with closing(connect()) as connection:
            if request.board_id is None:
                current_board = get_or_create_board(connection, username)
            else:
                selected_board = get_board_by_id(connection, username, request.board_id)
                if selected_board is None:
                    raise HTTPException(status_code=404, detail="Board not found")
                current_board = BoardData.model_validate(
                    selected_board.model_dump(exclude={"id", "title"})
                )

        prompt = build_ai_prompt(
            board=current_board,
            user_message=request.message,
            history=get_recent_history(username),
        )
        try:
            ai_response = parse_ai_chat_response(get_ai_client().ask(prompt))
        except (AiProviderError, ValueError) as error:
            raise HTTPException(status_code=502, detail="Invalid AI response") from error

        saved_board = None
        if ai_response.updated_board is not None:
            with closing(connect()) as connection:
                if request.board_id is None:
                    saved_board = replace_board(
                        connection,
                        username,
                        ai_response.updated_board,
                    )
                else:
                    saved_board = replace_board_by_id(
                        connection,
                        username,
                        request.board_id,
                        ai_response.updated_board,
                    )

        append_chat_exchange(username, request.message, ai_response.message)
        response = AiChatApiResponse(
            message=ai_response.message,
            board=saved_board,
            change_summary=ai_response.change_summary,
        )
        return response.model_dump(by_alias=True)

    app.mount("/", StaticFiles(directory=static_dir, html=True), name="frontend")
    return app


app = create_app()
