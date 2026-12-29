import { CAU, CAU_LUONG, cuoiThang, dauThang, dinhDangNgay, LOAI_CONG, ngay, QtChamCong, thang, thangCua } from '@garapro/core';
import { and, asc, between, eq, inArray, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { chamCong, nhanVien } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo } from '../khung/loi.ts';
import { viec, xem } from '../khung/viec.ts';
import { quyTac } from './caiDat.ts';
import { bangLuong, lanTra, thangChuaTra } from './luongTinh.ts';

viec({
  duong: '/cham-cong/luu',
  ten: 'Chấm công',
  quyen: 'ca_hai',
  schema: QtChamCong,
  lam: (nc, { ngay: ng, dong }) => {
    const { db } = nc;
    if (ng > nc.homNay) nc.loi('ngay', CAU.chuaToi);
    const nuaNgay = quyTac(db).congNuaNgay;
    const doi: string[] = [];
    dong.forEach((d, i) => {
      const n = db.select().from(nhanVien).where(eq(nhanVien.id, d.nhanVienId)).get();
      if (!n) throw khongCo('nhân viên này');
      const o = and(eq(chamCong.nhanVienId, n.id), eq(chamCong.ngay, ng));
      const cu = db.select().from(chamCong).where(o).get();
      if (cu ? cu.loai === d.loai && cu.ghiChu === d.ghiChu : d.loai === 'bo') return;
      if (lanTra(db, n.id, thangCua(ng))) return nc.loi(`dong.${i}.loai`, CAU_LUONG.daNhan(n.ten, thangCua(ng)));
      if (d.loai === 'bo') db.delete(chamCong).where(o).run();
      else {
        const moi = { loai: d.loai, soCong: d.loai === 'ca_ngay' ? 1000 : d.loai === 'nua_ngay' ? nuaNgay : 0, ghiChu: d.ghiChu, luc: nc.luc, nguoiId: nc.nguoi.id };
        db.insert(chamCong).values({ nhanVienId: n.id, ngay: ng, ...moi }).onConflictDoUpdate({ target: [chamCong.nhanVienId, chamCong.ngay], set: moi }).run();
      }
      const viet = (l: string | undefined) => (l && l !== 'bo' ? LOAI_CONG[l as keyof typeof LOAI_CONG].toLowerCase() : 'để trống');
      doi.push(`${n.ten} ${cu ? `${viet(cu.loai)} thành ` : ''}${viet(d.loai)}${d.ghiChu ? ` (${d.ghiChu})` : ''}`);
    });
    nc.dungNeuLoi();
    if (doi.length) nc.ghi(`Chấm công ngày ${dinhDangNgay(ng)}`, { loai: 'cham_cong', ...(dong.length === 1 && dong[0] ? { id: dong[0].nhanVienId } : {}), truocSau: doi.join(', ') });
    return { soDoi: doi.length };
  },
});

/** Bảng công một tháng: mỗi người một hàng, mỗi ngày một ô. */
xem({
  duong: '/cham-cong',
  quyen: 'ca_hai',
  hoi: z.object({ thang: thang() }),
  lam: ({ db, homNay }, h) => {
    const cham = db.select().from(chamCong).where(between(chamCong.ngay, dauThang(h.thang), cuoiThang(h.thang))).all();
    return {
      thang: h.thang, ngayNghi: quyTac(db).ngayNghi,
      nguoi: bangLuong(db, h.thang).dong.map((n) => ({
        id: n.id, ten: n.ten, viTri: n.viTri, hoatDong: n.hoatDong, daTra: Boolean(n.tra), thangSau: thangChuaTra(db, n.id, thangCua(homNay)), tong: n.congCham, tinhLuong: n.soCong,
        o: Object.fromEntries(cham.filter((c) => c.nhanVienId === n.id).map((c) => [c.ngay, { loai: c.loai, ghiChu: c.ghiChu }])),
      })),
    };
  },
});

/** Ai nghỉ, ai làm nửa ngày trong một ngày, để cảnh báo khi giao việc hoặc xuất kho. */
export const nghiNgay = (db: Db, ng: string) =>
  db.select({ nhanVienId: chamCong.nhanVienId, loai: chamCong.loai }).from(chamCong).where(and(eq(chamCong.ngay, ng), ne(chamCong.loai, 'ca_ngay'))).orderBy(asc(chamCong.nhanVienId)).all();
xem({ duong: '/cham-cong/nghi', quyen: 'ca_hai', hoi: z.object({ ngay: ngay() }), lam: ({ db }, h) => nghiNgay(db, h.ngay) });

/** Những người đã có ngày công, để khóa nút Xóa. */
export const coNgayCong = (db: Db, ids: number[]) => new Set(ids.length ? db.select({ id: sql<number>`DISTINCT ${chamCong.nhanVienId}` }).from(chamCong).where(inArray(chamCong.nhanVienId, ids)).all().map((x) => x.id) : []);
