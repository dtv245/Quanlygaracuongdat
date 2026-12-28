# Tiến độ

Mở lại phiên thì đọc file này trước, rồi làm tiếp giai đoạn đầu tiên chưa ghi Đã gộp.

| Giai đoạn | Tình trạng | Pull request |
| --- | --- | --- |
| 0. Khung dự án | Đã gộp | [#1](https://github.com/dtv245/Quanlygaracuongdat/pull/1) |
| 1. Đăng nhập, quyền, cài đặt | Đã gộp | [#2](https://github.com/dtv245/Quanlygaracuongdat/pull/2) |
| 2. Lõi ghi sổ, danh mục, số đầu kỳ | Đã gộp | [#3](https://github.com/dtv245/Quanlygaracuongdat/pull/3) |
| 3. Mua hàng và kho | Đang chờ CI | [#4](https://github.com/dtv245/Quanlygaracuongdat/pull/4) |
| 4. Nhận xe, báo giá, bán hàng, thu tiền | Chưa làm | |
| 5. Thu chi và công nợ | Chưa làm | |
| 6. Nhân viên và lương | Chưa làm | |
| 7. Tổng quan, báo cáo, chốt sổ | Chưa làm | |
| 8. Chụp hóa đơn, trợ lý AI | Chưa làm | |
| 9. Bộ cài, sao lưu, chuyển dữ liệu | Chưa làm | |

## Ghi chú cho người làm tiếp

- Node 26 nằm ở `.tools/` (không đưa lên kho mã). Nạp bằng `. .tools/env`.
- Mỗi kiểm thử Playwright tự bật một máy chủ với thư mục dữ liệu và đồng hồ riêng, xem `tests/e2e/nen.ts`.
- Chụp ảnh màn mới vào `docs/anh/`: `CHUP_ANH=1 npm run e2e`.

## Giai đoạn 0

| Xong khi | Kiểm thử |
| --- | --- |
| Mở trình duyệt thấy đủ menu như bản vẽ | `tests/e2e/00-khung.spec.ts`: trang chủ có đủ menu như bản vẽ |
| File dữ liệu không mở được nếu thiếu khóa | `tests/may-chu/ma-hoa.test.ts`: thiếu khóa thì không mở được; sai khóa thì không mở được; có khóa thì mở lại đọc được đúng dữ liệu |
| Kiểm thử chạy xanh trên cả Windows | GitHub Actions, `.github/workflows/kiem-tra.yml`, máy `windows-latest` |

## Giai đoạn 1

| Xong khi | Kiểm thử |
| --- | --- |
| Kế toán gọi thẳng API của chủ gara thì bị từ chối | `tests/may-chu/quyen.test.ts` |
| Mã Gmail dùng lần hai thì báo sai | `tests/may-chu/dang-nhap.test.ts` |
| Mọi thay đổi có trong nhật ký | `tests/may-chu/quyen.test.ts` |

Cách mã máy chủ được tổ chức, các giai đoạn sau làm theo:

- Mỗi việc ghi dữ liệu khai bằng `viec({...})` trong `apps/server/src/nghiepVu/`. Cả việc chạy trong một giao dịch, có khóa chống bấm hai lần, có chạy thử, cảnh báo, chờ duyệt và tự ghi nhật ký. Xem `apps/server/src/khung/viec.ts`.
- Trong việc, dùng `nc.loi(o, câu)` để báo lỗi ở ô, `nc.canhBao({...})` khi vẫn cho làm tiếp, `nc.canDuyet(câu)` khi kế toán phải chờ chủ gara.
- Giao diện dùng `useBieuMau`, `O`, `HopForm`, `useGui` trong `apps/web/src/chung/`.

## Giai đoạn 2

Mỗi dòng của bảng "Một việc làm thay đổi những màn nào" (trang 10, màn 1) có một kiểm thử cùng số thứ tự trong `tests/may-chu/ghi-so.test.ts`, kiểm cả lúc ghi và lúc hủy.

| Dòng | Việc làm | Kiểm thử |
| --- | --- | --- |
| 1 | Khách duyệt báo giá, đặt cọc | 1. Khách duyệt báo giá, đặt cọc |
| 2 | Lưu đơn bán | 2. Lưu đơn bán |
| 3 | Khách trả nợ | 3. Khách trả nợ |
| 4 | Khách trả hàng | 4. Khách trả hàng, hai trường hợp: trả tiền, trừ vào nợ |
| 5 | Mua hàng, trả ngay | 5. Mua hàng, trả ngay |
| 6 | Mua hàng, ghi nợ | 6. Mua hàng, ghi nợ |
| 7 | Trả nợ nhà cung cấp | 7. Trả nợ nhà cung cấp |
| 8 | Xuất kho cho xưởng | 8. Xuất kho cho xưởng |
| 9 | Duyệt kiểm kê | 9. Duyệt kiểm kê |
| 10 | Ứng lương | 10. Ứng lương |
| 11 | Chấm công, thêm phụ cấp | 11. Chấm công, thêm phụ cấp. Giai đoạn 2 mới kiểm công thức, bảng công làm ở giai đoạn 6 |
| 12 | Trả lương | 12. Trả lương |
| 13 | Chuyển tiền giữa các quỹ | 13. Chuyển tiền giữa các quỹ |

| Xong khi | Kiểm thử |
| --- | --- |
| Lỗi giữa chừng thì ba sổ không đổi | `ghi-so.test.ts`, nhóm Lỗi giữa chừng: cho lỗi ở từng câu lệnh ghi một, cả lúc lưu và lúc hủy |
| Không ghi, không hủy vào ngày đã chốt | `ghi-so.test.ts`, nhóm Ngày đã chốt |
| Quỹ, kho không xuống dưới 0 | `ghi-so.test.ts`, nhóm Quỹ, kho và nợ không xuống dưới 0 |
| Số đầu kỳ không vào doanh thu, chi phí | `danh-muc.test.ts`: tồn đầu 2.690.000 đ, số dư ban đầu, nợ cũ 3.200.000 đ |

Các giai đoạn sau làm theo:

- Chỉ `ghiSo` và `huySo` được ghi vào `so_quy`, `the_kho`, `cong_no`. Có kiểm thử quét mã nguồn để giữ điều này.
- Danh sách để chọn trong form lấy từ `useDanhMuc()`. Nhập nhiều dòng dùng `BangNhap`, chọn hàng dùng `OChonHang`, popup hủy dùng `HopHuy`, xóa danh mục dùng `useXoa`.
- Câu báo dùng ở cả máy chủ và giao diện thì đặt trong `CAU` của `packages/core/src/quyTac/danhMuc.ts`.

## Giai đoạn 3

| Xong khi | Kiểm thử |
| --- | --- |
| Mua 2 cản, 2 đèn ghi nợ 3.740.000 đ thì kho tăng, nợ tăng, quỹ không đổi | `tests/may-chu/mua-kho.test.ts`, nhóm Mua 2 cản, 2 đèn ghi nợ 3.740.000 đ. `tests/e2e/03-mua-kho.spec.ts`: tạo phiếu mua còn lỗi, tạo hàng mới ngay trên phiếu, nhận thiếu, đổi hàng lỗi, đủ 3.740.000 đ |
| Nhận thiếu thì phần còn lại vẫn Chờ giao | `mua-kho.test.ts`: nhận thiếu thì phần còn lại vẫn Chờ giao, nhận tiếp thì nợ cộng vào cùng phiếu |
| Nhập trùng số hóa đơn thì bị chặn | `mua-kho.test.ts`, nhóm Trùng số hóa đơn. `03-mua-kho.spec.ts`, kịch bản tạo phiếu mua |
| Hóa đơn 0002841 ra 3.115.800 đ | `mua-kho.test.ts`: hóa đơn 0002841 ra 3.115.800 đ |
| Mua sơn 2.600.000 đ trả ngay thì quỹ giảm, lãi không đổi | `mua-kho.test.ts`, và `03-mua-kho.spec.ts`: nhập nhanh bằng bàn phím |

Để lại cho giai đoạn sau:

- Cột Mua cho (giữ hàng cho một báo giá) trên phiếu mua: làm ở giai đoạn 4, khi đã có báo giá. Bảng `phieu_mua_dong` đã có sẵn cột `bao_gia_id`.
- Ô Dùng cho xe khi xuất kho đang liệt kê mọi xe. Giai đoạn 4 lọc xe đang ở xưởng và ghi thêm số báo giá.
- Câu "Hải đang nghỉ phép ngày 31/12" ở ô Người nhận: làm ở giai đoạn 6, khi đã có bảng công.
- Màn Hóa đơn mua vào mới có nhập tay và danh sách. Chụp ảnh, đọc XML, AI đọc hóa đơn, các khối AI ở thẻ kho và kiểm kê làm ở giai đoạn 8.

Các giai đoạn sau làm theo:

- Bản in nằm ở `apps/web/src/man/in/`, dùng khung `BanIn`, mở ở đường dẫn `/in/...` trong cửa sổ riêng.
- Màn nhập dài dùng `RoiTrang` để hỏi trước khi rời trang. Lấy hàng khỏi kho thì gọi `lieuKho` để tính cả hàng đang giữ cho xe khác.
