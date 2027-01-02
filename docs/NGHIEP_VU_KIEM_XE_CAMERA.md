# Nghiệp vụ kiểm xe, quét biển số và camera

Viết ngày 01/01/2027 theo yêu cầu của chủ gara: mỗi ngày đi kiểm xe, xe chưa có trong sổ là xe vào, xe trong sổ mà không còn ngoài bãi là xe đã ra. Tài liệu này mô tả đúng những gì phần mềm bản 1.5.0 làm. Chỗ nào khác trang 14 và `docs/GIAI_DOAN_10.md` thì theo tài liệu này, lý do ở quyết định 226 đến 233.

## 1. Kiểm xe hằng ngày

### Ba kết quả của một chiếc xe

| Ngoài bãi | Trong sổ | Kết luận | Phần mềm làm gì |
| --- | --- | --- | --- |
| Có | Có | Xe còn | Đánh dấu Có xe |
| Có | Có, đang ra tạm | Xe đã về | Đánh dấu Có xe, lúc lưu thì đóng lần ra tạm |
| Có | Không | Xe vào | Đưa vào nhóm Xe mới vào, chưa nhận. Bấm Tiếp nhận xe là có phiếu nhận xe |
| Có | Không, vì lần kiểm trước ghi nhầm là đã ra | Xe còn | Bấm Lần trước ghi nhầm, mở lại phiếu. Báo giá, đơn bán cũ vẫn nối với xe |
| Không | Có | Xe đã ra | Người kiểm xác nhận, lúc lưu thì đóng phiếu nhận xe |
| Không | Có, đang ra tạm | Vẫn ra tạm | Không cần tìm. Quá giờ hẹn thì nhắc |

### Các bước trên điện thoại

1. Máy tính: Xe trong gara, Kiểm xe, Kiểm bằng điện thoại. Quét mã QR. Mã dùng trong 10 phút, quét rồi thì điện thoại dùng được 12 giờ.
2. Bấm **Quét biển số**, đi quanh bãi. Xe nào không quét được thì bấm **Có xe**, hoặc gõ biển ở **Xe không có trong sổ**.
3. Xe mới vào: bấm **Tiếp nhận xe**. Xe quen thì đã điền sẵn chủ xe, chỉ gõ số km. Để lại làm sau cũng được, khi đó xe nằm ở chỗ lệch chờ nhận.
4. Bấm **Xong**, xem lại xe nào không thấy. Xe đánh dấu **Xe đã ra** thì lúc lưu mới ghi ra.
5. Bấm **Lưu lần kiểm**. Trước bước này sổ chưa đổi, trừ xe đã bấm nhận hoặc mở lại phiếu.

Kiểm bao nhiêu lần một ngày cũng được. Đến 17:30 chưa kiểm lần nào thì Tổng quan nhắc. Đóng trang mở lại trong ngày thì các dấu vẫn còn.

### Lúc nào chọn sẵn Xe đã ra

Trên điện thoại, xe không thấy được chọn sẵn là đã ra. Trên máy tính chỉ chọn sẵn xe đã bấm Không thấy. Người kiểm luôn đổi được. Không chọn sẵn khi có thể là kiểm sót:

- Chưa thấy xe nào trong lần kiểm này.
- Xe vừa được nhận sau lúc bắt đầu kiểm.
- Ngoài bãi có xe lạ mang biển chỉ khác một ký tự, có thể là đọc nhầm.

Còn ảnh đang đọc hoặc chưa chọn xong thì chưa bấm Xong được.

### Xe đã ra và tiền

| Xe đang ở tình trạng | Ghi là đã ra khi kiểm | Sau đó |
| --- | --- | --- |
| Khách chưa duyệt báo giá, chưa xuất phụ tùng | Được | Phiếu đóng, lý do Kiểm xe không còn ngoài bãi |
| Đơn đã thu đủ, hoặc đã ghi nợ có hạn trả | Được | Đơn vẫn chờ ghi Giao xe để điền người nhận, số km và bắt đầu tính bảo hành. Còn nợ thì vào Đã ra, chưa trả tiền |
| Xe bảo hành, khách không phải trả | Được | Phiếu đóng |
| Khách đã duyệt mà chưa lập đơn, hoặc đã xuất phụ tùng | **Không** | Thành chỗ lệch màu đỏ, lập đơn bán trước |
| Có đơn mà chưa thu, chưa ghi nợ | **Không** | Thành chỗ lệch màu đỏ, thu tiền hoặc ghi nợ trước |

Xe đi mất mà chưa tính tiền là việc phải biết ngay, nên phần mềm không tự xóa xe đó khỏi danh sách. Máy chủ kiểm lại từng xe lúc lưu, không chỉ khóa nút.

Kiểm xe không đổi tiền, kho, công nợ. Phần mềm không tự ghi người nhận xe và số km, vì không ai biết chắc hai thứ đó.

### Lỡ ghi nhầm

Xe trong gara, Các lần kiểm xe, bấm **Mở lại phiếu**. Hoặc lần kiểm sau quét thấy xe thì mở lại ngay trên điện thoại. Không mở lại được khi xe đã có phiếu nhận mới, hoặc đã ghi Giao xe.

## 2. Quét và nhận diện biển số

### Một lần quét

