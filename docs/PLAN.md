# Kế hoạch triển khai Project Management MVP

Tài liệu này là kế hoạch làm việc cho Project Management MVP chạy local. Agent cần hoàn thành các phần theo thứ tự, đánh dấu checklist khi hoàn tất, và dừng ở các điểm cần phê duyệt trước khi tiếp tục.

## Quyết định đã xác nhận

- Frontend: NextJS static export được FastAPI phục vụ tại `/`.
- Backend: Python FastAPI.
- Đóng gói: một Docker container duy nhất.
- Python package manager trong Docker: `uv`.
- Database: SQLite local database, tự động tạo nếu chưa tồn tại.
- Authentication: MVP credentials hardcoded là `user` / `password`, dùng backend cookie session đơn giản.
- AI endpoint: `https://apikey.click/v1`.
- AI model: `gpt-5.5`.
- AI reasoning effort: `medium`.
- Nguồn API key: `.env` ở project root, được backend load.
- Phạm vi MVP: một trải nghiệm người dùng đã đăng nhập, một bảng Kanban cho mỗi người dùng đã đăng nhập, database schema hỗ trợ nhiều người dùng về sau.

## Quy tắc kỹ thuật chung

- Giữ implementation đơn giản và tập trung vào MVP.
- Ưu tiên module nhỏ, trực tiếp thay vì abstraction rộng.
- Không thêm tính năng ngoài các yêu cầu đã liệt kê.
- Khi có vấn đề, chứng minh root cause trước khi sửa.
- Cập nhật README ở mức tối thiểu.
- Không commit secret hoặc file local database được tạo ra.
- Chạy các test liên quan trước khi đánh dấu một phần là hoàn tất.

## Phần 1: Kế hoạch

**Mục tiêu:** Chuyển roadmap cấp cao thành kế hoạch có thể thực thi và ghi lại hiện trạng frontend.

### Danh sách công việc

- [x] Xem root `AGENTS.md`.
- [x] Xem `docs/PLAN.md` hiện có.
- [x] Xác nhận AI endpoint là `https://apikey.click/v1`.
- [x] Xác nhận auth dùng backend cookie session đơn giản.
- [x] Mở rộng `docs/PLAN.md` với danh sách công việc, kiểm thử, và tiêu chí thành công cho từng phần.
- [x] Tạo `frontend/AGENTS.md` mô tả code và convention frontend hiện có.
- [ ] Yêu cầu user review và approve kế hoạch trước khi bắt đầu Part 2.

### Kiểm thử

- Phần này chỉ thay đổi tài liệu. Không cần app test.
- Kiểm tra thủ công rằng `docs/PLAN.md` dùng thống nhất AI endpoint đã xác nhận.
- Kiểm tra thủ công rằng `frontend/AGENTS.md` khớp với cấu trúc frontend hiện tại.

### Tiêu chí thành công

- `docs/PLAN.md` đủ chi tiết để agent thực thi từng phần.
- `frontend/AGENTS.md` mô tả chính xác frontend hiện tại.
- Có approval của user trước khi bắt đầu scaffolding.

## Phần 2: Scaffolding

**Mục tiêu:** Tạo nền tảng Docker, backend, và script; chứng minh FastAPI có thể phục vụ một static page đơn giản và API route local.

### Danh sách công việc

- [x] Tạo `backend/` cho FastAPI app.
- [x] Thêm file dependency backend theo convention của `uv`.
- [x] Thêm FastAPI app tối thiểu với:
  - [x] `GET /api/health` trả về JSON health response.
  - [x] `GET /api/hello` trả về JSON example đơn giản.
  - [x] Static file serving tại `/` cho trang HTML hello-world tạm thời.
- [x] Thêm backend tests cho health và hello endpoints.
- [x] Thêm `Dockerfile` cho local app một container.
- [x] Thêm `.dockerignore`.
- [x] Thêm scripts trong `scripts/`:
  - [x] Windows start script.
  - [x] Windows stop script.
  - [x] macOS start script.
  - [x] macOS stop script.
  - [x] Linux start script.
  - [x] Linux stop script.
- [x] Giữ scripts đơn giản: build/run Docker container, rồi stop/remove container.
- [x] Thêm hướng dẫn root README tối thiểu nếu cần.

### Kiểm thử

- [x] Chạy backend unit tests.
- [x] Build Docker image.
- [x] Start container bằng local script phù hợp.
- [x] Truy cập `/` và xác nhận trang hello-world load.
- [x] Gọi `/api/health` và xác nhận JSON response.
- [x] Gọi `/api/hello` và xác nhận JSON response.
- [x] Stop container bằng local script phù hợp.

