# Hướng dẫn frontend

Thư mục này chứa demo Kanban frontend-only hiện có. Đây là một NextJS app hiện đang chạy độc lập với backend.

## Stack hiện tại

- NextJS `16.1.6`
- React `19.2.3`
- TypeScript
- Tailwind CSS v4
- `@dnd-kit` cho drag and drop
- Vitest và Testing Library cho unit/component tests
- Playwright cho e2e tests

## Cấu trúc hiện tại

- `src/app/page.tsx` render Kanban board.
- `src/app/layout.tsx` định nghĩa app metadata và fonts.
- `src/app/globals.css` định nghĩa project color variables và global styles.
- `src/components/KanbanBoard.tsx` sở hữu board state hiện tại và drag/drop behavior.
- `src/components/AppShell.tsx` kiểm tra backend session, hiển thị login screen, và render Kanban sau khi authenticated.
- `src/components/LoginForm.tsx` render form đăng nhập MVP.
- `src/components/KanbanColumn.tsx` render một droppable column với rename input và new-card form.
- `src/components/KanbanCard.tsx` render một draggable card và delete button.
- `src/components/KanbanCardPreview.tsx` render drag overlay preview.
- `src/components/NewCardForm.tsx` xử lý thêm card trong một column.
- `src/lib/kanban.ts` định nghĩa board types, demo data, ID creation, và card movement logic.
- `src/test/` chứa Vitest setup files.
- `tests/kanban.spec.ts` chứa Playwright e2e tests.

## Behavior hiện tại

- Board chỉ chạy client-side.
- Initial data đến từ `src/lib/kanban.ts`.
- Board state được giữ trong React state bên trong `KanbanBoard`.
- `next.config.ts` dùng `output: "export"` để tạo static build trong `out/`.
- Columns có thể được rename.
- Cards có thể được add và remove.
- Cards có thể được move bằng drag and drop.
- Có login screen dùng hardcoded MVP credentials `user` / `password`.
- Session được kiểm tra qua backend API và HTTP-only cookie.
- Chưa có backend API integration.
- Chưa có AI chat sidebar.

## Lưu ý phát triển frontend

- Giữ component boundaries hiện tại trừ khi bước backend integration cần một extraction nhỏ và tập trung.
- Giữ nguyên color variables hiện có từ `src/app/globals.css`.
- Giữ UI changes khớp với color scheme trong root `AGENTS.md`.
- Không thêm frontend-only persistence sau khi backend API đã có.
- Ưu tiên một API client module nhỏ khi kết nối với FastAPI.
- Giữ tests gần với behavior đang thay đổi.
- Không thêm multi-board UI cho MVP.

## Lệnh test

Chạy từ thư mục này:

```bash
npm run test:unit
npm run test:e2e
npm run build
```

Playwright config hiện start `npm run dev` trên `127.0.0.1:3000`.

Để chạy e2e với app đã được FastAPI/Docker phục vụ, đặt `PLAYWRIGHT_BASE_URL`:

```powershell
$env:PLAYWRIGHT_BASE_URL="http://127.0.0.1:8000"
npm run test:e2e
Remove-Item Env:PLAYWRIGHT_BASE_URL
```
