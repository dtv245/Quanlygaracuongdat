import { dinhDangNgayNgan } from '@garapro/core';
import { eq } from 'drizzle-orm';
import { soNgay } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import type { NguCanh } from '../khung/nguCanh.ts';

export const daChot = (db: Db, ngay: string) => db.select().from(soNgay).where(eq(soNgay.ngay, ngay)).get()?.trangThai === 'da_chot';

/** Ngày nghiệp vụ không được sau hôm nay và không thuộc ngày đã chốt. Báo lỗi ở ô ngày. */
export function kiemNgay(nc: NguCanh, ngay: string, o = 'ngay'): void {
  if (ngay > nc.homNay) nc.loi(o, 'Ngày này chưa tới');
  else if (daChot(nc.db, ngay)) nc.loi(o, `Ngày ${dinhDangNgayNgan(ngay)} đã chốt sổ`);
}
