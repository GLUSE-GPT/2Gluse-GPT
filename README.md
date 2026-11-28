# GLUSE GPT — MINI PREMIUM V5 RENDER

Giao diện tối giản nền đen/chữ trắng, tối ưu hiển thị trên điện thoại và khung code dài.

## Chạy local
1. Cài Node.js 20+.
2. Chạy `npm install`.
3. Chạy `npm run dev`.

## OpenRouter
1. Tạo API key tại https://openrouter.ai/keys.
2. Trong Netlify → Site configuration → Environment variables, thêm `OPENROUTER_API_KEY`.
3. Có thể thêm `OPENROUTER_MODEL`; nếu bỏ trống, backend dùng model mặc định.
4. Không đưa API key vào GitHub, mã frontend hoặc file `.env.example`.

## Deploy Netlify
- Build command: `npm run build`
- Publish directory: `dist`
- Functions directory: `netlify/functions`

## Tính năng
- Nền đen, chữ trắng, bố cục ít chi tiết và tương phản rõ.
- Sidebar điện thoại có nút đóng, nền che, phím Escape và vuốt để đóng.
- FAST / PRO / MAX, chọn model, chat streaming.
- Khung code cao hơn, cuộn riêng, giữ dòng dài và có nút copy/tải.
- Khối code HTML có nút Render / Mã nguồn, xem trước trực tiếp trong iframe sandbox cô lập; không cấp quyền truy cập dữ liệu trang chính.
- Preview hỗ trợ HTML trong một code fence `html`; CSS/JS nên đặt trong cùng file HTML bằng thẻ `<style>` và `<script>`.
- Giới hạn tô màu cú pháp cho đoạn code lớn để tránh xử lý nặng; code không rõ ngôn ngữ sẽ hiển thị dạng văn bản.
- Lịch sử chat lưu trên trình duyệt, xuất JSON và xuất code thành ZIP.
- Đăng ký/đăng nhập cục bộ, không cần Supabase.

## Lưu ý tài khoản
Tài khoản và lịch sử chỉ lưu trên trình duyệt/thiết bị đã tạo; không đồng bộ cloud. Đây không phải hệ thống xác thực bảo mật cho dữ liệu nhạy cảm. Xóa dữ liệu trình duyệt có thể làm mất tài khoản và lịch sử.
