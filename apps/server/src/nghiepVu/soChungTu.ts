import { dauSoBaoGia, LOAI_SO, type LoaiSo, vietSo, vietSoBaoGia } from '@garapro/core';
import { eq } from 'drizzle-orm';
import { soChungTu } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';

/** Cấp số khi ghi sổ chính thức. Số nằm trong cùng giao dịch, lỗi thì số cũng trả lại nên không bị hở. */
export function capSo(db: Db, loai: Exclude<LoaiSo, 'BG'>): string {
  const cu = db.select().from(soChungTu).where(eq(soChungTu.loai, loai)).get()?.tiepTheo ?? 1;
  db.insert(soChungTu).values({ loai, tiepTheo: cu + 1 }).onConflictDoUpdate({ target: soChungTu.loai, set: { tiepTheo: cu + 1 } }).run();
  return vietSo(loai, cu);
}

/** Báo giá đánh số lại từ 01 mỗi ngày, nên lấy số lớn nhất đã dùng trong ngày rồi cộng 1. Báo giá chỉ hủy chứ không xóa, số không bị dùng lại. */
export function soBaoGiaTiep(db: Db, ngay: string): string {
  const dau = dauSoBaoGia(ngay);
  const { lon } = db.$client.prepare('SELECT max(CAST(substr(so, ?) AS INTEGER)) lon FROM bao_gia WHERE so LIKE ?').get(dau.length + 1, `${dau}%`) as { lon: number | null };
  return vietSoBaoGia(ngay, (lon ?? 0) + 1);
}

export function soTiepTheo(db: Db, homNay: string): { loai: LoaiSo; ten: string; so: string }[] {
  const da = new Map(db.select().from(soChungTu).all().map((d) => [d.loai, d.tiepTheo]));
  return (Object.keys(LOAI_SO) as LoaiSo[]).map((loai) => ({ loai, ten: LOAI_SO[loai], so: loai === 'BG' ? soBaoGiaTiep(db, homNay) : vietSo(loai, da.get(loai) ?? 1) }));
}
