# Trang 10. Đồng bộ và màn bổ sung

## Màn 1. Bảng đồng bộ giữa các màn

- 1. Một việc làm thay đổi những màn nào
- Mỗi lần lưu, tất cả cột cùng được ghi. Nếu một phần lỗi thì trả lại toàn bộ.

| Việc làm | Quỹ tiền | Kho | Công nợ | Báo cáo lãi lỗ | Khi hủy |
|---|---|---|---|---|---|
| Khách duyệt báo giá, đặt cọc | Cộng tiền cọc | Giữ hàng cho xe | Ghi tiền khách đặt trước | Chưa tính | Trả cọc, bỏ giữ hàng |
| Lưu đơn bán | Cộng phần thu ngay | Trừ hàng | Phải thu tăng phần ghi nợ | Doanh thu và giá vốn | Trả lại cả 4 nơi |
| Khách trả nợ | Cộng tiền | Không đổi | Phải thu giảm | Không tính thêm doanh thu | Nợ tăng lại, quỹ trừ lại |
| Khách trả hàng | Trừ tiền trả khách | Cộng hàng còn dùng được | Hoặc trừ vào nợ | Giảm doanh thu và giá vốn | Đảo lại phiếu trả |
| Mua hàng, trả ngay | Trừ tiền | Cộng hàng, đổi giá vốn | Không đổi | Chỉ tính khi hàng được bán | Trừ kho, cộng lại quỹ |
| Mua hàng, ghi nợ | Không đổi | Cộng hàng, đổi giá vốn | Phải trả tăng | Chỉ tính khi hàng được bán | Trừ kho, giảm nợ |
| Trả nợ nhà cung cấp | Trừ tiền | Không đổi | Phải trả giảm | Không tính thêm chi phí | Nợ tăng lại, quỹ cộng lại |
| Xuất kho cho xưởng | Không đổi | Trừ hàng | Không đổi | Giá vốn của xe đó | Cộng lại kho |
| Duyệt kiểm kê | Không đổi | Chỉnh theo số đếm | Không đổi | Chi phí hao hụt | Lập phiếu kiểm kê mới |
| Ứng lương | Trừ tiền | Không đổi | Bớt vào lương cuối tháng | Không tính riêng | Quỹ cộng lại |
| Chấm công, thêm phụ cấp | Không đổi | Không đổi | Không đổi | Chi phí lương | Sửa lại số ngày, phụ cấp |
| Trả lương | Trừ tiền | Không đổi | Không đổi | Không tính thêm chi phí | Quỹ cộng lại |
| Chuyển tiền giữa các quỹ | Một trừ, một cộng | Không đổi | Không đổi | Không tính | Đảo lại hai dòng |

## Màn 2. Trạng thái và quyền sửa chứng từ

- 2. Trạng thái và quyền sửa của từng chứng từ
- Phiếu đã ghi sổ thì không xóa. Muốn bỏ phải hủy, có lý do và tên người hủy.

| Chứng từ | Các trạng thái | Sửa được khi | Hủy được khi | Ai làm |
|---|---|---|---|---|
| Báo giá, BG | Nháp Chờ duyệt Đã duyệt Đang làm Đã xong | Trước khi khách duyệt. Sau đó phải tạo bản sửa và gửi lại. | Khi chưa có đơn bán | Kế toán |
| Đơn bán, BH | Nháp Đã ghi sổ Đã thu đủ Đã giao xe | Chỉ khi còn nháp | Trong ngày chưa chốt sổ. Sau đó dùng phiếu trả hàng. | Kế toán lập, chủ gara hủy |
| Phiếu mua, MH | Nháp Chờ giao Đã nhập kho Đã trả đủ | Trước khi nhập kho | Khi hàng chưa bán ra | Kế toán lập, chủ gara hủy |
| Hóa đơn mua vào | Mới nhận Cần sửa Đã xác nhận | Trước khi xác nhận | Theo phiếu mua | Chủ gara, kế toán |
| Phiếu thu, chi | Nháp Đã ghi sổ Đã chốt sổ | Khi còn nháp | Trước khi chốt sổ | Kế toán, chủ gara |
| Kiểm kê, KK | Đang đếm Chờ duyệt Đã chỉnh kho | Trước khi duyệt | Trước khi duyệt | Kế toán nhập số đếm, chủ gara duyệt |
| Ứng lương, TU | Đã chi Đã trừ lương | Chỉ sửa ghi chú | Trước khi trả lương | Kế toán, chủ gara |
| Bảng lương | Chưa trả Đã trả | Khi chưa trả người đó | Bấm Hủy trả, tiền về quỹ | Kế toán, chủ gara |

## Màn 3. Tiếp nhận xe

