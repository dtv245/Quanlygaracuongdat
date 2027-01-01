import { cachNgay, congNgay, ngayCua, QtIdHoi, quaHaiNgay, tongBan } from '@garapro/core';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { baoGia, donBan, khach, matHang, nguoiDung, nhanVien, nhatKy, tiepNhan, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { xem } from '../khung/viec.ts';
import { banChinh, type BaoGia, cacBan, choTraLoi, donCuaBaoGia, dongCuaBan, hoSoCua, layBaoGia, tienBaoGia, trangThaiBaoGia } from './baoGia.ts';
import { cocCuaBaoGia, tongCoc } from './coc.ts';
import { trangThaiDon } from './donBanChung.ts';
import { tonKho } from './ghiSo.ts';
import { conDungDuoc, dangGiu, thieuHang } from './giuHang.ts';
import { nccGanNhat } from './muaHangXem.ts';
import { tepCua } from './tep.ts';
import { phieuDangMo } from './tiepNhan.ts';

function tomTat(db: Db, b: BaoGia, homNay: string) {
  const x = db.select().from(xe).where(eq(xe.id, b.xeId)).get();
  const k = db.select().from(khach).where(eq(khach.id, b.khachId)).get();
  const hs = b.loaiKhach === 'bao_hiem' ? hoSoCua(db, b.id) : undefined;
  const bh = hs && db.select().from(khach).where(eq(khach.id, hs.congTyId)).get();
  const ban = banChinh(db, b.id);
  const ps = choTraLoi(db, b.id);
  const don = donCuaBaoGia(db, b.id);
  const trangThai = trangThaiBaoGia(db, b);
  const guiLuc = ps?.guiLuc ?? (b.trangThai === 'cho_duyet' ? ban.guiLuc : null);
  return {
    id: b.id, so: b.so, ngay: b.ngay, xeId: b.xeId, bienSo: x?.bienSo ?? '', dongXe: x?.dongXe ?? '', khach: k?.ten ?? '', dienThoai: k?.dienThoai ?? null, nguoiTra: bh?.ten ?? k?.ten ?? '', loaiKhach: b.loaiKhach,
    tong: tienBaoGia(db, b).tong, trangThai, ban: ban.ban, guiLuc, hieuLuc: b.hieuLuc, henXong: b.henXong, hetHan: b.trangThai === 'cho_duyet' && b.hieuLuc < homNay,
    phatSinhCho: Boolean(ps), coc: tongCoc(db, b.id), thieu: thieuHang(db, b.id).length, don: don ? { id: don.id, so: don.so } : null, tiepNhanId: b.tiepNhanId,
  };
}
export type BaoGiaTom = ReturnType<typeof tomTat>;

/** Các báo giá của một xe, mới nhất trước. */
xem({
  duong: '/bao-gia/cua-xe',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db }, { id }) => db.select().from(baoGia).where(eq(baoGia.xeId, id)).orderBy(desc(baoGia.id)).all().map((b) => ({ id: b.id, so: b.so, ngay: b.ngay, trangThai: trangThaiBaoGia(db, b), tong: tienBaoGia(db, b).tong })),
});

/** Báo giá của một tháng, cộng mọi báo giá cũ hơn chưa xong. */
xem({
  duong: '/bao-gia',
  quyen: 'ca_hai',
  hoi: z.object({ thang: z.string().regex(/^\d{4}-\d{2}$/) }),
  lam: ({ db, homNay }, { thang }) => {
    const ds = db
      .select()
      .from(baoGia)
      .where(sql`substr(${baoGia.ngay}, 1, 7) = ${thang} OR (${inArray(baoGia.trangThai, ['nhap', 'cho_duyet', 'da_duyet'])} AND ${baoGia.id} NOT IN (SELECT ${donBan.baoGiaId} FROM ${donBan} WHERE ${donBan.trangThai} = 'da_ghi' AND ${donBan.baoGiaId} IS NOT NULL))`)
      .orderBy(desc(baoGia.id))
      .limit(500)
      .all()
      .map((b) => tomTat(db, b, homNay));
    const nhac = ds.flatMap((b): { id: number; loai: 'chua_tra_loi' | 'chua_coc'; cau: string }[] => {
      const ngayGui = b.guiLuc ? ngayCua(b.guiLuc) : null;
      if (ngayGui && quaHaiNgay(ngayGui, homNay)) return [{ id: b.id, loai: 'chua_tra_loi', cau: `${b.so} của ${b.khach} gửi ${cachNgay(ngayGui, homNay)} ngày chưa trả lời.` }];
      return b.trangThai === 'cho_hang' && !b.coc ? [{ id: b.id, loai: 'chua_coc', cau: `${b.so} phải mua hàng mà khách chưa đặt cọc.` }] : [];
    });
    return { ds, nhac };
  },
});

/** Hàng của một dòng báo giá đang thế nào: còn bao nhiêu cho phiếu này, giữ được bao nhiêu. */
export const tinhHang = (db: Db, matHangId: number, baoGiaId: number) => ({ ton: tonKho(db, matHangId), giuXeKhac: dangGiu(db, matHangId, baoGiaId), dungDuoc: conDungDuoc(db, matHangId, baoGiaId) });

