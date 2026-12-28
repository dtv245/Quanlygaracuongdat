import { z } from 'zod';
import { chu, chuTuyChon, dienThoai, email, maSoThue, maTuyChon } from './chung.ts';

export const KHO_GIAY = { A4: 'A4', A5: 'A5', K80: 'Giấy cuộn 80 mm' } as const;
export type KhoGiay = keyof typeof KHO_GIAY;

export const QtThongTinGara = z.object({
  ten: chu('Nhập tên gara', 2, 120),
  diaChi: chu('Ghi rõ thôn, xã để khách tìm được', 10, 200),
  dienThoai,
  maSoThue,
  logoId: maTuyChon,
  khoGiay: z.enum(['A4', 'A5', 'K80'], { error: 'Chọn khổ giấy' }),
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
