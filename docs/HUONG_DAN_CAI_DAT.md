# Hướng dẫn cài đặt và chạy thử GaraPro

Dành cho chủ gara và kế toán. Làm lần lượt từ trên xuống. Mục 8 là danh sách việc phải thử, mục 9 là bảng so số trong bảy ngày.

## 1. Chuẩn bị

- Một máy tính Windows 10 hoặc 11, bản 64 bit. Máy này là **máy chính**, giữ toàn bộ dữ liệu. Nên có ổ D.
- Tài khoản quản trị của Windows trên máy đó.
- Một USB để sao lưu, cắm thường xuyên ở máy chính.
- File sao lưu của bản HTML đang dùng. Mở bản HTML, bấm **Sao Lưu**, được file `GaraPro_CuongDat_Backup_….json`.
- Lương tháng của từng nhân viên. Bản HTML tính lương theo giờ nên không chuyển sang được.

## 2. Cài phần mềm

1. Lấy file `GaraPro-Setup.exe`: mở kho mã trên GitHub, mục **Actions**, bấm lần chạy mới nhất của nhánh `main`, kéo xuống **Artifacts**, tải **GaraPro-Setup** rồi giải nén.
2. Bấm đúp `GaraPro-Setup.exe` trên máy chính.
3. Windows có thể hiện khung xanh "Windows protected your PC", vì bộ cài chưa mua chữ ký số. Bấm **More info**, rồi **Run anyway**. Chỉ làm vậy với file bạn tự tải ở bước 1.
4. Windows hỏi có cho phần mềm thay đổi máy không, bấm **Yes**.
5. Chọn nơi giữ dữ liệu. Để sẵn `D:\GaraPro` là được. Không chọn USB.
6. Bấm **Cài đặt**, chờ xong rồi bấm **Xong**.

Trên màn hình có biểu tượng **GaraPro**. Phần mềm tự chạy mỗi khi bật máy, không cần ai đăng nhập Windows.

| Ở đâu | Có gì |
| --- | --- |
| `D:\GaraPro\DuLieu` | Dữ liệu và ảnh, đã khóa. Đừng sửa, đừng xóa |
| `D:\GaraPro\SaoLuu` | Bản sao lưu mỗi ngày |
| `C:\Program Files\GaraPro` | Phần mềm. Cập nhật thì thay thư mục này, không đụng tới dữ liệu |

## 3. Mở lần đầu

1. Bấm biểu tượng GaraPro trên máy chính.
2. Tạo tài khoản chủ gara, rồi tài khoản kế toán. Mỗi người tự đặt mật khẩu của mình.
3. Ghi mật khẩu chủ gara ra giấy và cất ở nhà. Quên thì lấy lại qua Gmail, xem mục 7.
4. Vào **Cài đặt**, **Sao lưu**: nơi lưu thứ hai gõ đường dẫn USB, ví dụ `E:\GaraPro`, rồi bấm **Lưu nơi sao lưu**. Bấm **Sao lưu ngay**, cả hai nơi phải hiện dòng xanh.

### Cài AI đọc hóa đơn và biển số, không bắt buộc

Không cài thì mọi việc vẫn nhập tay được, file XML vẫn đọc được. Cách để sẵn là Ollama: AI chạy ngay trên máy chính nên không mất tiền và không gửi ảnh ra ngoài. Máy cần Windows 10 bản 22H2 trở lên, 16 GB RAM và trống 10 GB ổ đĩa.

1. Vào `ollama.com`, tải bản Windows và cài.
2. Bấm nút Start, gõ `cmd`, mở **Command Prompt**, chạy lệnh `ollama pull qwen3-vl:4b-instruct`. Lệnh này tải khoảng 3,3 GB, chỉ làm một lần.
3. Mở phần mềm bằng tài khoản chủ gara, vào **Cài đặt**, **Trợ lý AI**, bấm **Thử kết nối**. Phải hiện **AI đã sẵn sàng**.

AI đọc hóa đơn mất từ một đến nhiều phút mỗi tờ, trong lúc đó vẫn làm việc khác được. AI có thể đọc sai mà không biết, nên luôn so lại với ảnh trước khi lưu.

**Không muốn cài Ollama, hoặc Ollama chạy chậm quá:** dùng Google Gemini. Cần internet và một khóa API.

