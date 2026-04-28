# Ứng dụng web Project Management MVP

## Yêu cầu nghiệp vụ

Dự án này xây dựng một ứng dụng quản lý dự án. Các tính năng chính:
- Người dùng có thể đăng nhập
- Khi đã đăng nhập, người dùng thấy một bảng Kanban đại diện cho dự án của họ
- Bảng Kanban có các cột cố định và các cột này có thể được đổi tên
- Các thẻ trên bảng Kanban có thể được kéo thả và chỉnh sửa
- Có tính năng AI chat trong sidebar; AI có thể tạo, chỉnh sửa, hoặc di chuyển một hay nhiều thẻ

## Giới hạn

Trong MVP, chỉ có một trải nghiệm đăng nhập người dùng, hardcoded là `user` và `password`, nhưng database phải hỗ trợ nhiều người dùng trong tương lai.

Trong MVP, mỗi người dùng đã đăng nhập chỉ có 1 bảng Kanban.

Trong MVP, ứng dụng chạy local trong một Docker container.

## Quyết định kỹ thuật

- Frontend dùng NextJS
- Backend dùng Python FastAPI, bao gồm việc phục vụ static NextJS site tại `/`
- Toàn bộ ứng dụng được đóng gói vào một Docker container
- Dùng `uv` làm package manager cho Python trong Docker container
- Dùng endpoint `https://apikey.click/v1` cho các AI call. `API_KEY` nằm trong `.env` ở project root
- Dùng `gpt-5.5` làm model. Đặt reasoning effort là `medium`
- Dùng SQLite local database, tự tạo database mới nếu database chưa tồn tại
- Có script start và stop server cho Mac, PC, Linux trong `scripts/`

## Điểm bắt đầu

Một MVP frontend đang hoạt động đã được xây dựng và nằm trong `frontend`. Phần này chưa được thiết kế cho Docker setup. Hiện tại nó là một demo chỉ có frontend.

## Bảng màu

- Accent Yellow: `#ecad0a` - đường nhấn, điểm nổi bật
- Blue Primary: `#209dd7` - liên kết, các khu vực chính
- Purple Secondary: `#753991` - nút submit, hành động quan trọng
- Dark Navy: `#032147` - heading chính
- Gray Text: `#888888` - chữ phụ trợ, label

## Tiêu chuẩn code

1. Dùng phiên bản mới nhất của thư viện và cách tiếp cận idiomatic tính đến hiện tại
2. Giữ mọi thứ đơn giản - KHÔNG over-engineer, LUÔN đơn giản hóa, KHÔNG defensive programming không cần thiết. Không thêm tính năng ngoài phạm vi - tập trung vào sự đơn giản
3. Viết ngắn gọn. Giữ README tối thiểu. QUAN TRỌNG: không dùng emoji
4. Khi gặp vấn đề, luôn xác định root cause trước khi sửa. Không đoán. Chứng minh bằng bằng chứng, rồi sửa đúng root cause

## Tài liệu làm việc

Tất cả tài liệu để lập kế hoạch và thực thi dự án sẽ nằm trong thư mục `docs/`.
Hãy xem tài liệu `docs/PLAN.md` trước khi tiếp tục.
