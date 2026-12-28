# Tiến độ

Mở lại phiên thì đọc file này trước, rồi làm tiếp giai đoạn đầu tiên chưa ghi Đã gộp.

| Giai đoạn | Tình trạng | Pull request |
| --- | --- | --- |
| 0. Khung dự án | Đã gộp | [#1](https://github.com/dtv245/Quanlygaracuongdat/pull/1) |
| 1. Đăng nhập, quyền, cài đặt | Đang chờ CI | [#2](https://github.com/dtv245/Quanlygaracuongdat/pull/2) |
| 2. Lõi ghi sổ, danh mục, số đầu kỳ | Chưa làm | |
| 3. Mua hàng và kho | Chưa làm | |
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
