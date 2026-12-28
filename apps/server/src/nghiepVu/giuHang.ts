import { CAU_MUA, dinhDangSoLuong, type Kho } from '@garapro/core';
import { and, asc, eq, lt, ne, sql } from 'drizzle-orm';
import { giuHang, type matHang } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { tonKho } from './ghiSo.ts';

/**
 * Giữ hàng cho xe đã duyệt báo giá. Gọi lại thì thay bằng danh sách mới, món đã giữ vẫn giữ chỗ cũ trong hàng chờ.
 * Giữ cả món đang hết, để hàng về là dành cho xe này trước.
 */
export function giuCho(nc: NguCanh, baoGiaId: number, dong: { matHangId: number; soLuong: number }[]): void {
  const can = new Map<number, number>();
  for (const d of dong) can.set(d.matHangId, (can.get(d.matHangId) ?? 0) + d.soLuong);
  for (const g of nc.db.select().from(giuHang).where(eq(giuHang.baoGiaId, baoGiaId)).all()) if (!can.has(g.matHangId)) nc.db.delete(giuHang).where(eq(giuHang.id, g.id)).run();
  for (const [matHangId, soLuong] of can) nc.db.insert(giuHang).values({ baoGiaId, matHangId, soLuong }).onConflictDoUpdate({ target: [giuHang.baoGiaId, giuHang.matHangId], set: { soLuong } }).run();
}

export const boGiu = (nc: NguCanh, baoGiaId: number): void => void nc.db.delete(giuHang).where(eq(giuHang.baoGiaId, baoGiaId)).run();

/** Số đang giữ cho các xe khác. Báo giá đã giữ món này rồi thì chỉ phải nhường xe giữ trước nó. */
export function dangGiu(db: Db, matHangId: number, truBaoGia = 0): number {
  const minh = truBaoGia ? db.select().from(giuHang).where(and(eq(giuHang.matHangId, matHangId), eq(giuHang.baoGiaId, truBaoGia))).get() : undefined;
  return db.select({ s: sql<number>`coalesce(sum(${giuHang.soLuong}), 0)` }).from(giuHang).where(and(eq(giuHang.matHangId, matHangId), ne(giuHang.baoGiaId, truBaoGia), minh ? lt(giuHang.id, minh.id) : undefined)).get()?.s ?? 0;
}

/** Các món một báo giá đang cần mà kho chưa đủ. */
export const thieuHang = (db: Db, baoGiaId: number): { matHangId: number; can: number; con: number; thieu: number }[] =>
  db
    .select()
    .from(giuHang)
    .where(eq(giuHang.baoGiaId, baoGiaId))
    .orderBy(asc(giuHang.id))
    .all()
    .map((g) => {
      const con = conDungDuoc(db, g.matHangId, baoGiaId);
      return { matHangId: g.matHangId, can: g.soLuong, con, thieu: g.soLuong - con };
    })
    .filter((x) => x.thieu > 0);

/** Báo giá có đang cần món này không, kể cả khi kho đã đủ cho xe đó. */
export const dangCanMon = (db: Db, baoGiaId: number, matHangId: number): boolean => Boolean(db.select().from(giuHang).where(and(eq(giuHang.baoGiaId, baoGiaId), eq(giuHang.matHangId, matHangId))).get());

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
