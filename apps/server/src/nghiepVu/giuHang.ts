import { CAU_MUA, dinhDangSoLuong, type Kho } from '@garapro/core';
import { and, eq, ne, sql } from 'drizzle-orm';
import { giuHang, type matHang } from '../db/bang.ts';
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

/**
 * Lấy hàng ra khỏi kho: kiểm còn đủ, chưa giữ cho xe khác, rồi chia vào từng kho.
 * Lấy ở kho chính của mặt hàng trước, thiếu mới lấy sang kho kia.
 */
export function lieuKho(nc: NguCanh, m: typeof matHang.$inferSelect, soLuong: number, o: string, baoGiaId = 0): { kho: Kho; soLuong: number }[] {
  const kia: Kho = m.kho === 'son_go' ? 'phu_tung' : 'son_go';
  const con = { [m.kho]: Math.max(0, tonKho(nc.db, m.id, m.kho)), [kia]: Math.max(0, tonKho(nc.db, m.id, kia)) } as Record<Kho, number>;
  const ton = con[m.kho] + con[kia];
  const giu = dangGiu(nc.db, m.id, baoGiaId);
  if (soLuong > ton) nc.loi(o, CAU_MUA.khoThieu(dinhDangSoLuong(ton), dinhDangSoLuong(soLuong - ton)));
  else if (soLuong > ton - giu) nc.loi(o, CAU_MUA.khoGiu(dinhDangSoLuong(ton), dinhDangSoLuong(Math.min(giu, ton))));
  const chinh = Math.min(soLuong, con[m.kho]);
  return [{ kho: m.kho, soLuong: chinh }, { kho: kia, soLuong: soLuong - chinh }].filter((x) => x.soLuong > 0);
}
