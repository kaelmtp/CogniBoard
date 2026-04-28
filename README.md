# Project Management MVP

## Chạy local bằng Docker

Windows:

```powershell
.\scripts\start-windows.cmd
```

macOS:

```bash
./scripts/start-mac.sh
```

Linux:

```bash
./scripts/start-linux.sh
```

Ứng dụng chạy tại `http://127.0.0.1:8000`.

Dữ liệu SQLite được lưu trong Docker volume `pm-mvp-data`.

Nếu có file `.env` ở project root, start script sẽ truyền file này vào Docker container.

Đăng nhập MVP:

- Username: `user`
- Password: `password`

## Dừng server

Windows:

```powershell
.\scripts\stop-windows.cmd
```

macOS:

```bash
./scripts/stop-mac.sh
```

Linux:

```bash
./scripts/stop-linux.sh
```

## Kiểm tra AI connectivity

Tạo `.env` ở project root với `API_KEY=...`, rồi chạy:

```powershell
cd backend
.\.venv\Scripts\python.exe scripts\check_ai_connectivity.py
```

Script này gọi thật `https://apikey.click/v1` bằng `gpt-5.5`.
