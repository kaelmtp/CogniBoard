import json
import os
import sqlite3
from pathlib import Path

from app.board import BoardData, DEFAULT_BOARD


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
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS boards (
          id INTEGER PRIMARY KEY,
          user_id INTEGER NOT NULL UNIQUE,
          title TEXT NOT NULL DEFAULT 'Project Board',
          schema_version INTEGER NOT NULL DEFAULT 1,
          board_json TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
        """
    )
    connection.commit()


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


def get_or_create_board(connection: sqlite3.Connection, username: str) -> BoardData:
    user_id = get_or_create_user(connection, username)
    row = connection.execute(
        "SELECT board_json FROM boards WHERE user_id = ?",
        (user_id,),
    ).fetchone()
    if row:
        return BoardData.model_validate_json(row["board_json"])

    board_json = json.dumps(DEFAULT_BOARD.model_dump(), separators=(",", ":"))
    connection.execute(
        "INSERT INTO boards (user_id, board_json) VALUES (?, ?)",
        (user_id, board_json),
    )
    connection.commit()
    return DEFAULT_BOARD


def replace_board(
    connection: sqlite3.Connection,
    username: str,
    board: BoardData,
) -> BoardData:
    user_id = get_or_create_user(connection, username)
    board_json = json.dumps(board.model_dump(), separators=(",", ":"))
    with connection:
        row = connection.execute(
            "SELECT id FROM boards WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        if row:
            connection.execute(
                """
                UPDATE boards
                SET board_json = ?, schema_version = 1, updated_at = CURRENT_TIMESTAMP
                WHERE user_id = ?
                """,
                (board_json, user_id),
            )
        else:
            connection.execute(
                "INSERT INTO boards (user_id, board_json) VALUES (?, ?)",
                (user_id, board_json),
            )
    return board
