import {
  boDau, cachNgay, CAU_THU, congNgay, denLucNhac, dinhDangNgay, dinhDangTien, kyDauTien, kyDungLai, kyToi, ngayCuaKy, NHOM_CO_SAN, QtDinhKy, QtDinhKyDung, QtId, vietLap,
} from '@garapro/core';
import { and, asc, eq, isNotNull } from 'drizzle-orm';
import { khoanDinhKy, nhomThuChi, phieuThuChi, quy } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import { KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { doiThanh } from './chung.ts';
import { soDuQuy } from './ghiSo.ts';
import { layQuy } from './quy.ts';

type DinhKy = typeof khoanDinhKy.$inferSelect;
const lay = (db: Db, id: number): DinhKy => {
  const d = db.select().from(khoanDinhKy).where(eq(khoanDinhKy.id, id)).get();
  if (!d) throw khongCo('khoản định kỳ này');
  return d;
};

function tinhTrang(d: DinhKy, ngay: string, homNay: string): { cau: string; muc: 'tot' | 'nhac' | 'loi' | 'thuong' } {
  if (!d.hoatDong) return { cau: 'Tạm dừng', muc: 'thuong' };
  const con = cachNgay(homNay, ngay);
  if (con < 0) return { cau: `Quá hạn ${-con} ngày`, muc: 'loi' };
  if (con === 0) return { cau: 'Đến hạn hôm nay', muc: 'nhac' };
  return con <= Math.max(d.nhacTruoc, 7) ? { cau: `Còn ${con} ngày`, muc: 'nhac' } : { cau: 'Chưa đến hạn', muc: 'thuong' };
}

/** Các khoản định kỳ kèm kỳ tới. Chỉ nhắc và điền sẵn phiếu chi, không khoản nào tự trừ tiền. */
export function moiDinhKy(db: Db, homNay: string) {
  const phieu = db.select().from(phieuThuChi).where(and(isNotNull(phieuThuChi.dinhKyId), eq(phieuThuChi.trangThai, 'da_ghi'))).orderBy(asc(phieuThuChi.ngay), asc(phieuThuChi.id)).all();
  return db
    .select({ d: khoanDinhKy, nhom: nhomThuChi.ten, quy: quy.ten })
    .from(khoanDinhKy)
    .innerJoin(nhomThuChi, eq(nhomThuChi.id, khoanDinhKy.nhomId))
    .innerJoin(quy, eq(quy.id, khoanDinhKy.quyId))
    .all()
    .map(({ d, ...ten }) => {
      const cua = phieu.filter((p) => p.dinhKyId === d.id);
      const ky = kyToi(d, new Set(cua.flatMap((p) => (p.ky ? [p.ky] : []))));
      const ngay = ngayCuaKy(ky, d.ngayTra);
      return { ...d, ...ten, lap: vietLap(d), ky, ngay, tinhTrang: tinhTrang(d, ngay, homNay), lanTruoc: cua.at(-1)?.soTien ?? null, soPhieu: cua.length, soDuQuy: soDuQuy(db, d.quyId), nhac: denLucNhac({ hoatDong: d.hoatDong, ngay, nhacTruoc: d.nhacTruoc, nhacTu: d.nhacTu }, homNay) };
    })
    .toSorted((a, b) => Number(b.hoatDong) - Number(a.hoatDong) || a.ngay.localeCompare(b.ngay));
}
export type DinhKyDs = ReturnType<typeof moiDinhKy>[number];

xem({ duong: '/dinh-ky', quyen: 'ca_hai', hoi: KHONG_CO_DL, lam: (nc) => moiDinhKy(nc.db, nc.homNay) });

viec({
  duong: '/dinh-ky/luu',
  ten: 'Lưu khoản định kỳ',
  quyen: 'ca_hai',
  schema: QtDinhKy,
  lam: (nc, { id, kyDau: chonKy, ...dl }) => {
    const { db } = nc;
    const cu = id ? lay(db, id) : undefined;
    if (db.select().from(khoanDinhKy).all().some((d) => d.id !== id && boDau(d.ten) === boDau(dl.ten))) nc.loi('ten', CAU_THU.trungDinhKy);
    const n = db.select().from(nhomThuChi).where(eq(nhomThuChi.id, dl.nhomId)).get();
    if (n?.chieu !== 'chi' || (!n.hoatDong && n.id !== cu?.nhomId) || (n.ma && NHOM_CO_SAN.includes(n.ma))) nc.loi('nhomId', CAU_THU.chonNhomChi);
    const q = layQuy(db, dl.quyId);
    if (!q?.hoatDong) nc.loi('quyId', 'Chọn quỹ');
    // Khoản hằng quý, hằng năm trả vào tháng nào thì phải chọn. Hằng tháng thì tự tính kỳ gần nhất chưa qua.
    const giuNhip = cu && cu.lapLai === dl.lapLai;
    const kyDau = (dl.lapLai !== 'thang' && chonKy) || (giuNhip ? cu.kyDau : kyDauTien(nc.homNay, dl.ngayTra));
    nc.dungNeuLoi();
    const dong = { ...dl, kyDau, nhacTu: null };
    const ngayDau = ngayCuaKy(kyDau, dl.ngayTra);
    if (cu) {
      db.update(khoanDinhKy).set(dong).where(eq(khoanDinhKy.id, cu.id)).run();
      nc.ghi('Sửa khoản định kỳ', { loai: 'dinh_ky', id: cu.id, truocSau: `${cu.ten}: ${doiThanh(cu, dong, { ten: 'tên', soTien: ['số tiền', (v: number | null) => (v === null ? 'thay đổi mỗi kỳ' : dinhDangTien(v))], ngayTra: 'ngày trả', nhacTruoc: 'số ngày nhắc trước', nguoiNhan: 'người nhận' }) || (cu.nhomId !== dl.nhomId || cu.quyId !== dl.quyId || cu.lapLai !== dl.lapLai ? 'đổi nhóm, quỹ hoặc kỳ lặp' : 'không đổi gì')}` });
      return { id: cu.id, ngay: ngayDau, nhacTu: congNgay(ngayDau, -dl.nhacTruoc) };
    }
    const m = db.insert(khoanDinhKy).values({ ...dong, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    nc.ghi('Thêm khoản định kỳ', { loai: 'dinh_ky', id: m.id, truocSau: `${m.ten}, ${m.soTien === null ? 'số tiền thay đổi mỗi kỳ' : dinhDangTien(m.soTien)}, ${vietLap(m).toLowerCase()} từ ${q?.ten}. Kỳ đầu tiên ${dinhDangNgay(ngayDau)}` });
    return { id: m.id, ngay: ngayDau, nhacTu: congNgay(ngayDau, -dl.nhacTruoc) };
  },
});

viec({
  duong: '/dinh-ky/dung',
  ten: 'Tạm dừng khoản định kỳ',
  quyen: 'ca_hai',
  schema: QtDinhKyDung,
  lam: (nc, { id, hoatDong }) => {
    const d = lay(nc.db, id);
    // Dùng lại thì tính từ kỳ gần nhất chưa qua, các kỳ trong lúc tạm dừng không bị nhắc trả bù.
    nc.db.update(khoanDinhKy).set({ hoatDong, nhacTu: null, ...(hoatDong && !d.hoatDong ? { kyDau: kyDungLai(d, nc.homNay) } : {}) }).where(eq(khoanDinhKy.id, id)).run();
    nc.ghi(hoatDong ? 'Dùng lại khoản định kỳ' : 'Tạm dừng khoản định kỳ', { loai: 'dinh_ky', id, truocSau: d.ten });
    return { id };
  },
});

viec({
  duong: '/dinh-ky/nhac-mai',
  ten: 'Nhắc lại ngày mai',
  quyen: 'ca_hai',
  schema: QtId,
  lam: (nc, { id }) => {
    const d = lay(nc.db, id);
    nc.db.update(khoanDinhKy).set({ nhacTu: congNgay(nc.homNay, 1) }).where(eq(khoanDinhKy.id, id)).run();
    nc.ghi('Nhắc lại ngày mai', { loai: 'dinh_ky', id, truocSau: d.ten });
    return { id };
  },
});

viec({
  duong: '/dinh-ky/xoa',
  ten: 'Xóa khoản định kỳ',
  quyen: 'ca_hai',
  schema: QtId,
  lam: (nc, { id }) => {
    const d = lay(nc.db, id);
    if (nc.db.select({ id: phieuThuChi.id }).from(phieuThuChi).where(eq(phieuThuChi.dinhKyId, id)).get()) throw new LoiNghiepVu('DANG_DUNG', CAU_THU.coPhieuKy);
    nc.db.delete(khoanDinhKy).where(eq(khoanDinhKy.id, id)).run();
    nc.ghi('Xóa khoản định kỳ', { loai: 'dinh_ky', id, truocSau: d.ten });
    return { id };
  },
});
