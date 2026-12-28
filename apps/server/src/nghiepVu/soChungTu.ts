import { LOAI_SO, type LoaiSo, vietSo } from '@garapro/core';
import { eq } from 'drizzle-orm';
import { soChungTu } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';

/** Cấp số khi ghi sổ chính thức. Số nằm trong cùng giao dịch, lỗi thì số cũng trả lại nên không bị hở. */
export function capSo(db: Db, loai: LoaiSo): string {
  const cu = db.select().from(soChungTu).where(eq(soChungTu.loai, loai)).get()?.tiepTheo ?? 1;
  db.insert(soChungTu).values({ loai, tiepTheo: cu + 1 }).onConflictDoUpdate({ target: soChungTu.loai, set: { tiepTheo: cu + 1 } }).run();
  return vietSo(loai, cu);
}

export function soTiepTheo(db: Db): { loai: LoaiSo; ten: string; so: string }[] {
  const da = new Map(db.select().from(soChungTu).all().map((d) => [d.loai, d.tiepTheo]));
  return (Object.keys(LOAI_SO) as LoaiSo[]).map((loai) => ({ loai, ten: LOAI_SO[loai], so: vietSo(loai, da.get(loai) ?? 1) }));
}
