# GaraPro, web quản lý Gara Cường Đạt

Mục tiêu: phần mềm chạy trên máy Windows của gara, thay file HTML cũ, để chủ gara
và kế toán quản lý xe, báo giá, bán hàng, kho, thu chi, công nợ, lương và chốt sổ.
Đúng tiền, đúng kho, đúng nợ quan trọng hơn làm nhanh.

- Đọc docs/KE_HOACH.md trước. Mỗi giai đoạn một nhánh mới từ nhánh chính, một pull request.
- Đọc hết các trang ghi ở mục Đọc của giai đoạn trước khi viết mã.
- Lấy đúng câu báo lỗi trong docs/man-hinh, không tự đặt câu mới.
- Viết kiểm thử cho quy tắc tiền, kho, công nợ trước khi làm giao diện.
- Không thêm mục nào trong phần Không làm của kế hoạch.
- Không đưa mật khẩu, khóa API, dữ liệu thật của khách vào kho mã.
- Tài liệu nói khác nhau hoặc còn thiếu: theo thứ tự ưu tiên trong kế hoạch, chọn cách
  đơn giản nhất đúng với quy tắc tiền, kho, nợ, và ghi vào docs/QUYET_DINH.md.
  Chỉ dừng lại hỏi khi prompt được giao cho phép dừng.
- Pull request ghi: đã làm gì, đạt mục nào trong Xong khi, còn gì chưa làm, ảnh các màn mới.

Lệnh: npm run check (kiểu, lint, kiểm thử), npm run e2e (Playwright).