### Tiêu chí thành công

- Một checkout sạch có thể build và chạy container local.
- FastAPI phục vụ cả static HTML và JSON API responses.
- Start và stop scripts được thiết kế đúng cho platform mục tiêu; tối thiểu script của platform hiện tại được verify.

## Phần 3: Thêm frontend

**Mục tiêu:** Build frontend NextJS hiện có thành static files và phục vụ từ FastAPI tại `/`.

### Danh sách công việc

- [x] Cập nhật frontend build configuration cho static export.
- [x] Giữ nguyên behavior Kanban demo hiện tại.
- [x] Quyết định backend static directory cho frontend build.
- [x] Cập nhật Docker build steps để install frontend dependencies và build static site.
- [x] Copy hoặc mount static frontend build vào static directory được FastAPI phục vụ.
- [x] Xóa trang static hello-world tạm thời từ Part 2.
- [x] Giữ frontend tests trong `frontend/` hoạt động.
- [x] Thêm backend/static serving tests nếu phù hợp.

### Kiểm thử

- [x] Chạy `npm run test:unit` trong `frontend/`.
- [x] Chạy `npm run build` trong `frontend/`.
- [x] Chạy backend tests.
- [x] Build và start Docker container.
- [x] Truy cập `/` từ container và xác nhận Kanban board render.
- [x] Chạy e2e tests với app được phục vụ nếu test configuration hỗ trợ.

### Tiêu chí thành công

- `/` phục vụ Kanban frontend từ FastAPI.
- Frontend không được phục vụ bằng `next dev` trong Docker runtime cuối cùng.
- Behavior add, rename, delete, và drag hiện có của Kanban vẫn hoạt động.

## Phần 4: Trải nghiệm đăng nhập giả

**Mục tiêu:** Yêu cầu login trước khi hiển thị Kanban board, dùng backend cookie sessions và MVP credentials hardcoded.

### Danh sách công việc

- [x] Thêm backend auth routes:
  - [x] `POST /api/auth/login`.
  - [x] `POST /api/auth/logout`.
  - [x] `GET /api/auth/me`.
- [x] Chỉ chấp nhận username `user` và password `password`.
- [x] Set HTTP-only session cookie khi login thành công.
- [x] Clear session cookie khi logout.
- [x] Trả về `401` cho API requests yêu cầu session nhưng chưa authenticated.
- [x] Thêm frontend login screen cho unauthenticated users.
- [x] Thêm frontend logout control cho authenticated users.
- [x] Đảm bảo refresh vẫn giữ user đăng nhập khi session cookie còn valid.
- [x] Giữ MVP đơn giản; không thêm registration, password reset, roles, hoặc account management.

### Kiểm thử

- [x] Backend tests cho login thành công.
- [x] Backend tests cho login thất bại.
- [x] Backend tests cho logout.
- [x] Backend tests cho `/api/auth/me` có và không có cookie.
- [x] Frontend unit tests cho login form behavior.
- [x] E2E test: unauthenticated user thấy login.
- [x] E2E test: credentials hợp lệ hiển thị Kanban.
- [x] E2E test: logout quay lại login.

### Tiêu chí thành công

- User không thể thấy Kanban board trước khi đăng nhập.
- Login chỉ hoạt động với `user` / `password`.
- Session state thuộc backend cookie, không chỉ là frontend local state.

## Phần 5: Database modeling

**Mục tiêu:** Đề xuất và ghi lại SQLite schema cùng JSON board format trước khi triển khai persistence.

### Danh sách công việc

- [x] Tạo database design document trong `docs/`.
- [x] Định nghĩa tables cho nhiều user trong tương lai nhưng vẫn hỗ trợ MVP user.
- [x] Định nghĩa một board cho mỗi user trong MVP.
- [x] Lưu board state dưới dạng JSON cho MVP.
- [x] Định nghĩa JSON shape cho columns, cards, và card ordering.
- [x] Định nghĩa cách tạo initial board cho user mới.
- [x] Định nghĩa update rules đơn giản cho board replacement hoặc targeted updates.
- [x] Ghi lại database file path và kỳ vọng Docker volume/local persistence.
- [x] Yêu cầu user review và approve database approach trước Part 6.

### Kiểm thử

- Chỉ là tài liệu cho đến khi có approval của user.
- Kiểm tra thủ công rằng schema đề xuất hỗ trợ:
  - [x] Nhiều user về sau.
  - [x] Một board cho mỗi user hiện tại.
  - [x] Đổi tên column.
  - [x] Add, edit, delete, và move card.
  - [x] AI-proposed board updates.