- Tiếp nhận xe
- Tiếp nhận xe
- Phiếu TN-088, 30/12/2026, 08:05
- Lưu nháp
- Nhận xe, in biên nhận
- Xe và khách
- Biển số *
- [89C-112.99]
- Đã có hồ sơ, vào lần thứ 3
- Khách hàng *
- [A. Dũng, 09xx xxx 112]
- Dòng xe *
- [Toyota Vios 2020]
- Số km *
- [42.850]
- Lần trước 41.200 km
- Mức xăng *
- Nửa bình
- Hẹn trả xe *
- [31/12/2026, 17:00]
- Yêu cầu của khách *
- [Gò, sơn tai xe trước bên lái. Thay cản trước và đèn sương mù trái.]
- Ảnh xe lúc nhận, 4 trên 4
- Phía trước
- Phía sau
- Bên trái
- Bên phải
- Kiểm tra cùng khách
- [x]
- Vết xước, móp có sẵn đã ghi
- [x]
- Giấy tờ xe khách giữ
- [x]
- Đồ trong xe đã kiểm
- [x]
- Đèn báo lỗi trên đồng hồ
- [ ]
- Khách đã ký biên nhận
- Lịch sử xe
- 04/12/2026: thay cản trước, 1.800.000 đ 12/08/2026: bảo dưỡng 40.000 km Mở hồ sơ xe
- AI nhắc
- Cản trước mới thay ngày 04/12. Hỏi khách có phải va chạm mới không, vì liên quan đến bảo hành.

## Màn 4. Hồ sơ khách và xe

- Khách và xe
- 89C-112.99, Toyota Vios 2020
- 89C-112.99, Toyota Vios 2020
- Chủ xe: A. Dũng, 09xx xxx 112
- Sửa hồ sơ
- Nhận xe vào xưởng
- Số lần vào xưởng
- 3 lần
- Từ tháng 8/2026
- Tổng tiền đã sửa
- 7.850.000 đ
- 3 đơn
- Đang nợ
- 6.150.000 đ
- Bảo Việt trả
- Lần bảo dưỡng tới
- 45 .000 km
- Hiện 42.850 km
- Lịch sử sửa chữa
- Báo giá
- Bảo hành
- Hồ sơ bảo hiểm
- Ảnh

| Ngày | Đơn | Nội dung | Thợ làm | Số tiền |
|---|---|---|---|---|
| 31/12/2026 | BH-142 | Gò, sơn tai xe, thay cản và đèn sương mù | Cường, Đạt, Minh | 4.850.000 đ |
| 04/12/2026 | BH-02 | Thay cản trước Toyota Vios | Cường | 1.800.000 đ |
| 12/08/2026 | BH-061 | Bảo dưỡng 40.000 km | Nam | 1.200.000 đ |

- AI nhắc chăm sóc
- Xe đi khoảng 350 km mỗi tháng, chưa cần nhắc bảo dưỡng. Bảo hành đèn sương mù hết ngày 31/03/2027, nên hỏi thăm trước 1 tuần.
- Soạn tin nhắc

## Màn 5. Hồ sơ nhà cung cấp

- Nhà cung cấp
- NPP Sơn PPG Chính Hãng
- NPP Sơn PPG Chính Hãng
- Mã số thuế 0900000009, sơn và vật tư sơn
- Sửa hồ sơ
- Trả tiền
- Nhập hóa đơn
- Gara đang nợ
- 8.715.800 đ
- 2 phiếu
- Hạn gần nhất
- 25/01/2027
- MH-119, 5.600.000 đ
- Mua trong tháng 12
- 11.315.800 đ
- 3 phiếu
- Hạn mức nợ
- 20.000.000 đ
- Còn mua nợ được 11.284.200 đ
- Hóa đơn
- Bảng giá
- Công nợ
- Trả hàng

| Ngày | Số hóa đơn | Phiếu mua | Tổng tiền | Thanh toán |
|---|---|---|---|---|
| 31/12/2026 | 0002841 | MH-121 | 3.115.800 đ | Ghi nợ |
| 26/12/2026 | 0002790 | MH-119 | 5.600.000 đ | Ghi nợ |
| 02/12/2026 | 0002615 | MH-101 | 2.600.000 đ | Vietcombank |

- Tên hàng trên hóa đơn và mã trong kho
- Sơn lót 2K Sikkens SN-01
- Bả Matit trét Autowave SN-02
- Giấy ráp P240, hộp 100 tờ SN-07
- AI dùng bảng này để tự ghép mã cho lần sau.
- Thanh toán
- Cho nợ 30 ngày
- Tài khoản nhận Vietcombank, 0011000000

## Màn 6. Khách trả hàng, làm lại bảo hành

