# GLUSE GPT — MINI PREMIUM V2


## Chạy local
1. Cài Node.js 20+.
2. Chạy `npm install`.
3. Tạo `.env` từ `.env.example` và điền các biến cần thiết.
4. Chạy `npm run dev` để xem giao diện. Để thử API/Functions local, cài Netlify CLI rồi chạy `netlify dev`.

3. Vào **Project Settings → API** và lấy **Project URL** cùng **anon/public key**. Không dùng `service_role` key trong frontend.
4. Trong Netlify → **Site configuration → Environment variables**, thêm đủ:

## Thiết lập OpenRouter
1. Tạo key tại https://openrouter.ai/keys.
2. Thêm `OPENROUTER_API_KEY` trong Netlify Environment Variables. Đây là secret server-side, tuyệt đối không đưa vào GitHub hoặc biến `VITE_`.
3. Có thể thêm biến `OPENROUTER_MODEL` trong Netlify để chọn model mặc định; nếu bỏ trống, backend tự dùng model miễn phí mặc định.

## Deploy Netlify
- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions` (đã khai báo trong `netlify.toml`).
- Sau khi đổi biến môi trường, chạy **Trigger deploy → Clear cache and deploy site**.

## Tính năng V2
- Sidebar điện thoại có nút đóng, nền che có thể chạm để đóng, phím Escape và vuốt sang trái.
- Lịch sử chat riêng theo tài khoản, lưu trên thiết bị hiện tại.
- FAST / PRO / MAX, chọn model, giao diện sáng/tối.
- Chat streaming, tìm/xóa hội thoại, xuất lịch sử JSON, đính kèm tối đa 5 tệp văn bản/code (500 KB/tệp), Markdown, tô màu code, xuất code thành ZIP.

## Lưu ý
- Giới hạn request ở Netlify Function là best-effort theo instance; không thay thế hệ thống rate-limit phân tán.
- Không thể cam kết website không bao giờ có lỗi; hãy xem Deploy log nếu build hoặc API gặp sự cố.

## Tài khoản
Đăng ký/đăng nhập dùng tài khoản cục bộ trong trình duyệt. Không cần Supabase. Tài khoản và lịch sử chỉ có trên trình duyệt/thiết bị đã tạo; xóa dữ liệu trình duyệt có thể làm mất dữ liệu. Đây không phải hệ thống xác thực cloud dùng cho dữ liệu nhạy cảm.
