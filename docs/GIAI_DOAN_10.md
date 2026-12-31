# Giai đoạn 10. Xe trong gara và báo giá theo mẫu

Thêm ngày 29/12/2026, sau khi chín giai đoạn trên đã làm xong. Chủ gara cần biết xe nào còn trong gara, xe nào vào, xe nào ra, xe nào đã ra mà chưa trả tiền. Cùng ngày chủ gara yêu cầu thêm bốn việc: bỏ phân công việc, ảnh tình trạng xe không bắt buộc, báo giá theo tờ mẫu của gara, chụp tự động hoặc chụp thủ công.

**Đọc:** trang 14, tất cả màn, form 9, bảng 10 và 11. Trang 2 màn 5 và 6. Trang 3, tất cả màn và form 1 đến 4, 8, 10, 11, 15 đến 18. Trang 7 màn 2, 3 và 10. Trang 8 form 3, 4 và 5. Trang 10 màn 3, 4, 6, form 5 và 8. Ảnh docs/man-hinh/mau-bao-gia.png là tờ báo giá phải in ra giống.

**Làm:**

- Làm gọn thông tin xe theo ý chủ gara. Một xe chỉ có biển số, loại xe, tên chủ xe, số điện thoại, số km và số khung. Số khung có hoặc không.
- Bỏ khỏi form nhận xe và hồ sơ xe: năm sản xuất, loại khách, công ty bảo hiểm, mức xăng, hẹn trả xe, yêu cầu của khách, đồ để lại, ảnh 4 góc xe, bảng kiểm tra cùng khách, biên nhận. Loại khách, công ty bảo hiểm và việc cần sửa chỉ nhập ở báo giá. Chỗ nào đang lấy yêu cầu của khách thì lấy việc ở báo giá.
- Dữ liệu cũ của các ô đã bỏ vẫn giữ trong file dữ liệu, không xóa cột, chỉ không hỏi và không hiện nữa.
- Mục Xe trong gara trong menu, ngay dưới Tiếp nhận xe. Bốn danh sách: Trong gara, Xe vào và xe ra theo ngày, Đã ra chưa trả tiền, Các lần kiểm xe. Lấy số từ phiếu nhận xe, đơn bán và lần giao xe đang có, không bắt nhập lại.
- Nút Cho xe ra hỏi một trong ba lý do: giao xe cho khách, ra tạm còn quay lại, khách không sửa nữa. Thay cho nút Trả xe hiện nay, vì nút đó cho xe ra mà không kiểm tra tiền.
- Khách không sửa nữa chỉ chọn được khi khách chưa duyệt báo giá và chưa xuất phụ tùng cho xe. Máy chủ phải chặn, không chỉ khóa nút.
- Xe bảo hành mà gara hoặc nhà cung cấp chịu tiền thì giao được khi không có đơn bán.
- Xe ra tạm vẫn tính là còn trong gara. Quá giờ hẹn về thì nhắc ở Tổng quan.
- Xe còn nợ cũ quay lại thì hiện số nợ ngay lúc nhận xe.
- Từ bản 1.5.0, kiểm xe theo `docs/NGHIEP_VU_KIEM_XE_CAMERA.md`: xe không thấy thì xác nhận là đã ra, quét biển số liên tục.
- Kiểm xe trên máy tính và trên điện thoại, dùng lại mã QR và nút Chụp biển số đang có. Lưu ai kiểm, lúc nào, lệch xe nào, đã xử lý ra sao.
- Ô Xe trong gara ở Tổng quan. Màn Chốt sổ hiện kết quả kiểm xe, còn lệch vẫn chốt được.

**Bỏ phân công việc:**

- Bỏ mục Phân công việc trong menu Nhân viên, màn, đường gọi máy chủ và ô Thợ dự kiến, Thợ làm, Thợ làm lại, Ghi chú cho thợ ở mọi form.
- Nút Xác nhận và giao thợ đổi thành Xác nhận khách đồng ý. Khách đồng ý xong là lập được đơn bán, không còn chờ việc nào chuyển sang Đã xong.
- Bỏ trạng thái Đang làm của báo giá. Phiếu cũ đang ở trạng thái này thì hiện là Khách đã duyệt.
- Bảng dữ liệu cũ về phân công vẫn giữ, không xóa, chỉ không hiện.

**Ảnh tình trạng xe không bắt buộc:**

- Áp dụng cho báo giá, kể cả khách bảo hiểm, báo phát sinh, giao xe và nhận xe bảo hành. Để trống vẫn lưu, gửi và giao xe được, không cảnh báo. Máy chủ cũng không được đòi.
- Không đổi quy tắc của ảnh hóa đơn, chứng từ và ảnh tin nhắn khách đồng ý.

**Báo giá theo mẫu của gara:**

