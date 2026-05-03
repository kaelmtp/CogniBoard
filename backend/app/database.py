import json
import os
import sqlite3
from hashlib import sha256
from pathlib import Path

from app.auth import UserResponse
from app.board import BoardData, BoardRecord, BoardSummary, DEFAULT_BOARD


DEFAULT_DATABASE_PATH = Path("data/pm.sqlite")


def database_path() -> Path:
    return Path(os.environ.get("PM_DATABASE_PATH", DEFAULT_DATABASE_PATH))


def connect() -> sqlite3.Connection:
    path = database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path)
    connection.execute("PRAGMA foreign_keys = ON")
    connection.row_factory = sqlite3.Row
    initialize_database(connection)
    return connection


def initialize_database(connection: sqlite3.Connection) -> None:
    connection.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY,
          username TEXT NOT NULL UNIQUE,
          display_name TEXT NOT NULL DEFAULT '',
          password_hash TEXT NOT NULL DEFAULT '',
          is_admin INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS boards (
          id INTEGER PRIMARY KEY,
          user_id INTEGER NOT NULL,
          title TEXT NOT NULL DEFAULT 'Project Board',
          schema_version INTEGER NOT NULL DEFAULT 1,
          board_json TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """
    )
    migrate_users_table(connection)
    migrate_boards_table(connection)
    ensure_default_user(connection)
    connection.commit()


def hash_password(password: str) -> str:
    return sha256(password.encode("utf-8")).hexdigest()


def migrate_users_table(connection: sqlite3.Connection) -> None:
    columns = {
        row["name"]
        for row in connection.execute("PRAGMA table_info(users)").fetchall()
    }
    if "display_name" not in columns:
        connection.execute("ALTER TABLE users ADD COLUMN display_name TEXT NOT NULL DEFAULT ''")
    if "password_hash" not in columns:
        connection.execute("ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''")
    if "is_admin" not in columns:
        connection.execute("ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0")


def migrate_boards_table(connection: sqlite3.Connection) -> None:
    row = connection.execute(
        "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'boards'"
    ).fetchone()
    if not row or "user_id INTEGER NOT NULL UNIQUE" not in row["sql"]:
        return

    connection.executescript(
        """
        CREATE TABLE boards_new (
          id INTEGER PRIMARY KEY,
          user_id INTEGER NOT NULL,
          title TEXT NOT NULL DEFAULT 'Project Board',
          schema_version INTEGER NOT NULL DEFAULT 1,
          board_json TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        INSERT INTO boards_new (
          id, user_id, title, schema_version, board_json, created_at, updated_at
        )
        SELECT id, user_id, title, schema_version, board_json, created_at, updated_at
        FROM boards;
        DROP TABLE boards;
        ALTER TABLE boards_new RENAME TO boards;
        """
    )


def ensure_default_user(connection: sqlite3.Connection) -> None:
    row = connection.execute(
        "SELECT id FROM users WHERE username = ?",
        ("user",),
    ).fetchone()
    if row:
        connection.execute(
            """
            UPDATE users
            SET display_name = CASE WHEN display_name = '' THEN ? ELSE display_name END,
                password_hash = CASE WHEN password_hash = '' THEN ? ELSE password_hash END,
                is_admin = 1
            WHERE username = ?
            """,
            ("Project Admin", hash_password("password"), "user"),
        )
        return

    connection.execute(
        """
        INSERT INTO users (username, display_name, password_hash, is_admin)
        VALUES (?, ?, ?, 1)
        """,
        ("user", "Project Admin", hash_password("password")),
    )


def user_from_row(row: sqlite3.Row) -> UserResponse:
    return UserResponse(
        username=row["username"],
        displayName=row["display_name"],
        isAdmin=bool(row["is_admin"]),
    )


def get_user_by_credentials(
    connection: sqlite3.Connection,
    username: str,
    password: str,
) -> UserResponse | None:
    row = connection.execute(
        """
        SELECT username, display_name, is_admin
        FROM users
        WHERE username = ? AND password_hash = ?
        """,
        (username, hash_password(password)),
    ).fetchone()
    if not row:
        return None
    return user_from_row(row)


def list_users(connection: sqlite3.Connection) -> list[UserResponse]:
    rows = connection.execute(
        """
        SELECT username, display_name, is_admin
        FROM users
        ORDER BY id
        """
    ).fetchall()
    return [user_from_row(row) for row in rows]


def create_user(
    connection: sqlite3.Connection,
    username: str,
    password: str,
    display_name: str | None = None,
) -> UserResponse:
    name = display_name or username
    try:
        connection.execute(
            """
            INSERT INTO users (username, display_name, password_hash)
            VALUES (?, ?, ?)
            """,
            (username, name, hash_password(password)),
        )
        connection.commit()
    except sqlite3.IntegrityError as error:
        raise ValueError("Username already exists") from error

    row = connection.execute(
        "SELECT username, display_name, is_admin FROM users WHERE username = ?",
        (username,),
    ).fetchone()
    return user_from_row(row)


def get_or_create_user(connection: sqlite3.Connection, username: str) -> int:
    row = connection.execute(
        "SELECT id FROM users WHERE username = ?",
        (username,),
    ).fetchone()
    if row:
        return int(row["id"])

    cursor = connection.execute(
        "INSERT INTO users (username) VALUES (?)",
        (username,),
    )
    connection.commit()
    return int(cursor.lastrowid)


def board_record_from_row(row: sqlite3.Row) -> BoardRecord:
    board = BoardData.model_validate_json(row["board_json"])
    return BoardRecord(id=row["id"], title=row["title"], **board.model_dump())


def create_board(
    connection: sqlite3.Connection,
    username: str,
    title: str,
) -> BoardRecord:
    user_id = get_or_create_user(connection, username)
    existing_board = connection.execute(
        "SELECT id FROM boards WHERE user_id = ? ORDER BY id LIMIT 1",
        (user_id,),
    ).fetchone()
    if existing_board is None and title != "Project Board":
        create_board(connection, username, "Project Board")

    board_json = json.dumps(DEFAULT_BOARD.model_dump(), separators=(",", ":"))
    cursor = connection.execute(
        "INSERT INTO boards (user_id, title, board_json) VALUES (?, ?, ?)",
        (user_id, title, board_json),
    )
    connection.commit()
    return BoardRecord(id=int(cursor.lastrowid), title=title, **DEFAULT_BOARD.model_dump())


def get_or_create_board(connection: sqlite3.Connection, username: str) -> BoardData:
    board = get_or_create_board_record(connection, username)
    return BoardData.model_validate(board.model_dump(exclude={"id", "title"}))


def get_or_create_board_record(connection: sqlite3.Connection, username: str) -> BoardRecord:
    user_id = get_or_create_user(connection, username)
    row = connection.execute(
        "SELECT id, title, board_json FROM boards WHERE user_id = ? ORDER BY id LIMIT 1",
        (user_id,),
    ).fetchone()
    if row:
        return board_record_from_row(row)
    return create_board(connection, username, "Project Board")


def list_boards(connection: sqlite3.Connection, username: str) -> list[BoardSummary]:
    get_or_create_board_record(connection, username)
    user_id = get_or_create_user(connection, username)
    rows = connection.execute(
        "SELECT id, title, board_json FROM boards WHERE user_id = ? ORDER BY id",
        (user_id,),
    ).fetchall()
    summaries = []
    for row in rows:
        board = BoardData.model_validate_json(row["board_json"])
        summaries.append(
            BoardSummary(id=row["id"], title=row["title"], cardCount=len(board.cards))
        )
    return summaries


def get_board_by_id(
    connection: sqlite3.Connection,
    username: str,
    board_id: int,
) -> BoardRecord | None:
    user_id = get_or_create_user(connection, username)
    row = connection.execute(
        """
        SELECT id, title, board_json
        FROM boards
        WHERE id = ? AND user_id = ?
        """,
        (board_id, user_id),
    ).fetchone()
    if not row:
        return None
    return board_record_from_row(row)


def replace_board(
    connection: sqlite3.Connection,
    username: str,
    board: BoardData,
) -> BoardData:
    default_board = get_or_create_board_record(connection, username)
    return replace_board_by_id(connection, username, default_board.id, board)


def replace_board_by_id(
    connection: sqlite3.Connection,
    username: str,
    board_id: int,
    board: BoardData,
) -> BoardData:
    user_id = get_or_create_user(connection, username)
    board_json = json.dumps(board.model_dump(), separators=(",", ":"))
    with connection:
        row = connection.execute(
            "SELECT id FROM boards WHERE id = ? AND user_id = ?",
            (board_id, user_id),
        ).fetchone()
        if row:
            connection.execute(
                """
                UPDATE boards
                SET board_json = ?, schema_version = 1, updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND user_id = ?
                """,
                (board_json, board_id, user_id),
            )
        else:
            raise LookupError("Board not found")
    return board