xem({
  duong: '/bao-gia/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: (nc, { id }) => {
    const { db } = nc;
    const b = layBaoGia(db, id);
    const hs = hoSoCua(db, id);
    const congTy = hs && db.select().from(khach).where(eq(khach.id, hs.congTyId)).get();
    const hang = new Map(db.select().from(matHang).all().map((m) => [m.id, m]));
    const nguoi = (nid: number | null) => (nid ? (db.select().from(nhanVien).where(eq(nhanVien.id, nid)).get()?.ten ?? null) : null);
    const ban = cacBan(db, id).map((v) => {
      const dong = dongCuaBan(db, v.id).map((d) => {
        const m = d.matHangId ? hang.get(d.matHangId) : undefined;
        return { ...d, ma: m?.ma ?? null, giaVon: m?.giaVon ?? null, hang: d.matHangId ? tinhHang(db, d.matHangId, id) : null };
      });
      return { ...v, dong, tien: tongBan(dong, v.chietKhau), nguoiPhatHien: nguoi(v.nguoiPhatHienId), tep: tepCua(nc, 'phat_sinh', v.id) };
    });
    const don = donCuaBaoGia(db, id);
    const donCu = db.select({ id: donBan.id, so: donBan.so }).from(donBan).where(and(eq(donBan.baoGiaId, id), eq(donBan.trangThai, 'da_huy'))).all();
    const tn = b.tiepNhanId ? db.select().from(tiepNhan).where(eq(tiepNhan.id, b.tiepNhanId)).get() : undefined;
    const tep = tepCua(nc, 'bao_gia', id);
    const ganNhat = nccGanNhat(db);
    return {
      baoGia: b,
      ...tomTat(db, b, nc.homNay),
      xe: db.select().from(xe).where(eq(xe.id, b.xeId)).get(),
      chuXe: db.select().from(khach).where(eq(khach.id, b.khachId)).get(),
      hoSo: hs ? { ...hs, congTy: congTy?.ten ?? '', dienThoaiCongTy: congTy?.dienThoai ?? null } : null,
      nguoiLap: db.select().from(nguoiDung).where(eq(nguoiDung.id, b.nguoiId)).get()?.ten ?? '',
      cacBan: ban,
      tien: tienBaoGia(db, b),
      tep: { hong: [...tep.filter((t) => t.nhom === 'hong'), ...(tn ? tepCua(nc, 'tiep_nhan', tn.id).filter((t) => t.nhom === 'hong') : [])], baoLanh: tep.filter((t) => t.nhom === 'bao_lanh'), dongY: tep.filter((t) => t.nhom === 'dong_y') },
      hangThieu: thieuHang(db, id).map((t) => ({ ...t, ma: hang.get(t.matHangId)?.ma ?? '', ten: hang.get(t.matHangId)?.ten ?? '', dvt: hang.get(t.matHangId)?.dvt ?? '', ncc: ganNhat.get(t.matHangId) ?? null })),
      cacCoc: cocCuaBaoGia(db, id),
      donBan: don ? { id: don.id, so: don.so, trangThai: trangThaiDon(db, don) } : null,
      donCu,
      tiepNhan: tn ? { id: tn.id, so: tn.so, trangThai: tn.trangThai } : null,
      /** Phiếu tiếp nhận của lần vào này còn mở, tức là xe còn trong gara. Báo giá lập trước khi xe vào thì chưa gắn phiếu, nên tìm theo xe. */
      phieuMo: tn ? (tn.trangThai === 'dang_o_xuong' ? tn.id : null) : (phieuDangMo(db, b.xeId)?.id ?? null),
      hanMoi: congNgay(nc.homNay, 15),
      nhatKy: db.select().from(nhatKy).where(and(eq(nhatKy.loai, 'bao_gia'), eq(nhatKy.doiTuongId, id))).orderBy(desc(nhatKy.id)).all(),
    };
  },
});

/** Giá lần gần nhất đã báo cho từng công thợ và từng món, để gợi ý khi bỏ trống ô giá. */
xem({
  duong: '/bao-gia/gia-truoc',
  quyen: 'ca_hai',
  hoi: z.object({}),
  lam: ({ db }) => db.$client.prepare(`SELECT d.cong_tho_id congThoId, d.mat_hang_id matHangId, d.don_gia donGia, max(d.id) id FROM bao_gia_dong d WHERE d.don_gia > 0 GROUP BY d.cong_tho_id, d.mat_hang_id`).all() as { congThoId: number | null; matHangId: number | null; donGia: number }[],
});

/** Xe đang ở xưởng, để chọn khi xuất vật tư. */
export const xeOXuong = (nc: NguCanh) =>
  nc.db
    .select({ tiepNhanId: tiepNhan.id, xeId: xe.id, bienSo: xe.bienSo, dongXe: xe.dongXe, khach: khach.ten })
    .from(tiepNhan)
    .innerJoin(xe, eq(xe.id, tiepNhan.xeId))
    .innerJoin(khach, eq(khach.id, tiepNhan.khachId))
    .where(eq(tiepNhan.trangThai, 'dang_o_xuong'))
    .orderBy(asc(tiepNhan.id))
    .all();
xem({ duong: '/tiep-nhan/xe-o-xuong', quyen: 'ca_hai', hoi: z.object({}), lam: (nc) => xeOXuong(nc) });
