import { congPhatSinh, type LaiLo, type LoaiKho, type LoaiNo, type MucQuy, tinhLaiLo } from '@garapro/core';
import { and, between, eq, inArray, type SQL, sql } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';
import { congNo, soQuy, theKho } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { chiPhiLuong } from './luongTinh.ts';

type Loc = (b: { ngay: SQLiteColumn; baoGiaId: SQLiteColumn; xeId: SQLiteColumn; ctLoai: SQLiteColumn; ctId: SQLiteColumn }) => SQL | undefined;

/** Lãi lỗ cộng thẳng từ ba sổ gốc. Lương tính từ bảng lương nên truyền vào riêng. */
export function laiLoTheo(db: Db, loc: Loc, luong = 0): LaiLo {
  const q = db.select({ mucBaoCao: soQuy.mucBaoCao, soTien: sql<number>`sum(${soQuy.soTien})` }).from(soQuy).where(loc(soQuy)).groupBy(soQuy.mucBaoCao).all();
  const k = db.select({ loai: theKho.loai, giaTri: sql<number>`sum(${theKho.giaTri})` }).from(theKho).where(loc(theKho)).groupBy(theKho.loai).all();
  const n = db.select({ loai: congNo.loai, soTien: sql<number>`sum(${congNo.soTien})` }).from(congNo).where(loc(congNo)).groupBy(congNo.loai).all();
  return tinhLaiLo(congPhatSinh({ quy: q as { mucBaoCao: MucQuy; soTien: number }[], kho: k as { loai: LoaiKho; giaTri: number }[], no: n as { loai: LoaiNo; soTien: number }[] }, luong));
}

/** Lãi lỗ của một khoảng ngày. Lương lấy từ bảng lương của đúng những ngày đó. */
export const laiLoKy = (db: Db, tu: string, den: string, luong = chiPhiLuong(db, tu, den)): LaiLo => laiLoTheo(db, (b) => between(b.ngay, tu, den), luong);

/** Lãi của một xe trong một lần sửa. Chưa trừ lương thợ, tiền nhà, điện nước. */
export const laiMotXe = (db: Db, baoGiaId: number): LaiLo => laiLoTheo(db, (b) => and(eq(b.baoGiaId, baoGiaId)));

/** Lãi của một xe, tách phụ tùng bán cho khách và vật tư gara dùng khi làm, để xem ở đơn bán. */
export function laiCuaXe(db: Db, baoGiaId: number) {
  const l = laiMotXe(db, baoGiaId);
  // Khoản chi riêng cho xe nằm trong giá vốn, tách ra để không lẫn với vật tư lấy từ kho.
  const chiXe = -(db.select({ s: sql<number>`coalesce(sum(${soQuy.soTien}), 0)` }).from(soQuy).where(and(eq(soQuy.baoGiaId, baoGiaId), eq(soQuy.mucBaoCao, 'gia_von'))).get()?.s ?? 0);
  const phuTung = -(db.select({ s: sql<number>`coalesce(sum(${theKho.giaTri}), 0)` }).from(theKho).where(and(eq(theKho.baoGiaId, baoGiaId), inArray(theKho.loai, ['ban', 'khach_tra']))).get()?.s ?? 0);
  return { khachTra: l.doanhThu, phuTung, vatTu: l.giaVon - phuTung - chiXe, chiRieng: l.chiPhi + chiXe, thuKhac: l.thuKhac, haoHut: l.haoHut, conLai: l.laiRong };
}
export type LaiCuaXe = ReturnType<typeof laiCuaXe>;