- Bán hàng, xuất kho
- BH-142
- Phiếu trả hàng TH-006
- Phiếu trả hàng TH-006
- Từ đơn BH-142, còn trong hạn bảo hành
- Hủy
- Xác nhận trả hàng
- Chưa lưu được, còn 2 chỗ cần sửa
- Dòng 1, số lượng trả Tình trạng hàng
- Chọn hàng khách trả

| Hàng trong đơn | Đã mua | Trả lại | Tình trạng | Đơn giá |
|---|---|---|---|---|
| [PT-11, đèn sương mù trái Vios] | 1 | [2] Đơn chỉ bán 1 cái | Chọn Chọn để biết có nhập lại kho không | 950.000 |
| [PT-01, cản trước Toyota Vios] | 1 | [0] | Không trả | 1.800.000 |

- Xử lý
- Lý do *
- Đèn lỗi, trong hạn bảo hành
- Cách xử lý *
- Đổi cái mới, không thu tiền
- Hàng lỗi *
- Gửi trả Phụ Tùng Hùng Phát
- Thợ làm lại
- Đỗ Quang Minh
- Sau khi xác nhận
- Kho xuất 1 đèn mới, còn 0 cái
- Đèn lỗi vào mục chờ trả nhà cung cấp
- Công nợ và quỹ không đổi vì đổi hàng
- Hết đèn trong kho, nên tạo phiếu mua

## Màn 7. Người dùng và quyền

- Cài đặt
- Người dùng và quyền
- Người dùng và quyền
- Tạo tài khoản
- Quyền theo vai trò

| Việc | Chủ gara | Kế toán |
|---|---|---|
| Tiếp nhận xe, chụp hóa đơn | Được làm | Được làm |
| Lập báo giá, bán hàng | Được làm | Được làm |
| Xác nhận hóa đơn, nhập kho | Được làm | Được làm |
| Xem giá vốn, lãi lỗ | Được làm | Chỉ xem |
| Thu tiền, chi tiền | Được làm | Được làm |
| Hủy phiếu đã ghi sổ | Được làm | Chờ duyệt |
| Chấm công, tính lương | Được làm | Được làm |
| Chốt sổ, mở khóa sổ đã chốt | Chỉ xem | Được làm |
| Khôi phục, xóa dữ liệu | Được làm | Không |

- Tài khoản

| Người dùng | Vai trò | Gmail nhận mã |  |
|---|---|---|---|
| Chủ gara | Chủ gara | chu•••@gmail.com | Sửa |
| Nguyễn Thị Hoa | Kế toán | hoa•••@gmail.com | Sửa |

## Màn 8. Nhật ký thay đổi

- Cài đặt
- Nhật ký thay đổi
- Nhật ký thay đổi
- Không ai sửa hay xóa được nhật ký, kể cả chủ gara
- Xuất Excel
- [trống: Tìm mã phiếu, biển số]
- Mọi người
- Tháng 12/2026

| Lúc | Ai | Làm gì | Trước và sau | Lý do |
|---|---|---|---|---|
| 31/12, 09:50 | Nguyễn Thị Hoa | Lưu MH-121 | Hóa đơn 0002841, 3.115.800 đ | Không cần |
| 31/12, 09:49 | Nguyễn Thị Hoa | Sửa số AI đọc | Bả Matit: 6 thành 8 cái | So với ảnh |
| 30/12, 14:05 | Nguyễn Thị Hoa | Sửa BG-142 | Đèn sương mù: 900.000 thành 950.000 đ | Giá mới của Hùng Phát |
| 29/12, 17:20 | Nguyễn Thị Hoa | Mở khóa sổ 28/12 | Đã chốt thành đang sửa | Quên phiếu chi 450.000 đ |
| 28/12, 11:02 | Chủ gara | Hủy BH-137 | Trả lại kho 1 lọc dầu, quỹ trừ 270.000 đ | Khách đổi ý |
| 27/12, 08:15 | Nguyễn Thị Hoa | Đăng nhập sai 3 lần | Máy tính ở xưởng | Không cần |

## Màn 9. Cài đặt quy tắc

- Cài đặt
- Cài đặt
- Lưu cài đặt
- Cách tính lương
- Đủ lương tháng khi đi làm đủ *
- [26]
- công
- Nửa ngày tính là *
- [0,5]
- công
- Ngưỡng cảnh báo
- Giá nhập lệch lần trước
- [30]
- %
- Nhắc nợ trước hạn
- [3]
- ngày
- Ngày nghỉ trong tuần
- [Chủ nhật]
- Giá bán gợi ý
- [1,3]
- lần giá vốn
- Tiền nhập lệch hóa đơn tối đa
- [10]
- đ
- Sao lưu tự động
- Sao lưu lúc 18:00 mỗi ngày
- Nơi lưu thứ nhất *
- [D:\GaraPro\SaoLuu]
- Nơi lưu thứ hai
- [E:\ (USB)]
- Chưa cắm USB. Bản gần nhất ở đây là 30/12.
- Số chứng từ

