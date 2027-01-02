import { CAU_BAN, CAU_MUA, dinhDangTien, KHI_BO, type KhiBo, QtDatCoc, QtHoanCoc } from '@garapro/core';
import { and, asc, eq } from 'drizzle-orm';
import { baoGia, datCoc, hoanCoc, khach, khoanNo, phieuThuChi, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec } from '../khung/viec.ts';
import { donCuaBaoGia, layBaoGia, tongDaDuyet } from './baoGia.ts';
import { conNo, ghiSo, moKhoan, soDuQuy } from './ghiSo.ts';
import { kiemPinNgayThu, xetPin } from './matKhau6So.ts';
import { kiemMaGiaoDich } from './muaHang.ts';
import { kiemNgay } from './ngaySo.ts';
import { layQuy } from './quy.ts';

const tien = dinhDangTien;

/** Các khoản cọc của một báo giá, kèm số còn lại. */
export const cocCuaBaoGia = (db: Db, baoGiaId: number) =>
  db
    .select({ id: datCoc.id, khoanId: datCoc.khoanId, khiBo: datCoc.khiBo, phieuId: datCoc.phieuId, so: phieuThuChi.so, ngay: phieuThuChi.ngay, soTien: phieuThuChi.soTien, trangThai: phieuThuChi.trangThai })
    .from(datCoc)
    .innerJoin(phieuThuChi, eq(phieuThuChi.id, datCoc.phieuId))
    .where(eq(datCoc.baoGiaId, baoGiaId))
    .orderBy(asc(datCoc.id))
    .all()
    .map((c) => ({ ...c, con: conNo(db, c.khoanId) }));
export const tongCoc = (db: Db, baoGiaId: number): number => cocCuaBaoGia(db, baoGiaId).reduce((t, c) => t + c.con, 0);