1. Vào `aistudio.google.com/apikey`, đăng nhập Google, tạo khóa rồi chép lại.
2. Mở phần mềm bằng tài khoản chủ gara, vào **Cài đặt**, **Trợ lý AI**. Ô **Nơi chạy AI** chọn **Google Gemini, cần internet**, dán khóa vào ô **Khóa API Gemini**.
3. Bấm **Thử kết nối**, phải hiện **AI đã sẵn sàng**, rồi bấm **Lưu**.

Dùng Gemini thì ảnh, câu hỏi, tên khách, số nợ và lương được gửi tới Google. Khóa miễn phí có giới hạn số lần, Google được dùng dữ liệu đó và có thể có người đọc. Khóa đã bật trả tiền thì không. Muốn thôi thì chọn lại Ollama hoặc tắt AI, và xóa khóa ở trang trên.

Khi nhận xe, bấm **Chụp biển số** cạnh ô Biển số để AI điền giúp. Xe đã có hồ sơ thì tự hiện chủ xe. Luôn so lại với biển trên xe, nhất là biển bẩn. Muốn chụp thẳng bằng điện thoại thì mở phần mềm trên điện thoại theo mục 4.

## 4. Mở bằng điện thoại và máy khác

Máy khác phải dùng chung Wi-Fi với máy chính.

1. Trên máy chính: Windows **Settings**, **Network & internet**, bấm vào mạng đang dùng, chọn **Private network**. Để Public thì máy khác không vào được.
2. Trong phần mềm: **Hóa đơn mua vào**, **Hiện mã QR**. Quét bằng điện thoại, hoặc gõ địa chỉ hiện dưới mã. Trang này chỉ để chụp hóa đơn.
3. Muốn mở cả phần mềm trên điện thoại hoặc máy khác, ví dụ để chụp biển số lúc nhận xe: gõ phần đầu của địa chỉ dưới mã, bỏ đoạn từ `/chup`, ví dụ `http://192.168.1.10:8088`, rồi đăng nhập.

4. Kiểm xe hằng ngày bằng điện thoại: **Xe trong gara**, **Kiểm xe**, **Kiểm bằng điện thoại**, quét mã rồi bấm **Quét biển số**. Cách làm đầy đủ ở `docs/NGHIEP_VU_KIEM_XE_CAMERA.md`.

### Để điện thoại tự chụp, không bắt buộc

Không làm phần này thì điện thoại vẫn chụp được bằng máy ảnh của nó. Làm một lần cho mỗi điện thoại thì chụp ngay trong trang, máy tự chụp khi thấy đủ hóa đơn hoặc biển số.

1. Trên máy chính: **Hóa đơn mua vào**, **Hiện mã QR**, bấm **cài một lần cho điện thoại**.
2. Quét mã trong khung vừa hiện, bấm **Tải chứng chỉ của gara**, rồi làm theo các bước ghi trên điện thoại. iPhone phải mở bằng Safari.
3. Quét lại mã chụp hóa đơn, bấm **Cho phép** khi điện thoại hỏi dùng camera.

Chứng chỉ này do phần mềm trên máy chính tự làm, chỉ dùng được trong mạng của gara. Đổi sang máy chính khác thì phải cài lại.

Phần mềm chỉ mở cho mạng của gara, không mở ra internet. Wi-Fi cho khách nên là một mạng riêng, khác mạng của máy chính.

## 5. Chuyển dữ liệu từ bản HTML

Làm vào buổi tối, sau khi đã nhập xong mọi phiếu trong ngày ở bản HTML và **trả xong lương tháng đó**. Phần mềm mới không lấy số tạm ứng của bản cũ.

1. Đăng nhập tài khoản chủ gara. Vào **Cài đặt**, **Dữ liệu bản cũ**, bấm **Chọn file .json**.
2. Dòng nào lỗi thì chọn cách xử lý ngay cạnh dòng đó.
3. So bốn số: tổng quỹ, số món còn tồn, khách nợ, nợ nhà cung cấp. Phải bằng bản HTML.
4. Bấm **Chuyển dữ liệu**. Lệch dù một đồng thì phần mềm báo lỗi và không chuyển gì.
5. Vào **Nhân viên**, nhập lương tháng của từng người. Vào **Nhà cung cấp**, bổ sung số điện thoại.

Phiếu cũ nằm ở cuối màn **Dữ liệu bản cũ**, chỉ để tra cứu.

## 6. Sao lưu, khôi phục, đổi máy