| Loại | Số tiếp theo |
|---|---|
| Đơn bán | BH-143 |
| Phiếu mua | MH-122 |
| Báo giá | BG-144 |
| Phiếu thu | PT-216 |

- Số tăng liên tục, không dùng lại số đã hủy.
- Trợ lý AI
- Đọc hóa đơn, gợi ý và cảnh báo

## Màn 10. Kiểm tra sổ sách khớp nhau

- Báo cáo
- Kiểm tra sổ sách
- Kiểm tra sổ sách
- Chạy tự động trước khi chốt sổ. Lần gần nhất 17:30, 31/12/2026
- Kiểm tra lại
- Đã kiểm tra
- 8 mục
- Toàn bộ dữ liệu tháng 12
- Khớp
- 6 mục
- Không cần làm gì
- Cần xử lý
- 2 mục
- Nên xong trước khi chốt

| So sánh | Kết quả | Chi tiết |  |
|---|---|---|---|
| Tiền mặt trên sổ và tiền đếm được | Lệch 200.000 đ | Sổ 27.850.000 đ, đếm 27.650.000 đ | Tìm khoản quên ghi |
| Phiếu mua và hóa đơn gốc | Thiếu 1 | MH-101 chưa có ảnh hoặc XML | Bổ sung hóa đơn |
| Tồn kho và thẻ kho | Khớp | 8 mặt hàng |  |
| Phải thu và đơn ghi nợ | Khớp | 4 đơn |  |
| Phải trả và phiếu mua ghi nợ | Khớp | 4 phiếu |  |
| Đơn bán và phiếu thu | Khớp | Không có đơn thiếu phiếu |  |
| Ứng lương và phiếu chi | Khớp | 4 phiếu, 3.500.000 đ |  |
| Số chứng từ liên tục | Khớp | Không thiếu số nào |  |

## Sơ đồ hoặc ghi chú

- Từng form, khách, xe và cài đặt Các form còn lại, mỗi form có chỗ báo lỗi và quy tắc
- Đăng nhập
- Form 1 và 2
- Khách và xe
- Form 3 đến 5
- Danh mục giá
- Form 6 và 7
- Cài đặt chung
- Form 8
- Sao lưu, xuất Excel
- Form 9 và 10
- Chuyển dữ liệu cũ
- Form 11

## Form 1. Đăng nhập

- 1. Đăng nhập
- Màn đầu tiên khi mở phần mềm
- Đăng nhập Nhập sai
- Chưa lưu được, còn 2 chỗ cần sửa
- Tên đăng nhập Mật khẩu
- Tên đăng nhập *
- [hoa ke toan]
- Tên không có khoảng trắng. Ví dụ: hoakt
- Mật khẩu *
- [••••••]
- Sai tên hoặc mật khẩu. Còn 3 lần thử.
- Quên mật khẩu
- Đăng nhập
- Đăng nhập Nhập đúng
- Tên đăng nhập *
- [hoakt]
- Mật khẩu *
- [••••••••••]
- Vai trò Kế toán
- Mở vào màn Tổng quan
- Quên mật khẩu
- Đăng nhập

| Ô nhập | Bắt buộc | Quy tắc kiểm tra | Thông báo khi sai |
|---|---|---|---|
| Tên đăng nhập | Có | Chữ thường và số. | Tên không có khoảng trắng. Ví dụ: hoakt |
| Mật khẩu | Có | Sai 5 lần thì khóa 5 phút. | Sai tên hoặc mật khẩu. Còn 3 lần thử. |

## Form 2. Đổi mật khẩu

- 2. Đổi mật khẩu
- Bấm vào tên người dùng ở góc trên bên phải
- Đổi mật khẩu Nhập sai
- Chưa lưu được, còn 3 chỗ cần sửa
- Mật khẩu hiện tại Mật khẩu mới Nhập lại mật khẩu mới
- Mật khẩu hiện tại *
- [••••••]
- Mật khẩu hiện tại không đúng
- Mật khẩu mới *
- [••••]
- Cần ít nhất 8 ký tự
- Nhập lại mật khẩu mới *
- [•••••]
- Chưa giống ô bên cạnh
- Hủy
- Đổi mật khẩu
- Đổi mật khẩu Nhập đúng
- Mật khẩu hiện tại *
- [••••••••••]
- Mật khẩu mới *
- [•••••••••••]
- Nhập lại mật khẩu mới *
- [•••••••••••]
- Các máy khác đang đăng nhập Phải đăng nhập lại
- Hủy
- Đổi mật khẩu

