# Database design

Tài liệu này ghi lại thiết kế SQLite cho MVP trước khi triển khai persistence ở Phần 6.

## Mục tiêu

- Hỗ trợ nhiều user trong schema, dù MVP chỉ login bằng `user` / `password`.
- Mỗi user có đúng một Kanban board trong MVP.
- Lưu board state dưới dạng JSON để giữ implementation đơn giản.
- Giữ JSON board gần với `frontend/src/lib/kanban.ts` để giảm mapping giữa frontend và backend.

## File database

Backend dùng SQLite file tại:

```text
/app/data/pm.sqlite
```

Backend đọc path từ env `PM_DATABASE_PATH`. Docker runtime đặt default là `/app/data/pm.sqlite`; khi chạy backend trực tiếp ngoài Docker mà không set env, default local là `data/pm.sqlite` theo working directory backend.

Trong Docker, thư mục `/app/data` nên được mount bằng Docker volume hoặc bind mount để dữ liệu còn sau khi container bị xóa. Khi chạy test, backend dùng temp database riêng qua `PM_DATABASE_PATH` để không ghi vào file thật.

Local development ngoài Docker có thể dùng cùng biến cấu hình trỏ tới `backend/data/pm.sqlite`. File SQLite local và journal files không được commit.

Phần 6 nên thêm ignore rule cho `backend/data/` hoặc `*.sqlite*` trước khi tạo database local.

## Tables

### `users`

Lưu danh tính user ở mức tối thiểu. MVP vẫn kiểm tra credential hardcoded trong auth, nhưng backend sẽ seed hoặc lazy-create row `user` để board có owner rõ ràng.

```sql
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### `boards`

Mỗi user có một board trong MVP. Constraint `UNIQUE(user_id)` giữ đúng phạm vi này. Nếu sau này cần nhiều board cho một user, bỏ unique constraint và thêm selector UI/API khi có requirement.

```sql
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
```

## Board JSON

`board_json` là JSON object version 1. Version được lưu ở column `schema_version`, không nhúng vào JSON, để JSON giữ nguyên shape frontend hiện tại.

```json
{
  "columns": [
    {
      "id": "col-backlog",
      "title": "Backlog",
      "cardIds": ["card-1", "card-2"]
    }
  ],
  "cards": {
    "card-1": {
      "id": "card-1",
      "title": "Align roadmap themes",
      "details": "Draft quarterly themes with impact statements and metrics."
    }
  }
}
```

Rules:

- `columns` là array có thứ tự; thứ tự array là thứ tự column hiển thị.
- `columns[].id` là string ổn định và unique trong board.
- `columns[].title` là tên column người dùng có thể đổi.
- `columns[].cardIds` là thứ tự card trong column.
- `cards` là object map từ card id sang card payload.
- `cards[id].id` phải bằng key trong `cards`.
- Mọi `cardIds` phải trỏ tới card tồn tại trong `cards`.
- Card không xuất hiện trong bất kỳ `cardIds` nào là invalid.
- Một card id không được xuất hiện trong nhiều column.
- `title` và `details` là string; backend có thể trim title và reject title rỗng.

## Initial board

Khi user đã authenticated nhưng chưa có row board:

1. Tìm hoặc tạo row trong `users` theo username.
2. Tạo row trong `boards` cho user đó.
3. Seed `board_json` bằng cùng dữ liệu demo hiện tại trong `frontend/src/lib/kanban.ts`.

Seed ban đầu dùng 5 column cố định:

- `col-backlog`
- `col-discovery`
- `col-progress`
- `col-review`
- `col-done`

Các column có thể đổi tên, nhưng id giữ nguyên để frontend, persistence và AI update có anchor ổn định.

## Update rules

MVP dùng một API read/write board đơn giản:

- `GET /api/board` trả về board của signed-in user.
- `PUT /api/board` thay thế toàn bộ `board_json` của signed-in user sau khi validate.

Không thêm targeted endpoints trong MVP trừ khi implementation thực tế cho thấy whole-board replacement làm code phức tạp hơn. Whole-board replacement đủ cho:

- đổi tên column;
- add, edit, delete card;
- move card trong hoặc giữa các column;
- AI trả về một board JSON đã update.

`PUT /api/board` cần chạy trong transaction ngắn:

1. Resolve signed-in user.
2. Validate JSON shape.
3. Ensure user board exists.
4. Update `board_json`, `schema_version`, `updated_at`.
5. Return saved board.

Nếu JSON invalid, API trả `422` hoặc `400` và không thay đổi board đã lưu.

## AI board updates

AI không được ghi database trực tiếp. Backend nhận structured AI response, validate updated board bằng cùng validator của `PUT /api/board`, rồi mới lưu. Nếu AI response invalid, backend trả lỗi hoặc assistant message phù hợp nhưng giữ nguyên board hiện tại.

Conversation history và AI request/response contract sẽ được định nghĩa ở Phần 9; không thêm table riêng ở Phần 6 nếu chưa cần cho persistence board.

## Manual check

Thiết kế này hỗ trợ:

- nhiều user về sau qua `users`;
- một board cho mỗi user trong MVP qua `boards.user_id UNIQUE`;
- rename column qua `columns[].title`;
- add/edit/delete card qua `cards` và `cardIds`;
- move card qua `columns[].cardIds`;
- AI-proposed board updates qua whole-board JSON replacement sau validation.
