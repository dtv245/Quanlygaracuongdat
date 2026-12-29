import { congThang } from '@garapro/core';
import { and, asc, desc, eq, gt, lte } from 'drizzle-orm';
import { mucLuong } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';

/** Lương tháng đang áp dụng trong một tháng. Đổi lương tháng này không làm đổi bảng lương các tháng trước. */
export const luongThang = (db: Db, nhanVienId: number, thang: string): number => {
  const cua = eq(mucLuong.nhanVienId, nhanVienId);
  const d = db.select().from(mucLuong).where(and(cua, lte(mucLuong.tuThang, thang))).orderBy(desc(mucLuong.tuThang)).limit(1).get() ?? db.select().from(mucLuong).where(cua).orderBy(asc(mucLuong.tuThang)).limit(1).get();
  return d?.soTien ?? 0;
};

const ghi = (db: Db, nhanVienId: number, tuThang: string, soTien: number) =>
  db.insert(mucLuong).values({ nhanVienId, tuThang, soTien }).onConflictDoUpdate({ target: [mucLuong.nhanVienId, mucLuong.tuThang], set: { soTien } }).run();

/** Đặt lương từ một tháng trở đi. */
export function datLuongTu(db: Db, nhanVienId: number, thang: string, soTien: number): void {
  db.delete(mucLuong).where(and(eq(mucLuong.nhanVienId, nhanVienId), gt(mucLuong.tuThang, thang))).run();
  ghi(db, nhanVienId, thang, soTien);
}

/** Sửa lương của riêng một tháng cũ, các tháng sau giữ nguyên. */
export function datLuongMotThang(db: Db, nhanVienId: number, thang: string, soTien: number): void {
  const sau = luongThang(db, nhanVienId, congThang(thang, 1));
  ghi(db, nhanVienId, thang, soTien);
  if (luongThang(db, nhanVienId, congThang(thang, 1)) !== sau) ghi(db, nhanVienId, congThang(thang, 1), sau);
}