| Ô nhập | Bắt buộc | Quy tắc kiểm tra | Thông báo khi sai |
|---|---|---|---|
| Mật khẩu hiện tại | Có | Đúng mật khẩu đang dùng. | Mật khẩu hiện tại không đúng |
| Mật khẩu mới | Có | Từ 8 ký tự, khác mật khẩu cũ. | Cần ít nhất 8 ký tự |
| Nhập lại mật khẩu mới | Có | Giống mật khẩu mới. | Chưa giống ô bên cạnh |

## Form 3. Đổi chủ xe

- 3. Đổi chủ xe
- Màn Hồ sơ xe, nút Đổi chủ xe
- Đổi chủ xe Nhập sai
- Chưa lưu được, còn 3 chỗ cần sửa
- Chủ mới Từ ngày Nợ cũ của xe
- Biển số *
- [89A-345.67]
- Chủ cũ
- [A. Thắng]
- Chủ mới *
- A. Thắng
- Phải khác chủ cũ
- Từ ngày *
- [10/01/2027]
- Ngày này chưa tới
- Nợ cũ của xe *
- Chọn
- Chọn ai trả phần nợ cũ
- Hủy
- Lưu chủ mới
- Đổi chủ xe Nhập đúng
- Biển số *
- [89A-345.67]
- Toyota Vios 2021
- Chủ cũ
- [A. Thắng]
- Chủ mới *
- C. Hạnh, 09xx.xxx.518
- Từ ngày *
- [31/12/2026]
- Nợ cũ của xe *
- A. Thắng vẫn trả
- Lịch sử sửa chữa Giữ theo xe
- Nhắc bảo dưỡng Gửi cho C. Hạnh
- Hủy
- Lưu chủ mới

| Ô nhập | Bắt buộc | Quy tắc kiểm tra | Thông báo khi sai |
|---|---|---|---|
| Biển số | Có | Xe đang mở. | Không sửa ở đây |
| Chủ cũ | Không | Chỉ xem. | Không sửa ở đây |
| Chủ mới | Có | Chọn khách, hoặc thêm khách mới. | Phải khác chủ cũ |
| Từ ngày | Có | Không sau hôm nay. | Ngày này chưa tới |
| Nợ cũ của xe | Có | Chủ cũ trả, hoặc chuyển cho chủ mới. | Chọn ai trả phần nợ cũ |

## Form 4. Gộp khách bị trùng

- 4. Gộp khách bị trùng
- Màn Khách và xe, nút Gộp khách
- Gộp khách bị trùng Nhập sai
- Chưa lưu được, còn 2 chỗ cần sửa
- Khách gộp vào Số điện thoại dùng
- Khách giữ lại *
- A. Dũng, 09xx.xxx.112
- Khách gộp vào *
- A. Dũng, 09xx.xxx.112
- Đang chọn cùng một khách
- Số điện thoại dùng *
- Chọn
- Chọn số điện thoại đúng
- Địa chỉ dùng
- Chọn
- Hủy
- Gộp thành một
- Gộp khách bị trùng Nhập đúng
- Khách giữ lại *
- A. Dũng, 09xx.xxx.112
- 2 đơn, 1 xe
- Khách gộp vào *
- Anh Dũng Vios, 09xx.xxx.112
- Cùng số điện thoại
- Số điện thoại dùng *
- 09xx.xxx.112
- Địa chỉ dùng
- Ân Thi, Hưng Yên
- Đơn hàng sau khi gộp 3 đơn
- Công nợ Cộng lại
- Nhật ký Ghi lại hai hồ sơ trước khi gộp
- Hủy
- Gộp thành một

| Ô nhập | Bắt buộc | Quy tắc kiểm tra | Thông báo khi sai |
|---|---|---|---|
| Khách giữ lại | Có | Hồ sơ dùng tiếp. | Chọn khách giữ lại |
| Khách gộp vào | Có | Khác khách giữ lại. | Đang chọn cùng một khách |
| Số điện thoại dùng | Có | Chọn một trong các số của hai hồ sơ. | Chọn số điện thoại đúng |

## Form 5. Nhận xe bảo hành

