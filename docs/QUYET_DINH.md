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
| 13 | Quỹ và kho không âm tính thế nào khi ghi lùi ngày | Số dư cuối mỗi ngày, từ ngày ghi đến hôm nay, đều không được âm | Ghi lùi ngày mà làm một ngày sau đó bị âm thì chốt sổ ngày đó sai | `kiemQuy`, `kiemKho` trong `apps/server/src/nghiepVu/ghiSo.ts` |
| 14 | Báo cáo lãi lỗ lấy từ đâu | Cộng thẳng từ sổ quỹ, thẻ kho, công nợ theo loại của từng dòng. Không có sổ thứ tư | Không có chỗ để số trên báo cáo lệch với sổ | `packages/core/src/soCai.ts` |
| 15 | Một khoản nợ gồm những gì | Thêm bảng `khoan_no`: ai nợ, từ phiếu nào, hạn trả. Sổ công nợ chỉ ghi tăng, giảm của khoản đó | Đổi hạn trả, gộp khách không phải sửa dòng sổ đã ghi | `khoanNo` trong `apps/server/src/db/bang.ts` |
| 16 | Công ty bảo hiểm lưu ở đâu | Chung bảng khách, loại riêng Công ty bảo hiểm | Công ty bảo hiểm cũng là người nợ gara, dùng chung sổ công nợ và gộp trùng | `khach` trong `apps/server/src/db/bang.ts` |
| 17 | Ứng lương theo dõi ở đâu | Trong sổ công nợ, mục Ứng lương của từng thợ | Ứng quá lương thì phần thừa tự sang tháng sau | `SO_NO` trong `packages/core/src/soCai.ts` |
| 18 | Khi nào có phiếu thu, phiếu chi | Mỗi lần tiền vào ra quỹ tự có một phiếu PT hoặc PC. Chuyển quỹ và số dư ban đầu thì không | Trang 11 ghi mọi khoản đều có phiếu, chuyển quỹ không tính thu chi | `ghiSo` trong `apps/server/src/nghiepVu/ghiSo.ts` |
| 19 | Nhóm thu chi có sẵn | Thêm Khách đặt cọc, Hoàn tiền cho khách, Nhà cung cấp trả lại tiền, Phí ngân hàng, Lãi ngân hàng, Vay, Góp vốn | Bản vẽ có các khoản này nhưng bảng nhóm chưa có dòng cho chúng. Vay và góp vốn không phải lãi | Màn Quỹ tiền, Nhóm thu, nhóm chi |
| 20 | Có tạo sẵn quỹ không | Không. Người dùng thêm quỹ Tiền mặt và từng tài khoản, kèm số dư và ngày bắt đầu | Số dư ban đầu phải do gara đếm | `/quy/them` trong `apps/server/src/nghiepVu/quy.ts` |
| 21 | Giá vốn khi hủy phiếu mua mới nhất | Về giá của phiếu mua trước đó, không còn phiếu nào thì về giá lúc tạo mã. Đơn đã bán giữ giá vốn cũ | Quy tắc giá vốn là giá nhập mới nhất | `capNhatGiaVon` trong `apps/server/src/nghiepVu/ghiSo.ts` |
| 22 | Câu báo khi hủy lại phiếu đã hủy, hủy đơn đã thu nợ | "CQ-001 đã hủy rồi"; "… Hủy phiếu thu, phiếu chi đó trước." | Tài liệu chưa có câu cho hai trường hợp này | `huySo` trong `apps/server/src/nghiepVu/ghiSo.ts` |
| 23 | Thế nào là hai mặt hàng gần giống tên | Một tên nằm trọn trong tên kia, hoặc trùng từ 80% số chữ. Chỉ hỏi lại, không chặn | Trang 8 ghi hỏi lại mà không nói cách so | `ganGiong` trong `packages/core/src/chu.ts` |
| 24 | Danh mục nào kế toán sửa được | Mọi danh mục, trừ nhóm thu chi chỉ chủ gara sửa | Trang 11 ghi rõ nhóm thu chi do chủ gara sửa. Các danh mục khác thì kế toán dùng hằng ngày | Cột `quyen` trong `apps/server/src/nghiepVu/danhMuc.ts` |
| 25 | Số chỗ sai ở form Gói sửa chữa mẫu | Dòng chưa chọn hàng báo cả mã hàng và đơn giá | Bản vẽ có sẵn đơn giá vì ví dụ gõ sai mã. Phần mềm bắt chọn mã nên chưa có giá | `QtGoiMau` trong `packages/core/src/quyTac/danhMuc.ts` |
