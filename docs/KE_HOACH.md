# Kế hoạch xây web quản lý Gara Cường Đạt

28 thg 12, 2026

## Mục tiêu và phạm vi

Xây một web quản lý gara ô tô chạy trên máy của gara, thay cho file HTML đang dùng. Công việc chia thành 10 giai đoạn, mỗi giai đoạn giao cho AI agent làm rồi nghiệm thu trước khi sang giai đoạn sau. Bản vẽ đã được chủ gara duyệt ngày 28/12/2026: [Figma, 13 trang](https://www.figma.com/design/UhS8cFRofnZJFdU2VquZcF).

### Chủ gara đã chốt

- Chỉ hai người dùng phần mềm: chủ gara và kế toán. Thợ không có tài khoản.
- Lương tháng cố định theo 26 công. Nghỉ thì trừ, làm quá 26 công thì được cộng thêm.
- Kế toán chốt sổ từng ngày bằng mật khẩu. Sổ đã chốt được mã hóa và chỉ kế toán mở ra sửa được.
- Quên mật khẩu thì phần mềm gửi mã về Gmail của tài khoản đã đăng ký.
- Tổng quan xem được theo ngày, tháng, năm và có bộ lọc.
- Gara có mạng quanh năm, nên AI đọc ảnh và gửi Gmail dùng được bình thường.
- AI chỉ điền sẵn hoặc đề xuất. Người dùng bấm lưu thì mới ghi vào sổ.

### Không làm

Các mục dưới đây đã bị bỏ. AI agent không được tự thêm lại.

- Thuế VAT và xuất hóa đơn VAT.
- Đối chiếu sao kê ngân hàng.
- Chủ gara duyệt khoản chi từ 5 triệu, giới hạn giảm giá 10%, gợi ý cọc 30%.
- Tài khoản cho thợ, lương theo giờ, tăng ca, khoán theo việc, thưởng phạt, chốt lương tháng.
- Gửi tin Zalo tự động. Phần mềm chỉ soạn lời nhắn và mở Zalo để người dùng tự gửi.

## Cách giao việc cho AI agent

Có hai cách giao, prompt cho cả hai nằm ở mục Prompt cho agent:

- **Làm một mạch:** gửi một prompt, agent tự làm hết 10 giai đoạn, tự quyết chỗ còn thiếu và ghi lại để bạn xem sau.
- **Từng giai đoạn:** agent làm xong một giai đoạn thì gửi pull request, bạn thử theo mục Xong khi, đạt rồi mới giao tiếp.

### Tài liệu agent phải đọc

| Tài liệu | Dùng để làm gì | Chỗ để trong kho mã |
| --- | --- | --- |
| Kế hoạch này | Phạm vi, quy tắc, thứ tự làm | `docs/KE_HOACH.md` |
| Chữ của 13 trang bản vẽ | Từng ô nhập, quy tắc kiểm tra, câu báo lỗi, nút ở từng trạng thái | `docs/man-hinh/trang-01.md` đến `trang-13.md` |
| Mã nguồn bản vẽ, React và Ant Design | Bố cục, màu, cách dùng thành phần. Được chép lại để làm giao diện thật | `docs/ban-ve/` |
| Figma | Nhìn hình khi cần | Đường dẫn ở đầu kế hoạch |
| File HTML cũ | Hiểu cách gara đang làm, và chuyển dữ liệu cũ | `docs/ban-cu/garapro.html` |

Các tài liệu này nằm sẵn trong file `GaraPro-tai-lieu.zip`, kèm file `CLAUDE.md` bên dưới. Giải nén vào thư mục gốc của kho mã là đúng chỗ. Khi hai tài liệu nói khác nhau thì theo thứ tự: kế hoạch này, chữ bản vẽ, Figma, file HTML cũ.

### Mục tiêu chung, file CLAUDE.md

Claude Code tự đọc file này mỗi khi mở kho mã, nên không phải nhắc lại trong từng prompt.

```text
# GaraPro, web quản lý Gara Cường Đạt

Mục tiêu: phần mềm chạy trên máy Windows của gara, thay file HTML cũ, để chủ gara
và kế toán quản lý xe, báo giá, bán hàng, kho, thu chi, công nợ, lương và chốt sổ.
Đúng tiền, đúng kho, đúng nợ quan trọng hơn làm nhanh.

- Đọc docs/KE_HOACH.md trước. Mỗi giai đoạn một nhánh mới từ nhánh chính, một pull request.
- Đọc hết các trang ghi ở mục Đọc của giai đoạn trước khi viết mã.
- Lấy đúng câu báo lỗi trong docs/man-hinh, không tự đặt câu mới.
- Viết kiểm thử cho quy tắc tiền, kho, công nợ trước khi làm giao diện.
- Không thêm mục nào trong phần Không làm của kế hoạch.
- Không đưa mật khẩu, khóa API, dữ liệu thật của khách vào kho mã.
- Tài liệu nói khác nhau hoặc còn thiếu: theo thứ tự ưu tiên trong kế hoạch, chọn cách
  đơn giản nhất đúng với quy tắc tiền, kho, nợ, và ghi vào docs/QUYET_DINH.md.
  Chỉ dừng lại hỏi khi prompt được giao cho phép dừng.
- Pull request ghi: đã làm gì, đạt mục nào trong Xong khi, còn gì chưa làm, ảnh các màn mới.

Lệnh: npm run check (kiểu, lint, kiểm thử), npm run e2e (Playwright).
```

### Quy tắc chung cho mọi giai đoạn

1. Kho mã đang công khai. Không đưa dữ liệu thật của khách, mật khẩu hay khóa API lên đó.
2. Mọi chữ trên màn hình là tiếng Việt, câu ngắn, theo bản vẽ.
3. Quy tắc kiểm tra viết một lần bằng Zod, dùng chung cho giao diện và máy chủ. Máy chủ luôn kiểm tra lại.
4. Tiền là số nguyên, đơn vị đồng. Số lượng lưu thành số nguyên nhân 1.000 để giữ được 0,5 lít.
5. Giờ theo Asia/Ho\_Chi\_Minh. Ngày nghiệp vụ lưu riêng với giờ bấm lưu.
6. Mỗi lần lưu là một giao dịch cơ sở dữ liệu. Lỗi một phần thì trả lại toàn bộ.
7. Không sửa cơ sở dữ liệu bằng tay. Mọi thay đổi cấu trúc đi qua file migration.

## Công nghệ và cách cài đặt

Phần mềm cài trên một máy Windows ở gara. Máy khác và điện thoại mở bằng trình duyệt qua Wi-Fi, không cần cài gì.

*Diagram: Mọi dữ liệu nằm trên máy chính của gara (Các phần của hệ thống và đường đi của dữ liệu)*

Máy chính, Windows\
Phần mềm GaraPro · Node.js và Fastify, tự chạy khi bật máy · Kiểm tra quy tắc, ghi sổ, tính lãi lỗ · Gửi giao diện React cho trình duyệt\
Sổ sách · File SQLite, · đã mã hóa\
Ảnh và file · Hóa đơn, xe, · chữ ký\
Sao lưu 18:00, ổ D và USB\
Máy tính khác · Trình duyệt web · Điện thoại · Chụp hóa đơn, xem\
Gmail · Gửi mã 6 số · Ollama trên máy chính, hoặc Google Gemini nếu chủ gara chọn · Đọc ảnh, trả lời\
Qua Wi-Fi của gara\
Qua internet

Mất internet thì vẫn bán hàng, thu tiền, chốt sổ bình thường. AI cũng chạy được, vì mô hình nằm trên máy chính. Chỉ có gửi mã qua Gmail phải chờ có mạng lại. Chủ gara chọn Gemini thì AI cũng phải chờ có mạng.

### Bộ công nghệ

Phiên bản dưới đây là bản mới nhất trên npm và nodejs.org ngày 28/12/2026.

| Phần | Dùng | Ghi chú cho agent |
| --- | --- | --- |
| Nền chạy | Node.js 26 LTS, TypeScript 7.1 | Đóng gói kèm `node.exe`, gara không phải cài Node |
| Giao diện | React 19, Ant Design 6.7, @ant-design/x 2.10, Vite 8, React Router 8, TanStack Query 5 | Chép thành phần từ `docs/ban-ve/src`. Biểu đồ vẽ bằng SVG như `tongquan.jsx` |
| Máy chủ | Fastify 5, Zod 4 | Một tiến trình, phục vụ cả API và giao diện |
| Dữ liệu | SQLite mã hóa, Drizzle 0.45 | Cài bằng `npm i better-sqlite3@npm:better-sqlite3-multiple-ciphers@13.2.0` để Drizzle dùng được. Mở bằng `cipher='sqlcipher'`. Đã chạy thử trên Linux: ghi, đọc được, không có khóa thì không mở được. Gói có sẵn bản cho Windows x64, chưa chạy thử trên Windows |
| Mật khẩu | `scrypt` có sẵn trong Node | Không lưu mật khẩu gốc |
| Gửi thư | Nodemailer 11 | Gmail cần mật khẩu ứng dụng, tài khoản gửi phải bật xác minh 2 bước ([Nodemailer](https://nodemailer.com/guides/using-gmail)) |
| Excel | ExcelJS 4.4 | Xuất và nhập file |
| In, PDF | Trang in HTML và Microsoft Edge có sẵn trong Windows | A4, A5, giấy cuộn 80 mm |
| AI | Ollama trên máy chính, mô hình `qwen3-vl:4b-instruct` | Gọi từ máy chủ qua `127.0.0.1`, không gửi gì ra ngoài. Cài Ollama và tải mô hình 3,3 GB một lần. File PDF được vẽ thành ảnh bằng pdfjs-dist trước khi đọc. Có lựa chọn Google Gemini, mặc định không dùng, chủ gara tự nhập khóa |
| Kiểm thử | Vitest 5, Playwright 1.66 | GitHub Actions chạy trên cả Linux và Windows |

### Cấu trúc kho mã

```text
apps/web        giao diện React
apps/server     API, ghi sổ, gửi thư, AI, sao lưu
packages/core   công thức tiền, kho, lương và quy tắc Zod, không phụ thuộc cơ sở dữ liệu
docs/           kế hoạch, chữ màn hình, bản vẽ, bản HTML cũ
installer/      bộ cài Windows
tests/          kịch bản chạy hết một xe
```

### Cài trên máy gara

- Một file cài đặt `GaraPro-Setup.exe`. Cài xong có biểu tượng trên màn hình, phần mềm tự chạy khi bật máy.
- Chỉ mở cổng cho mạng riêng của gara, không mở ra internet.
- Điện thoại quét mã QR để mở trang chụp. Dùng ô chọn file có `capture`, vì mở camera ngay trong trang web bắt buộc phải có HTTPS ([web.dev](https://web.dev/articles/media-capturing-images)). Phải thử trên cả iPhone và Android. Từ giai đoạn 10 máy chủ có thêm cổng HTTPS nên điện thoại đã cài chứng chỉ của gara thì mở camera ngay trong trang, xem `docs/GIAI_DOAN_10.md`.
- Dữ liệu ở `D:\GaraPro\DuLieu`, không có ổ D thì hỏi chỗ lưu. Cập nhật phần mềm không đụng vào thư mục này.

## Dữ liệu và công thức

Ba sổ gốc quyết định mọi con số: sổ quỹ, thẻ kho và sổ công nợ. Ba sổ này chỉ thêm dòng, không sửa, không xóa. Số dư, tồn kho và nợ luôn tính bằng cách cộng các dòng.

### Các bảng dữ liệu

| Nhóm | Bảng | Điều cần nhớ |
| --- | --- | --- |
| Người dùng | `nguoi_dung`, `phien`, `ma_xac_nhan`, `khoa_chot_so` | Vai trò chỉ có `chu_gara` và `ke_toan`. Mã gửi Gmail lưu dạng băm |
| Khách, xe | `khach`, `xe`, `chu_xe`, `tiep_nhan`, `ho_so_bao_hiem` | Lịch sử sửa chữa đi theo xe. `chu_xe` giữ các đời chủ |
| Danh mục | `nha_cung_cap`, `mat_hang`, `don_vi_quy_doi`, `ten_hang_ncc`, `cong_tho`, `goi_mau`, `quy`, `nhom_thu_chi` | Đã dùng thì chỉ được Ngừng dùng, không xóa |
| Bán hàng | `bao_gia`, `bao_gia_ban`, `bao_gia_dong`, `giu_hang`, `don_ban`, `don_ban_dong`, `tra_hang`, `giao_xe`, `bao_hanh` | Báo giá đã gửi mà sửa thì thành bản mới. Dòng đơn bán lưu luôn giá vốn lúc lưu |
| Mua, kho | `phieu_mua`, `phieu_mua_dong`, `nhan_hang`, `hoa_don_mua`, `xuat_kho`, `chuyen_kho`, `kiem_ke` | Ký hiệu và số hóa đơn không trùng trong cùng nhà cung cấp |
| Tiền | `phieu_thu_chi`, `phieu_thu_chi_dong`, `dinh_ky`, `chuyen_quy` | Mỗi phiếu có ô nguồn gốc: đơn bán, phiếu mua, ứng lương, trả lương hoặc nhập tay |
| Sổ gốc | `so_quy`, `the_kho`, `cong_no` | Mỗi dòng có ngày nghiệp vụ, giờ ghi, người ghi, chứng từ gốc |
| Nhân viên | `nhan_vien`, `phan_cong`, `cham_cong`, `khoan_luong`, `ung_luong`, `tra_luong` | Lương tháng lưu theo tháng, sửa tháng này không đổi tháng cũ |
| Kiểm soát | `so_ngay`, `yeu_cau_duyet`, `nhat_ky`, `so_chung_tu`, `ban_nhap`, `tep_dinh_kem`, `cai_dat` | Nhật ký không ai sửa hoặc xóa được |

### Công thức

| Số cần tính | Cách tính |
| --- | --- |
| Thành tiền một dòng | Số lượng × đơn giá × (100% − giảm), làm tròn đến đồng |
| Tổng báo giá, đơn bán | Cộng các dòng − chiết khấu. Không có thuế |
| Giá vốn một mặt hàng | Giá nhập mới nhất, như file HTML cũ. Lúc bán hoặc xuất thì chép vào dòng và giữ nguyên từ đó |
| Giá bán gợi ý | Giá vốn × 1,3, sửa được trong Cài đặt |
| Lãi của một xe | Tiền đơn bán − giá vốn phụ tùng đã lắp − giá vốn vật tư đã xuất − chi riêng cho xe. Chưa trừ lương thợ |
| Lương theo công | Lương tháng ÷ 26 × số công. Cả ngày 1 công, nửa ngày 0,5 công. Chủ nhật cả ngày 1,5 công, nửa ngày 0,75 công |
| Còn nhận | Lương theo công + các khoản cộng − các khoản trừ − đã ứng. Ứng quá thì phần thừa sang tháng sau |
| Doanh thu | Tổng đơn bán đã lưu trong kỳ − hàng khách trả, kể cả khách còn nợ |
| Lãi ròng | Doanh thu − giá vốn − chi phí vận hành − lương và phụ cấp + thu nhập khác − hao hụt, bảo hành, nợ đã giảm |
| Tiền mặt phải có | Tiền đầu ngày + thu tiền mặt − chi tiền mặt, kể cả chuyển quỹ |

Trả nhà cung cấp, ứng lương và trả lương không trừ vào lãi, vì giá vốn và lương đã tính rồi. File HTML cũ sai đúng chỗ này, nó trừ tiền mua hàng trả ngay hai lần.

Báo cáo lãi lỗ trong bản vẽ chưa có dòng Thu nhập khác và dòng Hao hụt, bảo hành, giảm nợ. Agent thêm hai dòng này, chỉ hiện khi khác 0.

### Số mẫu để kiểm tra

Các con số này lấy từ bản vẽ đã duyệt. Agent viết thành kiểm thử tự động, sai một đồng là chưa đạt.

| Tình huống | Dữ liệu vào | Kết quả phải ra |
| --- | --- | --- |
| Xe 89C-112.99 | Đơn 4.850.000, giá vốn phụ tùng 1.870.000, vật tư sơn 470.000 | Lãi của xe 2.510.000 |
| Báo giá BG-001 | 870.000 + 750.000, chiết khấu 5% | 1.539.000 |
| Hóa đơn 0002841 | 5 × 302.400; 8 × 162.000; 3 × 102.600 | 3.115.800 |
| Lương Cường | Lương 9.360.000, 26 công, cộng 1.580.000, ứng 1.000.000 | 9.940.000 |
| Lương Nam | Lương 8.840.000, 26,5 công, cộng 1.095.000, không ứng | 10.105.000 |
| Lương Hoa | Lương 7.800.000, 27 công, cộng 1.010.000, không ứng | 9.110.000 |
| Bảo Việt trả 4.000.000 | Nợ BH-02 1.800.000, BH-142 4.350.000 | BH-02 hết nợ, BH-142 còn 2.150.000 |
| Két ngày 31/12 | Đầu ngày 25.811.000, thu 2.039.000, chi 200.000 | 27.650.000 |
| Mua sơn trả ngay | 2.600.000, chưa bán món nào | Quỹ giảm 2.600.000, lãi không đổi |

## Quy tắc nghiệp vụ và quyền

Phiếu đã ghi sổ thì không xóa và không sửa số tiền. Ghi sai thì hủy phiếu có lý do, rồi lập phiếu mới.

### Phiếu thu, phiếu chi

- Tiền vào gara thì có phiếu thu. Tiền ra khỏi gara thì có phiếu chi. Ghi nợ thì không có phiếu.
- Mỗi quỹ một phiếu. Khách trả một nửa tiền mặt, một nửa chuyển khoản thì ra hai phiếu thu.
- Phiếu tự tạo từ đơn bán, phiếu mua, lương chỉ hủy được ở chứng từ gốc.
- Chuyển tiền giữa hai quỹ không tạo phiếu thu chi, không tính vào doanh thu hay chi phí.
- Quỹ không đủ tiền thì chặn, không cho âm.

### Kho

- Không cho tồn kho xuống dưới 0. Không sửa thẳng số tồn, muốn chỉnh phải kiểm kê.
- Lưu phiếu mua chưa tăng kho. Bấm Nhận hàng mới tăng, chỉ cộng phần hàng tốt.
- Hóa đơn mua có ghi thuế thì nhập đơn giá đã gồm thuế. Tổng các dòng lệch với tổng hóa đơn quá 10 đ thì không cho lưu.
- Khách duyệt báo giá thì giữ hàng cho xe đó. Lưu đơn bán mới trừ kho.
- Mua theo can, thùng nhưng dùng theo lít, tờ thì đổi theo bảng quy đổi.

### Hủy và trả hàng

- Hủy phiếu thì ghi dòng ngược vào ba sổ gốc, cùng ngày nghiệp vụ với phiếu cũ. Quỹ, kho và công nợ trở lại như trước.
- Có phiếu liên quan nằm trong ngày đã chốt thì không hủy được. Dùng Trả hàng, hoặc nhờ kế toán mở khóa ngày đó.
- Số chứng từ chỉ cấp khi ghi sổ chính thức, tăng liên tục, không dùng lại số đã hủy. Bản nháp chưa có số.

### Chốt sổ từng ngày

1. Kế toán đếm két. Lệch thì phải ghi lý do, phần lệch vào thu khác hoặc chi khác.
2. Phần mềm kiểm tra: không còn phiếu nháp trong ngày, đơn bán khớp phiếu thu và công nợ, tồn kho khớp thẻ kho.
3. Kế toán nhập mật khẩu chốt sổ. Ngày đó chuyển sang Đã chốt.
4. Muốn sửa thì kế toán nhập mật khẩu và lý do, sửa xong chốt lại. Mọi thay đổi vào nhật ký, chủ gara xem được.

Ngày đã chốt không nhận thêm, không hủy đơn bán, phiếu mua, nhập xuất kho, thu chi và công nợ của ngày đó. Máy chủ phải chặn, không chỉ ẩn nút.

### Cách mã hóa

| Việc | Cách làm |
| --- | --- |
| Mở file dữ liệu bằng chương trình khác không đọc được | Mã hóa cả file SQLite. Khóa nằm ở file riêng, được Windows bảo vệ bằng DPAPI |
| Phát hiện ai sửa trộm ngày đã chốt | Khi chốt, lưu bản chụp các dòng của ngày đó, mã hóa AES-256-GCM và ký Ed25519. Khi mở ngày đó hoặc kiểm tra sổ sách thì so lại |
| Chỉ kế toán chốt và mở khóa được | Khóa ký được mã hóa bằng mật khẩu chốt sổ. Không có mật khẩu thì không ký được |
| Sửa một ngày cũ mà ngày sau vẫn chốt | Bản chụp chỉ chứa phát sinh trong ngày và tiền đếm được, không chứa tiền đầu ngày |
| Quên mật khẩu chốt sổ | Nhập đúng mã Gmail thì tạo khóa ký mới. Khóa công khai cũ vẫn giữ để kiểm tra các ngày đã chốt trước đó |
| File sao lưu | File `.json` chứa dữ liệu đã mã hóa. Khôi phục không hỏi mật khẩu, xem quyết định 223 |

Cách này chống xem trộm và sửa trộm file. Người có quyền quản trị Windows trên máy chính vẫn có thể can thiệp, nên máy chính cần mật khẩu Windows riêng.

### Ai được làm gì

| Việc | Chủ gara | Kế toán |
| --- | --- | --- |
| Tiếp nhận xe, báo giá, bán hàng, mua hàng | Được làm | Được làm |
| Thu tiền, chi tiền, chấm công, trả lương | Được làm | Được làm |
| Xem giá vốn, lãi lỗ | Được làm | Chỉ xem |
| Hủy phiếu đã ghi sổ | Được làm | Chờ duyệt |
| Hoàn tiền cho khách | Được làm | Chờ duyệt |
| Bán dưới giá vốn | Được làm | Chờ duyệt |
| Duyệt kiểm kê | Được làm | Chờ duyệt |
| Chốt sổ, mở khóa sổ | Chỉ xem | Được làm |
| Tạo tài khoản, khôi phục dữ liệu | Được làm | Không |

Chờ duyệt có hai cách. Chủ gara nhập mật khẩu ngay trong popup, hoặc bấm Duyệt sau trong danh sách chờ ở màn Tổng quan, trên máy hoặc điện thoại. Ngoài bốn việc này, không việc nào phải chờ chủ gara.

Khách đang nợ quá hạn mà ghi nợ thêm thì chỉ cảnh báo, kế toán vẫn lưu được.

### Lương

- Trả lương cho ai rồi thì khóa ngày công và phụ cấp tháng đó của người ấy. Bấm Hủy trả thì mở lại.
- Mỗi người một phiếu chi. Trả được từng người, không cần trả cả bảng một lúc.
- Phân công việc chỉ để biết ai làm xe nào, không tính vào lương.

## Các giai đoạn

Giai đoạn 2 là phần quan trọng nhất, vì mọi màn sau đều ghi tiền, kho và nợ qua đó. Giai đoạn 6 không phụ thuộc bán hàng nên giao cho agent thứ hai làm cùng lúc được.

*Diagram: Xong lõi ghi sổ thì phần nhân viên làm song song được (Thứ tự 10 giai đoạn, từ 0 đến 9)*

0\. Khung dự án · Giao diện khung, dữ liệu\
1\. Đăng nhập, cài đặt · Quyền, nhật ký, mã Gmail\
2\. Lõi ghi sổ · Danh mục, số đầu kỳ\
3\. Mua hàng và kho · Nhận, xuất, kiểm kê\
4\. Báo giá đến thu tiền · Nhận xe, bán, giao xe\
5\. Thu chi, công nợ · Quỹ, nợ khách, nợ hàng\
6\. Nhân viên, lương · Làm song song với 3, 4, 5\
7\. Tổng quan, chốt sổ · Báo cáo, kiểm tra sổ sách\
8\. Chụp hóa đơn, AI · Điện thoại, trợ lý\
9\. Cài lên máy gara · Chuyển dữ liệu, chạy thử

Mọi giai đoạn đều đọc trang 12 (giải thích nghiệp vụ) và trang 9 (popup, thông báo). Giai đoạn nào có form thì phải đủ bản nhập đúng, bản báo lỗi và bảng quy tắc như bản vẽ.

### Giai đoạn 0. Khung dự án

**Đọc:** `docs/ban-ve/src/lib.jsx`, trang 2.

**Làm:**

1. Giải nén `GaraPro-tai-lieu.zip` để có thư mục `docs/` và file `CLAUDE.md`, rồi tạo cấu trúc kho mã.
2. Dựng khung trang: menu trái, ô tìm kiếm, tên người dùng, giao diện Ant Design tiếng Việt, phông Inter.
3. Mở SQLite mã hóa, chạy migration, viết hàm tiền, số lượng, ngày giờ.
4. Tạo lệnh `npm run check` và `npm run e2e`, cài GitHub Actions chạy cả hai trên Linux và Windows.

**Xong khi:** mở trình duyệt thấy đủ menu như bản vẽ, file dữ liệu không mở được nếu thiếu khóa, kiểm thử chạy xanh trên cả Windows.

### Giai đoạn 1. Đăng nhập, quyền và cài đặt

**Đọc:** trang 10 màn 7 đến 9, form 1, 2, 8. Trang 8 form 13. Trang 13 form 13.

**Làm:**

1. Lần mở đầu tiên: tạo tài khoản chủ gara, rồi tài khoản kế toán, mỗi tài khoản có Gmail.
2. Đăng nhập, sai 5 lần khóa 5 phút, đổi mật khẩu, đăng xuất các máy khác.
3. Quên mật khẩu: gửi mã 6 số về Gmail, dùng một lần, hết hạn sau 10 phút.
4. Quyền kiểm tra ở máy chủ, yêu cầu chờ duyệt, nhật ký, số chứng từ, thông tin gara.

**Xong khi:** kế toán gọi thẳng API của chủ gara thì bị từ chối, mã Gmail dùng lần hai thì báo sai, mọi thay đổi có trong nhật ký.

### Giai đoạn 2. Lõi ghi sổ, danh mục và số đầu kỳ

**Đọc:** trang 8 form 2, 3, 10, 12. Trang 10 màn 1, 2, 4, 5 và form 3, 4, 6, 7. Trang 4 form 4, 9. Trang 5 màn 4 và form 11, 12.

**Làm:**

1. Một hàm ghi sổ duy nhất nhận chứng từ và ghi quỹ, kho, công nợ trong một giao dịch. Một hàm hủy ghi dòng ngược.
2. Kiểm tra ngày đã chốt ngay trong hai hàm này, để không màn nào lách được.
3. Danh mục khách, xe, nhà cung cấp, mặt hàng, công thợ, gói mẫu, quỹ, nhóm thu chi.
4. Nhập tồn kho, số dư quỹ và nợ cũ ban đầu. Các số này không tính vào doanh thu hay chi phí.
5. Chuyển tiền giữa hai quỹ.

**Xong khi:** kiểm thử đủ mọi dòng của bảng “Một việc làm thay đổi những màn nào” ở trang 10, cả lúc ghi và lúc hủy. Cho lỗi giữa chừng thì ba sổ không đổi.

### Giai đoạn 3. Mua hàng và kho

**Đọc:** trang 4. Trang 7 màn 7. Trang 8 form 7, 9, 11.

**Làm:** phiếu mua, nhận hàng thiếu hoặc lỗi, trả tiền nhà cung cấp, trả hàng, hủy phiếu, nhập nhanh bằng bàn phím, xuất cho xưởng, trả vật tư thừa, chuyển kho, sửa giá bán, kiểm kê, thẻ kho, mẫu in.

**Xong khi:** mua 2 cản, 2 đèn ghi nợ 3.740.000 đ thì kho tăng, nợ tăng, quỹ không đổi. Nhận thiếu thì phần còn lại vẫn Chờ giao. Nhập trùng số hóa đơn thì bị chặn.

### Giai đoạn 4. Nhận xe, báo giá, bán hàng, thu tiền

**Đọc:** trang 3. Trang 8 form 4 đến 6. Trang 10 màn 3, 6 và form 5.

**Làm:** tiếp nhận xe, báo giá nhiều bản, chia tiền bảo hiểm và khách, khách duyệt, nhận cọc, giao thợ, báo phát sinh, đơn bán, thu tiền nhiều cách, hoàn tiền, trả hàng, bảo hành, giao xe, mẫu in.

**Xong khi:** chạy trọn ví dụ xe 89C-112.99 từ nhận xe đến giao xe, ra đúng lãi 2.510.000 đ. Bấm Xác nhận hai lần chỉ ra một phiếu thu. Bản in cho khách không có giá vốn.

### Giai đoạn 5. Thu chi và công nợ

**Đọc:** trang 5 (trừ màn 3, form 9 và 10), trang 11. Trang 8 form 1, 8.

**Làm:** sổ thu chi, phiếu thu, phiếu chi, một phiếu chia nhiều khoản, khoản định kỳ, nhóm thu chi, thu nợ và trả nợ từng phần, đổi hạn, giảm nợ, nhắc nợ, hồ sơ bảo hiểm, đối chiếu nợ để in.

**Xong khi:** Bảo Việt trả 4.000.000 đ được chia đúng vào hai đơn, thu nợ không làm tăng doanh thu, khoản định kỳ đến ngày thì nhắc và điền sẵn chứ không tự trừ tiền.

### Giai đoạn 6. Nhân viên và lương

**Đọc:** trang 1, trang 6.

**Làm:** hồ sơ nhân viên, chấm công, khoản phụ cấp hoặc trừ tự đặt tên, ứng lương, bảng lương sửa thẳng trong ô, trả lương, phiếu lương, phân công việc.

**Xong khi:** bảng lương tháng 12 mẫu ra đúng từng người và tổng còn nhận 53.575.000 đ. Trả lương hai lần cho một người thì bị chặn.

### Giai đoạn 7. Tổng quan, báo cáo và chốt sổ

**Đọc:** trang 13. Trang 5 màn 3, form 9 và 10. Trang 2 màn 1 và 10. Trang 11 màn 12. Trang 10 màn 10 và form 10.

**Làm:**

1. Tổng quan theo ngày, tháng, năm, khoảng ngày, đủ các bộ lọc.
2. Chốt sổ, xem ngày đã chốt, mở khóa, chốt lại, lịch sử sửa, quên mật khẩu chốt sổ.
3. Báo cáo lãi lỗ, báo cáo thu chi, kiểm tra sổ sách, xuất Excel.
4. Nhắc việc bằng quy tắc: nợ quá hạn, hàng dưới mức tối thiểu, báo giá chờ trên 2 ngày, chưa trả lương, 17:30 chưa chốt sổ.

**Xong khi:** chủ gara không chốt và không mở khóa được, sửa thẳng một dòng của ngày đã chốt trong file dữ liệu thì phần mềm báo ngày đó bị thay đổi, tổng của các ngày bằng số của tháng và năm.

### Giai đoạn 8. Chụp hóa đơn và trợ lý AI

**Đọc:** trang 7. Trang 2 màn 2 đến 5, 7 đến 10.

**Làm:**

1. Chụp bằng điện thoại qua mã QR dùng một lần, chọn ảnh, PDF hoặc XML. File XML đọc trực tiếp, không cần AI.
2. AI trên máy chính đọc ảnh hóa đơn ra dữ liệu có cấu trúc theo khuôn JSON. File PDF được vẽ thành ảnh trước. Ô nào AI chưa chắc thì tô cam để kế toán xem lại.
3. Ghép tên hàng trên hóa đơn với mã trong kho và nhớ cho lần sau. Lưu ảnh gốc theo phiếu mua.
4. Trợ lý trả lời bằng các hàm chỉ đọc viết sẵn, như công nợ, doanh thu, tồn kho. Không cho AI viết câu truy vấn. Nhờ ghi sổ thì AI chỉ điền sẵn phiếu.
5. Điền phiếu chi từ một câu nói, gợi ý hạng mục báo giá, soạn tin nhắc nợ, giải thích báo cáo.
6. Nút tắt AI trong Cài đặt. Tắt AI, Ollama chưa chạy, mất mạng hoặc hết lượt Gemini thì mọi việc vẫn nhập tay được.

**Xong khi:** thử với ít nhất 20 hóa đơn thật của gara, tổng tiền AI đọc sai thì phần mềm phải phát hiện và không cho lưu. Ghi lại thời gian đọc của mỗi hóa đơn.

### Giai đoạn 9. Cài lên máy gara và chạy thử

**Đọc:** trang 10 form 9, 11.

**Làm:**

1. Bộ cài Windows, tự chạy khi bật máy, cập nhật không mất dữ liệu.
2. Sao lưu 18:00 mỗi ngày ra hai nơi, khôi phục không hỏi mật khẩu (quyết định 223), tự lưu một bản trước khi khôi phục.
3. Chuyển dữ liệu từ file HTML cũ. Số dư quỹ, tồn kho, nợ còn lại thành số đầu kỳ. Phiếu cũ để tra cứu, không tính lại vào báo cáo mới. Lương tháng nhập mới, vì bản cũ tính theo giờ.
4. Chạy song song với file HTML một tuần, mỗi tối so quỹ, kho và công nợ.

**Xong khi:** rút điện giữa lúc lưu rồi bật lại, dữ liệu vẫn đúng. Khôi phục được bản sao lưu trên một máy khác. Bảy ngày chạy song song không lệch, hoặc giải thích được từng chỗ lệch.

## Prompt cho agent

Mở Claude Code trong kho mã, chép nguyên một khối dưới đây rồi gửi. Lệnh `/goal` làm Claude tự làm tiếp cho đến khi đạt mục tiêu, không phải nhắc từng bước ([tài liệu của Claude Code](https://code.claude.com/docs/en/goal)).

- Bật chế độ auto để agent không dừng lại xin phép từng lệnh.
- Agent khác không có `/goal` thì bỏ chữ `/goal`, gửi phần còn lại.
- Gõ `/goal` để xem đang tới đâu, `/goal clear` để dừng.

### Prompt làm một mạch từ đầu đến cuối

Agent tự gộp mã vào nhánh chính sau mỗi giai đoạn. Thiếu Ollama, Gmail hay ảnh hóa đơn thì agent dùng bản giả lập để làm tiếp, và ghi lại việc bạn cần bổ sung.

```text
/goal Làm xong toàn bộ phần mềm GaraPro theo docs/KE_HOACH.md, lần lượt từ Giai đoạn 0 đến Giai đoạn 9, không dừng lại hỏi. Nếu chưa có thư mục docs thì giải nén GaraPro-tai-lieu.zip vào thư mục gốc. Prompt này thay cho mọi chỗ trong tài liệu bảo dừng, hỏi hoặc chờ nghiệm thu. CÁCH LÀM: mỗi giai đoạn một nhánh và một pull request; tự kiểm tra theo mục Xong khi; npm run check, npm run e2e và CI đều đạt thì tự gộp vào nhánh chính rồi làm ngay giai đoạn tiếp theo. Sau mỗi giai đoạn cập nhật docs/TIEN_DO.md; khi mở lại phiên hoặc ngữ cảnh bị rút gọn thì đọc file này để làm tiếp. TỰ QUYẾT: chỗ tài liệu thiếu hoặc nói khác nhau thì theo thứ tự ưu tiên trong kế hoạch, chọn cách đơn giản nhất đúng với quy tắc tiền, kho, công nợ, ghi vào docs/QUYET_DINH.md gồm đã chọn gì, vì sao, muốn đổi thì sửa ở đâu. THIẾU THỨ CHỈ CHỦ GARA CÓ (Ollama/model trên máy gara, mật khẩu ứng dụng Gmail, ảnh hóa đơn thật, máy Windows ở gara, chạy song song 7 ngày) thì làm bằng bản giả lập và dữ liệu mẫu, ghi vào docs/VIEC_CHU_GARA.md việc cần làm và cách thử, rồi làm tiếp; các việc này không tính là chưa xong. Cách nào hỏng thì tìm nguyên nhân và thử cách khác; CI không chạy được vì hết phút hoặc thiếu quyền thì chạy kiểm thử tại chỗ và ghi rõ phần nào chưa thử trên Windows. GIỚI HẠN: chỉ làm trong kho mã này; không tắt, bỏ qua hay sửa kiểm thử cho dễ đạt; không đẩy mật khẩu, khóa API, dữ liệu thật lên; không force push, không xóa lịch sử nhánh chính; không thêm mục nào trong phần Không làm; chưa thử được thì ghi là chưa thử. ĐẠT KHI lượt cuối, chạy lại trên nhánh chính, in ra đủ: bảng 10 giai đoạn, mỗi dòng có đường dẫn pull request đã gộp và từng mục Xong khi kèm tên kiểm thử chứng minh hoặc dòng tương ứng trong VIEC_CHU_GARA.md; mọi dòng trong bảng Số mẫu để kiểm tra đều đúng từng đồng; npm run check và npm run e2e thoát mã 0; kết quả tạo GaraPro-Setup.exe; nội dung docs/QUYET_DINH.md và docs/VIEC_CHU_GARA.md.
```

Các prompt dưới đây dành cho cách làm từng giai đoạn. Mỗi giai đoạn mở một phiên mới, sau khi đã gộp pull request của giai đoạn trước. Số 60 lượt là mức chặn để khỏi chạy mãi, hết lượt mà chưa xong thì gửi lại prompt.

### Prompt giai đoạn 0

```text
/goal Hoàn thành Giai đoạn 0 trong docs/KE_HOACH.md (nếu chưa có thư mục docs thì giải nén GaraPro-tai-lieu.zip vào thư mục gốc). Đạt khi câu trả lời có đủ bằng chứng: ảnh trang chủ có đủ menu như bản vẽ; kiểm thử chứng minh file dữ liệu không mở được khi thiếu khóa và mở được khi có khóa, chạy trên cả Windows; npm run check và npm run e2e thoát mã 0; CI trên Linux và Windows đều xanh; đường dẫn pull request. Chỉ làm giai đoạn này, không tắt hay bỏ qua kiểm thử. Hoặc dừng khi cần chủ gara trả lời, sau khi viết rõ câu hỏi, hoặc sau 60 lượt.
```

### Prompt giai đoạn 1

```text
/goal Hoàn thành Giai đoạn 1 trong docs/KE_HOACH.md. Đạt khi câu trả lời có đủ bằng chứng: kiểm thử chứng minh kế toán gọi thẳng API của chủ gara bị từ chối, đăng nhập sai 5 lần bị khóa 5 phút, mã Gmail dùng lần hai hoặc quá 10 phút bị báo sai, mọi thay đổi có trong nhật ký; gửi thư được thử bằng hộp thư giả, không cần mật khẩu Gmail thật; ảnh các màn mới; npm run check và npm run e2e thoát mã 0; CI trên Linux và Windows đều xanh; đường dẫn pull request. Chỉ làm giai đoạn này, không tắt hay bỏ qua kiểm thử. Hoặc dừng khi cần chủ gara trả lời, sau khi viết rõ câu hỏi, hoặc sau 60 lượt.
```

### Prompt giai đoạn 2

```text
/goal Hoàn thành Giai đoạn 2 trong docs/KE_HOACH.md. Đạt khi câu trả lời có đủ bằng chứng: bảng đối chiếu từng dòng của Màn 1 trong docs/man-hinh/trang-10.md với tên kiểm thử của nó, cả lúc ghi và lúc hủy, không sót dòng nào; kiểm thử cho lỗi giữa chừng thì sổ quỹ, thẻ kho, công nợ không đổi; kiểm thử không ghi và không hủy được vào ngày đã chốt; kiểm thử tồn kho và quỹ không xuống dưới 0; ảnh các màn mới; npm run check và npm run e2e thoát mã 0; CI trên Linux và Windows đều xanh; đường dẫn pull request. Ba sổ gốc chỉ được ghi qua hàm ghi sổ và hàm hủy. Chỉ làm giai đoạn này, không tắt hay bỏ qua kiểm thử. Hoặc dừng khi cần chủ gara trả lời, sau khi viết rõ câu hỏi, hoặc sau 60 lượt.
```

### Prompt giai đoạn 3

```text
/goal Hoàn thành Giai đoạn 3 trong docs/KE_HOACH.md. Đạt khi câu trả lời có đủ bằng chứng: kiểm thử mua 2 cản, 2 đèn ghi nợ 3.740.000 đ thì kho tăng, nợ tăng, quỹ không đổi; nhận thiếu thì phần còn lại vẫn Chờ giao; trùng số hóa đơn bị chặn; hóa đơn 0002841 ra 3.115.800 đ; mua sơn trả ngay 2.600.000 đ thì quỹ giảm, lãi không đổi; bảng đối chiếu từng form của trang 4 với màn đã làm; ảnh các màn mới; npm run check và npm run e2e thoát mã 0; CI trên Linux và Windows đều xanh; đường dẫn pull request. Chỉ làm giai đoạn này, không tắt hay bỏ qua kiểm thử. Hoặc dừng khi cần chủ gara trả lời, sau khi viết rõ câu hỏi, hoặc sau 60 lượt.
```

### Prompt giai đoạn 4

```text
/goal Hoàn thành Giai đoạn 4 trong docs/KE_HOACH.md. Đạt khi câu trả lời có đủ bằng chứng: một kịch bản Playwright chạy trọn xe 89C-112.99 từ nhận xe đến giao xe, ra lãi 2.510.000 đ; báo giá BG-001 ra 1.539.000 đ; bấm Xác nhận hai lần chỉ ra một phiếu thu; bản in cho khách không có giá vốn; hủy đơn thì kho, quỹ, công nợ trở lại như trước; bảng đối chiếu từng form của trang 3 với màn đã làm; ảnh các màn mới; npm run check và npm run e2e thoát mã 0; CI trên Linux và Windows đều xanh; đường dẫn pull request. Chỉ làm giai đoạn này, không tắt hay bỏ qua kiểm thử. Hoặc dừng khi cần chủ gara trả lời, sau khi viết rõ câu hỏi, hoặc sau 60 lượt.
```

### Prompt giai đoạn 5

```text
/goal Hoàn thành Giai đoạn 5 trong docs/KE_HOACH.md. Đạt khi câu trả lời có đủ bằng chứng: kiểm thử Bảo Việt trả 4.000.000 đ thì BH-02 hết nợ, BH-142 còn 2.150.000 đ; thu nợ không làm tăng doanh thu; khoản định kỳ đến ngày thì nhắc và điền sẵn, không tự trừ tiền; một phiếu chia nhiều khoản có tổng bằng tiền ra khỏi quỹ; bảng đối chiếu từng form của trang 5 và trang 11 thuộc giai đoạn này với màn đã làm; ảnh các màn mới; npm run check và npm run e2e thoát mã 0; CI trên Linux và Windows đều xanh; đường dẫn pull request. Chỉ làm giai đoạn này, không tắt hay bỏ qua kiểm thử. Hoặc dừng khi cần chủ gara trả lời, sau khi viết rõ câu hỏi, hoặc sau 60 lượt.
```

### Prompt giai đoạn 6

```text
/goal Hoàn thành Giai đoạn 6 trong docs/KE_HOACH.md. Đạt khi câu trả lời có đủ bằng chứng: kiểm thử bảng lương tháng 12 mẫu ở trang 1 ra đúng từng người, trong đó Cường 9.940.000 đ, Nam 10.105.000 đ, Hoa 9.110.000 đ, tổng còn nhận 53.575.000 đ; làm quá 26 công được cộng thêm; ứng và trả lương không trừ thêm vào lãi; trả lương hai lần cho một người bị chặn; Hủy trả thì tiền về quỹ và mở lại ngày công; ảnh các màn mới; npm run check và npm run e2e thoát mã 0; CI trên Linux và Windows đều xanh; đường dẫn pull request. Không thêm tăng ca, khoán, thưởng phạt. Chỉ làm giai đoạn này, không tắt hay bỏ qua kiểm thử. Hoặc dừng khi cần chủ gara trả lời, sau khi viết rõ câu hỏi, hoặc sau 60 lượt.
```

### Prompt giai đoạn 7

```text
/goal Hoàn thành Giai đoạn 7 trong docs/KE_HOACH.md. Đạt khi câu trả lời có đủ bằng chứng: kiểm thử chủ gara gọi thẳng API chốt sổ và mở khóa đều bị từ chối; sửa thẳng một dòng của ngày đã chốt trong cơ sở dữ liệu thì phần mềm báo đúng ngày bị thay đổi; sửa một ngày cũ thì các ngày sau vẫn chốt; quên mật khẩu chốt sổ vẫn kiểm tra được các ngày chốt trước đó; két ngày 31/12 ra 27.650.000 đ; tổng các ngày bằng số của tháng và năm với mọi bộ lọc; ảnh các màn mới; npm run check và npm run e2e thoát mã 0; CI trên Linux và Windows đều xanh; đường dẫn pull request. Chỉ làm giai đoạn này, không tắt hay bỏ qua kiểm thử. Hoặc dừng khi cần chủ gara trả lời, sau khi viết rõ câu hỏi, hoặc sau 60 lượt.
```

### Prompt giai đoạn 8

Trước khi gửi, để ít nhất 20 ảnh hóa đơn vào thư mục `mau-hoa-don/`. Không cần khóa API.

```text
/goal Hoàn thành Giai đoạn 8 trong docs/KE_HOACH.md bằng Ollama trên máy chính. Trước hết đưa mau-hoa-don/ vào .gitignore, không đẩy ảnh thật lên kho mã. Đạt khi câu trả lời có đủ bằng chứng: bảng kết quả đọc ít nhất 20 ảnh trong mau-hoa-don, ghi ô nào đúng và sai cùng thời gian đọc; kiểm thử tổng tiền AI đọc sai thì phần mềm không cho lưu; file XML đọc được khi không có mạng; tắt Ollama thì mọi việc vẫn nhập tay được; trợ lý chỉ gọi hàm chỉ đọc, không ghi được vào sổ; ảnh các màn mới, cả màn điện thoại; npm run check và npm run e2e thoát mã 0; CI trên Linux và Windows đều xanh; đường dẫn pull request. Chỉ làm giai đoạn này, không tắt hay bỏ qua kiểm thử. Hoặc dừng khi thiếu ảnh thật hoặc cần chủ gara trả lời, sau khi viết rõ cần gì, hoặc sau 60 lượt.
```

### Prompt giai đoạn 9

Agent chỉ làm được phần mềm. Cài lên máy gara, rút điện thử và bảy ngày chạy song song là việc bạn làm theo hướng dẫn agent viết.

```text
/goal Hoàn thành phần phần mềm của Giai đoạn 9 trong docs/KE_HOACH.md. Đạt khi câu trả lời có đủ bằng chứng: CI trên Windows tạo được GaraPro-Setup.exe, cài, mở được phần mềm và cài đè bản mới mà không mất dữ liệu; kiểm thử tắt ngang tiến trình lúc đang lưu thì ba sổ vẫn đúng; khôi phục bản sao lưu sang thư mục dữ liệu trống bằng mật khẩu chủ gara; chuyển một file sao lưu mẫu của bản HTML thì quỹ, tồn kho, công nợ bằng đúng số cũ, chạy lần hai thì hỏi trước khi thay; file docs/HUONG_DAN_CAI_DAT.md cho người không rành máy, có danh sách việc chủ gara phải thử và bảng so số trong 7 ngày; npm run check và npm run e2e thoát mã 0; CI trên Linux và Windows đều xanh; đường dẫn pull request. Chỉ làm giai đoạn này, không tắt hay bỏ qua kiểm thử. Hoặc dừng khi cần chủ gara trả lời, sau khi viết rõ câu hỏi, hoặc sau 60 lượt.
```

## Việc chủ gara cần chuẩn bị

| Cần có trước | Chuẩn bị gì |
| --- | --- |
| Giai đoạn 0 | Chuyển kho mã trên GitHub sang riêng tư. Hiện kho đang công khai, ai cũng xem được |
| Giai đoạn 1 | Một Gmail dùng để gửi mã, bật xác minh 2 bước rồi tạo mật khẩu ứng dụng. Thêm Gmail của chủ gara và của kế toán để nhận mã |
| Giai đoạn 8 | Ollama và mô hình AI đã cài trên máy chính. Ít nhất 20 hóa đơn thật để thử |
| Giai đoạn 9 | Một máy Windows làm máy chính, USB để sao lưu, máy in |
| Giai đoạn 9 | File sao lưu xuất từ bản HTML đang dùng, lương tháng của từng nhân viên |
| Ngày bắt đầu dùng | Đếm tiền két, xem số dư ngân hàng, đếm kho, soát nợ khách và nợ nhà cung cấp |

Mật khẩu ứng dụng Gmail nhập trong màn Cài đặt của phần mềm. Không gửi vào khung chat, không đưa vào kho mã.

Ảnh hóa đơn và câu hỏi cho trợ lý AI chỉ gửi tới Ollama trên chính máy chính, không ra ngoài và không mất tiền theo lượt. Cần internet một lần để cài Ollama và tải mô hình. Chỉ khi chủ gara chọn Gemini và nhập khóa thì mới gửi tới Google, xem quyết định 164.