- 5. Nhận xe bảo hành
- Màn Tiếp nhận xe, khi xe quay lại vì lỗi đã sửa
- Nhận xe bảo hành Nhập sai
- Chưa lưu được, còn 4 chỗ cần sửa
- Hạng mục lỗi Lỗi thế nào Ảnh chỗ lỗi Ai chịu chi phí
- Biển số *
- [89C-112.99]
- Đơn gốc *
- BH-02, cản trước
- Món này không có bảo hành. Vẫn nhận được, khách trả tiền.
- Hạng mục lỗi *
- Chọn
- Chọn việc hoặc món bị lỗi
- Lỗi thế nào *
- [hỏng]
- Ghi rõ hơn, ít nhất 5 chữ cái
- Ảnh chỗ lỗi *
- [trống: Chưa nhập]
- Cần ít nhất 1 ảnh
- Ai chịu chi phí *
- Chọn
- Chọn gara, nhà cung cấp hoặc khách
- Hủy
- Nhận bảo hành
- Nhận xe bảo hành Nhập đúng
- Biển số *
- [89C-112.99]
- Toyota Vios, A. Dũng
- Đơn gốc *
- BH-142, sơn tai xe
- Còn bảo hành đến 30/06/2027
- Hạng mục lỗi *
- Sơn tai xe trước
- Lỗi thế nào *
- [Sơn phồng một chỗ]
- Ảnh chỗ lỗi *
- [2 ảnh]
- Ai chịu chi phí *
- Gara
- Khách phải trả 0 đ
- Giá vốn làm lại Tính vào chi phí bảo hành
- Hủy
- Nhận bảo hành

| Ô nhập | Bắt buộc | Quy tắc kiểm tra | Thông báo khi sai |
|---|---|---|---|
| Biển số | Có | Xe đã có đơn ở gara. | Xe này chưa sửa ở gara |
| Đơn gốc | Có | Đơn của xe này. | Món này không có bảo hành. Vẫn nhận được, khách trả tiền. |
| Hạng mục lỗi | Có | Có trong đơn gốc. | Chọn việc hoặc món bị lỗi |
| Lỗi thế nào | Có | Từ 5 ký tự. | Ghi rõ hơn, ít nhất 5 chữ cái |
| Ảnh chỗ lỗi | Có | Ít nhất 1 ảnh. | Cần ít nhất 1 ảnh |
| Ai chịu chi phí | Có | Gara, nhà cung cấp hoặc khách. | Chọn gara, nhà cung cấp hoặc khách |

## Form 6. Danh mục công thợ

- 6. Danh mục công thợ
- Màn Cài đặt, mục Bảng giá công. Dùng để điền nhanh khi báo giá
- Danh mục công thợ Nhập sai
- Chưa lưu được, còn 4 chỗ cần sửa
- Tên việc Nhóm Đơn giá Bảo hành
- Tên việc *
- [Sơn tai xe trước]
- Đã có việc này, giá 1.200.000 đ
- Nhóm *
- Chọn
- Chọn nhóm
- Đơn giá *
- [0]
- đ
- Phải lớn hơn 0
- Bảo hành
- [6 năm]
- Nhập từ 0 đến 36 tháng
- Hủy
- Lưu công việc
- Danh mục công thợ Nhập đúng
- Tên việc *
- [Sơn cánh cửa sau]
- Nhóm *
- Sơn
- Đơn giá *
- [1.300.000]
- đ
- Bảo hành
- [6 tháng]
- Hủy
- Lưu công việc

| Ô nhập | Bắt buộc | Quy tắc kiểm tra | Thông báo khi sai |
|---|---|---|---|
| Tên việc | Có | Từ 5 ký tự, không trùng. | Đã có việc này, giá 1.200.000 đ |
| Nhóm | Có | Gò, sơn, máy, điện, khác. | Chọn nhóm |
| Đơn giá | Có | Lớn hơn 0. | Phải lớn hơn 0 |
| Bảo hành | Không | Từ 0 đến 36 tháng. | Nhập từ 0 đến 36 tháng |

## Form 7. Gói sửa chữa mẫu

- 7. Gói sửa chữa mẫu
- Màn Cài đặt, mục Gói mẫu. Bấm một lần khi báo giá là đủ các dòng
- Gói sửa chữa mẫu Nhập sai
- Chưa lưu được, còn 3 chỗ cần sửa
- Tên gói Dòng 2, mã hàng Dòng 3, số lượng
- Tên gói *
- [trống: Chưa nhập]
- Nhập tên gói
- Dùng cho xe
- Toyota Vios
- Nhắc làm lại sau
- [5.000 km]

| Loại | Việc hoặc hàng | SL | Đơn giá | Thành tiền |  |
|---|---|---|---|---|---|
| Dịch vụ | [Thay dầu, lọc dầu] | [1] | [150.000] | 150.000 |  |
| Hàng hóa | [PT-55, lọc dầu] Không có mã PT-55. Có phải PT-05? | [1] | [120.000] | 120.000 |  |
| Hàng hóa | [Dầu máy, theo lít] | [0] Phải lớn hơn 0 | [190.000] | 0 |  |

- Hủy
- Lưu gói
- Gói sửa chữa mẫu Nhập đúng
- Tên gói *
- [Bảo dưỡng 5.000 km, Vios]
- Dùng cho xe
- Toyota Vios
- Nhắc làm lại sau
- [5.000 km]

