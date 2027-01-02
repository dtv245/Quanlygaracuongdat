import { CAU_SO_DU, ngayCua } from '@garapro/core';
import type { HeThong } from '../app.ts';
import { LoiNghiepVu } from '../khung/loi.ts';
import { dungMatKhau } from '../khung/matKhau.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { docCaiDat } from './caiDat.ts';
import { thuMatKhau } from './phien.ts';

/** Mật khẩu 6 số do chủ gara đặt, dùng khi sửa số dư quỹ, đổi giờ xe vào, đổi ngày thu tiền và nhập thẳng vào kho. */
export type KiemPin = { ok: true } | { o: string; loi: string };

/** Chạy trước giao dịch, để sai 5 lần thì khóa 5 phút dù việc đang làm bị trả lại. */
export function kiemPin(ht: HeThong, dl: unknown): KiemPin {
  const mk = docCaiDat(ht.duLieu.db, 'mat_khau_so_du');
  if (!mk?.bam) return { o: 'matKhau', loi: CAU_SO_DU.chuaDat };
  const nhap = (dl as { matKhau?: unknown } | null)?.matKhau;
  if (typeof nhap !== 'string' || !/^\d{6}$/.test(nhap.trim())) return { o: 'matKhau', loi: CAU_SO_DU.dinhDang };
  try {
    let dung = false;
    thuMatKhau(ht, 'so_du', () => (dung = dungMatKhau(nhap.trim(), mk.bam)));
    return dung ? { ok: true } : { o: 'matKhau', loi: CAU_SO_DU.saiMatKhau };
  } catch (e) {
    if (e instanceof LoiNghiepVu) return { o: 'matKhau', loi: e.message };
    throw e;
  }
}

/** Phiếu thu ghi lùi ngày thì phải có mật khẩu 6 số. Ngày chưa tới thì đằng nào cũng không lưu được, nên không hỏi. */
export function kiemPinNgayThu(ht: HeThong, dl: unknown): KiemPin {
  const ngay = (dl as { ngay?: unknown } | null)?.ngay;
  return typeof ngay === 'string' && ngay && ngay < ngayCua(ht.dongHo()) ? kiemPin(ht, dl) : { ok: true };
}
/** Nhận xe có ghi giờ vào riêng thì phải có mật khẩu 6 số. Không ghi thì xe vào lúc bấm Nhận xe. */
export const kiemPinGioVao = (ht: HeThong, dl: unknown): KiemPin => ((dl as { luc?: unknown } | null)?.luc ? kiemPin(ht, dl) : { ok: true });

/** Báo lỗi mật khẩu đã kiểm ở trên. Kiểm tra thử, và việc đã qua bước này rồi chờ duyệt, thì không có gì để báo. */
export function xetPin(nc: NguCanh): void {
  const k = nc.truoc as KiemPin | undefined;
  if (k && 'loi' in k) nc.loi(k.o, k.loi);
}