/** Ghi tiền cọc vào quỹ. Dùng cả ở form Nhận cọc và form Khách đồng ý. */
export function nhanCoc(nc: NguCanh, dl: { baoGiaId: number; soTien: number; quyId: number; maGiaoDich: string | null; ngay: string; khiBo: KhiBo }, tongDuyet: number, dau = '') {
  const { db } = nc;
  const b = layBaoGia(db, dl.baoGiaId);
  const coSan = tongCoc(db, b.id);
  if (dl.soTien + coSan > tongDuyet) nc.loi(`${dau}soTien`, coSan ? `${CAU_BAN.cocLon(tongDuyet)}, đã cọc ${tien(coSan)}` : CAU_BAN.cocLon(tongDuyet));
  const q = layQuy(db, dl.quyId);
  if (!q?.hoatDong) nc.loi(`${dau}quyId`, 'Chọn quỹ nhận tiền');
  else if (q.loai === 'ngan_hang' && !dl.maGiaoDich) nc.loi(`${dau}maGiaoDich`, CAU_MUA.thieuMaGd);
  kiemMaGiaoDich(nc, dl.maGiaoDich, `${dau}maGiaoDich`);
  kiemNgay(nc, dl.ngay, `${dau}ngay`);
  nc.dungNeuLoi();
  const k = db.select().from(khach).where(eq(khach.id, b.khachId)).get();
  const khoanId = moKhoan(nc, { so: 'coc', khachId: b.khachId, gocLoai: 'bao_gia', gocId: b.id, gocSo: b.so, ngay: dl.ngay, xeId: b.xeId, dienGiai: `Đặt cọc ${b.so}` });
  const { ct, phieu } = ghiSo(nc, {
    ngay: dl.ngay, dienGiai: `Đặt cọc báo giá ${b.so}`, xeId: b.xeId, baoGiaId: b.id,
    quy: [{ quyId: dl.quyId, soTien: dl.soTien, nhom: 'dat_coc', doiTuong: k?.ten, maGiaoDich: dl.maGiaoDich }],
    no: [{ khoanId, soTien: dl.soTien, loai: 'nhan_coc' }],
  });
  db.insert(datCoc).values({ khoanId, baoGiaId: b.id, phieuId: ct.id, khiBo: dl.khiBo, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
  nc.ghi('Nhận tiền đặt cọc', { loai: 'bao_gia', id: b.id, truocSau: `${phieu[0]?.so}, ${k?.ten} cọc ${tien(dl.soTien)} vào ${q?.ten}. Khách bỏ không làm thì ${KHI_BO[dl.khiBo].toLowerCase()}` });
  return { phieuId: ct.id, so: phieu[0]?.so ?? '', khoanId };
}

viec({
  duong: '/coc/nhan',
  ten: 'Nhận tiền đặt cọc',
  quyen: 'ca_hai',
  schema: QtDatCoc,
  truoc: kiemPinNgayThu,
  lam: (nc, dl) => {
    xetPin(nc);
    const b = layBaoGia(nc.db, dl.baoGiaId);
    if (b.trangThai !== 'da_duyet') nc.loi('baoGiaId', 'Khách chưa duyệt báo giá này');
    const don = donCuaBaoGia(nc.db, b.id);
    if (don) nc.loi('baoGiaId', `Đã có đơn ${don.so}. Thu tiền ở đơn bán.`);
    const kq = nhanCoc(nc, dl, tongDaDuyet(nc.db, b.id));
    return { ...kq, tongCoc: tongCoc(nc.db, b.id) };
  },
});

viec({
  duong: '/coc/hoan',
  ten: 'Hoàn tiền cho khách',
  quyen: 'ca_hai',
  schema: QtHoanCoc,
  lam: (nc, dl) => {
    const { db } = nc;
    const k = db.select().from(khoanNo).where(and(eq(khoanNo.id, dl.khoanId), eq(khoanNo.so, 'coc'))).get();
    const c = k && db.select().from(datCoc).where(eq(datCoc.khoanId, k.id)).get();
    if (!k || !c) throw khongCo('phiếu cọc này');
    const con = conNo(db, k.id);
    if (con <= 0) nc.loi('khoanId', 'Phiếu này đã hoàn hết tiền');
    else if (dl.khauTru > con) nc.loi('khauTru', CAU_BAN.khauTruLon(con));
    nc.dungNeuLoi();
    const hoan = con - dl.khauTru;
    const q = dl.quyId ? layQuy(db, dl.quyId) : undefined;
    if (hoan > 0) {
      if (!q?.hoatDong) nc.loi('quyId', 'Chọn quỹ trả tiền');
      else if (soDuQuy(db, q.id) < hoan) nc.loi('quyId', CAU_MUA.traNccThieu(q.ten, soDuQuy(db, q.id)));
      kiemMaGiaoDich(nc, dl.maGiaoDich, 'maGiaoDich');
    }
    nc.dungNeuLoi();
    const goc = db.select().from(phieuThuChi).where(eq(phieuThuChi.id, c.phieuId)).get();
    const ten = db.select().from(khach).where(eq(khach.id, k.khachId ?? 0)).get()?.ten ?? '';
    const h = db.insert(hoanCoc).values({ datCocId: c.id, soTien: hoan, khauTru: dl.khauTru, lyDo: dl.lyDo, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    const { phieu } = ghiSo(nc, {
      ct: { loai: 'hoan_coc', id: h.id, so: goc?.so ?? k.gocSo }, ngay: nc.homNay, oNgay: '', xeId: k.xeId, baoGiaId: c.baoGiaId, dienGiai: `Hoàn cọc ${goc?.so ?? ''} cho ${ten}: ${dl.lyDo}`,
      quy: hoan > 0 ? [{ quyId: dl.quyId as number, soTien: -hoan, nhom: 'hoan_tien', doiTuong: ten, maGiaoDich: dl.maGiaoDich, o: 'quyId' }] : [],
      no: [...(hoan > 0 ? [{ khoanId: k.id, soTien: -hoan, loai: 'hoan_coc' as const }] : []), ...(dl.khauTru > 0 ? [{ khoanId: k.id, soTien: -dl.khauTru, loai: 'giu_coc' as const }] : [])],
    });
    nc.canDuyet(`Hoàn ${tien(hoan)} tiền cọc ${goc?.so ?? ''} cho ${ten}${dl.khauTru ? `, giữ lại ${tien(dl.khauTru)}` : ''}. Lý do: ${dl.lyDo}.`);
    nc.ghi('Hoàn tiền cho khách', { loai: c.baoGiaId ? 'bao_gia' : 'khach', id: c.baoGiaId ?? k.khachId ?? 0, truocSau: `${phieu[0]?.so ? `${phieu[0].so}, ` : ''}cọc ${goc?.so ?? ''} của ${ten} ${tien(con)}: hoàn ${tien(hoan)}, giữ lại ${tien(dl.khauTru)}`, lyDo: dl.lyDo });
    return { phieuId: phieu[0]?.id ?? null, so: phieu[0]?.so ?? null, hoan, khauTru: dl.khauTru };
  },
});

/** Mọi khoản cọc còn tiền của một khách, để trừ vào đơn. */
export const cocCuaKhach = (db: Db, khachIds: number[]) =>
  db
    .select({ khoanId: khoanNo.id, khachId: khoanNo.khachId, baoGiaId: datCoc.baoGiaId, baoGia: baoGia.so, bienSo: xe.bienSo, so: phieuThuChi.so, khach: khach.ten })
    .from(datCoc)
    .innerJoin(khoanNo, eq(khoanNo.id, datCoc.khoanId))
    .innerJoin(phieuThuChi, eq(phieuThuChi.id, datCoc.phieuId))
    .leftJoin(khach, eq(khach.id, khoanNo.khachId))
    .leftJoin(baoGia, eq(baoGia.id, datCoc.baoGiaId))
    .leftJoin(xe, eq(xe.id, khoanNo.xeId))
    .orderBy(asc(datCoc.id))
    .all()
    .filter((c) => khachIds.includes(c.khachId ?? 0))
    .map((c) => ({ ...c, con: conNo(db, c.khoanId) }))
    .filter((c) => c.con > 0);

/** Cọc của báo giá khác thì không trừ vào đơn này. Tiền thừa giữ lại thì trừ vào đơn nào cũng được. */
export function kiemCocCuaDon(nc: NguCanh, khoanId: number, don: { so: string; baoGiaId: number | null }, khachId: number | null, o: string) {
  const c = nc.db.select({ d: datCoc, k: khoanNo, bg: baoGia.so }).from(datCoc).innerJoin(khoanNo, eq(khoanNo.id, datCoc.khoanId)).leftJoin(baoGia, eq(baoGia.id, datCoc.baoGiaId)).where(eq(datCoc.khoanId, khoanId)).get();
  if (!c) throw new LoiNghiepVu('KHONG_CO', 'Không tìm thấy phiếu cọc này', {}, 404);
  if (c.d.baoGiaId && c.d.baoGiaId !== don.baoGiaId) nc.loi(o, CAU_BAN.cocKhac(c.bg ?? '', don.so));
  else if (c.k.khachId !== khachId) nc.loi(o, 'Cọc này của khách khác');
  return c;
}