1. Camera dò khung hình ngay trên điện thoại. Thấy biển số, ảnh rõ, giữ yên khoảng 1 giây thì tự chụp. Lúc dò không gửi gì đi.
2. Chụp xong màn hình báo Đã chụp. Đi sang xe kế tiếp, máy Android rung nhẹ. Khung camera vẫn mở. Hình đổi hẳn rồi máy mới chụp tiếp, nên đứng yên một chỗ không bị chụp hai lần.
3. Ảnh xếp hàng và đọc lần lượt. Người quét không phải chờ.
4. AI trả về một biển số, hoặc báo không đọc được. Phần mềm chỉ nhận biển đúng dạng: 2 chữ số, 1 hoặc 2 chữ cái, 4 hoặc 5 chữ số.
5. Phần mềm so biển đó với sổ.

### So với sổ

| Biển đọc được | Kết quả |
| --- | --- |
| Đúng xe đang trong gara | Tự đánh dấu Có xe |
| Không có trong gara, nhưng khác một xe trong gara đúng một ký tự | Dừng lại hỏi: Là xe 99A-402.71, hay Đúng là 99A-402.77 |
| Không có trong gara, gần giống một xe cũ có hồ sơ | Cũng hỏi như trên |
| Không giống xe nào | Xe mới vào |
| Mờ, bẩn, thiếu số | Báo không đọc được. Bấm Đọc lại hoặc Bỏ ảnh này, rồi chụp lại hoặc gõ tay |

Phải hỏi vì đọc nhầm một số sẽ sai hai chỗ: thêm một xe vào không có thật, và một xe đang ở bãi bị ghi là đã ra.

### AI đọc biển số

- Chọn ở Cài đặt, Trợ lý AI: Ollama chạy trên máy gara, hoặc Google Gemini cần internet. Dùng Gemini thì ảnh xe được gửi tới Google.
- Ảnh kiểm xe chỉ để đọc rồi bỏ, không lưu thành file. Không gửi kèm tên khách hay danh sách xe.
- AI tắt hoặc chưa nối thì không có nút Quét biển số, màn hình ghi rõ lý do. Vẫn kiểm được bằng nút Có xe và gõ biển.
- AI có thể đọc sai biển bẩn hoặc bị che. Nhầm từ hai ký tự trở lên thì phần mềm không nhận ra, nên phải nhìn lại nhóm Xe mới vào trước khi lưu.

## 3. Các phần dùng camera

| Việc | Mở ở đâu | Cách chụp lần đầu | Chụp xong |
| --- | --- | --- | --- |
| Quét biển số cả bãi | Kiểm xe trên điện thoại | Tự động, camera mở liên tục | Đọc và so với sổ ngay |
| Chụp một biển số | Nhận xe, ô gõ biển ở Kiểm xe | Tự động, một ảnh | Điền vào ô, người dùng so lại |
| Chụp hóa đơn mua vào | Mã QR ở Hóa đơn mua vào | Tự động khi đủ 4 góc | Xem lại, bấm Dùng ảnh này mới gửi. Kế toán kiểm tra rồi mới vào kho |
| Ảnh tình trạng xe | Báo giá, phát sinh, giao xe, bảo hành | Thủ công, nhiều ảnh | Bấm Xong thì vào phiếu. Không bắt buộc |

Quy tắc chung:

- Đổi Tự động và Thủ công ngay trong khung. Điện thoại nhớ cách chọn riêng cho từng loại ảnh.
- Đang Tự động vẫn bấm nút tròn được. Quá 10 giây chưa chụp được thì nhắc đổi sang Thủ công.
- Mã QR của việc nào chỉ làm được việc đó. Mã kiểm xe không xem được công nợ, quỹ hay hóa đơn.
- Điện thoại phải dùng Wi-Fi của gara.

### Camera có mở được trong trang không

| Điện thoại | Cách chụp |
| --- | --- |
| Đã cài chứng chỉ của gara và cho phép camera | Camera mở trong trang, tự chụp, quét liên tục |
| Chưa cài chứng chỉ | Bấm Quét biển số thì mở máy ảnh của điện thoại, chụp từng xe. Đọc và so với sổ vẫn như trên |
| Không cho phép camera | Báo một lần, rồi dùng máy ảnh của điện thoại |

Trình duyệt chỉ cho trang web mở camera khi trang chạy HTTPS, nên mỗi điện thoại phải cài chứng chỉ một lần. Màn kiểm xe có sẵn đường dẫn **cài một lần cho điện thoại**.

### Khi hỏng giữa chừng

| Chuyện gì | Kết quả |
| --- | --- |
| Mất Wi-Fi lúc lưu | Các dấu vẫn giữ trên điện thoại, có mạng lại bấm Lưu |
| Mất Wi-Fi lúc đọc biển | Ảnh đó báo lỗi, bấm Đọc lại |
| Đóng trang khi ảnh chưa đọc xong | Mất các ảnh chưa đọc, phải quét lại các xe đó. Xe đã đánh dấu vẫn còn |
| Hai người cùng kiểm | Mỗi máy giữ dấu riêng. Lần lưu sau là kết quả cuối, nên chỉ một người kiểm một lần |

## 4. Chưa làm

- Chưa thử trên iPhone, Android và bãi xe thật. Xem việc 48 trong `docs/VIEC_CHU_GARA.md`.
- Camera treo cố định ở cổng để tự ghi xe ra vào: chưa có, phần mềm chỉ dùng camera điện thoại.
