import { cachNgay, chiaNhieuBan, QtIdHoi, tienDongBan, tongBan } from '@garapro/core';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { baoHanh, donBan, giaoXe, khach, lanIn, nguoiDung, nhomThuChi, phieuThuChi, quy, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec, xem } from '../khung/viec.ts';
import { banChinh, cacBan, dongCuaBan, hoSoCua, layBaoGia, tongDaDuyet } from './baoGia.ts';
import { dongCuaDon } from './donBan.ts';
import { layDon } from './donBanChung.ts';

/*
 * Dữ liệu cho các bản đưa khách. Mỗi trường được chọn riêng ra ở đây, không trả cả dòng của bảng,
 * nên giá vốn, tồn kho và ghi chú nội bộ không thể lọt sang bản in.
 */
const LOAI_IN = ['bao_gia', 'phieu', 'giao_xe', 'bien_nhan'] as const;
type LoaiIn = (typeof LOAI_IN)[number];
const soLanIn = (db: Db, loai: LoaiIn, id: number): number => db.select().from(lanIn).where(and(eq(lanIn.loai, loai), eq(lanIn.doiTuongId, id))).get()?.soLan ?? 0;

viec({
  duong: '/in/dem',
  ten: 'In phiếu',
  quyen: 'ca_hai',
  schema: z.object({ loai: z.enum(LOAI_IN), id: z.number().int().positive() }),
  lam: (nc, { loai, id }) => {
    const soLan = soLanIn(nc.db, loai, id) + 1;
    nc.db.insert(lanIn).values({ loai, doiTuongId: id, soLan, luc: nc.luc }).onConflictDoUpdate({ target: [lanIn.loai, lanIn.doiTuongId], set: { soLan, luc: nc.luc } }).run();
    return { soLan };
  },
});

const xeVaChu = (nc: NguCanh, xeId: number | null, khachId: number) => {
  const x = xeId ? nc.db.select({ bienSo: xe.bienSo, dongXe: xe.dongXe }).from(xe).where(eq(xe.id, xeId)).get() : undefined;
  const k = nc.db.select({ ten: khach.ten, dienThoai: khach.dienThoai, diaChi: khach.diaChi }).from(khach).where(eq(khach.id, khachId)).get();
  return { xe: x ?? null, khach: k ?? null };
};
const tenNguoi = (db: Db, id: number) => db.select().from(nguoiDung).where(eq(nguoiDung.id, id)).get()?.ten ?? '';

xem({
  duong: '/in/bao-gia',
  quyen: 'ca_hai',
  hoi: z.object({ id: z.coerce.number().int().positive(), ban: z.coerce.number().int().positive().optional() }),
  lam: (nc, { id, ban: banId }) => {
    const { db } = nc;
    const b = layBaoGia(db, id);
    const ban = banId ? cacBan(db, id).find((x) => x.id === banId) : banChinh(db, id);
    if (!ban) throw khongCo('bản báo giá này');
    const dong = dongCuaBan(db, ban.id);
    const hs = hoSoCua(db, id);
    // Bản phát sinh chỉ in phần thêm, tiền chia với bảo hiểm tính ở bản chính.
    const chia = hs && ban.loai === 'chinh' ? chiaNhieuBan([{ chietKhau: ban.chietKhau, dong }], hs.mucTuTra) : null;
    return {
      so: b.so, ngay: b.ngay, hieuLucNgay: cachNgay(b.ngay, b.hieuLuc), soKm: b.soKm, diaChi: b.diaChi, tinhTrang: b.tinhTrang, soKhung: db.select({ soKhung: xe.soKhung }).from(xe).where(eq(xe.id, b.xeId)).get()?.soKhung ?? null, loai: ban.loai, ban: ban.ban, trangThai: b.trangThai === 'da_huy' ? 'da_huy' : ban.trangThai, moTa: ban.moTa, ghiChuKhach: ban.ghiChuKhach, chietKhau: ban.chietKhau,
      ...xeVaChu(nc, b.xeId, b.khachId),
      baoHiem: hs ? (db.select().from(khach).where(eq(khach.id, hs.congTyId)).get()?.ten ?? '') : null,
      dong: dong.map((d) => ({ ten: d.ten, phuongAn: d.phuongAn, xuatXu: d.xuatXu, dvt: d.dvt, soLuong: d.soLuong, donGia: d.donGia, giam: d.giam, mienPhi: d.mienPhi, thanhTien: tienDongBan(d) })),
      tien: tongBan(dong, ban.chietKhau), chia: chia && { baoHiem: chia.baoHiem, khach: chia.khach }, tongMoi: ban.loai === 'phat_sinh' ? tongDaDuyet(db, id) + (ban.trangThai === 'da_duyet' ? 0 : tongBan(dong, ban.chietKhau).tong) : null,
      nguoiLap: tenNguoi(db, ban.nguoiId), soLan: soLanIn(db, 'bao_gia', ban.id), banId: ban.id,
    };
  },
});