### Tiêu chí thành công

- Database approach được ghi lại trong `docs/`.
- User approve schema và JSON board format trước khi implementation.

## Phần 6: Backend

**Mục tiêu:** Thêm persistent Kanban API routes dùng SQLite.

### Danh sách công việc

- [x] Thêm SQLite database initialization khi backend startup hoặc lần truy cập đầu tiên.
- [x] Tự tạo database file nếu chưa có.
- [x] Tự tạo required tables nếu chưa có.
- [x] Seed hoặc lazy-create MVP user.
- [x] Tạo default board cho user nếu chưa có board.
- [x] Thêm API routes:
  - [x] `GET /api/board` trả về board của signed-in user.
  - [x] `PUT /api/board` thay thế board của signed-in user bằng JSON đã validate.
  - [x] Chỉ thêm targeted endpoints nếu chúng làm giảm complexity; mặc định dùng một board read/write API.
- [x] Yêu cầu session cookie auth cho board routes.
- [x] Validate board JSON shape tại API boundary.
- [x] Giữ database access đơn giản và synchronous trừ khi FastAPI stack được chọn thật sự thiên về async.

### Kiểm thử

- [x] Backend unit tests cho database initialization.
- [x] Backend unit tests cho default user và board creation.
- [x] Backend API tests cho `GET /api/board`.
- [x] Backend API tests cho `PUT /api/board`.
- [x] Backend API tests chứng minh unauthenticated board access trả về `401`.
- [x] Backend API tests chứng minh invalid board JSON trả về `422` hoặc `400`.
- [x] Backend test chứng minh data persist qua app/database reinitialization dùng temp DB.

### Tiêu chí thành công

- Backend có thể read và update board của signed-in user.
- Database được tạo khi chưa tồn tại.
- API test coverage chứng minh auth, validation, và persistence behavior.

## Phần 7: Frontend + Backend

**Mục tiêu:** Kết nối frontend Kanban board với backend API để các thay đổi được persist.

### Danh sách công việc

- [x] Thêm frontend API client nhỏ cho auth và board requests.
- [x] Load board data từ `GET /api/board` sau login.
- [x] Thay in-memory-only initial state bằng state load từ backend.
- [x] Persist board changes qua `PUT /api/board`.
- [x] Hỗ trợ persist column rename.
- [x] Hỗ trợ persist card add.
- [x] Hỗ trợ persist card edit nếu frontend chưa có.
- [x] Hỗ trợ persist card delete.
- [x] Hỗ trợ persist drag-and-drop move.
- [x] Hiển thị loading state đơn giản trong lúc board data load.
- [x] Hiển thị error state đơn giản nếu board load/save fail.
- [x] Tránh offline queues, optimistic rollback systems, hoặc multi-board UI phức tạp.

### Kiểm thử

- [x] Frontend unit tests cho API client behavior với mocked fetch.
- [x] Frontend component tests cho loading và loaded board states.
- [x] Frontend component tests cho save calls sau board changes.
- [x] E2E test: login, add card, refresh, card vẫn còn.
- [x] E2E test: rename column, refresh, tên vẫn còn.
- [x] E2E test: move card, refresh, card vẫn ở column mới.
- [x] Backend tests vẫn pass.

### Tiêu chí thành công

- Kanban changes persist sau refresh.
- Frontend không còn phụ thuộc vào hardcoded demo state, ngoại trừ làm backend default seed.
- Authenticated frontend và backend behavior hoạt động cùng nhau trong Docker.

## Phần 8: AI connectivity

**Mục tiêu:** Chứng minh backend có thể gọi `https://apikey.click/v1` với `gpt-5.5`.

### Danh sách công việc

- [x] Load `API_KEY` từ root `.env` trong local development và Docker runtime.
- [x] Thêm AI client module nhỏ trong backend.
- [x] Configure AI client với:
  - [x] Base URL `https://apikey.click/v1`.
  - [x] Model `gpt-5.5`.
  - [x] Reasoning effort `medium`.
- [x] Thêm backend-only test hoặc script route cho connectivity check đơn giản "2+2".
- [x] Đảm bảo tests không cần real network calls trừ khi được mark rõ là integration tests.
- [x] Ghi lại cách chạy real connectivity check local.

### Kiểm thử

- [x] Unit test chứng minh AI client build đúng request payload mong đợi.
- [x] Unit test chứng minh mocked AI response được parse đúng.
- [x] Manual hoặc marked integration test: hỏi "2+2" và xác nhận response đúng.
- [x] Xác nhận thiếu `API_KEY` tạo backend error rõ ràng cho AI calls.

