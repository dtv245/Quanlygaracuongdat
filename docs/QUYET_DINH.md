# Các chỗ đã tự quyết

Mỗi dòng là một chỗ tài liệu thiếu hoặc nói khác nhau. Muốn đổi thì sửa ở cột cuối.

| Số | Chỗ chưa rõ | Đã chọn | Vì sao | Muốn đổi thì sửa ở đâu |
| --- | --- | --- | --- | --- |
| 1 | DPAPI bảo vệ khóa theo người dùng Windows hay theo máy | Theo máy (`LocalMachine`) | Phần mềm tự chạy khi bật máy, trước khi có ai đăng nhập. Đặt lại mật khẩu Windows cũng không làm mất khóa. Chép file sang máy khác vẫn không mở được | `apps/server/src/khoa.ts` |
| 2 | Có file dữ liệu nhưng mất file khóa | Báo lỗi và không chạy, không tạo khóa mới | Tạo khóa mới sẽ làm dữ liệu cũ không bao giờ mở được nữa | `layKhoa` trong `apps/server/src/khoa.ts` |
| 3 | Kiểm lỗi mã bằng công cụ nào | oxlint, không dùng ESLint | TypeScript 7 chưa có giao diện lập trình mà typescript-eslint cần | `.oxlintrc.json` |
| 4 | Trình duyệt chạy Playwright | Edge trên Windows, Chrome trên Linux, dùng bản có sẵn | Máy gara dùng Edge, và không phải tải thêm trình duyệt | `playwright.config.ts` |
