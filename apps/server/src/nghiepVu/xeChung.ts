import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { khach, kiemXeDong, tiepNhan, xe, xeRaTam } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import type { NguCanh } from '../khung/nguCanh.ts';

export type RaTam = typeof xeRaTam.$inferSelect;
/** Lần ra tạm chưa về của một phiếu nhận xe. */
export const raTamDangMo = (db: Db, tiepNhanId: number): RaTam | undefined => db.select().from(xeRaTam).where(and(eq(xeRaTam.tiepNhanId, tiepNhanId), isNull(xeRaTam.veLuc))).get();

/** Mọi xe đang ở trong gara, kể cả xe ra tạm. Xe vào trước đứng trước. */
export const xeTrongGara = (db: Db) => {
  const raTam = new Map(db.select().from(xeRaTam).where(isNull(xeRaTam.veLuc)).all().map((r) => [r.tiepNhanId, r]));
  return db
    .select({ tiepNhanId: tiepNhan.id, so: tiepNhan.so, luc: tiepNhan.luc, soKm: tiepNhan.soKm, xeId: xe.id, bienSo: xe.bienSo, dongXe: xe.dongXe, soKhung: xe.soKhung, khachId: khach.id, khach: khach.ten, dienThoai: khach.dienThoai })
    .from(tiepNhan)
    .innerJoin(xe, eq(xe.id, tiepNhan.xeId))
    .innerJoin(khach, eq(khach.id, tiepNhan.khachId))
    .where(eq(tiepNhan.trangThai, 'dang_o_xuong'))
    .orderBy(asc(tiepNhan.luc), asc(tiepNhan.id))
    .all()
    .map((x) => ({ ...x, raTam: raTam.get(x.tiepNhanId) ?? null }));
};
export type XeTrongGara = ReturnType<typeof xeTrongGara>[number];

/** Chỗ lệch của lần kiểm xe tự hết khi xe đó được nhận, giao, cho ra tạm. Ghi lại đã xử lý ra sao. */
export function xuLyLech(nc: NguCanh, dong: { tiepNhanId: number } | { bienSo: string }, xuLy: string): void {
  const noi = 'tiepNhanId' in dong ? and(eq(kiemXeDong.ketQua, 'khong_thay'), eq(kiemXeDong.tiepNhanId, dong.tiepNhanId)) : and(eq(kiemXeDong.ketQua, 'xe_la'), eq(kiemXeDong.bienSo, dong.bienSo));
  nc.db.update(kiemXeDong).set({ xuLy, xuLyLuc: nc.luc, xuLyNguoi: nc.nguoi.ten }).where(and(isNull(kiemXeDong.xuLy), noi)).run();
}
/** Các chỗ lệch chưa ai xử lý. */
export const lechChuaXuLy = (db: Db) => db.select().from(kiemXeDong).where(and(isNull(kiemXeDong.xuLy), inArray(kiemXeDong.ketQua, ['khong_thay', 'xe_la']))).orderBy(asc(kiemXeDong.id)).all();
