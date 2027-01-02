# Tiến độ

Mở lại phiên thì đọc file này trước, rồi làm tiếp giai đoạn đầu tiên chưa ghi Đã gộp.

| Giai đoạn | Tình trạng | Pull request |
| --- | --- | --- |
| 0. Khung dự án | Đã gộp | [#1](https://github.com/dtv245/Quanlygaracuongdat/pull/1) |
| 1. Đăng nhập, quyền, cài đặt | Đã gộp | [#2](https://github.com/dtv245/Quanlygaracuongdat/pull/2) |
| 2. Lõi ghi sổ, danh mục, số đầu kỳ | Đã gộp | [#3](https://github.com/dtv245/Quanlygaracuongdat/pull/3) |
| 3. Mua hàng và kho | Đã gộp | [#4](https://github.com/dtv245/Quanlygaracuongdat/pull/4) |
| 4. Nhận xe, báo giá, bán hàng, thu tiền | Đã gộp | [#5](https://github.com/dtv245/Quanlygaracuongdat/pull/5) |
| 5. Thu chi và công nợ | Đã gộp | [#6](https://github.com/dtv245/Quanlygaracuongdat/pull/6) |
| 6. Nhân viên và lương | Đã gộp | [#7](https://github.com/dtv245/Quanlygaracuongdat/pull/7) |
| 7. Tổng quan, báo cáo, chốt sổ | Đã gộp | [#8](https://github.com/dtv245/Quanlygaracuongdat/pull/8) |
| 8. Chụp hóa đơn, trợ lý AI | Đã gộp | [#9](https://github.com/dtv245/Quanlygaracuongdat/pull/9) |
| 9. Bộ cài, sao lưu, chuyển dữ liệu | Đã gộp | [#10](https://github.com/dtv245/Quanlygaracuongdat/pull/10) |
| AI chạy trên máy chính | Đã gộp | [#11](https://github.com/dtv245/Quanlygaracuongdat/pull/11) |
| Chụp biển số để nhận xe | Đã gộp | [#12](https://github.com/dtv245/Quanlygaracuongdat/pull/12) |
| Thêm lựa chọn Google Gemini | Đã gộp | [#13](https://github.com/dtv245/Quanlygaracuongdat/pull/13) |
| 10. Xe trong gara và báo giá theo mẫu | Đã gộp | [#14](https://github.com/dtv245/Quanlygaracuongdat/pull/14) |
| Trợ lý AI đầy đủ, đơn vị tính, tiếp nhận xe từ kiểm xe, mật khẩu 6 số sửa số dư (bản 1.3.0) | Hoàn thành trên `main` | [#16](https://github.com/dtv245/Quanlygaracuongdat/pull/16) và phần hoàn thiện |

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

- Cột Mua cho trên phiếu mua, và ô Dùng cho xe chỉ liệt kê xe đang ở xưởng: đã làm ở giai đoạn 4.
- Câu "Hải đang nghỉ phép ngày 31/12" ở ô Người nhận: làm ở giai đoạn 6, khi đã có bảng công.
- Màn Hóa đơn mua vào mới có nhập tay và danh sách. Chụp ảnh, đọc XML, AI đọc hóa đơn, các khối AI ở thẻ kho và kiểm kê làm ở giai đoạn 8.

Các giai đoạn sau làm theo:

- Bản in nằm ở `apps/web/src/man/in/`, dùng khung `BanIn`, mở ở đường dẫn `/in/...` trong cửa sổ riêng.
- Màn nhập dài dùng `RoiTrang` để hỏi trước khi rời trang. Lấy hàng khỏi kho thì gọi `lieuKho` để tính cả hàng đang giữ cho xe khác.

## Giai đoạn 4

| Xong khi | Kiểm thử |
| --- | --- |
| Chạy trọn xe 89C-112.99 từ nhận xe đến giao xe, lãi 2.510.000 đ | `tests/e2e/04-ban-hang.spec.ts`: trọn xe 89C-112.99. `tests/may-chu/ban-hang.test.ts`, nhóm Trọn vẹn xe 89C-112.99 |
| BG-001 ra 1.539.000 đ | `04-ban-hang.spec.ts`: BG-001. `ban-hang.test.ts`: BG-001: 870.000 và 750.000, chiết khấu 5% |
| Bấm Xác nhận hai lần chỉ ra một phiếu thu | `ban-hang.test.ts`: bấm Xác nhận hai lần chỉ có một phiếu thu. `04-ban-hang.spec.ts`, kịch bản trọn xe, bấm đúp nút |
| Bản in cho khách không có giá vốn | `ban-hang.test.ts`, nhóm Bản in cho khách. `04-ban-hang.spec.ts`, cuối kịch bản trọn xe, đọc chữ trên cả bốn bản in |
| Hủy đơn thì kho, quỹ, công nợ trở lại như trước | `ban-hang.test.ts`, nhóm Hủy đơn. `04-ban-hang.spec.ts`: bán lẻ 2 hộp bả |

Đối chiếu từng form của trang 3 với màn đã làm. Ảnh nằm ở `docs/anh/giai-doan-4/`.

| Form trang 3 | Màn đã làm | Ảnh | Khác bản vẽ |
| --- | --- | --- | --- |
| 1. Lập báo giá, nhập đủ | Báo giá, Lập báo giá | `lap-bao-gia.png` | Khối AI đọc ảnh làm ở giai đoạn 8. Thêm ô Nhắc bảo dưỡng khi xe đi đến, vì form 15 cần số này |
| 2. Lập báo giá, còn lỗi | Cùng màn | `bao-gia-loi.png` | Không |
| 3. Chọn phụ tùng từ kho | Nút Thêm phụ tùng | `chon-phu-tung.png` | Không |
| 4. Thêm công thợ | Nút Thêm công thợ | `them-cong-tho.png` | Chưa có câu thợ nghỉ phép và Rảnh từ 12:00, làm ở giai đoạn 6 khi có bảng công |
| 5. Chia tiền bảo hiểm và khách | Chữ Sửa cách chia | `chia-tien-bao-hiem.png` | Phần bảo hiểm trả tự tính, không gõ được, nên không xảy ra lỗi hai phần không khớp |
| 6. Gửi báo giá cho khách | Nút Lưu và gửi khách | `gui-bao-gia.png` | Lời nhắn soạn theo mẫu có sẵn, giai đoạn 8 thêm AI. PDF lưu từ hộp thoại in rồi tự thả vào Zalo |
| 7. Sửa báo giá đã gửi, tạo bản 2 | Nút Sửa thành bản mới | `ban-moi-loi.png`, `ban-moi.png` | Sửa ở bảng hạng mục, bảng so sánh nằm ngay dưới. Sửa được cả chiết khấu |
| 8. Khách đồng ý | Nút Khách đồng ý | `khach-dong-y-loi.png`, `khach-dong-y.png` | Không |
| 9. Nhận tiền đặt cọc | Nút Nhận cọc | `nhan-coc-loi.png`, `nhan-coc.png` | Không |
| 10. Báo phát sinh | Nút Báo phát sinh | `phat-sinh-loi.png`, `phat-sinh.png` | Không |
| 11. Tạo đơn bán, còn lỗi | Bán hàng, Tạo từ báo giá | `tao-don-loi.png`, `tao-don.png` | Ngày đã chốt sổ báo "Ngày 30/12 đã chốt sổ" |
| 12. Thu tiền đơn hàng | Nút Thu tiền | `thu-tien-loi.png`, `thu-tien.png` | Bấm lần hai không hiện câu báo, chỉ trả lại đúng phiếu của lần đầu |
| 13. Từng cách trả tiền | Cùng popup | `thu-tien.png` | Khách chuyển thiếu thì nhập đúng số tiền về, phần còn lại thêm dòng Ghi nợ |
| 14. Hoàn tiền cho khách | Nút Hoàn cọc, nút Trả hàng | `hoan-coc-loi.png`, `hoan-coc.png` | Chủ gara duyệt ở popup riêng sau khi bấm Hoàn tiền, xem `chu-gara-duyet.png` |
| 15. Giao xe cho khách | Nút Giao xe | `giao-xe-loi.png`, `giao-xe.png` | Thêm danh sách kiểm tra trước khi giao của màn 7 |
| 16. Mẫu in | In phiếu, In phiếu thu, In phiếu giao xe, biên nhận xe | `in-bao-gia.png`, `in-phieu-thu.png`, `in-giao-xe.png`, `in-bien-nhan.png` | Thêm cột Bảo hành khi có việc bảo hành |
| 17. Quy tắc từng ô | `packages/core/src/quyTac/banHang.ts` | `bao-gia-loi.png` | Không |
| 18. Nút nào hiện ở trạng thái nào | Màn chi tiết báo giá và đơn bán | `bao-gia-chi-tiet.png`, `don-ban-chi-tiet.png` | Không |

Để lại cho giai đoạn sau:

- Nút Thu nợ, Nhắc nợ ở đơn còn nợ mở màn Công nợ. Form thu nợ, nhắc nợ làm ở giai đoạn 5.
- Câu thợ nghỉ phép, Rảnh từ mấy giờ: giai đoạn 6.
- AI đọc ảnh hư hỏng, AI soạn tin: giai đoạn 8. Các thẻ AI hiện có tính bằng quy tắc, không gọi AI.

Các giai đoạn sau làm theo:

- Lấy giờ trên giao diện bằng `bayGio()` trong `apps/web/src/chung/phien.tsx`, không dùng `Date.now()`, vì kiểm thử có đồng hồ riêng và giờ máy khách có thể sai.
- Lưu xong rồi chuyển màn thì gọi `di(..., { state: DA_LUU })`, không thì `RoiTrang` hỏi lại.
- Lưu nháp dùng `useLuuNhap` và `CacBanNhap` trong `apps/web/src/chung/banNhap.tsx`.
- Lãi của một xe lấy từ `laiMotXe`, `laiCuaXe` trong `apps/server/src/nghiepVu/laiLo.ts`.
- CI trên Windows từng tìm ra lỗi chụp nhiều góc xe liền nhau thì mất ảnh. Đã sửa trong `useBieuMau`: `f.dat` và `f.datO` luôn sửa trên số liệu mới nhất, đừng tự chép `f.gt` cũ rồi ghi đè.

## Giai đoạn 5

| Xong khi | Kiểm thử |
| --- | --- |
| Bảo Việt trả 4.000.000 đ được chia đúng vào hai đơn: đơn 1.800.000 đ hết nợ, đơn 4.350.000 đ còn 2.150.000 đ | `tests/may-chu/thu-chi.test.ts`: Bảo Việt trả 4.000.000 đ. `tests/e2e/05-thu-chi.spec.ts`: Bảo Việt trả 4.000.000 đ |
| Thu nợ không làm tăng doanh thu | Hai kiểm thử trên: doanh thu, lãi tháng và lãi của đơn trước và sau khi thu bằng nhau |
| Khoản định kỳ đến ngày thì nhắc và điền sẵn, không tự trừ tiền | `thu-chi.test.ts`, nhóm khoản định kỳ. `05-thu-chi.spec.ts`: khoản định kỳ, số dư quỹ đứng yên cho đến khi bấm Lưu phiếu chi |
| Một phiếu chia nhiều khoản có tổng bằng tiền ra khỏi quỹ | `thu-chi.test.ts`, nhóm phiếu chi. `05-thu-chi.spec.ts`: sổ thu chi, phiếu 1.150.000 đ chia ba khoản |

Bản vẽ gọi hai đơn của Bảo Việt là BH-02 và BH-142. Kiểm thử chạy trên dữ liệu trống nên số đơn tự ra là BH-001 và BH-002, số tiền và ngày giữ đúng bản vẽ.

Đối chiếu từng form với màn đã làm. Ảnh nằm ở `docs/anh/giai-doan-5/`.

| Form | Màn đã làm | Ảnh | Khác bản vẽ |
| --- | --- | --- | --- |
| Trang 5 màn 1. Sổ công nợ của một khách | Công nợ, bấm tên khách | `cong-no-khach.png` | Khối Vì sao chậm trả tính bằng quy tắc, không gọi AI |
| Trang 5 màn 2, form 1. Thu nợ từng phần | Nút Thu tiền | `thu-no-loi.png`, `thu-no.png` | Trả thừa thì hỏi giữ làm tiền cọc hay trả lại khách |
| Trang 5 màn 4. Chuyển tiền giữa các quỹ | Quỹ tiền, Chuyển tiền giữa các quỹ | `docs/anh/giai-doan-2/` | Đã làm ở giai đoạn 2 |
| Trang 5 form 2. Trả nợ và chia vào từng phiếu | Nhà cung cấp, Trả tiền | `docs/anh/giai-doan-3/` | Đã làm ở giai đoạn 3. Mở được cả từ Lập phiếu chi |
| Trang 5 form 3. Đổi hạn trả | Nút Đổi hạn ở từng đơn | `doi-han-loi.png` | Không |
| Trang 5 form 4. Giảm số tiền khách nợ | Nút Giảm nợ ở từng đơn | `giam-no-loi.png`, `giam-no.png` | Chuyển sang chủ xe thì hỏi thêm hạn trả. Có nút Hủy lần giảm |
| Trang 5 form 5. Nhắc nợ | Nút Nhắc nợ | `nhac-no-loi.png` | Phần mềm chép tin và mở Zalo, người dùng tự gửi |
| Trang 5 form 6. Bổ sung hồ sơ bảo hiểm | Bấm chữ Thiếu ở cột Hồ sơ bảo hiểm | `ho-so-loi.png` | Không |
| Trang 5 form 7. Thu tiền không từ đơn bán | Lập phiếu thu, chọn Thu khác | `phieu-thu.png` | Chung một form với trang 11 màn 5 |
| Trang 5 form 8. Hủy phiếu thu, chi | Chi tiết phiếu, nút Hủy phiếu; đơn bán, nút Hủy lần thu tiền | `huy-phieu.png`, `huy-lan-thu.png` | Phiếu tự tạo từ đơn thì hủy ở đơn, theo trang 11 màn 15 |
| Trang 5 form 11, 12. Thêm quỹ, nhập nợ cũ | Quỹ tiền, Công nợ | `docs/anh/giai-doan-2/` | Đã làm ở giai đoạn 2 |
| Trang 5 form 13. Mẫu in đối chiếu nợ, phiếu chi | In đối chiếu công nợ, In phiếu chi | `in-doi-chieu.png`, `in-phieu-thu.png` | Đơn có hai người trả thì ghi chú phần người khác còn nợ |
| Trang 5 form 14. Nút nào hiện ở trạng thái nào | Công nợ của khách, chi tiết phiếu | `cong-no-khach.png`, `chi-tiet-phieu.png` | Không |
| Trang 11 màn 1. Sổ thu chi | Quỹ tiền, Sổ thu chi | `so-thu-chi.png` | Không |
| Trang 11 màn 2. Chi tiết một phiếu | Bấm số phiếu | `chi-tiet-phieu.png` | Không |
| Trang 11 màn 3, 4. Lập phiếu chi | Ghi thu chi, Chi tiền | `phieu-chi.png`, `phieu-chi-loi.png` | Khối AI điền phiếu làm ở giai đoạn 8. Khối Kiểm tra tính bằng quy tắc |
| Trang 11 màn 5. Lập phiếu thu | Sổ thu chi, Phiếu thu | `phieu-thu-loi.png`, `phieu-thu.png` | Không |
| Trang 11 màn 6. Chọn loại thì hiện thêm ô nào | Hai form trên | `phieu-chi.png` | Trả nhà cung cấp, hoàn tiền, đặt cọc mở đúng form của chứng từ đó. Ứng lương, trả lương nối ở giai đoạn 6 |
| Trang 11 màn 7. Một phiếu chi cho nhiều khoản | Nút Chia nhiều khoản | `chia-khoan-loi.png`, `chia-khoan.png` | Không |
| Trang 11 màn 8, 9. Khoản chi định kỳ | Quỹ tiền, Khoản chi định kỳ | `dinh-ky.png`, `dinh-ky-loi.png`, `dinh-ky-dien-san.png` | Khoản theo quý, theo năm hỏi thêm tháng trả đầu tiên |
| Trang 11 màn 10, 11. Nhóm thu, nhóm chi | Quỹ tiền, Nhóm thu, nhóm chi | `docs/anh/giai-doan-2/` | Đã làm ở giai đoạn 2 |
| Trang 11 màn 13. Mẫu in phiếu thu và sổ thu chi | In phiếu thu, In sổ | `in-phieu-thu.png`, `in-so-thu-chi.png` | Không |
| Trang 11 màn 14. Quy tắc từng ô | `packages/core/src/quyTac/thuChi.ts` | `phieu-chi-loi.png` | Không |
| Trang 11 màn 15. Nút nào hiện ở trạng thái nào | Chi tiết một phiếu | `chi-tiet-phieu.png` | Không |
| Trang 8 form 1. Phiếu thu, chi | Lập phiếu chi, Lập phiếu thu | `phieu-chi-loi.png`, `phieu-thu-loi.png` | Mã giao dịch bắt buộc khi thu vào ngân hàng, theo trang 5 và 11 |
| Trang 8 form 8. Thu tiền khách nợ | Thu tiền ở Công nợ | `thu-no-loi.png` | Không |

Để lại cho giai đoạn sau:

- Trang 5 màn 3, form 9 và 10 (chốt sổ, mở khóa) và trang 11 màn 12 (báo cáo thu chi): giai đoạn 7.
- Ứng lương, Trả lương trong Lập phiếu chi hiện chỉ dẫn sang màn lương: giai đoạn 6.
- AI điền phiếu chi từ một câu: giai đoạn 8.

Các giai đoạn sau làm theo:

- Khung hỏi lại và khung duyệt dùng `TREN_CUNG` trong `apps/web/src/chung/gui.tsx`, để không bị khung mở từ ngăn chi tiết che mất.
- Phiếu tự tạo từ chứng từ khác phải có đường dẫn về chứng từ gốc ở `chungTuGoc` trong `apps/server/src/nghiepVu/thuChiXem.ts`.

## Giai đoạn 6

| Xong khi | Kiểm thử |
| --- | --- |
| Bảng lương tháng 12 mẫu ra đúng từng người và tổng còn nhận 53.575.000 đ | `tests/may-chu/luong.test.ts`: đúng từng người, tổng còn nhận 53.575.000 đ. `tests/e2e/06-luong.spec.ts`: bảng lương tháng 12 đúng số mẫu |
| Trả lương hai lần cho một người thì bị chặn | `luong.test.ts`: trả hai lần cho một người thì bị chặn, bấm cùng lúc cũng chỉ trả một lần. Cơ sở dữ liệu cũng chặn bằng chỉ mục duy nhất |

Đối chiếu từng form với màn đã làm. Ảnh nằm ở `docs/anh/giai-doan-6/`.

| Form | Màn đã làm | Ảnh | Khác bản vẽ |
| --- | --- | --- | --- |
| Trang 1 màn 1. Danh sách nhân viên | Nhân viên, Danh sách | `nhan-vien.png` | Có thêm thẻ Đã nghỉ việc khi có người nghỉ |
| Trang 1 màn 2, trang 6 form 1. Thêm nhân viên | Nút Thêm nhân viên, nút Sửa | `them-nhan-vien-sai.png`, `them-nhan-vien.png` | Không |
| Trang 1 màn 3. Chấm công | Nhân viên, Chấm công | `cham-cong.png`, `cham-cong-mot-cau.png` | Câu chấm công đọc bằng quy tắc, ghi Máy hiểu là. Bấm vào ngày ở đầu cột để chấm bù cả xưởng |
| Trang 1 màn 4. Sửa một ngày công | Bấm vào một ô | `sua-ngay-cong.png` | Có thêm nút Bỏ chấm |
| Trang 1 màn 5, 6, trang 6 form 4. Ứng lương | Nhân viên, Ứng lương | `ds-ung-luong.png`, `ung-luong-sai.png`, `ung-luong.png`, `in-phieu-ung.png` | Có nút Sửa để đổi ghi chú, số tiền thì khóa |
| Trang 1 màn 7. Bảng lương | Nhân viên, Bảng lương | `bang-luong.png`, `in-bang-luong.png` | Không |
| Trang 1 màn 8, trang 6 form 2. Thêm khoản | Nút Thêm khoản, bấm tên khoản để sửa, xóa | `them-khoan-sai.png`, `them-khoan.png` | Không |
| Trang 1 màn 9, trang 6 form 5. Trả lương | Nút Trả lương | `tra-luong-sai.png`, `tra-luong.png`, `bang-luong-da-tra.png`, `huy-tra-luong.png` | Không |
| Trang 1 màn 10. Phiếu lương để in | Nút Phiếu lương | `phieu-luong.png` | Trả nhiều người một lượt thì in được cả lượt, mỗi người một tờ |
| Trang 1 màn 11. Phân công việc | Nhân viên, Phân công việc | `docs/anh/giai-doan-4/` | Đã làm ở giai đoạn 4 |
| Trang 6 form 3. Chấm công cả xưởng | Nút Hôm nay đi đủ | `cham-ca-xuong-sai.png`, `cham-ca-xuong.png` | Không |
| Trang 6 form 6. Nút nào hiện ở trạng thái nào | Các màn trên | `cho-nghi-viec.png`, `da-nhan-luong.png` | Không |
| Trang 3 form 4. Thợ nghỉ phép | Báo giá, Thêm công thợ | `tho-nghi-phep.png` | Rảnh từ mấy giờ chỉ hiện khi mọi việc đang làm đều có hẹn xong |
| Trang 4 và 8. Người nhận hàng đang nghỉ phép | Kho, Xuất kho nội bộ | `xuat-kho-nghi-phep.png` | Không |

Các giai đoạn sau làm theo:

- Lương trong báo cáo lấy từ `chiPhiLuong` trong `apps/server/src/nghiepVu/luongTinh.ts`. Phiếu ứng, phiếu trả lương không cộng vào chi phí lần nữa.
- Ngày gõ sai nằm ở `f.goc`, còn `f.gt` coi như chưa có ngày. Màn hình chỉ tính toán theo `f.gt`.

## Giai đoạn 7

| Xong khi | Kiểm thử |
| --- | --- |
| Chủ gara không chốt và không mở khóa được | `tests/may-chu/chot-so.test.ts`: chủ gara gọi thẳng API chốt, mở khóa, chốt lại, đặt và lấy lại mật khẩu đều bị từ chối. `tests/e2e/07-chot-so.spec.ts`: chủ gara chỉ xem sổ đã chốt |
| Sửa thẳng một dòng của ngày đã chốt trong file dữ liệu thì phần mềm báo ngày đó bị thay đổi | `chot-so.test.ts`: sửa thẳng một dòng trong cơ sở dữ liệu thì báo đúng ngày bị thay đổi và chỗ bị sửa; sửa bản chụp hoặc chép bản chụp của ngày khác cũng bị phát hiện |
| Tổng của các ngày bằng số của tháng và năm | `chot-so.test.ts`: tổng các ngày bằng tháng và năm, dịch vụ cộng phụ tùng bằng doanh thu |
| Sửa một ngày cũ thì các ngày sau vẫn chốt | `chot-so.test.ts`: mở ngày 30/12, thêm phiếu cơm thợ 300.000 đ, chốt lại |
| Quên mật khẩu chốt sổ vẫn kiểm được các ngày chốt trước đó | `chot-so.test.ts`: đổi bằng mã Gmail |
| Két ngày 31/12 ra 27.650.000 đ | `chot-so.test.ts` và `07-chot-so.spec.ts`: ngày 31/12 của bản vẽ |

Từ giai đoạn này, sau mỗi kiểm thử máy chủ đều tự so các sổ gốc với nhau (`kiemTraSo` gọi trong `tests/may-chu/thu.ts`). Nghiệp vụ nào ghi lệch quỹ, kho, công nợ thì kiểm thử đó hỏng, dù nó không hỏi tới.

Đối chiếu từng form với màn đã làm. Ảnh nằm ở `docs/anh/giai-doan-7/`.

| Form | Màn đã làm | Ảnh | Khác bản vẽ |
| --- | --- | --- | --- |
| Trang 13 màn 1, trang 2 màn 1. Tổng quan theo ngày | Tổng quan | `tong-quan-ngay.png`, `dien-thoai-tong-quan.png` | Nhắc việc tính bằng quy tắc, không ghi chữ AI |
| Trang 13 màn 2. Theo tháng | Tổng quan, Tháng | `tong-quan-thang.png` | Không |
| Trang 13 màn 3. Theo năm | Tổng quan, Năm | `tong-quan-nam.png` | Không |
| Trang 13 màn 4. Chọn ngày trên lịch | Ô chọn ngày | `chon-ngay.png` | Không |
| Trang 13 màn 5. Lọc nhiều điều kiện | Ba ô lọc | `bo-loc.png`, `in-don-loc.png` | Lọc được cả khi xem theo ngày, tháng, năm |
| Trang 13 màn 6, trang 5 màn 3. Chốt sổ, kiểm tra trước | Quỹ tiền, Chốt sổ hôm nay | `chot-so-lech.png`, `chot-so-kiem-tra.png`, `dien-thoai-chot-so.png` | Đếm két và kiểm tra nằm chung một màn. Có thêm tờ 5.000, 2.000, 1.000 |
| Trang 13 màn 7, form 11, trang 5 form 9. Chốt sổ, nhập mật khẩu | Nút Chốt sổ | `chot-so-loi.png`, `chot-so-mat-khau.png` | Không |
| Trang 13 màn 8. Xem sổ ngày đã chốt | Nút Xem sổ ngày | `so-ngay-chu-gara.png`, `in-so-ngay.png` | Có thêm khối đỏ khi sổ bị sửa trộm |
| Trang 13 màn 9, trang 5 form 10. Mở khóa để sửa | Nút Mở khóa để sửa | `mo-khoa-loi.png`, `mo-khoa.png` | Không |
| Trang 13 màn 10. Đang sửa sổ đã chốt | Sổ ngày đang mở | `dang-sua.png`, `chot-lai.png` | Không |
| Trang 13 form 12. Đặt mật khẩu chốt sổ | Cài đặt, Chốt sổ | `dat-mat-khau-loi.png`, `dat-mat-khau.png` | Không |
| Trang 13 form 13. Quên mật khẩu chốt sổ | Chữ Quên mật khẩu ở các khung chốt sổ | `quen-mat-khau-loi.png`, `quen-mat-khau.png` | Bấm Gửi mã rồi mới gõ được các ô |
| Trang 13 form 14. Ai được làm gì | Cài đặt, Chốt sổ | `cai-dat-chot-so.png` | Không |
| Trang 2 màn 10. Báo cáo lãi lỗ | Báo cáo | `bao-cao-lai-lo.png`, `in-lai-lo.png` | Khối giải thích tính bằng quy tắc. Sao lưu làm ở giai đoạn 9 |
| Trang 11 màn 12. Báo cáo thu chi | Báo cáo, Thu chi | `bao-cao-thu-chi.png` | Không |
| Trang 10 màn 10. Kiểm tra sổ sách | Báo cáo, Kiểm tra sổ sách | `kiem-tra-so.png` | Có thêm mục Sổ các ngày đã chốt |
| Trang 10 form 10. Xuất Excel | Nút Xuất Excel ở cuối menu | `xuat-excel-loi.png`, `xuat-excel.png` | Không |
| Trang 9. Ngày đã chốt sổ, Đến giờ chốt sổ | Chi tiết phiếu, thông báo 17:30 | `phieu-ngay-da-chot.png`, `den-gio-chot.png` | Thông báo 17:30 nằm góc dưới để không che nút |

Để lại cho giai đoạn sau:

- Hỏi thêm về báo cáo, Hỏi thêm về thu chi: mở trợ lý AI, giai đoạn 8.
- Nút Sao lưu, Khôi phục ở cuối menu: giai đoạn 9.

## Giai đoạn 8

| Xong khi | Kiểm thử |
| --- | --- |
| Thử với ít nhất 20 hóa đơn thật | Cần ảnh thật của gara, xem việc 22 và 23 trong `VIEC_CHU_GARA.md`. Đã thử bằng 20 hóa đơn mẫu và máy AI giả: `tests/may-chu/hoa-don.test.ts`, 20 hóa đơn. Mô hình thật mới đọc hai hóa đơn mẫu tự vẽ, xem mục AI chạy trên máy chính |
| Tổng tiền AI đọc sai thì phát hiện và không cho lưu | `hoa-don.test.ts`: 20 hóa đơn, mỗi tờ sai một kiểu, máy chủ từ chối cả 20, sổ không đổi. AI đọc nhầm 8 thành 6. `packages/core/src/hoaDon.test.ts`: sai một chữ số ở số lượng, đơn giá, thành tiền, tổng, hoặc sót một dòng. `tests/e2e/08-hoa-don-ai.spec.ts`: chụp bằng điện thoại |
| Ghi lại thời gian đọc của mỗi hóa đơn | `hoa-don.test.ts`: từng lần đọc được ghi lại, gồm cả lần hỏng. Màn Cài đặt, Trợ lý AI. Trước đây ghi chi phí, từ khi AI chạy trên máy chính thì không còn chi phí |
| File XML đọc được khi không có mạng | `hoa-don.test.ts`: AI tắt và mất mạng vẫn đọc đúng từng số |
| Tắt AI hoặc Ollama chưa chạy thì mọi việc vẫn nhập tay được | `hoa-don.test.ts`: tắt AI, Ollama chưa chạy, chưa tải mô hình. `08-hoa-don-ai.spec.ts`: tắt AI. Các kịch bản của giai đoạn 1 đến 7 đều chạy khi không có Ollama |
| Trợ lý chỉ gọi hàm chỉ đọc, không ghi được vào sổ | `tests/may-chu/tro-ly.test.ts`: hàm nào cũng chạy được khi cơ sở dữ liệu khóa ghi; viết nhầm một hàm có ghi thì bị từ chối; nhờ ghi chi thì chỉ điền sẵn phiếu |

Kiểm thử trỏ phần gọi AI tới máy Ollama giả trong `tests/aiGia.ts`.

Đối chiếu từng form với màn đã làm. Ảnh nằm ở `docs/anh/giai-doan-8/`.

| Form | Màn đã làm | Ảnh | Khác bản vẽ |
| --- | --- | --- | --- |
| Trang 7 màn 1. Chọn cách nhập hóa đơn | Hóa đơn mua vào | `hoa-don-cho.png` | Thêm nút Nhập tay, Đọc lại, Bỏ ở từng tờ |
| Trang 7 màn 2. Nối điện thoại bằng mã QR | Nút Hiện mã QR | `ma-qr.png` | Thêm địa chỉ để gõ tay khi không quét được |
| Trang 7 màn 3. Chụp trên điện thoại | Mở bằng mã QR | `dien-thoai-1-chup.png` đến `dien-thoai-4-da-gui.png`, `dien-thoai-mat-mang.png` | Không |
| Trang 7 màn 4. Kiểm tra hóa đơn, có lỗi | Nút Sửa | `kiem-tra-loi.png` | Không khoanh đỏ trên ảnh. Tên hàng và mã hàng nằm chung một cột |
| Trang 7 màn 5. Hàng chưa có trong kho | Nút Ghép mã hoặc tạo mới | `hang-moi.png` | Thêm ô Giá bán, vì mặt hàng nào cũng phải có |
| Trang 7 màn 6. Hóa đơn bị trùng | Nút So sánh | `hoa-don-trung.png` | Không |
| Trang 7 màn 7. Nhập nhanh | Nút Mở bảng nhập | `docs/anh/giai-doan-3/` | Đã làm ở giai đoạn 3, tách đoạn chữ bằng quy tắc |
| Trang 7 màn 8. Lưu xong | Sau khi bấm Lưu và nhập kho | `kiem-tra-dung.png`, `da-luu.png` | Không |
| Trang 7 màn 9. Kho lưu hóa đơn | Nút Mở kho lưu hóa đơn | `kho-luu.png` | Không |
| Trang 2 màn 2. Trợ lý AI | Ô ở đầu trang | `tro-ly.png` | Ô này tìm được cả xe, khách, mã phiếu |
| Trang 2 màn 3, trang 11 màn 3. AI điền phiếu | Quỹ tiền, Lập phiếu chi | `phieu-chi-ai.png` | Quỹ tiền không có form ghi tại chỗ, điền xong thì mở phiếu chi |
| Trang 2 màn 4. AI đọc hóa đơn | Hóa đơn mua vào | `kiem-tra-loi.png`, `kiem-tra-xml.png` | Nằm ở màn Hóa đơn mua vào, không nằm trong Mua hàng |
| Trang 2 màn 5, trang 3 form 1. AI gợi ý hạng mục | Lập báo giá | `goi-y-bao-gia.png` | Không |
| Trang 2 màn 7. Kiểm tra giá và tồn kho | Bán hàng | `docs/anh/giai-doan-4/` | Đã làm ở giai đoạn 4, tính bằng quy tắc |
| Trang 2 màn 8, trang 4 màn 3. Dự báo kho, mức tồn | Kho, Thẻ kho | `kho-du-bao.png`, `the-kho-de-xuat.png` | Tính bằng quy tắc, không ghi chữ AI |
| Trang 2 màn 9. Soạn tin nhắc nợ | Công nợ, Nhắc nợ | `nhac-no-ai.png` | Không |
| Trang 2 màn 10, trang 11 màn 12. Hỏi thêm về báo cáo | Báo cáo | `hoi-bao-cao.png` | Mở trợ lý với câu hỏi sẵn |
| Trang 4 màn 5. Tìm nguyên nhân lệch | Kiểm kê | Chưa chụp | Tính bằng quy tắc, dựa vào báo giá đang giữ hàng và phiếu mua chưa nhận |
| Trang 10 màn 9. Bật tắt trợ lý | Cài đặt, Trợ lý AI | `cai-dat-ai.png` | Thêm thời gian đọc từng hóa đơn, ô mô hình và địa chỉ Ollama |

Để lại cho giai đoạn sau:

- Máy chính phải nghe ở mọi địa chỉ (`GARAPRO_DIA_CHI=0.0.0.0`) và mở tường lửa thì điện thoại mới vào được: bộ cài ở giai đoạn 9.

## Giai đoạn 9

| Xong khi | Kiểm thử |
| --- | --- |
| Rút điện giữa lúc lưu rồi bật lại, dữ liệu vẫn đúng | `tests/may-chu/rut-dien.test.ts`: tắt ngang tiến trình lúc đang lưu, bốn lần, mọi phiếu đã báo Đã lưu đều còn, ba sổ vẫn khớp. Hỏng ở từng bước của lúc khôi phục thì bật lại vẫn đúng. CI trên Windows: `installer/thu-cai.ts` bước 5. Rút điện thật: việc 30 trong `VIEC_CHU_GARA.md` |
| Khôi phục được bản sao lưu trên một máy khác | `tests/may-chu/sao-luu.test.ts`: khôi phục trên một máy khác. `tests/e2e/09-du-lieu.spec.ts`: khôi phục trên một máy khác chỉ bằng file tải về và mật khẩu chủ gara. Hai máy thật: việc 31 |
| Bảy ngày chạy song song không lệch, hoặc giải thích được từng chỗ lệch | `09-du-lieu.spec.ts`: bảy ngày chạy song song với bản HTML, dùng chính file HTML cũ. Bảy ngày thật: việc 33 |

Các việc khác của giai đoạn:

| Việc | Kiểm thử |
| --- | --- |
| Bộ cài, tự chạy khi bật máy, cài đè không mất dữ liệu | Việc `bo-cai` trong `.github/workflows/kiem-tra.yml`: tạo `GaraPro-Setup.exe`, rồi `installer/thu-cai.ts` cài, nhập số, tắt ngang, cài đè, khôi phục, gỡ, cài lại trên Windows |
| Sao lưu 18:00 ra hai nơi | `sao-luu.test.ts`: sao lưu 18:00, làm bù, một nơi hỏng thì nơi kia vẫn có bản |
| Chuyển dữ liệu HTML: quỹ 134.550.000 đ, khách nợ 1.800.000 đ, nợ nhà cung cấp 2.400.000 đ | `packages/core/src/chuyenHtml.test.ts`, `tests/may-chu/chuyen-html.test.ts`, `09-du-lieu.spec.ts` |

Chưa thử: Windows 10, 11 ở gara; khởi động lại cả máy; USB, máy in, iPhone, Android thật; dữ liệu thật của bản HTML.

Đối chiếu từng form với màn đã làm. Ảnh nằm ở `docs/anh/giai-doan-9/`.

| Form | Màn đã làm | Ảnh | Khác bản vẽ |
| --- | --- | --- | --- |
| Trang 10 form 9. Sao lưu và khôi phục | Nút Sao lưu, Khôi phục ở cuối menu | `sao-luu.png`, `khoi-phuc-loi.png`, `khoi-phuc.png`, `khoi-phuc-xong.png` | Tách thành hai nút như menu bản vẽ. Chọn được bản có sẵn ở hai nơi lưu |
| Trang 10 màn 9. Sao lưu tự động | Cài đặt, Sao lưu | `cai-dat-sao-luu.png` | Thành một mục riêng |
| Trang 10 form 11. Chuyển dữ liệu từ bản HTML cũ | Cài đặt, Dữ liệu bản cũ | `chuyen-html-loi.png`, `chuyen-html.png`, `chuyen-html-lan-hai.png` | Thêm ô ngày bắt đầu và dòng Báo giá |
| Trang 9. Chỉ chủ gara khôi phục được | Kế toán bấm Khôi phục | `khoi-phuc-ke-toan.png` | Không |
| Trang 9. Khôi phục từ bản sao lưu 28/12? | Gộp vào form Sao lưu và khôi phục | `khoi-phuc.png` | Một form thay cho hai |
| Trang 9. Sao lưu tự động bị lỗi | Thông báo đỏ và chuông | `sao-luu-loi.png` | Nằm góc dưới để không che nút |
| Trang 2 màn 10. Sao lưu dữ liệu | Cuối Báo cáo lãi lỗ | Chưa chụp | Không |
| Không có trong bản vẽ | Khôi phục khi mở lần đầu trên máy mới | `khoi-phuc-may-khac.png` | Để đổi máy |
| Không có trong bản vẽ | Phiếu của bản cũ, So với bản HTML | `phieu-cu.png`, `so-sanh-lech.png`, `so-sanh-khop.png` | Kế hoạch yêu cầu mà bản vẽ chưa có màn |

## AI chạy trên máy chính, sau giai đoạn 9

Đổi từ Claude API sang Ollama trên máy chính. Nhánh `ai-chay-tai-may`. Vì sao đổi và đã chọn gì: quyết định 120, 123, 127, 128 và 152 đến 159.

| Việc | Kiểm thử |
| --- | --- |
| Không gửi gì ra khỏi máy chính | `packages/core/src/hoaDon.test.ts`: địa chỉ AI. `tests/may-chu/hoa-don.test.ts`: chỉ gửi ảnh và lời dặn, địa chỉ máy khác thì không lưu được |
| Đọc được PDF | `hoa-don.test.ts`: PDF hai trang thành hai ảnh có chữ, PDF hỏng, PDF dài quá |
| Số tiền chép đúng như trên giấy | `hoaDon.test.ts`: đổi số, đổi ngày in trên giấy |
| Trợ lý không hiện số tiền bịa | `tests/may-chu/tro-ly.test.ts`: chưa xem sổ thì bị bắt xem lại |

Thử với mô hình thật `qwen3-vl:4b-instruct`, ngày 29/12/2026, trên máy viết phần mềm (Linux, card RTX 3050 Ti 4 GB chạy được một phần mô hình):

| Việc | Kết quả |
| --- | --- |
| Hai hóa đơn mẫu tự vẽ, chữ in, chụp hơi nghiêng | Đúng hết mọi ô. 53 giây và 52 giây |
| Một trong hai hóa đơn đó, để dạng PDF quét | Mọi con số đúng, tên bên bán sai một dấu: Hung Phát thay vì Hưng Phát. 63 giây |
| Điền phiếu chi từ một câu | Hai câu đều đúng, 7 đến 9 giây |
| Hỏi trợ lý về nợ, quỹ, doanh thu, kho | Bốn câu đều đúng với sổ, 4 đến 10 giây |
| Gợi ý báo giá từ lời mô tả, soạn tin nhắc nợ | Dùng được, 3 đến 8 giây |

Chưa thử: Ollama trên Windows; máy gara không có card đồ họa; hóa đơn thật, chữ viết tay, ảnh mờ; gợi ý báo giá từ ảnh xe. Xem việc 22 và 23.

## Nhận diện biển số, thêm theo yêu cầu của chủ gara

Nhánh `doc-bien-so`. Quyết định 161 đến 163. Form Tiếp nhận xe có nút **Chụp biển số** cạnh ô Biển số, ảnh ở `docs/anh/doc-bien-so/`.

| Việc | Kiểm thử |
| --- | --- |
| Đọc xong viết đúng dạng, không ghi sổ, không lưu ảnh, không gửi tên khách cho AI | `tests/may-chu/bien-so.test.ts` |
| Không thấy biển, thiếu số, file không phải ảnh thì báo gõ tay | `tests/may-chu/bien-so.test.ts` |
| Xe quen tự điền chủ xe, biển gần giống thì nhắc, đang đọc mà gõ tay thì giữ chữ đã gõ | `tests/e2e/08-hoa-don-ai.spec.ts` |

Thử với mô hình thật `qwen3-vl:4b-instruct`, ngày 29/12/2026, trên máy viết phần mềm (có card đồ họa), 13 ảnh, mỗi ảnh 3 đến 6 giây:

| Ảnh | Kết quả |
| --- | --- |
| 2 ảnh chụp cận biển thật, một dòng và hai dòng | Đúng cả hai |
| 1 ảnh thật chụp ngang xe, không thấy biển, có nhiều số điện thoại xung quanh | Báo không đọc được, không điền bừa |
| 8 ảnh tự vẽ: biển dài, vuông, vàng, nghiêng, mờ, tối, rất nhỏ | Đúng cả tám |
| 1 ảnh tự vẽ, mất nửa biển | Báo không đọc được |
| 1 ảnh tự vẽ, bùn che một số | Sai: AI đoán bừa số bị che. Phải so lại với xe |

Chưa thử: ảnh chụp xe thật ở gara, chụp bằng iPhone và Android, thời gian đọc trên máy gara không có card đồ họa. Xem việc 36.

## Thêm lựa chọn Google Gemini, theo yêu cầu của chủ gara

Nhánh `them-gemini`. Quyết định 164 đến 168. Cài đặt, Trợ lý AI có ô **Nơi chạy AI**: Ollama trên máy chính (mặc định) hoặc Google Gemini. Mọi việc AI đang có đều dùng được cả hai. Ảnh ở `docs/anh/gemini/`.

| Việc | Kiểm thử |
| --- | --- |
| Chưa chọn Gemini thì không gửi gì tới Google, kể cả khi đã lưu khóa | `tests/may-chu/gemini.test.ts` |
| Đọc hóa đơn, biển số, trợ lý xem sổ qua Gemini. Số tiền AI bịa vẫn bị chặn | `tests/may-chu/gemini.test.ts` |
| Khóa không về trình duyệt, không vào nhật ký. Chỉ chủ gara nhập và thử được | `tests/may-chu/gemini.test.ts` |
| Khóa sai, hết tiền, hết lượt, sai mô hình, Google bận, mất mạng: báo đúng lý do, giữ ảnh, tự đọc lại | `tests/may-chu/gemini.test.ts` |
| Cảnh báo dữ liệu gửi ra ngoài, thử kết nối, lưu, chọn lại Ollama | `tests/e2e/08-hoa-don-ai.spec.ts` |

Đã gọi máy chủ thật của Google bằng một khóa bịa, ngày 29/12/2026: đúng địa chỉ, Google báo khóa sai, và kiểm thử dùng đúng câu trả lời đó.

Chưa thử: một lần đọc thật bằng khóa thật. Kiểm thử dùng máy Gemini giả viết theo tài liệu của Google, nên chưa biết Gemini đọc hóa đơn và biển số đúng đến đâu, mất bao lâu, và mức miễn phí đủ dùng bao nhiêu tờ một ngày. Xem việc 37.

## Giai đoạn 10

Nhánh `giai-doan-10`. Đọc `docs/GIAI_DOAN_10.md` trước. Quyết định từ số 169, việc chủ gara từ số 38.

| Phần | Tình trạng |
| --- | --- |
| Bỏ phân công việc | Xong. `tests/may-chu/bo-phan-cong.test.ts` |
| Ảnh tình trạng xe không bắt buộc | Xong. `tests/may-chu/anh-tuy-chon.test.ts` |
| Làm gọn thông tin xe | Xong. `tests/may-chu/nhan-xe.test.ts`, `tests/e2e/02-danh-muc.spec.ts`, `tests/e2e/04-ban-hang.spec.ts` |
| Màn Xe trong gara, cho xe ra, kiểm xe | Xong. `packages/core/src/xeTrongGara.test.ts`, `tests/may-chu/xe-trong-gara.test.ts`, `tests/may-chu/nang-cap.test.ts`, `tests/e2e/10-xe-trong-gara.spec.ts` |
| Báo giá và bản in theo ảnh mẫu | Xong. `packages/core/src/banHang.test.ts`, `tests/may-chu/bao-gia-mau.test.ts`, `tests/e2e/11-bao-gia-mau.spec.ts`. Ảnh so với mẫu: `docs/anh/giai-doan-10/so-voi-mau.png` |
| Chụp tự động, chụp thủ công | Xong. `packages/core/src/mayChup.test.ts`, `packages/core/src/doKhung.test.ts`, `tests/may-chu/https.test.ts`, `tests/e2e/12-chup-tu-dong.spec.ts`. Chưa thử trên iPhone, Android và máy Windows thật: việc 38 đến 41 |

## Bản 1.3.0 — Hoàn thiện Trợ lý AI và các tiện ích theo yêu cầu chủ gara

Quyết định 214 đến 222, việc chủ gara 26 và 44 đến 46. Ảnh màn hình ở `docs/anh/tro-ly/` và `docs/anh/bo-sung/`.

| Phần | Kiểm thử |
| --- | --- |
| Trợ lý AI màn riêng (`/tro-ly`), 5 chế độ, lịch sử theo người dùng (tối đa 100 cuộc), ngữ cảnh gợi ý chủ động, tệp đính kèm, xem trước phiếu chi (chỉ Chỉnh sửa / Mở phiếu, không tự ghi sổ), gợi ý báo giá, 7 cỡ màn hình không tràn ngang | `tests/may-chu/tro-ly.test.ts`, `tests/may-chu/tro-ly-khung.test.ts`, `tests/e2e/13-tro-ly.spec.ts`. Đề xuất kho kiến thức kỹ thuật cho giai đoạn sau: `docs/DE_XUAT_KHO_KIEN_THUC_AI.md` |
| Cài đặt đơn vị tính: thêm, sửa, xóa; bảo vệ đơn vị đang dùng khỏi đổi tên/xóa; áp dụng ngay ở Kho, Mua hàng, Hóa đơn mua vào, Báo giá, Bán hàng, Trả hàng | `tests/may-chu/don-vi.test.ts`, `tests/e2e/14-don-vi-kiem-xe-so-du.spec.ts` |
| Kiểm xe gặp xe chưa có trong sổ thì cho thẳng vào Tiếp nhận xe trên cả máy tính và điện thoại quét QR, nhận xong tự đánh dấu Có xe và quay lại lượt kiểm | `tests/may-chu/xe-trong-gara.test.ts`, `tests/e2e/14-don-vi-kiem-xe-so-du.spec.ts` |
| Sửa số dư quỹ phải nhập mật khẩu 6 số (chủ gara đặt/đổi/đặt lại, khóa 5 phút khi sai 5 lần, ghi qua `ghiSo` `sua_so_du`, không ảnh hưởng báo cáo lãi lỗ) | `tests/may-chu/so-du-pin.test.ts`, `tests/may-chu/quyen.test.ts`, `tests/may-chu/ghi-so.test.ts`, `tests/e2e/14-don-vi-kiem-xe-so-du.spec.ts` |

## Bản 1.4.1 — Khôi phục không hỏi mật khẩu

Nhánh `khoi-phuc-khong-mat-khau`. Quyết định 223 đến 225, việc chủ gara 28, 31 và 47.

| Việc | Kiểm thử |
| --- | --- |
| Nhập đúng mật khẩu chủ gara mà vẫn báo sai: bỏ ô mật khẩu, file cũ tự mở bằng khóa có sẵn trên máy, kể cả khi mật khẩu đã đổi hoặc máy đã đổi khóa sau một lần khôi phục | `tests/may-chu/sao-luu.test.ts` |
| File cũ của máy khác: báo ngay lúc chọn file và chỉ cách làm | `tests/may-chu/sao-luu.test.ts`, `tests/e2e/09-du-lieu.spec.ts` |
| Màn Cài đặt, Sao lưu còn ghi ai nhặt được USB cũng không đọc được: sửa cho đúng | |

## Bản 1.5.0 — Kiểm xe bằng camera

Nghiệp vụ ở `docs/NGHIEP_VU_KIEM_XE_CAMERA.md`. Quyết định 226 đến 233, việc chủ gara 48. Ảnh ở `docs/anh/kiem-xe-camera/`.

| Việc | Kiểm thử |
| --- | --- |
| Lưu lần kiểm thì xe không thấy được ghi là đã ra, xe chưa tính tiền thì chặn, ghi nhầm thì mở lại phiếu. Tiền, kho, công nợ không đổi | `tests/may-chu/xe-trong-gara.test.ts`, `packages/core/src/xeTrongGara.test.ts` |
| Quét biển số liên tục, biển gần giống thì hỏi lại | `tests/may-chu/bien-so.test.ts`, `packages/core/src/mayChup.test.ts`, `tests/e2e/12-chup-tu-dong.spec.ts`, `tests/e2e/10-xe-trong-gara.spec.ts` |

## Khớp bản vẽ — 4 việc còn lại sau khi thống nhất nghiệp vụ

Nhánh `khop-ban-ve`, gộp sẵn nhánh của PR 18 và PR 19. Đề bài ở `docs/THONG_NHAT_BAN_VE.md`. Quyết định 236 đến 242, việc chủ gara 49. Ảnh ở `docs/anh/khop-ban-ve/`.

| Việc | Kiểm thử |
| --- | --- |
| 1. Lãi trước tiền công thợ trừ cả vật tư sơn đã xuất, tính phần thợ trả lại, bằng số ở chi tiết đơn | `tests/may-chu/ban-hang.test.ts` mục Lãi trước tiền công thợ ở màn Tạo đơn bán; `tests/e2e/04-ban-hang.spec.ts`: trọn xe 89C-112.99 |
| 2. Ô Bảo hành cho phụ tùng, điền sẵn 6 và 12 tháng, phiếu cũ giữ nguyên | `packages/core/src/banHang.test.ts` mục Số tháng bảo hành điền sẵn; `tests/may-chu/ban-hang.test.ts` mục Bảo hành từng dòng; `tests/e2e/04-ban-hang.spec.ts`: trọn xe 89C-112.99, bảo hành phụ tùng |
| 3. Khách từ chối báo giá thì cho xe ra được ngay ở báo giá | `tests/may-chu/xe-trong-gara.test.ts`: khách từ chối báo giá; `tests/e2e/10-xe-trong-gara.spec.ts`: khách từ chối báo giá |
| 4. Chốt sổ khi kiểm xe còn lệch | `tests/e2e/07-chot-so.spec.ts`: kiểm xe còn lệch 1 xe; `tests/e2e/10-xe-trong-gara.spec.ts`: kiểm xe trên máy tính |

Kết quả mong đợi cũ đã đổi theo bản vẽ mới: lãi ở màn Tạo đơn bán của xe 89C-112.99 từ 2.980.000 đ thành 2.510.000 đ; hạn bảo hành sơn từ 30/06/2027 thành 31/12/2027, đèn từ 31/03/2027 thành 30/06/2027; câu kiểm xe ở màn Chốt sổ.

## Đổi ngày nhận xe, ngày thu tiền — theo yêu cầu của chủ gara ngày 02/01/2027

Nhánh `sua-ngay-nhan-xe-thu-tien`, nối tiếp nhánh `khop-ban-ve`. Quyết định 243 đến 248, việc chủ gara 50. Ảnh ở `docs/anh/doi-ngay/`.

| Việc | Kiểm thử |
| --- | --- |
| Nhận xe không bắt buộc số km, số khung | `tests/may-chu/doi-ngay.test.ts` mục số km và số khung không bắt buộc; `tests/e2e/15-doi-ngay.spec.ts`: nhận xe |
| Chọn giờ xe vào lúc nhận, sửa giờ vào của phiếu đã nhận, phải có mật khẩu 6 số | `tests/may-chu/doi-ngay.test.ts` mục giờ xe vào; `tests/e2e/15-doi-ngay.spec.ts`: nhận xe |
| Chọn ngày thu tiền khác hôm nay, phải có mật khẩu 6 số | `tests/may-chu/doi-ngay.test.ts` mục ngày thu tiền; `tests/e2e/15-doi-ngay.spec.ts`: thu tiền đơn bán, lập phiếu thu |
| Đổi ngày của phiếu thu đã ghi | `tests/may-chu/doi-ngay.test.ts` mục đổi ngày thu của phiếu đã ghi; `tests/e2e/15-doi-ngay.spec.ts`: thu tiền đơn bán |

Kết quả mong đợi cũ đã đổi theo yêu cầu: không còn câu Nhập số km ở nhận xe và thêm khách; ba kiểm thử thu tiền lùi ngày gửi kèm mật khẩu 6 số; tên mật khẩu ở Cài đặt đổi thành Mật khẩu 6 số.

## Nhập kho, kiểm kê từ Excel và khách vãng lai — theo yêu cầu của chủ gara ngày 02/01/2027

Cùng nhánh `sua-ngay-nhan-xe-thu-tien`. Quyết định 249 đến 252. Ảnh ở `docs/anh/nhap-excel/`.

| Việc | Kiểm thử |
| --- | --- |
| Nhập tồn kho từ file Excel, chọn được ngày cũ, phải có mật khẩu 6 số | `tests/may-chu/nhap-excel.test.ts` mục đọc file Excel, nhập thẳng vào kho; `tests/e2e/16-nhap-excel.spec.ts`: gara mới dùng phần mềm |
| Kiểm kê bằng file Excel: tải file đếm, điền, nhập lại | `tests/may-chu/nhap-excel.test.ts` mục kiểm kê bằng file Excel; `tests/e2e/16-nhap-excel.spec.ts`: kiểm kê |
| Bán cho khách vãng lai | `tests/may-chu/nhap-excel.test.ts` mục khách vãng lai; `tests/e2e/16-nhap-excel.spec.ts`: bán cho khách vãng lai |

Kiểm thử cũ đã đổi: chỗ nào nhập tồn ban đầu thì gửi kèm mật khẩu 6 số, kết quả mong đợi giữ nguyên.

## Giảm tiền, làm tròn cho khách — theo yêu cầu của chủ gara ngày 02/01/2027

Nhánh `giam-tien-lam-tron`, nối tiếp nhánh `sua-ngay-nhan-xe-thu-tien`. Quyết định 253 đến 256. Ảnh ở `docs/anh/giam-tien/`.

| Việc | Kiểm thử |
| --- | --- |
| Lập báo giá, sửa bản mới: giảm phần trăm, giảm tiền, làm tròn. Bản in có dòng Giảm tiền | `packages/core/src/banHang.test.ts` mục Giảm tiền trên tổng; `tests/may-chu/giam-tien.test.ts` mục báo giá giảm tiền; `tests/e2e/17-giam-tien.spec.ts`: lập báo giá |
| Tạo đơn bán từ báo giá: bớt thêm lúc tính tiền | `tests/may-chu/giam-tien.test.ts` mục đơn bán bớt thêm; `tests/e2e/17-giam-tien.spec.ts`: tạo đơn bán |
| Bán lẻ, khách vãng lai: giảm tiền, làm tròn | `tests/may-chu/giam-tien.test.ts` mục bán lẻ; `tests/e2e/17-giam-tien.spec.ts`: bán lẻ |
| Trả hàng, bán dưới giá vốn, báo cáo, file Excel tính theo giá đã giảm | `tests/may-chu/giam-tien.test.ts` mục trả hàng, giá vốn, báo cáo |

Kiểm thử cũ đã đổi: ba chỗ so nguyên kết quả tính tổng có thêm ô `giamTien: 0` (`banHang.test.ts`, `nang-cap.test.ts`), số tiền giữ nguyên. Nhãn ở popup khách đồng ý đổi từ "đã trừ chiết khấu" thành "đã trừ giảm giá".

## Làm chủ nhật tính 1,5 công — theo yêu cầu của chủ gara ngày 02/01/2027

Cùng nhánh `giam-tien-lam-tron`. Quyết định 257 đến 260, việc chủ gara 17. Ảnh ở `docs/anh/cham-cong-chu-nhat/`.

| Việc | Kiểm thử |
| --- | --- |
| Chủ nhật cả ngày 1,5 công, nửa ngày 0,75 công, hiện đúng số trên bảng công, form cả xưởng và bảng lương | `packages/core/src/luong.test.ts` mục công của một ngày; `tests/may-chu/luong.test.ts` mục làm chủ nhật; `tests/e2e/06-luong.spec.ts`: chấm công |
| Ăn trưa theo ngày đi làm thật, lãi từng ngày cộng lại bằng cả tháng, tháng đã trả lương giữ nguyên | `tests/may-chu/luong.test.ts` mục làm chủ nhật |

Kết quả mong đợi cũ đã đổi theo yêu cầu: Hoa làm thêm chủ nhật 27/12 từ 28 công, 9.440.000 đ thành 28,5 công, 9.590.000 đ; câu báo ở ô ngày công của bảng lương.
