# Hướng dẫn scripts

Thư mục này chứa scripts start và stop server cho Windows, macOS, và Linux.

## Scripts hiện có

- `start-windows.ps1`
- `start-windows.cmd`
- `stop-windows.ps1`
- `stop-windows.cmd`
- `start-mac.sh`
- `stop-mac.sh`
- `start-linux.sh`
- `stop-linux.sh`

Các start scripts build Docker image `pm-mvp`, thay container cũ tên `pm-mvp` nếu có, rồi chạy container tại `http://127.0.0.1:8000`.

Các stop scripts remove container `pm-mvp` nếu container đang tồn tại.