### Tiêu chí thành công

- Backend có thể thực hiện real AI call qua `https://apikey.click/v1`.
- Normal test suite có thể chạy mà không cần external network access.
- Tên provider nhất quán trong docs và code.

## Phần 9: AI board update contract

**Mục tiêu:** Gửi board JSON, câu hỏi của user, và conversation history cho AI, rồi áp dụng structured responses có thể update board.

### Danh sách công việc

- [x] Định nghĩa AI request contract:
  - [x] Current board JSON.
  - [x] User message.
  - [x] Recent conversation history.
- [x] Định nghĩa structured AI response schema:
  - [x] User-facing assistant message.
  - [x] Optional complete updated board JSON.
  - [x] Optional summary of board changes.
- [x] Instruct AI chỉ trả về valid structured output.
- [x] Validate AI responses trước khi apply board updates.
- [x] Reject invalid board updates mà không làm hỏng saved board data.
- [x] Thêm `POST /api/ai/chat` hoặc authenticated route tương đương.
- [x] Lưu đủ conversation history cho current session hoặc board, giữ MVP đơn giản.
- [x] Apply valid AI board updates vào SQLite.
- [x] Trả về assistant message và updated board cho frontend.

### Kiểm thử

- [x] Backend unit test cho AI prompt/request construction.
- [x] Backend unit test cho structured response parsing.
- [x] Backend unit test cho valid AI board update persistence.
- [x] Backend unit test cho invalid AI board update rejection.
- [x] Backend API test cho authenticated chat request.
- [x] Backend API test chứng minh unauthenticated chat request trả về `401`.
- [x] Mocked integration test: user yêu cầu AI tạo card và board JSON update.
- [x] Mocked integration test: user yêu cầu AI move card và board JSON update.

### Tiêu chí thành công

- AI có thể trả lời dạng conversation mà không thay đổi board.
- AI có thể trả về valid board update và backend persist update đó.
- Invalid AI output không làm hỏng saved board state.

## Phần 10: AI chat sidebar

**Mục tiêu:** Thêm AI chat sidebar đẹp vào Kanban UI và refresh board khi AI thay đổi board.

### Danh sách công việc

- [x] Thêm sidebar layout hoạt động trên desktop và mobile.
- [x] Thêm chat message list.
- [x] Thêm message input và submit behavior.
- [x] Hiển thị loading state trong lúc chờ AI response.
- [x] Hiển thị backend/AI errors rõ ràng và đơn giản.
- [x] Gửi user messages tới backend AI chat route.
- [x] Hiển thị assistant responses.
- [x] Nếu backend trả về updated board, update Kanban UI ngay.
- [x] Giữ nguyên các Kanban interactions hiện có.
- [x] Giữ styling khớp với project color scheme:
  - [x] Accent Yellow `#ecad0a`.
  - [x] Blue Primary `#209dd7`.
  - [x] Purple Secondary `#753991`.
  - [x] Dark Navy `#032147`.
  - [x] Gray Text `#888888`.
- [x] Tránh thêm multi-board navigation, account settings, hoặc advanced AI configuration.

### Kiểm thử

- [x] Frontend unit/component test cho sidebar render.
- [x] Frontend unit/component test cho sending a message.
- [x] Frontend unit/component test cho displaying assistant response.
- [x] Frontend unit/component test cho applying returned board updates.
- [x] E2E test: login, gửi AI chat message, thấy assistant response.
- [x] E2E test với mocked backend: AI tạo card và UI refresh.
- [x] E2E test với mocked backend: AI move card và UI refresh.
- [x] Full backend test suite pass.
- [x] Full frontend unit test suite pass.

### Tiêu chí thành công

- Signed-in users có thể chat với AI từ màn hình Kanban.
- Card được AI tạo hoặc chỉnh sửa xuất hiện mà không cần manual refresh.
- Sidebar tích hợp với app hiện có, không giống một demo tách rời.

## Tiêu chí nghiệm thu MVP cuối cùng

- [ ] User có thể start app local qua scripts.
- [ ] User có thể sign in với `user` / `password`.
- [ ] Signed-in user thấy một persistent Kanban board.
- [ ] Columns có thể được rename.
- [ ] Cards có thể được add, edit, delete, và move.
- [ ] Changes persist trong SQLite.
- [ ] AI chat có thể create, edit, và move cards thông qua validated structured output.
- [ ] App chạy local trong Docker.
- [ ] Relevant backend, frontend unit, và e2e tests pass.
