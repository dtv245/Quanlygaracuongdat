# Đề xuất kiến trúc kho kiến thức kỹ thuật cho Trợ lý AI (giai đoạn sau)

Tài liệu này đề xuất hướng bổ sung kho kiến thức kỹ thuật ô tô và quy trình nội bộ cho Trợ lý AI ở giai đoạn tiếp theo, **chưa triển khai mã nguồn** trong phiên bản hiện tại để giữ ứng dụng gọn, ổn định và không phát sinh hạ tầng mới trên máy tính của gara.

## 1. Vì sao hiện tại chưa có kho kiến thức kỹ thuật

- Phiên bản hiện tại ưu tiên **đúng sổ sách**: mọi số tiền, tồn kho, công nợ và lương đều lấy trực tiếp từ các hàm chỉ đọc có sẵn trên SQLite.
- Ở chế độ **Kỹ thuật ô tô**, AI hiện chỉ đưa ra gợi ý tham khảo và luôn gắn cảnh báo chưa có kho tài liệu kỹ thuật chính thức của gara.
- Máy chính tại gara chạy Windows không có card đồ họa rời (CPU Intel Core i3, 16 GB RAM), nên chưa phù hợp để chạy thêm dịch vụ vector database hay mô hình embedding nặng song song với Ollama.

## 2. Nguồn tài liệu nên đưa vào kho kiến thức

1. **Sổ tay kỹ thuật và mã lỗi OBD-II theo dòng xe hay làm tại gara** (Toyota, Hyundai, Kia, Ford, Mazda...): triệu chứng, nguyên nhân thường gặp, bước kiểm tra đo đạc bắt buộc trước khi thay phụ tùng.
2. **Định mức vật tư sơn - gò - bảo dưỡng định kỳ của gara**: mốc 5.000 / 10.000 / 40.000 km, lượng sơn/dầu chuẩn theo dòng xe.
3. **Quy trình nội bộ và hồ sơ bảo hiểm**: danh sách giấy tờ từng hãng bảo hiểm yêu cầu, quy tắc tiếp nhận và kiểm tra trước khi giao xe.

## 3. Kiến trúc đề xuất (thuần SQLite, chạy tại máy, không cần máy chủ ngoài)

Để giữ đúng tinh thần cục bộ của GaraPro (một file cơ sở dữ liệu đã mã hóa, dễ sao lưu và khôi phục sang máy khác), đề xuất dùng **SQLite FTS5** (tìm kiếm toàn văn tích hợp sẵn trong SQLite) trước, chỉ bổ sung vector embedding sau khi có nhu cầu thật:

```
Tài liệu PDF / Markdown / TXT (do chủ gara thêm trong Cài đặt)
        │
        ▼
  Tách đoạn theo mục (500–800 ký tự, giữ tiêu đề & số trang)
        │
        ▼
  Lưu vào bảng tai_lieu_kt + chỉ mục FTS5 ngay trong garapro.db
        │
        ▼
  Công cụ chỉ đọc mới: tra_tai_lieu_ky_thuat(tu_khoa, dong_xe?)
        │
        ▼
  Trợ lý AI (chế độ Kỹ thuật ô tô / Báo giá) trích dẫn rõ:
  [Tên tài liệu, mục/trang] — tách biệt với dữ liệu sổ sách
```

## 4. Nguyên tắc an toàn và tách biệt dữ liệu

- **Tách hoàn toàn kho kiến thức và sổ kế toán**: công cụ tra tài liệu chỉ đọc bảng tài liệu kỹ thuật; không trộn với số liệu tiền/kho/nợ.
- **Trích dẫn bắt buộc**: mỗi nhận định kỹ thuật phải kèm tên tài liệu và mục gốc; nếu không tìm thấy đoạn phù hợp thì nói thẳng "chưa có trong tài liệu gara".
- **Quyền quản trị**: chỉ chủ gara được thêm, sửa, xóa tài liệu trong kho kiến thức; mọi thao tác ghi nhật ký `nhat_ky`.
- **Bảo mật dữ liệu**: nếu chọn Google Gemini, tiếp tục hiện cảnh báo dữ liệu đoạn trích sẽ gửi ra ngoài; tài liệu mật nội bộ có thể đánh dấu "chỉ dùng với Ollama tại máy".

## 5. Lộ trình triển khai gọn theo 3 bước

1. **Bước 1 (Tìm kiếm toàn văn FTS5)**: bảng `tai_lieu_kt` + màn quản lý tài liệu + công cụ `tra_tai_lieu_ky_thuat` chỉ đọc, kiểm thử trích dẫn và quyền truy cập.
2. **Bước 2 (Tự học từ các ca đã sửa thành công)**: chủ gara duyệt lưu lại ca bệnh điển hình (ẩn danh tên và số điện thoại khách) thành một bài kinh nghiệm.
3. **Bước 3 (Tùy chọn embedding nhẹ)**: chỉ thêm khi kho vượt quá vài nghìn trang và đo thử thực tế thời gian chạy trên máy gara đạt yêu cầu.