| Loại | Việc hoặc hàng | SL | Đơn giá | Thành tiền |  |
|---|---|---|---|---|---|
| Dịch vụ | [Thay dầu, lọc dầu] | [1] | [150.000] | 150.000 |  |
| Hàng hóa | [PT-05, lọc dầu Toyota Vios] | [1] | [120.000] | 120.000 |  |
| Hàng hóa | [Dầu máy, theo lít] | [3,7] | [190.000] | 703.000 |  |

- Giá cả gói 973.000 đ
- Khi báo giá Lấy giá mới nhất trong kho, vẫn sửa được
- Hủy
- Lưu gói

## Form 8. Thông tin gara

- 8. Thông tin gara
- Màn Cài đặt, in trên mọi phiếu
- Thông tin gara Nhập sai
- Chưa lưu được, còn 6 chỗ cần sửa
- Tên gara Địa chỉ Điện thoại Mã số thuế Ảnh logo Khổ giấy in
- Tên gara *
- [trống: Chưa nhập]
- Nhập tên gara
- Địa chỉ *
- [Hưng Yên]
- Ghi rõ thôn, xã để khách tìm được
- Điện thoại *
- [0912]
- Số điện thoại cần đủ 10 số
- Mã số thuế
- [12345]
- Mới có 5 số. Cần 10, 12 hoặc 13 số.
- Ảnh logo
- [logo.pdf]
- Chỉ nhận PNG hoặc JPG dưới 2 MB
- Khổ giấy in *
- Chọn
- Chọn khổ giấy
- Hủy
- Lưu thông tin
- Thông tin gara Nhập đúng
- Tên gara *
- [Gara Cường Đạt]
- Địa chỉ *
- [Thôn Thổ Hoàng, Xã Ân Thi, Hưng Yên]
- Điện thoại *
- [09xx.xxx.888]
- Mã số thuế
- [0900000123]
- Ảnh logo
- [logo.png]
- Khổ giấy in *
- A5
- Hủy
- Lưu thông tin

| Ô nhập | Bắt buộc | Quy tắc kiểm tra | Thông báo khi sai |
|---|---|---|---|
| Tên gara | Có | Từ 2 ký tự. | Nhập tên gara |
| Địa chỉ | Có | Từ 10 ký tự. | Ghi rõ thôn, xã để khách tìm được |
| Điện thoại | Có | Đủ 10 số. | Số điện thoại cần đủ 10 số |
| Mã số thuế | Không | Công ty 10 số, hộ kinh doanh 12 số. | Mới có 5 số. Cần 10, 12 hoặc 13 số. |
| Ảnh logo | Không | PNG hoặc JPG, dưới 2 MB. | Chỉ nhận PNG hoặc JPG dưới 2 MB |
| Khổ giấy in | Có | A4, A5 hoặc giấy cuộn 80 mm. | Chọn khổ giấy |

## Form 9. Sao lưu và khôi phục

- 9. Sao lưu và khôi phục
- Nút Sao lưu, Khôi phục ở cuối menu bên trái
- Sao lưu và khôi phục Nhập sai
- Chưa lưu được, còn 3 chỗ cần sửa
- File sao lưu Mật khẩu chủ gara Gõ KHOI PHUC để xác nhận
- File sao lưu *
- [baocao.xlsx]
- Không phải file sao lưu. Chọn file có đuôi .json
- Dữ liệu trong file đến
- [trống: Chưa nhập]
- Mật khẩu chủ gara *
- [••••]
- Mật khẩu không đúng
- Gõ KHOI PHUC để xác nhận *
- [khoi]
- Gõ đúng chữ KHOI PHUC
- Hủy
- Khôi phục dữ liệu
- Sao lưu và khôi phục Nhập đúng
- File sao lưu *
- [GaraPro_CuongDat_Backup_2026-12-30.json]
- Đọc được, đủ 8 phần dữ liệu
- Dữ liệu trong file đến
- [30/12/2026, 18:00]
- Mật khẩu chủ gara *
- [••••••••••]
- Gõ KHOI PHUC để xác nhận *
- [KHOI PHUC]
- Dữ liệu nhập sau 18:00 ngày 30/12 Sẽ mất
- Trước khi khôi phục Tự lưu một bản hiện tại
- Hủy
- Khôi phục dữ liệu

| Ô nhập | Bắt buộc | Quy tắc kiểm tra | Thông báo khi sai |
|---|---|---|---|
| File sao lưu | Có | File .json do phần mềm tạo. | Không phải file sao lưu. Chọn file có đuôi .json |
| Dữ liệu trong file đến | Không | Tự đọc từ file. | File bị hỏng, chọn bản khác |
| Mật khẩu chủ gara | Có | Chỉ chủ gara khôi phục được. | Mật khẩu không đúng |
| Gõ KHOI PHUC để xác nhận | Có | Tránh bấm nhầm. | Gõ đúng chữ KHOI PHUC |

