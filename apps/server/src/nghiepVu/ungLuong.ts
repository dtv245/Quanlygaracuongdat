import { CAU_LUONG, cong, cuoiThang, dauThang, dinhDangTien as tien, ngay, QtGhiChuUng, QtHuy, QtIdHoi, QtUngLuong, tenGoi, thang, thangCua, vietThang } from '@garapro/core';
import { and, between, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { khoanNo, nhanVien, phieuThuChi, quy, ungLuong } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import { viec, xem } from '../khung/viec.ts';
import { conNo, ghiSo, huySo, moKhoan } from './ghiSo.ts';
import { luongMotNguoi, thangChuaTra } from './luongTinh.ts';
import { kiemNgay } from './ngaySo.ts';
import { capSo, soTiepTheo } from './soChungTu.ts';

/** Lương người này đã có đến hôm nay, sau khi trừ các lần ứng trước. Tháng đã trả rồi thì sang tháng sau. */
function tamTinh(db: Db, nhanVienId: number, ng: string) {
  const t = thangChuaTra(db, nhanVienId, thangCua(ng));
  return { thang: t, tamTinh: Math.max(luongMotNguoi(db, nhanVienId, t).conNhan, 0) };
}
xem({
  duong: '/ung-luong/tam-tinh',
  quyen: 'ca_hai',
  hoi: z.object({ nhanVienId: z.coerce.number().int().positive(), ngay: ngay() }),
  lam: ({ db }, h) => tamTinh(db, h.nhanVienId, h.ngay),
});

viec({
  duong: '/ung-luong/luu',
  ten: 'Lập phiếu ứng lương',
  quyen: 'ca_hai',
  schema: QtUngLuong,
  lam: (nc, dl) => {
    const { db } = nc;
    const n = db.select().from(nhanVien).where(eq(nhanVien.id, dl.nhanVienId)).get();
    if (!n) throw khongCo('nhân viên này');
    if (!n.hoatDong) nc.loi('nhanVienId', 'Chọn nhân viên');
    kiemNgay(nc, dl.ngay);
    nc.dungNeuLoi();
    const { thang: t, tamTinh: co } = tamTinh(db, n.id, dl.ngay);
    if (dl.soTien > co) nc.canhBao({ ma: 'UNG_QUA', o: 'soTien', tieuDe: 'Ứng nhiều hơn lương đang có', ngan: `Lương ${vietThang(t)} mới có ${tien(co)}`, noiDung: `Lương ${vietThang(t)} của ${tenGoi(n.ten)} đến hôm nay là ${tien(co)}. Tháng này trừ chưa hết thì phần còn lại chuyển sang tháng sau.`, nutTiep: 'Vẫn ứng', nutLui: 'Sửa số tiền' });
    const so = capSo(db, 'TU');
    const khoanId = moKhoan(nc, { so: 'ung_luong', nhanVienId: n.id, gocLoai: 'ung_luong', gocId: 0, gocSo: so, ngay: dl.ngay, dienGiai: `Ứng lương ${vietThang(t)}` });
    const u = db.insert(ungLuong).values({ so, nhanVienId: n.id, thang: t, ngay: dl.ngay, soTien: dl.soTien, quyId: dl.quyId, ghiChu: dl.ghiChu, khoanId, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    db.update(khoanNo).set({ gocId: u.id }).where(eq(khoanNo.id, khoanId)).run();
    const { phieu } = ghiSo(nc, {
      ct: { loai: 'ung_luong', id: u.id, so },
      ngay: dl.ngay,
      dienGiai: `${n.ten} ứng lương${dl.ghiChu ? `, ${dl.ghiChu}` : ''}`,
      quy: [{ quyId: dl.quyId, soTien: -dl.soTien, nhom: 'luong', doiTuong: n.ten, o: 'quyId', loiThieu: (con, _t, ten) => `${ten} còn ${tien(con)}` }],
      no: [{ khoanId, soTien: dl.soTien, loai: 'ung' }],
    });
    nc.ghi('Lập phiếu ứng lương', { loai: 'ung_luong', id: u.id, truocSau: `${so}, ${n.ten}, ${tien(dl.soTien)}, ${phieu[0]?.so}` });
    return { id: u.id, so, phieu: phieu[0], thang: t, conLai: co - dl.soTien };
  },
});

const layUng = (db: Db, id: number) => {
  const u = db.select().from(ungLuong).where(eq(ungLuong.id, id)).get();
  if (!u) throw khongCo('phiếu ứng này');
  return u;
};

viec({
  duong: '/ung-luong/huy',
  ten: 'Hủy phiếu ứng lương',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const { db } = nc;
    const u = layUng(db, id);
    if (u.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', `${u.so} đã hủy rồi`);
    if (conNo(db, u.khoanId) < u.soTien) throw new LoiNghiepVu('DA_TRU_LUONG', CAU_LUONG.daTruUng, { tieuDe: `Chưa hủy được ${u.so}` });
    const ten = db.select().from(nhanVien).where(eq(nhanVien.id, u.nhanVienId)).get()?.ten ?? '';
    huySo(nc, { loai: 'ung_luong', id, so: u.so }, { lyDo, o: 'id' });
    db.update(ungLuong).set({ trangThai: 'da_huy', huyLuc: nc.luc, huyNguoi: nc.nguoi.ten, huyLyDo: lyDo }).where(eq(ungLuong.id, id)).run();
    nc.canDuyet(`Hủy ${u.so}, ${ten} ứng ${tien(u.soTien)}. Lý do: ${lyDo}.`);
    nc.ghi(`Hủy ${u.so}`, { loai: 'ung_luong', id, truocSau: `${ten}, ${tien(u.soTien)} về lại quỹ`, lyDo: [lyDo, ghiChu].filter(Boolean).join('. ') });
    return { so: u.so };
  },
});

viec({
  duong: '/ung-luong/ghi-chu',
  ten: 'Sửa ghi chú phiếu ứng',
  quyen: 'ca_hai',
  schema: QtGhiChuUng,
  lam: (nc, { id, ghiChu }) => {
    const u = layUng(nc.db, id);
    nc.db.update(ungLuong).set({ ghiChu }).where(eq(ungLuong.id, id)).run();
    nc.ghi('Sửa ghi chú phiếu ứng', { loai: 'ung_luong', id, truocSau: `${u.so}: ${u.ghiChu ?? 'để trống'} thành ${ghiChu ?? 'để trống'}` });
  },
});

const chon = (db: Db) =>
  db.select({ u: ungLuong, ten: nhanVien.ten, viTri: nhanVien.viTri, quy: quy.ten, phieuId: phieuThuChi.id, phieu: phieuThuChi.so }).from(ungLuong)
    .innerJoin(nhanVien, eq(nhanVien.id, ungLuong.nhanVienId)).innerJoin(quy, eq(quy.id, ungLuong.quyId))
    .leftJoin(phieuThuChi, and(eq(phieuThuChi.nguonLoai, 'ung_luong'), eq(phieuThuChi.nguonId, ungLuong.id)));
const doc = (db: Db, { u, ...x }: ReturnType<ReturnType<typeof chon>['all']>[number]) => ({ ...u, ...x, daTru: u.soTien - (u.trangThai === 'da_huy' ? u.soTien : conNo(db, u.khoanId)) });

xem({
  duong: '/ung-luong',
  quyen: 'ca_hai',
  hoi: z.object({ thang: thang() }),
  lam: ({ db, homNay }, h) => {
    const ds = chon(db).where(between(ungLuong.ngay, dauThang(h.thang), cuoiThang(h.thang))).orderBy(desc(ungLuong.ngay), desc(ungLuong.id)).all().map((x) => doc(db, x));
    const con = ds.filter((d) => d.trangThai === 'da_chi');
    return { thang: h.thang, ds, soPhieu: con.length, tong: cong(con, (d) => d.soTien), soTiep: soTiepTheo(db, homNay).find((x) => x.loai === 'TU')?.so ?? '' };
  },
});
xem({
  duong: '/ung-luong/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db }, { id }) => {
    const x = chon(db).where(eq(ungLuong.id, id)).get();
    if (!x) throw khongCo('phiếu ứng này');
    return doc(db, x);
  },
});
