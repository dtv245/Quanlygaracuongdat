# Các chỗ đã tự quyết

Mỗi dòng là một chỗ tài liệu thiếu hoặc nói khác nhau. Muốn đổi thì sửa ở cột cuối.

| Số | Chỗ chưa rõ | Đã chọn | Vì sao | Muốn đổi thì sửa ở đâu |
| --- | --- | --- | --- | --- |
| 1 | DPAPI bảo vệ khóa theo người dùng Windows hay theo máy | Theo máy (`LocalMachine`) | Phần mềm tự chạy khi bật máy, trước khi có ai đăng nhập. Đặt lại mật khẩu Windows cũng không làm mất khóa. Chép file sang máy khác vẫn không mở được | `apps/server/src/khoa.ts` |
| 2 | Có file dữ liệu nhưng mất file khóa | Báo lỗi và không chạy, không tạo khóa mới | Tạo khóa mới sẽ làm dữ liệu cũ không bao giờ mở được nữa | `layKhoa` trong `apps/server/src/khoa.ts` |
| 3 | Kiểm lỗi mã bằng công cụ nào | oxlint, không dùng ESLint | TypeScript 7 chưa có giao diện lập trình mà typescript-eslint cần | `.oxlintrc.json` |
| 4 | Trình duyệt chạy Playwright | Edge trên Windows, Chrome trên Linux, dùng bản có sẵn | Máy gara dùng Edge, và không phải tải thêm trình duyệt | `playwright.config.ts` |
| 5 | Có mấy tài khoản dùng cùng lúc | Một chủ gara và một kế toán. Muốn thêm thì ngừng dùng tài khoản cũ trước | Chủ gara đã chốt chỉ hai người dùng | `kiemTrung` trong `apps/server/src/nghiepVu/taiKhoan.ts` |
| 6 | Ai tạo được tài khoản chủ gara đầu tiên | Chỉ người mở phần mềm trên chính máy đang cài | Tránh máy khác trong Wi-Fi giành tạo trước | `laMayChinh` trong `apps/server/src/duong/congKhai.ts` |
| 7 | Bao lâu thì phải đăng nhập lại | 7 ngày không dùng | Điện thoại chủ gara không phải đăng nhập mỗi ngày | `HAN_PHIEN` trong `apps/server/src/nghiepVu/phien.ts` |
| 8 | Câu báo khi mã Gmail sai, hết hạn hoặc đã dùng | "Mã không đúng hoặc đã hết hạn. Bấm Gửi lại mã." Sai 5 lần thì mã đó bỏ | Tài liệu chỉ có câu cho mã thiếu số | `SAI_MA` trong `apps/server/src/nghiepVu/maXacNhan.ts` |
| 9 | Ai sửa được Cài đặt | Chỉ chủ gara. Kế toán xem được | Trang 12 ghi màn Cài đặt do chủ gara làm | Cột `quyen` của các việc trong `apps/server/src/nghiepVu/heThong.ts` |
| 10 | Số chứng từ viết mấy chữ số | Ít nhất 3 chữ số, ví dụ BG-001 | Bản vẽ có BG-001, TN-088, TH-006 | `vietSo` trong `packages/core/src/chungTu.ts` |
| 11 | Ảnh và file đính kèm có mã hóa không | Có, bằng AES-256-GCM | Ảnh giấy tờ xe, hồ sơ bảo hiểm cũng là dữ liệu riêng của khách | `apps/server/src/nghiepVu/tep.ts` |
| 12 | Chủ gara duyệt việc của kế toán thì phần mềm làm gì | Chạy lại đúng việc kế toán đã gửi, kiểm tra lại từ đầu, ghi tên cả hai người | Từ lúc gửi đến lúc duyệt, kho và quỹ có thể đã đổi | `apps/server/src/khung/viec.ts` |