- Phần mềm tự sao lưu lúc 18:00 mỗi ngày ra hai nơi. Máy tắt lúc đó thì lần bật sau làm bù.
- Có thông báo đỏ **Sao lưu tự động bị lỗi** thì cắm lại USB. Vài phút sau phần mềm tự làm bù.
- Mỗi tháng một lần, bấm **Tải bản sao lưu** rồi cất file ở một nơi khác gara.
- **Khôi phục không cần mật khẩu, nên ai có file sao lưu là đọc được mọi số liệu của gara.** Cất USB ở chỗ khóa được, đừng gửi file qua Zalo hay email.

**Khôi phục:** bấm **Khôi phục** ở cuối menu, chọn bản, gõ `KHOI PHUC`. Phần mềm tự lưu bản hiện tại trước. Mọi phiếu nhập sau lúc sao lưu sẽ mất.

**Đổi sang máy mới:** cài phần mềm lên máy mới, mở ra, đừng tạo tài khoản. Bấm **Khôi phục dữ liệu** ở cuối khung, chọn file trên USB, gõ `KHOI PHUC`. Cắm nguyên USB thì có đủ ảnh. Xong thì gỡ phần mềm ở máy cũ, để không ai nhập nhầm vào hai nơi.

**File sao lưu tạo từ bản 1.3.0 trở về trước:** khôi phục được ngay trên chính máy đã tạo ra file. Mang sang máy khác thì không mở được. Khi đó mở máy đã tạo file, cập nhật phần mềm, bấm **Sao lưu ngay**, rồi dùng file mới.

**Xóa hết dữ liệu để bắt đầu lại từ đầu.** Cập nhật và gỡ phần mềm đều không xóa dữ liệu, nên phải làm bằng tay trên máy chính. Xóa rồi thì không lấy lại được, và các file sao lưu của bản 1.3.0 trở về trước cũng hết mở được.

1. Cập nhật lên bản mới nhất. Còn muốn giữ đường lui thì bấm **Tải bản sao lưu** và cất file ra USB.
2. Bấm nút Start, gõ `cmd`, chọn **Run as administrator**, chạy `schtasks /Change /TN GaraPro /DISABLE` rồi `schtasks /End /TN GaraPro`.
3. Mở `D:\GaraPro`, xóa mọi thứ **bên trong** thư mục `DuLieu`, giữ lại chính thư mục đó. Muốn bỏ cả bản sao lưu cũ thì xóa những gì bên trong `SaoLuu`.
4. Chạy `schtasks /Change /TN GaraPro /ENABLE` rồi `schtasks /Run /TN GaraPro`. Mở GaraPro, phải thấy màn **Bắt đầu dùng GaraPro**. Điện thoại nào đã cài chứng chỉ thì phải cài lại.

## 7. Cập nhật và khi có trục trặc

**Cập nhật:** tải `GaraPro-Setup.exe` mới rồi cài đè. Dữ liệu giữ nguyên. Nên bấm **Sao lưu ngay** trước khi cài.

| Hiện tượng | Làm gì |
| --- | --- |
| Bấm biểu tượng mà trang không mở | Chờ một phút, Windows tự bật lại. Vẫn không được thì khởi động lại máy |
| Vẫn không mở được | Gửi cho người cài hai file: `C:\ProgramData\GaraPro\loi-khoi-dong.txt` và `D:\GaraPro\DuLieu\nhat-ky-may-chu.txt` |
| Máy chính mở được, điện thoại không | Xem lại mục 4. Điện thoại đang dùng 4G thì cũng không vào được |
| Điện thoại đã cài chứng chỉ mà không tự chụp, chỉ mở máy ảnh | Xem địa chỉ trang có bắt đầu bằng https không. Không có thì cài lại chứng chỉ theo mục 4. iPhone hay quên bước **Cài đặt tin cậy chứng nhận** |
| Báo Ollama chưa chạy, hoặc chưa tải mô hình AI | Mở **Ollama** trong menu Start. Vẫn báo thì chạy lại lệnh ở mục 3, phần Cài AI |
| Báo khóa API Gemini không đúng, hết lượt hoặc hết tiền | Chủ gara vào **Cài đặt**, **Trợ lý AI**, xem lại khóa, hoặc chọn lại Ollama. Trong lúc đó vẫn nhập tay được |
| Quên mật khẩu | Bấm **Quên mật khẩu**, mã gửi về Gmail. Phải khai Gmail gửi mã trước, xem `VIEC_CHU_GARA.md` việc 2 |
| Mất điện lúc đang nhập | Bật máy, mở lại. Phiếu nào đã báo **Đã lưu** thì còn, phiếu đang gõ dở thì nhập lại |

