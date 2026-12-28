# GaraPro, quản lý Gara Cường Đạt

Phần mềm chạy trên máy Windows của gara: tiếp nhận xe, báo giá, bán hàng, mua hàng, kho, quỹ tiền, công nợ, lương, chốt sổ và báo cáo.

- Kế hoạch: [docs/KE_HOACH.md](docs/KE_HOACH.md)
- Đang làm tới đâu: [docs/TIEN_DO.md](docs/TIEN_DO.md)
- Các chỗ đã tự quyết: [docs/QUYET_DINH.md](docs/QUYET_DINH.md)
- Việc chủ gara cần làm: [docs/VIEC_CHU_GARA.md](docs/VIEC_CHU_GARA.md)

## Chạy trên máy lập trình

Cần Node.js 26.

```sh
npm ci
npm run build   # dựng giao diện
npm start       # mở http://127.0.0.1:8088, dữ liệu ở thư mục du-lieu/
npm run check   # kiểu, lint, kiểm thử
npm run e2e     # Playwright, dùng Chrome hoặc Edge có sẵn trên máy
```

| Thư mục | Có gì |
| --- | --- |
| `apps/web` | Giao diện React |
| `apps/server` | API, ghi sổ, gửi thư, AI, sao lưu |
| `packages/core` | Công thức tiền, kho, lương và quy tắc Zod |
| `tests` | Kiểm thử máy chủ và kịch bản Playwright |
| `installer` | Bộ cài Windows |

Đổi cấu trúc dữ liệu: sửa `apps/server/src/db/bang.ts` rồi chạy `npm run db:tao -- --name ten_thay_doi`.
