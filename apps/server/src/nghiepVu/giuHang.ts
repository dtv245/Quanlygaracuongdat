import { and, eq, ne, sql } from 'drizzle-orm';
import { giuHang } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { tonKho } from './ghiSo.ts';

/** Giữ hàng cho xe đã duyệt báo giá. Gọi lại thì thay bằng danh sách mới. */
export function giuCho(nc: NguCanh, baoGiaId: number, dong: { matHangId: number; soLuong: number }[]): void {
  boGiu(nc, baoGiaId);
  for (const d of dong) {
    nc.db
      .insert(giuHang)
      .values({ baoGiaId, ...d })
      .onConflictDoUpdate({ target: [giuHang.baoGiaId, giuHang.matHangId], set: { soLuong: sql`${giuHang.soLuong} + ${d.soLuong}` } })
      .run();
  }
}

export const boGiu = (nc: NguCanh, baoGiaId: number): void => void nc.db.delete(giuHang).where(eq(giuHang.baoGiaId, baoGiaId)).run();

/** Số đang giữ cho các xe, trừ chính báo giá đang làm. */
export const dangGiu = (db: Db, matHangId: number, truBaoGia = 0): number =>
  db.select({ s: sql<number>`coalesce(sum(${giuHang.soLuong}), 0)` }).from(giuHang).where(and(eq(giuHang.matHangId, matHangId), ne(giuHang.baoGiaId, truBaoGia))).get()?.s ?? 0;

export const conDungDuoc = (db: Db, matHangId: number, baoGiaId = 0): number => Math.max(0, tonKho(db, matHangId) - dangGiu(db, matHangId, baoGiaId));
