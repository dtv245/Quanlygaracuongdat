# Việc chủ gara cần làm

Phần mềm đã làm sẵn các chỗ này bằng bản giả lập hoặc dữ liệu mẫu. Dưới đây là việc chỉ bạn làm được và cách thử.

| Số | Việc | Vì sao | Cách làm và cách thử |
| --- | --- | --- | --- |
| 1 | Chuyển kho mã trên GitHub sang riêng tư | Kho đang công khai, ai cũng đọc được mã và tài liệu | Vào kho mã trên GitHub, Settings, General, kéo xuống Danger Zone, Change visibility, chọn Private. Mở đường dẫn kho mã bằng cửa sổ ẩn danh, báo 404 là được. Kho riêng tư có giới hạn phút chạy GitHub Actions |
| 2 | Khai Gmail dùng để gửi mã | Quên mật khẩu thì phần mềm gửi mã qua Gmail này. Kiểm thử hiện dùng hộp thư giả, chưa thử gửi qua Gmail thật | Bật xác minh 2 bước cho Gmail đó, vào myaccount.google.com/apppasswords tạo mật khẩu ứng dụng. Mở phần mềm, Cài đặt, Gmail gửi mã, dán vào rồi lưu. Thử: đăng xuất, bấm Quên mật khẩu, thư có mã 6 số phải tới trong 1 phút |
| 3 | Nhập Gmail thật của chủ gara và kế toán | Mã được gửi về Gmail này | Cài đặt, Người dùng và quyền, bấm Sửa ở từng tài khoản |
| 4 | Nhập số dư ban đầu của từng quỹ | Chỉ gara biết két và các tài khoản đang có bao nhiêu | Quỹ tiền, Thêm quỹ. Đếm két, xem số dư ngân hàng trong cùng một buổi rồi nhập. Thử: Tổng quỹ phải bằng tiền trong két cộng tiền trong ngân hàng |
| 5 | Nhập tồn kho ban đầu | Phải đếm hàng thật trên kệ | Kho, Nhập tồn ban đầu, Tải file mẫu Excel, điền rồi Dán từ Excel. Thử: chọn 5 món bất kỳ, số tồn trên máy phải bằng số trên kệ |
| 6 | Nhập nợ cũ của khách và nợ nhà cung cấp | Chỉ sổ tay của gara có | Công nợ, Nhập nợ ban đầu, mỗi khoản một dòng. Thử: tổng Phải thu và Phải trả phải bằng sổ tay |
| 7 | Nhập danh sách nhân viên | Phiếu mua, xuất kho, kiểm kê phải chọn người. Lương thật chỉ gara biết | Nhân viên, Danh sách, Thêm nhân viên. Thử: mở Kho, Xuất kho nội bộ, ô Người nhận có đủ tên |
| 8 | Thử máy in và máy quét mã vạch của gara | Chưa thử in ra giấy thật và chưa thử với máy quét | Mở một phiếu mua đã nhập kho, bấm In phiếu nhập, chọn khổ A5 rồi in. Thử: chữ không bị cắt, đủ ba chỗ ký. Với máy quét USB: Mua hàng, Tạo phiếu mua, Quét mã vạch, quét tem có mã hàng của gara, món đó phải tự vào phiếu |
| 9 | Nhập bảng giá công và gói sửa chữa của gara | Giá trong bản vẽ chỉ là ví dụ | Cài đặt, Bảng giá công và Gói sửa chữa mẫu. Thử: lập một báo giá, bấm Thêm công thợ, gõ hai chữ đầu của tên việc, giá phải tự hiện đúng |
| 10 | Thử gửi một báo giá qua Zalo thật | Kiểm thử chỉ kiểm lời nhắn, chưa mở Zalo thật | Mở một báo giá nháp với số điện thoại của chính bạn, bấm Lưu và gửi khách, bấm Tải PDF rồi lưu file, bấm Mở Zalo để gửi. Thử: Zalo mở đúng người, dán ra đủ lời nhắn, gửi được kèm file PDF. Nếu Zalo không mở, vào Zalo trên máy tính tìm số đó rồi dán |
| 11 | Thử mã QR nhận chuyển khoản | Mã QR đúng chuẩn VietQR theo kiểm thử, chưa quét bằng ứng dụng ngân hàng thật | Quỹ tiền, sửa quỹ ngân hàng cho đúng ngân hàng, số tài khoản, chủ tài khoản. Mở một đơn chưa thu, Thu tiền, chọn quỹ ngân hàng, dùng điện thoại quét. Thử: ứng dụng ngân hàng hiện đúng tên, số tiền, nội dung. Không cần bấm chuyển |
| 12 | Kiểm phí quẹt thẻ | Phần mềm để sẵn 1,1%, mỗi ngân hàng tính khác nhau | Cài đặt, Phí quẹt thẻ, nhập đúng số ghi trong hợp đồng máy thẻ. Thử: thu 500.000 đ bằng thẻ, phí hiện ra phải bằng phí ngân hàng trừ |
| 13 | Hỏi từng công ty bảo hiểm cần những giấy gì | Phần mềm để sẵn 4 giấy: biên bản giám định, báo giá đã duyệt, hóa đơn, biên bản giao xe. Mỗi công ty có thể đòi khác | Công nợ, bấm tên công ty bảo hiểm, bấm chữ Thiếu ở cột Hồ sơ bảo hiểm, Sửa danh sách giấy tờ. Thử: mở hồ sơ một đơn khác của công ty đó, danh sách phải giống như vừa sửa |
| 14 | Nhập các khoản chi định kỳ thật | Chỉ gara biết tiền thuê xưởng, internet, phần mềm trả ngày nào | Quỹ tiền, Khoản chi định kỳ, Thêm khoản định kỳ. Thử: khoản nào trả trong vài ngày tới phải hiện ở Tổng quan, số dư quỹ chưa đổi |
| 15 | In thử một biên bản đối chiếu và một phiếu thu | Mới xem bản in trên màn hình, chưa in ra giấy | Công nợ, bấm tên một khách, In đối chiếu công nợ. Sổ thu chi, bấm số một phiếu, In phiếu. Thử: chữ không bị cắt, đủ chỗ ký, số tiền bằng số trên màn hình |
| 16 | Nhập lương tháng, phụ cấp thật của từng người | Số trong bản vẽ chỉ là ví dụ. File HTML cũ tính lương kiểu khác nên không chuyển sang | Nhân viên, Danh sách, Sửa từng người. Thử: dòng Đi làm đủ 26 công thì nhận phải bằng số gara vẫn trả |
| 17 | Kiểm lại cách tính công | Phần mềm để sẵn đủ 26 công là đủ lương, nửa ngày tính 0,5, chủ nhật để trống | Cài đặt, Quy tắc tính. Thử: chấm một người nửa ngày rồi xem cột Ngày công |
| 18 | So một tháng lương với cách tính cũ | Chỉ gara có bảng lương cũ | Chấm công đủ một tháng, mở Bảng lương, so từng người với sổ cũ trước khi bấm Trả lương. Thử in một phiếu lương ra giấy A5, đủ hai chỗ ký |