## 8. Danh sách việc chủ gara phải thử

Làm trước khi bỏ bản HTML. Đánh dấu vào cột cuối.

| Việc | Đạt khi | Đã thử |
| --- | --- | --- |
| Cài trên máy chính | Có biểu tượng, bấm vào thấy màn đăng nhập | ☐ |
| Tắt máy, bật lại, không mở gì khác, bấm biểu tượng | Phần mềm chạy trong vòng một phút | ☐ |
| Mở bằng iPhone và bằng Android | Đăng nhập được, chụp được một ảnh và ảnh hiện trên máy chính | ☐ |
| In một phiếu ra giấy A5 | Chữ không bị cắt, đủ chỗ ký | ☐ |
| Nhập một phiếu chi thử, thấy Đã lưu thì rút dây nguồn máy tính bàn. Bật lại | Phiếu còn nguyên. Vào **Báo cáo**, **Kiểm tra sổ sách**, mọi dòng đều khớp. Hủy phiếu thử | ☐ |
| Để máy chạy qua 18:00 | Hai nơi lưu đều có bản của hôm nay | ☐ |
| Rút USB, để qua 18:00 hôm sau | Có thông báo đỏ. Cắm lại thì vài phút sau có dòng xanh | ☐ |
| Khôi phục bản trên USB vào một máy tính khác | Quỹ, tồn kho, công nợ trên máy đó bằng máy chính. Thử xong thì gỡ | ☐ |
| Chuyển dữ liệu từ bản HTML | Bốn số ở mục 5 bằng bản HTML | ☐ |
| Chạy song song bảy ngày | Bảng ở mục 9 không lệch, hoặc biết rõ vì sao lệch | ☐ |

Việc cần cài Ollama, khai Gmail và thử hóa đơn thật nằm trong `VIEC_CHU_GARA.md`.

## 9. Bảng so số trong bảy ngày chạy song song

Ban ngày nhập mọi việc ở **cả hai bên**. Mỗi tối:

1. Ở bản HTML bấm **Sao Lưu**.
2. Ở phần mềm mới vào **Cài đặt**, **Dữ liệu bản cũ**, khung **So với bản HTML khi chạy song song**, chọn file vừa có.
3. Bốn ô xanh là khớp. Ô đỏ thì bảng bên dưới chỉ ra quỹ nào, món nào, khách nào lệch và lệch bao nhiêu.
4. Ghi vào bảng này.

| Ngày | Tổng quỹ, HTML | Tổng quỹ, mới | Tồn kho | Khách nợ | Nợ nhà cung cấp | Lệch vì sao, đã sửa thế nào |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | | | ☐ khớp | ☐ khớp | ☐ khớp | |
| 2 | | | ☐ khớp | ☐ khớp | ☐ khớp | |
| 3 | | | ☐ khớp | ☐ khớp | ☐ khớp | |
| 4 | | | ☐ khớp | ☐ khớp | ☐ khớp | |
| 5 | | | ☐ khớp | ☐ khớp | ☐ khớp | |
| 6 | | | ☐ khớp | ☐ khớp | ☐ khớp | |
| 7 | | | ☐ khớp | ☐ khớp | ☐ khớp | |

Những chỗ hai bên lệch mà phần mềm mới không sai:

| Việc | Bản HTML | Phần mềm mới |
| --- | --- | --- |
| Xóa đơn bán, phiếu mua | Chỉ xóa phiếu, không trả lại kho và tiền | Hủy thì kho, quỹ, công nợ trở lại như trước |
| Khách trả nợ một phần | Chỉ có nút trả hết cả đơn | Thu được từng phần, đơn còn nợ phần còn lại |
| Bán lấy một phần tiền, nợ một phần | Cả đơn là đã trả, hoặc cả đơn là nợ | Ghi đúng cả hai phần |
| Phiếu nhập trước 7 giờ sáng | Ghi vào ngày hôm trước, vì tính theo giờ quốc tế | Ghi đúng ngày Việt Nam |
| Tên khách, nhà cung cấp gõ khác nhau ở hai bên | | Màn so sánh coi là hai người. Gõ giống nhau |

Đủ bảy ngày không lệch thì ngừng dùng bản HTML. Giữ lại file HTML và file sao lưu cuối cùng của nó.
