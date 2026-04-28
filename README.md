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
