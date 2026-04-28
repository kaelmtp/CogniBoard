# Hướng dẫn backend

Thư mục này chứa FastAPI backend cho Project Management MVP.

## Hiện trạng

- `app/main.py` định nghĩa FastAPI app.
- `app/main.py` có `create_app(static_dir=...)` để phục vụ static frontend từ root.
- `app/static/` là nơi Docker runtime nhận static NextJS export từ `frontend/out`.
- `app/board.py` định nghĩa board JSON schema, validation, và default Kanban board.
- `app/database.py` quản lý SQLite init, user lazy-create, và board persistence.
- `GET /api/health` trả về `{"status": "ok"}`.
- `GET /api/hello` trả về `{"message": "hello from FastAPI"}`.
- `POST /api/auth/login` nhận `user` / `password` và set HTTP-only cookie `pm_session`.
- `POST /api/auth/logout` xóa session cookie.
- `GET /api/auth/me` trả về current user nếu cookie hợp lệ, ngược lại trả `401`.
- `GET /api/board` trả về board của current user và tạo default board nếu chưa có.
- `PUT /api/board` thay thế board của current user sau khi validate JSON shape.
- `app/auth.py` giữ in-memory session tokens cho MVP.
- `tests/test_app.py` kiểm thử API endpoints và static frontend serving.
- `tests/test_auth.py` kiểm thử login, logout, và session cookie behavior.
- `tests/test_board.py` kiểm thử board API, validation, database creation, và persistence.
- `pyproject.toml` định nghĩa dependencies cho backend và được Docker build bằng `uv`.

## Lệnh test

Chạy từ `backend/`:

```bash
python -m pytest
```

Nếu dùng virtualenv local:

```powershell
.\.venv\Scripts\python.exe -m pytest
```
