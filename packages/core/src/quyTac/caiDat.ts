import { z } from 'zod';
import { chu, chuTuyChon, dienThoai, email, maSoThue, maTuyChon } from './chung.ts';

export const KHO_GIAY = { A4: 'A4', A5: 'A5', K80: 'Giấy cuộn 80 mm' } as const;
export type KhoGiay = keyof typeof KHO_GIAY;

/** Hai đoạn chữ trên tờ báo giá mẫu của gara, điền sẵn khi chủ gara chưa sửa lần nào. */
export const GIOI_THIEU_MAU = 'Chuyên: Bảo dưỡng định kỳ – Sửa chữa Máy, Gầm, Điện – Đồng Sơn Ô tô';
export const DIEU_KHOAN_MAU = [
  'Chi phí phát sinh: Báo giá lập theo kiểm tra bên ngoài. Nếu quá trình tháo lắp phát hiện hư hỏng ẩn, gara sẽ chụp ảnh, báo trước.',
  'Bảo hành phụ tùng: Theo tiêu chuẩn nhà cung cấp (từ 06 tháng hoặc 10.000 km tùy hạng mục).',
  'Bảo hành sơn: 12 tháng đối với lỗi bong tróc, phồng rộp do kỹ thuật thi công (không bao gồm va quệt vật lý).',
].join('\n');

export const QtThongTinGara = z.object({
  ten: chu('Nhập tên gara', 2, 120),
  diaChi: chu('Ghi rõ thôn, xã để khách tìm được', 10, 200),
  dienThoai,
  maSoThue,
  logoId: maTuyChon,
  khoGiay: z.enum(['A4', 'A5', 'K80'], { error: 'Chọn khổ giấy' }),
  gioiThieu: chuTuyChon(200).prefault(GIOI_THIEU_MAU),
  /** Mỗi dòng là một điều khoản. Để trống thì báo giá không in mục 3. */
  dieuKhoan: chuTuyChon(2000).prefault(DIEU_KHOAN_MAU),
});
export type ThongTinGara = z.output<typeof QtThongTinGara>;

const soTu = (tu: number, den: number, thongBao: string) => z.number({ error: thongBao }).int(thongBao).min(tu, thongBao).max(den, thongBao);

/** Quy tắc chung. Số công và số lần nhân 1.000, phần trăm nhân 100. */
export const QtQuyTac = z.object({
  congDuThang: soTu(1000, 31_000, 'Nhập từ 1 đến 31 công'),
  congNuaNgay: soTu(1, 999, 'Nhập lớn hơn 0 và nhỏ hơn 1 công'),
  lechGiaNhap: soTu(100, 100_000, 'Nhập từ 1 đến 1.000%'),
  nhacNoTruoc: soTu(0, 60, 'Nhập từ 0 đến 60 ngày'),
  ngayNghi: z.array(z.number().int().min(0).max(6)).max(6, 'Phải còn ít nhất 1 ngày làm việc'),
  heSoGiaBan: soTu(1000, 10_000, 'Nhập từ 1 đến 10 lần'),
  lechHoaDon: soTu(0, 100_000, 'Nhập từ 0 đến 100.000 đ'),
  phiThe: soTu(0, 1000, 'Nhập từ 0 đến 10%').default(110),
});
export type QuyTac = z.output<typeof QtQuyTac>;

export const QUY_TAC_MAC_DINH: QuyTac = {
  congDuThang: 26_000,
  congNuaNgay: 500,
  lechGiaNhap: 3000,
  nhacNoTruoc: 3,
  ngayNghi: [0],
  heSoGiaBan: 1300,
  lechHoaDon: 10,
  phiThe: 110,
};

export const QtGuiThu = z.object({
  gmail: email,
  /** Để trống là giữ mật khẩu ứng dụng đã lưu. */
  matKhauUngDung: chuTuyChon(100),
});

export const QtDonVi = z.object({
  tenCu: chuTuyChon(20),
  ten: chu('Nhập tên đơn vị', 1, 20),
  choSoLe: z.boolean().default(false),
  dungCho: z.enum(['hang', 'cong', 'ca_hai'], { error: 'Chọn phạm vi dùng' }).default('ca_hai'),
});

export const QtXoaDonVi = z.object({
  ten: chu('Chọn đơn vị', 1, 20),
});