xem({
  duong: '/in/phieu',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db }, { id }) => {
    const p = db.select({ p: phieuThuChi, quy: quy.ten, loaiQuy: quy.loai, nhom: nhomThuChi.ten }).from(phieuThuChi).innerJoin(quy, eq(quy.id, phieuThuChi.quyId)).innerJoin(nhomThuChi, eq(nhomThuChi.id, phieuThuChi.nhomId)).where(eq(phieuThuChi.id, id)).get();
    if (!p) throw khongCo('phiếu này');
    const x = p.p;
    const don = x.nguonLoai === 'don_ban' ? db.select().from(donBan).where(eq(donBan.id, x.nguonId)).get() : undefined;
    return {
      so: x.so, chieu: x.chieu, ngay: x.ngay, luc: x.luc, doiTuong: x.doiTuong, dienGiai: x.dienGiai, soTien: x.soTien, maGiaoDich: x.maGiaoDich, trangThai: x.trangThai, quy: p.quy, loaiQuy: p.loaiQuy, nhom: p.nhom, choPhieu: x.nguonLoai === 'phieu' ? null : x.nguonSo,
      bienSo: don?.xeId ? (db.select().from(xe).where(eq(xe.id, don.xeId)).get()?.bienSo ?? null) : null, nguoiLap: tenNguoi(db, x.nguoiId), soLan: soLanIn(db, 'phieu', id),
    };
  },
});

xem({
  duong: '/in/giao-xe',
  quyen: 'ca_hai',
  hoi: z.object({ donBanId: z.coerce.number().int().positive() }),
  lam: (nc, { donBanId }) => {
    const { db } = nc;
    const d = layDon(db, donBanId);
    const g = db.select().from(giaoXe).where(eq(giaoXe.donBanId, donBanId)).get();
    if (!g) throw khongCo('phiếu giao xe này');
    const bh = db.select().from(baoHanh).where(eq(baoHanh.donBanId, donBanId)).all();
    // Khách đã từ chối phần phát sinh thì vẫn ghi lại là gara có báo.
    const daBao = d.baoGiaId ? cacBan(db, d.baoGiaId).filter((b) => b.loai === 'phat_sinh' && b.trangThai === 'tu_choi').flatMap((b) => dongCuaBan(db, b.id).map((x) => x.ten)) : [];
    return {
      so: d.so, trangThai: d.trangThai, giaoLuc: g.giaoLuc, nguoiNhan: g.nguoiNhan, dienThoaiNhan: g.dienThoaiNhan, soKm: g.soKm, phuTungCu: g.phuTungCu, kiemTra: g.kiemTra, ...xeVaChu(nc, d.xeId, d.khachId), tong: d.tong,
      dong: dongCuaDon(db, donBanId).map((x) => ({ ten: x.ten, dvt: x.dvt, soLuong: x.soLuong, denNgay: bh.find((y) => y.donBanDongId === x.id)?.denNgay ?? null })),
      daBao, nguoiLap: tenNguoi(db, g.nguoiId), soLan: soLanIn(db, 'giao_xe', g.id), giaoXeId: g.id,
    };
  },
});
