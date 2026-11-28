# GLUSE GPT — MINI PREMIUM V2

Bản gọn dùng React + Vite + Netlify Functions + OpenRouter + Supabase Auth/Database.

## Chạy local
1. Cài Node.js 20+.
2. Chạy `npm install`.
3. Tạo `.env` từ `.env.example` và điền các biến cần thiết.
4. Chạy `npm run dev` để xem giao diện. Để thử API/Functions local, cài Netlify CLI rồi chạy `netlify dev`.

## Thiết lập Supabase (bắt buộc để dùng đăng ký/đăng nhập)
1. Tạo project tại https://supabase.com/dashboard.
2. Vào **SQL Editor → New query**, dán toàn bộ nội dung `supabase-schema.sql` rồi bấm **Run**.
3. Vào **Project Settings → API** và lấy **Project URL** cùng **anon/public key**. Không dùng `service_role` key trong frontend.
4. Trong Netlify → **Site configuration → Environment variables**, thêm đủ:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon/public key
   - `SUPABASE_URL` = cùng Project URL
   - `SUPABASE_ANON_KEY` = cùng anon/public key
5. Trong Supabase → **Authentication → URL Configuration**, đặt Site URL là domain Netlify của bạn, ví dụ `https://ten-site.netlify.app`. Có thể bật xác nhận email; nếu bật, người dùng cần xác nhận email trước khi đăng nhập.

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
- Đăng ký, đăng nhập, đăng xuất qua Supabase Auth.
- Lịch sử chat riêng theo tài khoản, đồng bộ cloud và lưu dự phòng trên thiết bị.
- FAST / PRO / MAX, chọn model, giao diện sáng/tối.
- Chat streaming, tìm/xóa hội thoại, xuất lịch sử JSON, đính kèm tối đa 5 tệp văn bản/code (500 KB/tệp), Markdown, tô màu code, xuất code thành ZIP.
- Backend xác minh access token Supabase trước khi gọi OpenRouter khi Supabase đã được cấu hình.

## Lưu ý
- `VITE_SUPABASE_ANON_KEY` là public anon key, được bảo vệ bằng Row Level Security. Không bao giờ đặt Supabase `service_role` key ở frontend.
- Nếu thiếu cấu hình Supabase, màn hình sẽ báo cần cấu hình và không cho đăng nhập giả.
- Giới hạn request ở Netlify Function là best-effort theo instance; không thay thế hệ thống rate-limit phân tán.
- Không thể cam kết website không bao giờ có lỗi; hãy xem Deploy log nếu build hoặc API gặp sự cố.
