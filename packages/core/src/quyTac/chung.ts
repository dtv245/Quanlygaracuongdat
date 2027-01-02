import { z } from 'zod';
import { laNgay } from '../ngay.ts';

export type VaiTro = 'chu_gara' | 'ke_toan';
export const TEN_VAI_TRO: Record<VaiTro, string> = { chu_gara: 'Chủ gara', ke_toan: 'Kế toán' };

/** Chữ bắt buộc, bỏ khoảng trắng hai đầu. */
export const chu = (thongBao: string, tu = 1, den = 200, quaDai = `Dài quá ${den} chữ cái`) =>
  z.string({ error: thongBao }).trim().min(tu, thongBao).max(den, quaDai);

/** Chữ không bắt buộc, để trống thì lưu là null. */
export const chuTuyChon = (den = 500) =>
  z.string().trim().max(den, `Dài quá ${den} chữ cái`).nullish().transform((v) => v || null);

export const chiSo = (s: string) => s.replace(/[\s.-]/g, '');

export const dienThoai = z
  .string({ error: 'Số điện thoại cần đủ 10 số' })
  .transform(chiSo)
  .refine((s) => /^0\d{9}$/.test(s), 'Số điện thoại cần đủ 10 số');

/** Như dienThoai nhưng nói rõ đang có mấy số, dùng ở phiếu tiếp nhận và báo giá. */
export const dienThoaiDem = z
  .string({ error: 'Nhập số điện thoại' })
  .transform(chiSo)
  .superRefine((s, nc) => {
    if (/^0\d{9}$/.test(s)) return;
    nc.addIssue({ code: 'custom', message: !s ? 'Nhập số điện thoại' : !/^\d+$/.test(s) ? 'Chỉ gồm chữ số' : s.length < 10 ? `Mới có ${s.length} số, cần đủ 10 số` : s.length > 10 ? `Đang có ${s.length} số, chỉ cần 10 số` : 'Số điện thoại bắt đầu bằng 0' });
  });

export const email = z
  .string({ error: 'Thiếu dấu @. Ví dụ: ten@gmail.com' })
  .trim()
  .refine((s) => /^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(s), 'Thiếu dấu @. Ví dụ: ten@gmail.com');

export const maSoThue = z
  .string()
  .nullish()
  .transform((s) => chiSo(s ?? '') || null)
  .superRefine((s, nc) => {
    if (s === null || /^(\d{10}|\d{12}|\d{13})$/.test(s)) return;
    nc.addIssue({ code: 'custom', message: /^\d+$/.test(s) ? `Mới có ${s.length} số. Cần 10, 12 hoặc 13 số.` : 'Chỉ gồm chữ số' });
  });

/** Mật khẩu 6 số đi kèm việc đổi ngày giờ. Để nguyên ngày giờ thì không cần, nên máy chủ mới xét đúng sai. */
export const matKhauDoiNgay = z.string().trim().nullish().transform((v) => v || null);

export const ngay = (thongBao = 'Không có ngày này') => z.string({ error: thongBao }).refine(laNgay, thongBao);

/** Số tiền từ 0 trở lên. */
export const tien = (thieu: string, am = 'Giá không được âm') => z.number({ error: thieu }).int(thieu).min(0, am).max(1e12, 'Số tiền quá lớn');
/** Số tiền lớn hơn 0. */
export const tienDuong = (thongBao = 'Số tiền phải lớn hơn 0') => z.number({ error: thongBao }).int(thongBao).positive(thongBao).max(1e12, 'Số tiền quá lớn');

export const ma = (thongBao: string) => z.number({ error: thongBao }).int(thongBao).positive(thongBao);
export const maTuyChon = z.number().int().positive().nullish().transform((v) => v ?? null);

export const matKhauMoi = z.string({ error: 'Cần ít nhất 8 ký tự' }).min(8, 'Cần ít nhất 8 ký tự').max(200, 'Dài quá 200 ký tự');
export const lyDo = (thieu = 'Ghi rõ hơn, ít nhất 5 chữ cái') => chu(thieu, 5, 200);

/**
 * Dùng cho quy tắc so nhiều ô với nhau: vẫn kiểm tra khi các ô khác còn sai, để báo đủ lỗi một lần.
 * Bên trong phải tự phòng trường hợp ô chưa có giá trị.
 */
export const KIEM_LUON = { when: (p: { value: unknown }) => typeof p.value === 'object' && p.value !== null };

/** Đổi lỗi của Zod thành { "dong.0.soLuong": "Phải lớn hơn 0" }, mỗi ô giữ câu đầu tiên. */
export function loiTheoO(loi: z.ZodError): Record<string, string> {
  const kq: Record<string, string> = {};
  for (const i of loi.issues) kq[i.path.join('.')] ??= i.message;
  return kq;
}

/** 0988111222 → 0988.111.222 */
export function dinhDangDienThoai(s: string | null | undefined): string {
  return s ? s.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1.$2.$3') : '';
}