- Mỗi hạng mục có thêm Phương án (Thay thế, Sửa chữa, Sơn - Gò), Xuất xứ (gõ tự do, không bắt buộc, nhớ theo mặt hàng) và ô Miễn phí. Dòng miễn phí vẫn giữ đơn giá, thành tiền ghi Miễn phí, không cộng vào tổng, đơn bán và công nợ. Phụ tùng miễn phí vẫn trừ kho.
- Bỏ cột Giảm của từng dòng. Chỉ còn Giảm giá trên tổng. Phiếu cũ có giảm từng dòng thì giữ nguyên số tiền.
- Địa chỉ và Tình trạng xe là ô không bắt buộc, chỉ nằm trên báo giá, không thêm vào hồ sơ xe.
- Hiệu lực ghi bằng số ngày, tự điền 15.
- Số báo giá mới có dạng BG-năm tháng ngày-số thứ tự trong ngày, ví dụ BG-261220-04. Phiếu cũ giữ số cũ. Các số ngắn như BG-142 trên bản vẽ chỉ là ví dụ.
- Bản in và bản PDF gửi khách theo đúng ảnh mẫu: phông Times New Roman, xanh đậm, khổ A4, ba phần có đánh số, dòng trống cho đầy trang, tổng cộng, số tiền bằng chữ, điều khoản, hai chỗ ký. Ô chưa có thông tin thì để trống.
- Không có dòng thuế VAT, vì chủ gara đã chốt bỏ VAT.
- Khách bảo hiểm thì thêm hai dòng Bảo hiểm trả, Khách trả dưới tổng cộng.
- Cài đặt, mục Thông tin gara có thêm Dòng giới thiệu và Điều khoản in trên báo giá. Tên gara, địa chỉ, điện thoại trên bản in lấy từ đây, không viết cứng trong mã.

**Chụp tự động và chụp thủ công:**

- Một khung camera dùng chung cho hóa đơn, biển số và ảnh xe, có nút đổi Tự động, Thủ công. Mỗi điện thoại nhớ cách chọn lần trước. Lần đầu thì hóa đơn và biển số để Tự động, ảnh xe để Thủ công.
- Tự động nghĩa là máy tự chụp khi thấy đủ 4 góc hóa đơn, hoặc thấy biển số, ảnh rõ và giữ yên khoảng 1 giây. Ảnh xe chỉ cần rõ và giữ yên. Đang để Tự động vẫn bấm tay được. Quá 10 giây chưa chụp được thì nhắc đổi sang Thủ công.
- Việc dò khung hình chạy ngay trên điện thoại, thư viện đóng gói sẵn trong phần mềm. Chỉ ảnh đã chụp mới gửi cho AI, không gửi khung hình lúc đang dò.
- Chụp cách nào cũng xem lại được, người dùng bấm gửi hoặc lưu thì mới ghi.
- Trình duyệt chỉ cho trang web mở camera khi trang chạy HTTPS (https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia). Vì vậy máy chủ mở thêm một cổng HTTPS, thay quyết định số 151 ở phần điện thoại. Cổng HTTP hiện nay vẫn giữ.
- Phần mềm tự tạo chứng chỉ riêng của gara lúc cài đặt. Khóa của chứng chỉ gốc chỉ nằm trên máy chính, không vào bản sao lưu, và chứng chỉ chỉ dùng được cho địa chỉ trong mạng nội bộ. Máy chính đổi địa chỉ thì tự cấp lại, điện thoại không phải cài lại.
- Mỗi điện thoại cài chứng chỉ một lần, có trang hướng dẫn cho iPhone và Android như màn 10 trang 7. Kiểm tra lại tên từng mục cài đặt trên máy thật.
- Mã QR vẫn mở được trên điện thoại chưa cài chứng chỉ. Khi đó, hoặc khi người dùng không cho phép camera, thì chụp bằng máy ảnh của điện thoại như hiện nay. Máy tính không có camera thì nút Chụp biển số cho chọn ảnh.

**Xong khi:** nhận một xe mới chỉ cần biển số, loại xe, tên chủ xe, số điện thoại, số km; để trống số khung vẫn lưu được; xe cũ thì chỉ cần gõ biển số và số km. Hôm qua còn 6 xe, hôm nay vào 2, ra 3 thì còn 5. Tổng Đã ra chưa trả tiền bằng đúng phần nợ gắn với xe ở màn Công nợ. Xe có báo giá khách đã duyệt hoặc đã xuất phụ tùng mà chưa có đơn thì gọi thẳng API cũng không cho ra. Ra tạm và kiểm xe không làm đổi tiền, kho, công nợ. Phiếu cũ đã giao, đã trả vẫn còn nguyên sau khi cập nhật. Không còn chữ Phân công việc ở màn nào. Lập báo giá, giao xe, nhận bảo hành không có ảnh nào vẫn lưu được, gọi thẳng API cũng được. Báo giá 11 dòng như ảnh mẫu, dòng cuối miễn phí 8.000.000 đ, ra tổng 14.720.000 đ và câu "Mười bốn triệu bảy trăm hai mươi nghìn đồng chẵn"; bản PDF vừa một trang A4 và nhìn giống ảnh mẫu. Chạy camera giả của Chromium với đoạn phim có hóa đơn, có biển số thì máy tự chụp đúng một lần; đoạn phim trống, mờ hoặc thiếu góc thì không tự chụp và sau 10 giây có lời nhắc. Để Thủ công thì chỉ chụp khi bấm. Không có HTTPS hoặc bị từ chối camera thì vẫn chụp được theo cách cũ. Lúc đang dò không có yêu cầu nào gửi tới AI. Việc thử trên iPhone và Android thật ghi vào docs/VIEC_CHU_GARA.md.
