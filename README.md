# GLUSE GPT — MINI PREMIUM

Bản gọn: React + Vite, một Netlify Function, OpenRouter API. Không Firebase, không database, không tài khoản. Lịch sử lưu ngay trên trình duyệt.

## Chạy nhanh
1. Cài Node.js 20+.
2. Mở terminal tại thư mục dự án và chạy `npm install`.
3. Chạy `npm run dev` để xem giao diện. Muốn thử AI local, cài Netlify CLI (`npm i -g netlify-cli`), tạo `.env` từ `.env.example`, điền `OPENROUTER_API_KEY`, rồi chạy `netlify dev`.

## Deploy
1. Đẩy toàn bộ thư mục lên GitHub (không đẩy `.env`).
2. Netlify → Add new site → Import from Git → chọn repository.
3. Build command: `npm run build`; Publish directory: `dist`; Functions: `netlify/functions` (đã có trong `netlify.toml`).
4. Netlify → Site configuration → Environment variables → thêm `OPENROUTER_API_KEY` (bắt buộc), `OPENROUTER_MODEL` (tuỳ chọn, mặc định `openrouter/free`), `URL` (tuỳ chọn). Deploy lại.

## Lấy API key
https://openrouter.ai/keys — tạo key trong tài khoản OpenRouter. Model miễn phí có giới hạn và thay đổi; không có cam kết miễn phí vô hạn. Chỉ lưu key trong Netlify Environment Variables, tuyệt đối không đưa vào frontend/GitHub.

## Tính năng
- Chat streaming; FAST / PRO / MAX; chọn model ID trong Cài đặt.
- Lịch sử chat cục bộ, tìm kiếm, xóa, xuất JSON.
- Đọc tối đa 5 tệp văn bản/code, mỗi tệp tối đa 500 KB.
- Markdown, bảng, tô màu code, sao chép/tải code, xuất code block thành ZIP.
- Responsive điện thoại và desktop; Dark/Light.

## Các file chính
- `src/App.jsx`: toàn bộ giao diện và logic chat.
- `style.css`: toàn bộ giao diện.
- `netlify/functions/chat.mjs`: backend gọi OpenRouter, giới hạn request và streaming.
- `package.json`, `vite.config.js`, `netlify.toml`: cấu hình chạy và deploy.
- `.env.example`: mẫu biến môi trường.

## Giới hạn
Không có đồng bộ đa thiết bị; xoá dữ liệu trình duyệt có thể mất lịch sử. Chỉ đọc file dạng văn bản/code, chưa đọc PDF/DOCX/ảnh. API key, model và hạn mức phụ thuộc OpenRouter.