## Form 10. Xuất Excel

- 10. Xuất Excel
- Nút Xuất Excel ở cuối menu bên trái
- Xuất Excel Nhập sai
- Chưa lưu được, còn 3 chỗ cần sửa
- Xuất phần nào Đến ngày Cột giá vốn và lãi
- Xuất phần nào *
- Chọn
- Chọn ít nhất 1 phần
- Từ ngày *
- [31/12/2026]
- Đến ngày *
- [01/12/2026]
- Trước ngày bắt đầu 31/12/2026
- Cột giá vốn và lãi *
- Chọn
- Chọn Có hoặc Không
- Hủy
- Xuất file
- Xuất Excel Nhập đúng
- Xuất phần nào *
- Quỹ, mua, bán, kho, công nợ, lương
- Từ ngày *
- [01/12/2026]
- Đến ngày *
- [31/12/2026]
- Cột giá vốn và lãi *
- Không
- Số trang trong file 6
- Tên file GaraPro_12-2026.xlsx
- Hủy
- Xuất file

| Ô nhập | Bắt buộc | Quy tắc kiểm tra | Thông báo khi sai |
|---|---|---|---|
| Xuất phần nào | Có | Chọn một hoặc nhiều phần. | Chọn ít nhất 1 phần |
| Từ ngày | Có | Ngày có thật. | Không có ngày này |
| Đến ngày | Có | Từ ngày bắt đầu trở đi. | Trước ngày bắt đầu 31/12/2026 |
| Cột giá vốn và lãi | Có | Có hoặc Không. | Chọn Có hoặc Không |

## Form 11. Chuyển dữ liệu từ bản HTML cũ

- 11. Chuyển dữ liệu từ bản HTML cũ
- Dùng một lần. Trong file HTML bấm Sao lưu để lấy file .json, rồi đưa vào đây
- Chuyển dữ liệu từ bản HTML cũ Nhập sai
- Chưa lưu được, còn 2 chỗ cần sửa
- Kho, 1 dòng Bán hàng, 1 dòng
- File sao lưu của bản cũ *
- [GaraPro_CuongDat_Backup_2026-12-31.json]

| Phần dữ liệu | Số dòng | Đọc được | Kết quả |
|---|---|---|---|
| Quỹ tiền | 42 | 42 | Đủ |
| Kho | 8 | 7 | Còn 1 dòng lỗi Dòng 5: mã SN-02 bị trùng. Chọn dòng giữ lại. |
| Bán hàng | 36 | 35 | Còn 1 dòng lỗi Dòng 12: bán PT-09 nhưng kho không có mã này. Tạo mã, hoặc bỏ dòng. |
| Nhân viên | 6 | 6 | Đủ |

- Hủy
- Chuyển dữ liệu
- Chuyển dữ liệu từ bản HTML cũ Nhập đúng
- File sao lưu của bản cũ *
- [GaraPro_CuongDat_Backup_2026-12-31.json]
- Đúng cấu trúc GaraPro

| Phần dữ liệu | Số dòng | Đọc được | Kết quả |
|---|---|---|---|
| Quỹ tiền | 42 | 42 | Đủ, số dư khớp bản cũ |
| Kho | 8 | 8 | Đủ, số tồn khớp bản cũ |
| Bán hàng | 36 | 36 | Đủ |
| Mua hàng | 20 | 20 | Đủ |
| Công nợ | 9 | 9 | Đủ, tổng nợ khớp bản cũ |
| Nhân viên | 6 | 6 | Đủ |

- Kết quả Sẵn sàng chuyển, file cũ vẫn giữ nguyên
- Hủy
- Chuyển dữ liệu

| Ô nhập | Bắt buộc | Quy tắc kiểm tra | Thông báo khi sai |
|---|---|---|---|
| File | Có | File .json do nút Sao lưu của bản HTML tạo ra. | File dữ liệu không đúng cấu trúc GaraPro |
| Dòng lỗi | Tự kiểm tra | Sửa, bỏ dòng, hoặc tạo mã còn thiếu ngay tại đây. | Dòng 5: mã SN-02 bị trùng |
| So khớp | Tự kiểm tra | Số dư quỹ, tồn kho và công nợ phải bằng bản cũ. | Tồn kho lệch 1 mặt hàng |
| Chạy lại | Tự kiểm tra | Chạy lần hai thì hỏi thay thế, không cộng thêm. | Đã có dữ liệu. Thay thế? |

