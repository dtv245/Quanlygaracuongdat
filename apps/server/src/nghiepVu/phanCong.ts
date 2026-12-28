import { dinhDangNgayGioNgan, lucTu, QtPhanCong, TRANG_THAI_VIEC, VI_SAO_KHOA } from '@garapro/core';
import { asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { baoGia, nhanVien, phanCong, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import { viec, xem } from '../khung/viec.ts';
import { donCuaBaoGia } from './baoGia.ts';

const tenTho = (db: Db, id: number | null) => (id ? (db.select().from(nhanVien).where(eq(nhanVien.id, id)).get()?.ten ?? '') : 'chưa có thợ');

/** Giao việc, đổi thợ, báo xong. Chỉ để biết ai làm xe nào, không dùng để tính lương. */
viec({
  duong: '/phan-cong/luu',
  ten: 'Phân công việc',
  quyen: 'ca_hai',
  schema: QtPhanCong,
  lam: (nc, dl) => {
    const { db } = nc;
    const cu = dl.id ? db.select().from(phanCong).where(eq(phanCong.id, dl.id)).get() : undefined;
    if (dl.id && !cu) throw khongCo('việc này');
    if (dl.thoId && dl.thoId !== cu?.thoId && !db.select().from(nhanVien).where(eq(nhanVien.id, dl.thoId)).get()?.hoatDong) nc.loi('thoId', 'Chọn thợ');
    if (dl.henXong && dl.henXong !== cu?.henXong && lucTu(dl.henXong) <= nc.luc) nc.loi('henXong', 'Giờ này đã qua');
    if (cu?.baoGiaId && cu.trangThai === 'da_xong' && dl.trangThai !== 'da_xong' && donCuaBaoGia(db, cu.baoGiaId)) throw new LoiNghiepVu('DA_CO_DON', VI_SAO_KHOA.daGhiSo, { tieuDe: 'Việc này đã lên đơn bán' });
    nc.dungNeuLoi();
    const cot = { thoId: dl.thoId, henXong: dl.henXong, trangThai: dl.trangThai, xongLuc: dl.trangThai === 'da_xong' ? (cu?.xongLuc ?? nc.luc) : null };
    if (cu) {
      db.update(phanCong).set(cot).where(eq(phanCong.id, cu.id)).run();
      const doi = [
        cu.thoId !== dl.thoId && `thợ ${tenTho(db, cu.thoId)} thành ${tenTho(db, dl.thoId)}`,
        cu.trangThai !== dl.trangThai && `${TRANG_THAI_VIEC[cu.trangThai].toLowerCase()} thành ${TRANG_THAI_VIEC[dl.trangThai].toLowerCase()}`,
        cu.henXong !== dl.henXong && `hẹn xong ${dl.henXong ? dinhDangNgayGioNgan(dl.henXong) : 'để trống'}`,
      ].filter(Boolean);
      nc.ghi('Phân công việc', { loai: cu.baoGiaId ? 'bao_gia' : 'xe', id: cu.baoGiaId ?? cu.xeId, truocSau: `${cu.viec}: ${doi.join(', ') || 'không đổi gì'}` });
      return { id: cu.id };
    }
    const x = db.select().from(xe).where(eq(xe.id, dl.xeId ?? 0)).get();
    if (!x) throw khongCo('xe này');
    const p = db.insert(phanCong).values({ ...cot, xeId: x.id, viec: dl.viec as string, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    nc.ghi('Thêm việc cho thợ', { loai: 'xe', id: x.id, truocSau: `${x.bienSo}, ${dl.viec}, ${tenTho(db, dl.thoId)}` });
    return { id: p.id };
  },
});

export const cacViec = (db: Db, loc?: { baoGiaId?: number }) =>
  db
    .select({
      id: phanCong.id, xeId: phanCong.xeId, bienSo: xe.bienSo, dongXe: xe.dongXe, baoGiaId: phanCong.baoGiaId, baoGiaDongId: phanCong.baoGiaDongId, baoGia: baoGia.so, viec: phanCong.viec, ghiChu: phanCong.ghiChu,
      thoId: phanCong.thoId, tho: nhanVien.ten, henXong: phanCong.henXong, trangThai: phanCong.trangThai, xongLuc: phanCong.xongLuc,
    })
    .from(phanCong)
    .innerJoin(xe, eq(xe.id, phanCong.xeId))
    .leftJoin(baoGia, eq(baoGia.id, phanCong.baoGiaId))
    .leftJoin(nhanVien, eq(nhanVien.id, phanCong.thoId))
    .where(loc?.baoGiaId ? eq(phanCong.baoGiaId, loc.baoGiaId) : undefined)
    .orderBy(asc(phanCong.id))
    .all();
export type ViecXem = ReturnType<typeof cacViec>[number];

/** Việc chưa xong, và việc xong trong 7 ngày gần đây. */
xem({
  duong: '/phan-cong',
  quyen: 'ca_hai',
  hoi: z.object({}),
  lam: ({ db, luc }) => cacViec(db).filter((v) => v.trangThai !== 'da_xong' || (v.xongLuc ?? 0) > luc - 7 * 86_400_000).toSorted((a, b) => (a.henXong ?? '9').localeCompare(b.henXong ?? '9') || a.id - b.id),
});
export const demViecDangLam = (db: Db) => new Map(db.select({ id: phanCong.thoId, n: sql<number>`count(*)` }).from(phanCong).where(sql`${phanCong.trangThai} <> 'da_xong' AND ${phanCong.thoId} IS NOT NULL`).groupBy(phanCong.thoId).all().map((d) => [d.id as number, d.n]));
