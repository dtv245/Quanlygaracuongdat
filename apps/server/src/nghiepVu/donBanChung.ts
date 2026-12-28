import type { TrangThaiDon } from '@garapro/core';
import { and, asc, eq, sql } from 'drizzle-orm';
import { congNo, donBan, khach, khoanNo, quy } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import type { ChungTu } from './ghiSo.ts';

export type DonBan = typeof donBan.$inferSelect;
export const layDon = (db: Db, id: number): DonBan => {
  const d = db.select().from(donBan).where(eq(donBan.id, id)).get();
  if (!d) throw khongCo('đơn bán này');
  return d;
};
export const ctDon = (d: DonBan): ChungTu => ({ loai: 'don_ban', id: d.id, so: d.so });

/** Mỗi người trả của đơn là một khoản phải thu: khách, và công ty bảo hiểm nếu có. */
export const khoanCuaDon = (db: Db, donId: number) =>
  db
    .select({
      id: khoanNo.id, khachId: khoanNo.khachId, ten: sql<string>`coalesce(${khach.ten}, '')`, loaiKhach: khach.loai, dienThoai: khach.dienThoai, hanTra: khoanNo.hanTra,
      con: sql<number>`coalesce(sum(${congNo.soTien}), 0)`,
      /** Số người này phải trả theo đơn, đã trừ hàng trả lại và phần gara đã giảm. */
      phaiTra: sql<number>`coalesce(sum(CASE WHEN ${congNo.loai} IN ('ban', 'khach_tra_hang', 'giam_no', 'chuyen_no') THEN ${congNo.soTien} ELSE 0 END), 0)`,
    })
    .from(khoanNo)
    .leftJoin(congNo, eq(congNo.khoanId, khoanNo.id))
    .leftJoin(khach, eq(khach.id, khoanNo.khachId))
    .where(and(eq(khoanNo.so, 'phai_thu'), eq(khoanNo.gocLoai, 'don_ban'), eq(khoanNo.gocId, donId)))
    .groupBy(khoanNo.id)
    .orderBy(asc(khoanNo.id))
    .all();
export type KhoanDon = ReturnType<typeof khoanCuaDon>[number];

/** Còn người chưa trả mà cũng chưa hẹn ngày trả. Khi đó chưa giao xe được. */
export const chuaThuXong = (db: Db, donId: number): boolean => khoanCuaDon(db, donId).some((k) => k.con > 0 && !k.hanTra);

export function trangThaiDon(db: Db, d: DonBan): TrangThaiDon {
  if (d.trangThai === 'da_huy') return 'da_huy';
  const k = khoanCuaDon(db, d.id);
  if (k.some((x) => x.con > 0 && !x.hanTra)) return 'cho_thu';
  return k.some((x) => x.con > 0) ? 'con_no' : 'thu_du';
}

const TEN_QUY_THE = 'Tiền thẻ chờ về';
/**
 * Tiền quẹt thẻ sau 1 đến 2 ngày mới về tài khoản, nên nằm ở một quỹ riêng để số dư ngân hàng hôm nay không bị cộng nhầm.
 * Khi tiền về thì chuyển quỹ sang tài khoản thật.
 */
export function quyThe(nc: NguCanh): typeof quy.$inferSelect {
  const cu = nc.db.select().from(quy).where(eq(quy.ten, TEN_QUY_THE)).get();
  return cu ?? nc.db.insert(quy).values({ ten: TEN_QUY_THE, loai: 'ngan_hang' }).returning().get();
}

/** Nợ đã quá hạn của một khách, để hỏi lại trước khi cho nợ thêm. Trả về cả tổng đang nợ. */
export function noQuaHan(db: Db, khachId: number, homNay: string) {
  const ds = db
    .select({ gocSo: khoanNo.gocSo, hanTra: khoanNo.hanTra, con: sql<number>`coalesce(sum(${congNo.soTien}), 0)` })
    .from(khoanNo)
    .innerJoin(congNo, eq(congNo.khoanId, khoanNo.id))
    .where(and(eq(khoanNo.so, 'phai_thu'), eq(khoanNo.khachId, khachId)))
    .groupBy(khoanNo.id)
    .orderBy(asc(khoanNo.hanTra), asc(khoanNo.id))
    .all()
    .filter((k) => k.con > 0);
  return { quaHan: ds.filter((k) => k.hanTra !== null && k.hanTra < homNay) as { gocSo: string; hanTra: string; con: number }[], tongNo: ds.reduce((t, k) => t + k.con, 0) };
}
