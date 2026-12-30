import {
  type CachTra, CACH_TRA_NCC, CAU, CAU_MUA, choSoLe, chuanHoaDon, cong, dinhDangNgay, dinhDangSoLuong, dinhDangTien, giaVonMua, laSoTron, lechGia, QtHuy, QtHuyPhieuMua, QtId, QtNhanHang, type QtPhieuMua, QtTraHangNcc,
  QtTraPhieuMua, sangDonViKho, taoQtNhapNhanh, taoQtPhieuMua, thanhTien, thuongDau, tongPhieuMua, trungDong,
} from '@garapro/core';
import { and, asc, eq, isNull, ne, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { congNo, donViQuyDoi, khoanNo, matHang, nhaCungCap, nhanHang, nhanHangDong, nhanVien, phieuMua, phieuMuaDong, phieuThuChi, quy, soQuy, traNcc } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec } from '../khung/viec.ts';
import { dsDonVi, quyTac } from './caiDat.ts';
import { type ChungTu, conNo, type DongKho, ghiSo, huySo, moKhoan, soDuQuy } from './ghiSo.ts';
import { dangCanMon, lieuKho } from './giuHang.ts';
import { kiemNgay } from './ngaySo.ts';
import { xoaNhap } from './nhap.ts';
import { capSo } from './soChungTu.ts';
import { ganTep } from './tep.ts';

export type Phieu = typeof phieuMua.$inferSelect;
type DongVao = z.output<typeof QtPhieuMua>['dong'][number];
const sl = dinhDangSoLuong;
const tien = dinhDangTien;

export const layPhieu = (db: Db, id: number): Phieu => {
  const p = db.select().from(phieuMua).where(eq(phieuMua.id, id)).get();
  if (!p) throw khongCo('phiếu mua này');
  return p;
};
const layNcc = (db: Db, id: number) => {
  const n = db.select().from(nhaCungCap).where(eq(nhaCungCap.id, id)).get();
  if (!n) throw khongCo('nhà cung cấp này');
  return n;
};
export const ctMua = (p: Phieu): ChungTu => ({ loai: 'phieu_mua', id: p.id, so: p.so });
/** Tiền trả ngay lúc nhận hàng. Chỉ hủy được cùng phiếu mua. */
const ctTraMua = (p: Phieu): ChungTu => ({ loai: 'tra_mua', id: p.id, so: p.so });
const ctBuTraTruoc = (p: Phieu): ChungTu => ({ loai: 'bu_tra_truoc', id: p.id, so: p.so });

// ---------- Tình trạng từng dòng
export type DongPhieu = typeof phieuMuaDong.$inferSelect & {
  ma: string;
  ten: string;
  dvtKho: string;
  /** Hàng tốt đã vào kho, tính theo đơn vị mua. */
  daNhan: number;
  /** Đã trả lại nhà cung cấp. */
  daTra: number;
  /** Đã trả để đổi cái khác mà chưa nhận cái mới. Nhận về thì không tính tiền nữa. */
  choDoi: number;
  /** Còn chờ giao, kể cả hàng chờ đổi. */
  choGiao: number;
  tienDaNhan: number;
};

export function dongCuaPhieu(db: Db, phieuId: number): DongPhieu[] {
  const nhan = db
    .select({ id: nhanHangDong.phieuMuaDongId, vao: sql<number>`sum(${nhanHangDong.vaoKho})`, doi: sql<number>`sum(${nhanHangDong.hangDoi})`, tien: sql<number>`sum(${nhanHangDong.thanhTien})` })
    .from(nhanHangDong)
    .innerJoin(nhanHang, eq(nhanHang.id, nhanHangDong.nhanHangId))
    .where(eq(nhanHang.phieuMuaId, phieuId))
    .groupBy(nhanHangDong.phieuMuaDongId)
    .all();
  const tra = db.select().from(traNcc).where(and(eq(traNcc.phieuMuaId, phieuId), eq(traNcc.trangThai, 'da_ghi'))).all();
  return db
    .select({ d: phieuMuaDong, ma: matHang.ma, ten: matHang.ten, dvtKho: matHang.dvt })
    .from(phieuMuaDong)
    .innerJoin(matHang, eq(matHang.id, phieuMuaDong.matHangId))
    .where(eq(phieuMuaDong.phieuMuaId, phieuId))
    .orderBy(asc(phieuMuaDong.id))
    .all()
    .map(({ d, ...m }) => {
      const n = nhan.find((x) => x.id === d.id);
      const cua = tra.filter((t) => t.phieuMuaDongId === d.id);
      const doi = cong(cua.filter((t) => t.cachXuLy === 'doi'), (t) => t.soLuong);
      const daNhan = n?.vao ?? 0;
      return { ...d, ...m, daNhan, daTra: cong(cua, (t) => t.soLuong), choDoi: doi - (n?.doi ?? 0), choGiao: d.soLuong - d.soLuongBo - daNhan + doi, tienDaNhan: n?.tien ?? 0 };
    });
}

/** Tổng tiền phiếu: phần đã nhận theo giá lúc nhận, phần chờ giao theo giá đặt. */
export const tongPhieu = (p: Phieu, dong: DongPhieu[]): number =>
  p.vanChuyen + cong(dong, (d) => d.tienDaNhan + thanhTien(Math.max(0, d.choGiao - d.choDoi), d.donGia, d.giam));

function capNhatTrangThai(db: Db, id: number): Phieu['trangThai'] {
  const dong = dongCuaPhieu(db, id);
  const coNhan = db.select().from(nhanHang).where(eq(nhanHang.phieuMuaId, id)).get();
  const trangThai = dong.every((d) => d.choGiao <= 0) ? 'da_nhap' : coNhan ? 'nhan_mot_phan' : 'cho_giao';
  db.update(phieuMua).set({ trangThai }).where(eq(phieuMua.id, id)).run();
  return trangThai;
}

export const khoanCuaPhieu = (db: Db, id: number) => db.select().from(khoanNo).where(and(eq(khoanNo.gocLoai, 'phieu_mua'), eq(khoanNo.gocId, id), eq(khoanNo.so, 'phai_tra'))).get();
export const noCuaNcc = (db: Db, nccId: number, so: 'phai_tra' | 'tra_truoc' = 'phai_tra'): number =>
  db.select({ s: sql<number>`coalesce(sum(${congNo.soTien}), 0)` }).from(congNo).innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId)).where(and(eq(khoanNo.nccId, nccId), eq(khoanNo.so, so))).get()?.s ?? 0;

// ---------- Kiểm tra dùng chung
export function kiemMaGiaoDich(nc: NguCanh, ma: string | null, o: string): void {
  if (!ma) return;
  const cu = nc.db.select().from(phieuThuChi).where(and(eq(phieuThuChi.maGiaoDich, ma), eq(phieuThuChi.trangThai, 'da_ghi'))).get();
  if (cu) nc.loi(o, CAU_MUA.trungMaGd(cu.so));
}

/** Quỹ dùng để trả tiền: còn dùng, đủ tiền, chuyển khoản thì phải có mã giao dịch. */
function kiemQuyTra(nc: NguCanh, d: { quyId: number; soTien: number; maGiaoDich: string | null; daDung?: number }, o: { quy: string; ma: string }) {
  const q = nc.db.select().from(quy).where(eq(quy.id, d.quyId)).get();
  if (!q?.hoatDong) return void nc.loi(o.quy, 'Chọn cách trả');
  const con = soDuQuy(nc.db, q.id) - (d.daDung ?? 0);
  if (d.soTien > con) nc.loi(o.quy, CAU_MUA.quyThieu(con));
  if (q.loai === 'ngan_hang' && !d.maGiaoDich) nc.loi(o.ma, CAU_MUA.thieuMaGd);
  kiemMaGiaoDich(nc, d.maGiaoDich, o.ma);
}

function kiemDong(nc: NguCanh, dong: DongVao[]) {
  const { db } = nc;
  const nguong = quyTac(db).lechGiaNhap;
  return dong.map((d, i) => {
    const m = db.select().from(matHang).where(eq(matHang.id, d.matHangId)).get();
    if (!m) throw khongCo('mặt hàng này');
    const trung = trungDong(dong, i);
    if (trung) nc.loi(`dong.${i}.matHangId`, CAU_MUA.trungDong(m.ma, trung));
    const doi = d.dvt === m.dvt ? undefined : db.select().from(donViQuyDoi).where(and(eq(donViQuyDoi.matHangId, m.id), eq(donViQuyDoi.dvtMua, d.dvt))).get();
    if (d.dvt !== m.dvt && !doi) nc.loi(`dong.${i}.dvt`, 'Chọn đơn vị');
    const heSo = doi?.heSo ?? 1000;
    canhBaoGia(nc, m, d.donGia, heSo, d.dvt, `dong.${i}.donGia`, nguong);
    return { ...d, heSo, m };
  });
}

function canhBaoGia(nc: NguCanh, m: typeof matHang.$inferSelect, donGia: number, heSo: number, dvt: string, o: string, nguong: number) {
  const lanTruoc = thanhTien(heSo, m.giaVon);
  const lech = coMua(nc.db, m.id) ? lechGia(donGia, lanTruoc, nguong) : null;
  if (!lech) return;
  nc.canhBao({
    ma: `LECH_GIA_${m.ma}`, o, ngan: lech.cau, tieuDe: `Giá nhập ${lech.phanTram > 0 ? 'tăng' : 'giảm'} ${Math.abs(lech.phanTram)}%`,
    noiDung: `${m.ten}: lần trước ${tien(lanTruoc)}, lần này ${tien(donGia)} một ${dvt.toLowerCase()}. Kiểm tra lại hóa đơn trước khi lưu.`, nutTiep: 'Giá đúng, lưu tiếp', nutLui: 'Sửa giá',
  });
}
/** Món này đã từng có trong kho chưa, để biết giá vốn hiện tại có phải giá thật không. */
const coMua = (db: Db, matHangId: number) => db.$client.prepare('SELECT 1 FROM the_kho WHERE mat_hang_id = ? AND so_luong > 0 LIMIT 1').get(matHangId) !== undefined;

function kiemHoaDon(nc: NguCanh, d: { id?: number | null; nccId: number; kyHieu: string | null; soHoaDon: string | null }): void {
  if (!d.soHoaDon) return;
  const [so, kh] = [chuanHoaDon(d.soHoaDon), chuanHoaDon(d.kyHieu)];
  // Một bên chưa ghi ký hiệu thì vẫn coi là trùng, để không nhập một hóa đơn hai lần.
  const cu = nc.db.select().from(phieuMua).where(and(eq(phieuMua.nccId, d.nccId), ne(phieuMua.trangThai, 'da_huy'))).all().find((p) => p.id !== d.id && p.soHoaDon && chuanHoaDon(p.soHoaDon) === so && (!kh || !p.kyHieu || chuanHoaDon(p.kyHieu) === kh));
  if (cu) nc.loi('soHoaDon', CAU_MUA.trungHoaDon(d.soHoaDon, cu.so));
}

const tachCach = (cach: CachTra) => (typeof cach === 'number' ? { cachTra: 'quy' as const, quyId: cach } : { cachTra: cach, quyId: null });

function canhBaoHanMuc(nc: NguCanh, nccId: number, them: number, o: string): void {
  const n = layNcc(nc.db, nccId);
  const vuot = n.hanMucNo === null ? 0 : noCuaNcc(nc.db, nccId) + them - n.hanMucNo;
  if (them > 0 && vuot > 0) {
    nc.canhBao({ ma: 'HAN_MUC', o, tieuDe: 'Vượt hạn mức nợ', ngan: `Vượt hạn mức ${tien(vuot)}, vẫn mua nợ?`, noiDung: `${n.ten} cho nợ tối đa ${tien(n.hanMucNo ?? 0)}. Mua thêm thì vượt hạn mức ${tien(vuot)}, vẫn mua nợ?`, nutTiep: 'Vẫn mua nợ', nutLui: 'Quay lại' });
  }
}

// ---------- Tạo, sửa phiếu mua. Kho và quỹ chưa đổi.
type PhieuVao = Omit<z.output<typeof QtPhieuMua>, 'id' | 'nhapId'>;

export function ghiPhieu(nc: NguCanh, id: number | null, dl: PhieuVao): Phieu {
  const { db } = nc;
  const { dong, tepIds, cachTra, ...cot } = dl;
  const n = layNcc(db, dl.nccId);
  if (!n.hoatDong) nc.loi('nccId', 'Chọn nhà cung cấp, hoặc thêm mới');
  for (const o of ['ngayDat', 'ngayHoaDon'] as const) if (dl[o] && dl[o] > nc.homNay) nc.loi(o, CAU.chuaToi);
  if (dl.nguoiDatId && !db.select().from(nhanVien).where(eq(nhanVien.id, dl.nguoiDatId)).get()) nc.loi('nguoiDatId', 'Chọn người đặt');
  if (cachTra === 'tra_truoc' && noCuaNcc(db, n.id, 'tra_truoc') <= 0) nc.loi('cachTra', 'Chọn cách trả');
  kiemHoaDon(nc, { id, nccId: dl.nccId, kyHieu: dl.kyHieu, soHoaDon: dl.soHoaDon });
  const day = kiemDong(nc, dong);
  // Sửa phiếu cũ thì dòng đã ghi mua cho xe nào vẫn giữ được, dù xe đó đã đủ hàng.
  const cuMua = id ? db.select().from(phieuMuaDong).where(eq(phieuMuaDong.phieuMuaId, id)).all() : [];
  dong.forEach((d, i) => {
    if (d.baoGiaId && !dangCanMon(db, d.baoGiaId, d.matHangId) && !cuMua.some((c) => c.baoGiaId === d.baoGiaId && c.matHangId === d.matHangId)) nc.loi(`dong.${i}.baoGiaId`, CAU_MUA.khongCho);
  });
  nc.dungNeuLoi();
  const giaTri = { ...cot, ...tachCach(cachTra), hanTra: cachTra === 'ghi_no' ? dl.hanTra : null };
  let p: Phieu;
  if (id) {
    const cu = layPhieu(db, id);
    if (cu.trangThai !== 'cho_giao') throw new LoiNghiepVu('KHONG_SUA_DUOC', 'Muốn sửa thì hủy phiếu khi hàng còn nguyên.', { tieuDe: `${cu.so} đã nhận hàng` });
    p = db.update(phieuMua).set(giaTri).where(eq(phieuMua.id, id)).returning().get();
    db.delete(phieuMuaDong).where(eq(phieuMuaDong.phieuMuaId, id)).run();
  } else p = db.insert(phieuMua).values({ ...giaTri, so: capSo(db, 'MH'), luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
  for (const { m: _m, ...d } of day) db.insert(phieuMuaDong).values({ ...d, phieuMuaId: p.id }).run();
  ganTep(nc, tepIds, 'phieu_mua', p.id, 'hoa_don');
  return p;
}

viec({
  duong: '/mua-hang/luu',
  ten: 'Lưu phiếu mua',
  quyen: 'ca_hai',
  schema: (nc) => taoQtPhieuMua(dsDonVi(nc.db)),
  lam: (nc, { id, nhapId, ...dl }) => {
    const p = ghiPhieu(nc, id, dl);
    const t = tongPhieuMua(dl.dong, dl.vanChuyen);
    if (nhapId) xoaNhap(nc, nhapId);
    if (dl.cachTra === 'ghi_no') canhBaoHanMuc(nc, dl.nccId, t.tong, 'cachTra');
    nc.ghi(id ? 'Sửa phiếu mua' : 'Tạo phiếu mua', { loai: 'phieu_mua', id: p.id, truocSau: `${p.so}, ${layNcc(nc.db, p.nccId).ten}, ${dl.dong.length} món, ${tien(t.tong)}` });
    return { id: p.id, so: p.so, tong: t.tong };
  },
});

// ---------- Trả tiền
type Tra = { cach: number | 'tra_truoc'; soTien: number; maGiaoDich: string | null };

/** Trả tiền cho một khoản nợ của phiếu mua. ct để trống thì phiếu chi đứng riêng, hủy riêng được. */
function traKhoan(nc: NguCanh, p: Phieu, khoanId: number, ngay: string, t: Tra, ct?: ChungTu): string[] {
  const n = layNcc(nc.db, p.nccId);
  const dienGiai = `Trả ${n.ten}, phiếu ${p.so}`;
  if (t.cach !== 'tra_truoc') {
    return ghiSo(nc, { ...(ct ? { ct } : {}), ngay, dienGiai, quy: [{ quyId: t.cach, soTien: -t.soTien, nhom: 'tra_ncc', doiTuong: n.ten, maGiaoDich: t.maGiaoDich }], no: [{ khoanId, soTien: -t.soTien, loai: 'tra' }] }).phieu.map((x) => x.so);
  }
  // Tiền trả trước: dùng khoản cũ nhất trước. Không có tiền ra khỏi quỹ nên không có phiếu chi.
  let con = t.soTien;
  const no: { khoanId: number; soTien: number; loai: 'tra' | 'dung_tra_truoc' }[] = [{ khoanId, soTien: -t.soTien, loai: 'tra' }];
  for (const k of nc.db.select().from(khoanNo).where(and(eq(khoanNo.nccId, p.nccId), eq(khoanNo.so, 'tra_truoc'))).orderBy(asc(khoanNo.id)).all()) {
    const lay = Math.min(con, conNo(nc.db, k.id));
    if (lay > 0) no.push({ khoanId: k.id, soTien: -lay, loai: 'dung_tra_truoc' });
    con -= Math.max(0, lay);
  }
  if (con > 0) throw new LoiNghiepVu('KHONG_DU', `Tiền trả trước còn thiếu ${tien(con)}`);
  ghiSo(nc, { ct: ctBuTraTruoc(p), ngay, dienGiai: `${dienGiai}, dùng tiền trả trước`, no });
  return [];
}

function kiemTraTruoc(nc: NguCanh, nccId: number, soTien: number, o: string): void {
  const con = noCuaNcc(nc.db, nccId, 'tra_truoc');
  if (soTien > con) nc.loi(o, `Tiền trả trước còn ${tien(con)}`);
}

viec({
  duong: '/mua-hang/tra-tien',
  ten: 'Trả tiền phiếu mua',
  quyen: 'ca_hai',
  schema: QtTraPhieuMua,
  lam: (nc, { phieuMuaId, dong }) => {
    const { db } = nc;
    const p = layPhieu(db, phieuMuaId);
    const k = khoanCuaPhieu(db, p.id);
    const con = k ? conNo(db, k.id) : 0;
    if (!k || con <= 0) throw new LoiNghiepVu('HET_NO', 'Không còn nợ phiếu này.');
    const daDung = new Map<number, number>();
    let traTruoc = 0;
    dong.forEach((d, i) => {
      if (typeof d.cach === 'number') {
        kiemQuyTra(nc, { quyId: d.cach, soTien: d.soTien, maGiaoDich: d.maGiaoDich, daDung: daDung.get(d.cach) ?? 0 }, { quy: `dong.${i}.cach`, ma: `dong.${i}.maGiaoDich` });
        if (d.maGiaoDich && dong.findIndex((x) => x.maGiaoDich === d.maGiaoDich) < i) nc.loi(`dong.${i}.maGiaoDich`, CAU_MUA.trungMaGd('này'));
        daDung.set(d.cach, (daDung.get(d.cach) ?? 0) + d.soTien);
      } else if (d.cach === 'tra_truoc') kiemTraTruoc(nc, p.nccId, (traTruoc += d.soTien), `dong.${i}.cach`);
      else if (d.hanTra && d.hanTra < (p.ngayHoaDon ?? p.ngayDat)) nc.loi(`dong.${i}.hanTra`, 'Hạn trả đang trước ngày hóa đơn');
    });
    const chia = cong(dong, (d) => d.soTien);
    if (chia !== con) nc.loi('dong', chia < con ? CAU_MUA.conThieu(con - chia) : CAU_MUA.chiaThua(chia - con));
    nc.dungNeuLoi();
    const phieu = dong.flatMap((d) => (d.cach === 'ghi_no' ? [] : traKhoan(nc, p, k.id, nc.homNay, { ...d, cach: d.cach })));
    const no = dong.find((d) => d.cach === 'ghi_no');
    if (no?.hanTra) db.update(khoanNo).set({ hanTra: no.hanTra }).where(eq(khoanNo.id, k.id)).run();
    const conLai = conNo(db, k.id);
    nc.ghi('Trả tiền phiếu mua', { loai: 'phieu_mua', id: p.id, truocSau: `${p.so}, trả ${tien(con - conLai)}, còn nợ ${tien(conLai)}` });
    return { so: p.so, daTra: con - conLai, conNo: conLai, phieu };
  },
});

// ---------- Nhận hàng
type DongNhan = z.output<typeof QtNhanHang>['dong'][number] & { /** Tiền đúng như trên hóa đơn, khi đơn giá đã phải làm tròn. */ thanhTien?: number };
type NhanVao = Omit<z.output<typeof QtNhanHang>, 'phieuMuaId' | 'nhapId' | 'nguoiNhanId' | 'dong'> & { nguoiNhanId: number | null; dong: DongNhan[] };

export function nhan(nc: NguCanh, p: Phieu, dl: NhanVao) {
  const { db } = nc;
  const n = layNcc(db, p.nccId);
  if (p.trangThai !== 'cho_giao' && p.trangThai !== 'nhan_mot_phan') throw new LoiNghiepVu('DA_NHAP', p.trangThai === 'da_huy' ? `${p.so} đã hủy rồi` : `${p.so} đã nhập kho đủ.`);
  kiemNgay(nc, dl.ngay);
  if (dl.ngay < p.ngayDat) nc.loi('ngay', CAU_MUA.truocNgayDat(p.ngayDat));
  if (dl.nguoiNhanId && !db.select().from(nhanVien).where(eq(nhanVien.id, dl.nguoiNhanId)).get()) nc.loi('nguoiNhanId', 'Chọn người đã đếm hàng');

  const nguong = quyTac(db).lechGiaNhap;
  const cua = new Map(dongCuaPhieu(db, p.id).map((d) => [d.id, d]));
  const day = dl.dong.map((x, i) => {
    const d = cua.get(x.dongId);
    if (!d) throw khongCo('món này trong phiếu');
    const o = (cot: string) => `dong.${i}.${cot}`;
    if (!choSoLe(d.dvt, dsDonVi(db))) for (const cot of ['thucNhan', 'loi'] as const) if (!laSoTron(x[cot])) nc.loi(o(cot), CAU_MUA.soTron(d.dvt));
    if (x.thucNhan > d.choGiao) nc.loi(o('thucNhan'), CAU_MUA.nhanThua(sl(d.choGiao), d.dvt, sl(x.thucNhan - d.choGiao)));
    const m = db.select().from(matHang).where(eq(matHang.id, d.matHangId)).get();
    if (m && x.thucNhan > 0 && x.donGia !== d.donGia) canhBaoGia(nc, m, x.donGia, d.heSo, d.dvt, o('donGia'), nguong);
    const vaoKho = x.thucNhan - x.loi;
    // Hàng nhà cung cấp đổi cho món đã trả thì không tính tiền lần nữa.
    const hangDoi = Math.min(vaoKho, d.choDoi);
    return { ...x, d, m, vaoKho, hangDoi, thanhTien: x.thanhTien ?? thanhTien(vaoKho - hangDoi, x.donGia, d.giam) };
  });
  if (day.every((d) => d.thucNhan === 0)) nc.loi('dong.0.thucNhan', 'Nhập số thực nhận');
  nc.dungNeuLoi();

  const lanDau = !db.select().from(nhanHang).where(eq(nhanHang.phieuMuaId, p.id)).get();
  const vanChuyen = lanDau ? p.vanChuyen : 0;
  const tienHang = cong(day, (d) => d.thanhTien);
  const tong = tienHang + vanChuyen;
  const coLoi = day.some((d) => d.loi > 0);

  // Kiểm tra cách trả trước khi ghi, để báo lỗi đúng ô.
  const { kieu, cach, maGiaoDich } = dl.tra;
  const traNgay = tong === 0 || kieu === 'ghi_no' ? 0 : kieu === 'tra_ngay' ? tong : (dl.tra.soTien ?? 0);
  if (kieu === 'mot_phan' && traNgay > tong) nc.loi('tra.soTien', `Nhiều hơn tổng phiếu ${tien(tong)}`);
  if (traNgay > 0 && typeof cach === 'number') kiemQuyTra(nc, { quyId: cach, soTien: traNgay, maGiaoDich }, { quy: 'tra.cach', ma: 'tra.maGiaoDich' });
  if (traNgay > 0 && cach === 'tra_truoc') kiemTraTruoc(nc, p.nccId, traNgay, 'tra.cach');
  const hanTra = traNgay < tong ? dl.tra.hanTra : null;
  if (hanTra && hanTra < (p.ngayHoaDon ?? p.ngayDat)) nc.loi('tra.hanTra', 'Hạn trả đang trước ngày hóa đơn');
  nc.dungNeuLoi();
  canhBaoHanMuc(nc, p.nccId, tong - traNgay, 'tra.hanTra');

  const lan = db.insert(nhanHang).values({ phieuMuaId: p.id, ngay: dl.ngay, nguoiNhanId: dl.nguoiNhanId, nguoiGiao: dl.nguoiGiao, xuLyLoi: coLoi ? dl.xuLyLoi : null, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
  const kho: DongKho[] = [];
  for (const { d, m, ...x } of day) {
    if (x.thucNhan === 0) continue;
    db.insert(nhanHangDong).values({ nhanHangId: lan.id, phieuMuaDongId: d.id, thucNhan: x.thucNhan, loi: x.loi, loiGi: x.loi ? x.loiGi : null, vaoKho: x.vaoKho, hangDoi: x.hangDoi, donGia: x.donGia, thanhTien: x.thanhTien }).run();
    db.update(phieuMuaDong).set({ donGia: x.donGia, soLuongBo: d.soLuongBo + (dl.xuLyLoi === 'tra' ? x.loi : 0) }).where(eq(phieuMuaDong.id, d.id)).run();
    if (x.vaoKho > 0 && m) kho.push({ matHangId: m.id, kho: m.kho, soLuong: sangDonViKho(x.vaoKho, d.heSo), loai: 'mua', giaVon: giaVonMua(x.donGia, d.giam, d.heSo) });
  }
  const khoanId = khoanCuaPhieu(db, p.id)?.id ?? moKhoan(nc, { so: 'phai_tra', nccId: p.nccId, gocLoai: 'phieu_mua', gocId: p.id, gocSo: p.so, ngay: dl.ngay, hanTra, dienGiai: [...cua.values()].map((d) => `${d.ten} (${sl(d.soLuong)})`).join(', ').slice(0, 300) });
  if (hanTra) db.update(khoanNo).set({ hanTra }).where(eq(khoanNo.id, khoanId)).run();
  if (kho.length || tong > 0) {
    ghiSo(nc, {
      ct: ctMua(p), ngay: dl.ngay, dienGiai: `Mua của ${n.ten}`, kho,
      no: [...(tienHang > 0 ? [{ khoanId, soTien: tienHang, loai: 'mua' as const }] : []), ...(vanChuyen > 0 ? [{ khoanId, soTien: vanChuyen, loai: 'van_chuyen' as const, dienGiai: `Vận chuyển ${p.so}` }] : [])],
    });
  }
  const phieu = traNgay > 0 && cach && cach !== 'ghi_no' ? traKhoan(nc, p, khoanId, dl.ngay, { cach, soTien: traNgay, maGiaoDich }, ctTraMua(p)) : [];
  ganTep(nc, dl.tepIds, 'phieu_mua', p.id, 'phieu_giao');
  const trangThai = capNhatTrangThai(db, p.id);
  const choGiao = dongCuaPhieu(db, p.id).filter((d) => d.choGiao > 0);
  nc.ghi('Nhận hàng, nhập kho', {
    loai: 'phieu_mua', id: p.id,
    truocSau: `${p.so}, ${kho.length} món vào kho, ${tien(tong)}, ${traNgay ? `trả ${tien(traNgay)}, ` : ''}nợ thêm ${tien(tong - traNgay)}${choGiao.length ? `. Còn chờ giao ${choGiao.map((d) => `${sl(d.choGiao)} ${thuongDau(d.ten)}`).join(', ')}` : ''}`,
  });
  return { id: p.id, so: p.so, tong, daTra: traNgay, noThem: tong - traNgay, soMon: kho.length, trangThai, choGiao: choGiao.map((d) => ({ ten: d.ten, dvt: d.dvt, soLuong: d.choGiao })), phieu };
}

viec({
  duong: '/mua-hang/nhan',
  ten: 'Nhận hàng, nhập kho',
  quyen: 'ca_hai',
  schema: QtNhanHang,
  lam: (nc, { phieuMuaId, nhapId, ...dl }) => {
    const kq = nhan(nc, layPhieu(nc.db, phieuMuaId), dl);
    if (nhapId) xoaNhap(nc, nhapId);
    return kq;
  },
});

viec({
  duong: '/mua-hang/nhap-nhanh',
  ten: 'Nhập nhanh',
  quyen: 'ca_hai',
  schema: (nc) => taoQtNhapNhanh(dsDonVi(nc.db)),
  lam: (nc, { nhapId, ...dl }) => {
    kiemNgay(nc, dl.ngayDat, 'ngayDat');
    const p = ghiPhieu(nc, null, { ...dl, henGiao: dl.ngayDat, nguoiDatId: null, kyHieu: null, soHoaDon: null, ngayHoaDon: null, vanChuyen: 0, ghiChu: null });
    const noDong = dongCuaPhieu(nc.db, p.id);
    const no = dl.cachTra === 'ghi_no';
    try {
      const kq = nhan(nc, p, {
        ngay: dl.ngayDat, nguoiNhanId: null, nguoiGiao: null, xuLyLoi: 'doi', tepIds: [], dong: noDong.map((d) => ({ dongId: d.id, thucNhan: d.soLuong, loi: 0, loiGi: null, donGia: d.donGia })),
        tra: { kieu: no ? 'ghi_no' : 'tra_ngay', cach: dl.cachTra, soTien: null, maGiaoDich: dl.maGiaoDich, hanTra: dl.hanTra },
      });
      if (nhapId) xoaNhap(nc, nhapId);
      return kq;
    } catch (e) {
      // Ô trên màn nhập nhanh tên khác ô trên màn nhận hàng.
      for (const [tu, den] of [['tra.cach', 'cachTra'], ['tra.maGiaoDich', 'maGiaoDich'], ['tra.hanTra', 'hanTra']] as const) if (nc.loiO[tu]) nc.loi(den, nc.loiO[tu]);
      for (const o of Object.keys(nc.loiO)) if (o.startsWith('tra.')) delete nc.loiO[o];
      nc.dungNeuLoi();
      throw e;
    }
  },
});

/** Nhà cung cấp không giao nữa: bỏ phần còn chờ, phiếu thành Đã nhập kho. */
viec({
  duong: '/mua-hang/dong',
  ten: 'Đóng phiếu mua',
  quyen: 'ca_hai',
  schema: QtId,
  lam: (nc, { id }) => {
    const p = layPhieu(nc.db, id);
    if (p.trangThai !== 'nhan_mot_phan') throw new LoiNghiepVu('KHONG_DONG_DUOC', p.trangThai === 'cho_giao' ? 'Chưa nhận món nào thì hủy phiếu, không cần đóng.' : `${p.so} không còn món nào chờ giao.`);
    const cho = dongCuaPhieu(nc.db, id).filter((d) => d.choGiao > 0);
    const doi = cho.find((d) => d.choDoi > 0);
    if (doi) throw new LoiNghiepVu('CON_CHO_DOI', `Nhà cung cấp chưa đổi ${sl(doi.choDoi)} ${thuongDau(doi.ten)}. Hủy phiếu trả hàng đó, rồi chọn trừ nợ hoặc nhận lại tiền.`);
    for (const d of cho) nc.db.update(phieuMuaDong).set({ soLuongBo: d.soLuongBo + d.choGiao }).where(eq(phieuMuaDong.id, d.id)).run();
    capNhatTrangThai(nc.db, id);
    nc.ghi('Đóng phiếu mua', { loai: 'phieu_mua', id, truocSau: `${p.so}, không chờ giao nữa: ${cho.map((d) => `${sl(d.choGiao)} ${thuongDau(d.ten)}`).join(', ')}` });
    return { so: p.so };
  },
});

// ---------- Trả hàng
viec({
  duong: '/mua-hang/tra-hang',
  ten: 'Trả hàng nhà cung cấp',
  quyen: 'ca_hai',
  schema: QtTraHangNcc,
  lam: (nc, dl) => {
    const { db } = nc;
    const p = layPhieu(db, dl.phieuMuaId);
    const n = layNcc(db, p.nccId);
    if (p.trangThai !== 'da_nhap' && p.trangThai !== 'nhan_mot_phan') nc.loi('phieuMuaId', 'Phiếu này chưa nhập kho');
    const d = dongCuaPhieu(db, p.id).find((x) => x.id === dl.dongId);
    if (!d) nc.loi('dongId', 'Chọn hàng cần trả');
    kiemNgay(nc, dl.ngay);
    nc.dungNeuLoi();
    if (!d) throw khongCo('món này trong phiếu');
    if (!choSoLe(d.dvt, dsDonVi(db)) && !laSoTron(dl.soLuong)) nc.loi('soLuong', CAU_MUA.soTron(d.dvt));
    if (dl.soLuong > d.daNhan) nc.loi('soLuong', CAU_MUA.chiNhap(sl(d.daNhan), d.dvt));
    else if (dl.soLuong > d.daNhan - d.daTra) nc.loi('soLuong', `Phiếu này chỉ còn ${sl(d.daNhan - d.daTra)} ${d.dvt.toLowerCase()} chưa trả`);
    const nhap = db.select({ n: sql<string>`min(${nhanHang.ngay})` }).from(nhanHangDong).innerJoin(nhanHang, eq(nhanHang.id, nhanHangDong.nhanHangId)).where(and(eq(nhanHangDong.phieuMuaDongId, d.id), sql`${nhanHangDong.vaoKho} > 0`)).get()?.n;
    if (nhap && dl.ngay < nhap) nc.loi('ngay', CAU_MUA.truocNgayNhap(nhap));
    const m = db.select().from(matHang).where(eq(matHang.id, d.matHangId)).get();
    if (!m) throw khongCo('mặt hàng này');
    const phan = lieuKho(nc, m, sangDonViKho(dl.soLuong, d.heSo), 'soLuong');
    // Trả hết phần còn lại thì trả đúng số tiền còn lại của dòng, để không lệch vài đồng do làm tròn đơn giá.
    const daTra = db.select().from(traNcc).where(and(eq(traNcc.phieuMuaDongId, d.id), eq(traNcc.trangThai, 'da_ghi'))).all();
    const soTien = dl.soLuong === d.daNhan - d.daTra && daTra.every((x) => x.cachXuLy !== 'doi') ? d.tienDaNhan - cong(daTra, (x) => x.soTien) : thanhTien(dl.soLuong, d.donGia, d.giam);
    const k = khoanCuaPhieu(db, p.id);
    if (dl.cachXuLy === 'tru_no' && !nc.loiO.soLuong && (!k || conNo(db, k.id) < soTien)) nc.loi('cachXuLy', CAU_MUA.hetNo(k ? conNo(db, k.id) : 0));
    const q = dl.cachXuLy === 'nhan_tien' && dl.quyId ? db.select().from(quy).where(eq(quy.id, dl.quyId)).get() : undefined;
    if (dl.cachXuLy === 'nhan_tien' && !q?.hoatDong) nc.loi('quyId', 'Chọn quỹ nhận tiền');
    nc.dungNeuLoi();
    const so = capSo(db, 'TM');
    const lyDo = [dl.lyDo, dl.ghiChu].filter(Boolean).join(', ');
    const t = db.insert(traNcc).values({ so, phieuMuaId: p.id, phieuMuaDongId: d.id, ngay: dl.ngay, soLuong: dl.soLuong, lyDo, cachXuLy: dl.cachXuLy, quyId: q?.id ?? null, soTien, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    const truoc = noCuaNcc(db, n.id);
    ghiSo(nc, {
      ct: { loai: 'tra_ncc', id: t.id, so }, ngay: dl.ngay, dienGiai: `Trả ${n.ten}, phiếu ${p.so}: ${thuongDau(lyDo)}`,
      kho: phan.map((x) => ({ matHangId: m.id, kho: x.kho, soLuong: -x.soLuong, loai: 'tra_ncc', giaVon: giaVonMua(d.donGia, d.giam, d.heSo), o: 'soLuong' })),
      ...(dl.cachXuLy === 'tru_no' && k && soTien > 0 ? { no: [{ khoanId: k.id, soTien: -soTien, loai: 'tra_hang_ncc', o: 'cachXuLy' }] } : {}),
      ...(q && soTien > 0 ? { quy: [{ quyId: q.id, soTien, nhom: 'ncc_hoan', doiTuong: n.ten }] } : {}),
    });
    ganTep(nc, dl.tepIds, 'tra_ncc', t.id);
    capNhatTrangThai(db, p.id);
    nc.ghi('Trả hàng nhà cung cấp', { loai: 'phieu_mua', id: p.id, truocSau: `${so}, trả ${sl(dl.soLuong)} ${thuongDau(d.ten)} của ${p.so}, ${thuongDau(CACH_TRA_NCC[dl.cachXuLy])}${dl.cachXuLy === 'doi' ? '' : ` ${tien(soTien)}`}`, lyDo });
    return { id: t.id, so, soTien, no: { truoc, sau: noCuaNcc(db, n.id) } };
  },
});

viec({
  duong: '/mua-hang/huy-tra-hang',
  ten: 'Hủy phiếu trả hàng nhà cung cấp',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const t = nc.db.select().from(traNcc).where(eq(traNcc.id, id)).get();
    if (!t) throw khongCo('phiếu trả hàng này');
    const d = dongCuaPhieu(nc.db, t.phieuMuaId).find((x) => x.id === t.phieuMuaDongId);
    if (t.cachXuLy === 'doi' && d && t.trangThai === 'da_ghi' && d.choDoi < t.soLuong) nc.loi('id', 'Nhà cung cấp đã đổi hàng rồi, không hủy được phiếu này');
    nc.dungNeuLoi();
    huySo(nc, { loai: 'tra_ncc', id, so: t.so }, { lyDo, o: 'id' });
    nc.db.update(traNcc).set({ trangThai: 'da_huy', huyLuc: nc.luc, huyNguoi: nc.nguoi.ten, huyLyDo: lyDo }).where(eq(traNcc.id, id)).run();
    capNhatTrangThai(nc.db, t.phieuMuaId);
    nc.canDuyet(`Hủy phiếu trả hàng ${t.so}, ${tien(t.soTien)}. Lý do: ${lyDo}.`);
    nc.ghi(`Hủy ${t.so}`, { loai: 'phieu_mua', id: t.phieuMuaId, lyDo: [lyDo, ghiChu].filter(Boolean).join('. ') });
    return { so: t.so };
  },
});

// ---------- Hủy phiếu
/** Các lần trả tiền còn hiệu lực của phiếu mua: chứng từ nào, từ quỹ nào, bao nhiêu. */
export function lanTra(db: Db, khoanId: number) {
  return db
    .select({ id: congNo.id, ngay: congNo.ngay, luc: congNo.luc, ctLoai: congNo.ctLoai, ctId: congNo.ctId, ctSo: congNo.ctSo, soTien: sql<number>`-${congNo.soTien}` })
    .from(congNo)
    .where(and(eq(congNo.khoanId, khoanId), eq(congNo.loai, 'tra'), isNull(congNo.daoCua), sql`NOT EXISTS (SELECT 1 FROM cong_no d WHERE d.dao_cua = ${congNo.id})`))
    .orderBy(asc(congNo.id))
    .all()
    .map((c) => ({ ...c, quy: db.select({ id: quy.id, ten: quy.ten, phieu: phieuThuChi.so, maGiaoDich: phieuThuChi.maGiaoDich }).from(soQuy).innerJoin(quy, eq(quy.id, soQuy.quyId)).leftJoin(phieuThuChi, eq(phieuThuChi.id, soQuy.phieuId)).where(and(eq(soQuy.ctLoai, c.ctLoai), eq(soQuy.ctId, c.ctId), isNull(soQuy.daoCua))).all() }));
}

viec({
  duong: '/mua-hang/huy',
  ten: 'Hủy phiếu mua',
  quyen: 'ca_hai',
  schema: QtHuyPhieuMua,
  lam: (nc, { id, lyDo, tienDaTra, ghiChu }) => {
    const { db } = nc;
    const p = layPhieu(db, id);
    const n = layNcc(db, p.nccId);
    if (p.trangThai === 'da_huy') nc.loi('id', `${p.so} đã hủy rồi`);
    if (p.trangThai === 'nhan_mot_phan') nc.loi('id', 'Đã có hàng vào kho.');
    const tra = db.select().from(traNcc).where(and(eq(traNcc.phieuMuaId, id), eq(traNcc.trangThai, 'da_ghi'))).get();
    if (tra) nc.loi('id', `Phiếu này đã trả hàng ở ${tra.so}. Hủy phiếu đó trước.`);
    const k = khoanCuaPhieu(db, id);
    const lan = k ? lanTra(db, k.id) : [];
    const tuQuy = lan.filter((l) => l.ctLoai !== 'bu_tra_truoc');
    const daTra = cong(tuQuy, (l) => l.soTien);
    if (daTra > 0 && tienDaTra === null) nc.loi('tienDaTra', CAU_MUA.thieuNoiNhanTien);
    nc.dungNeuLoi();

    if (lan.some((l) => l.ctLoai === 'bu_tra_truoc')) huySo(nc, ctBuTraTruoc(p), { lyDo, o: 'id' });
    if (k && daTra > 0) {
      // Tiền về đúng quỹ đã chi, và phiếu chi chỉ trả cho phiếu mua này: hủy luôn phiếu chi. Còn lại thì ghi một phiếu thu hôm nay.
      const chiMinhNo = (l: (typeof lan)[number]) => db.select({ s: sql<number>`count(*)` }).from(congNo).where(and(eq(congNo.ctLoai, l.ctLoai), eq(congNo.ctId, l.ctId), ne(congNo.khoanId, k.id))).get()?.s === 0;
      if (tuQuy.every((l) => l.quy.every((q) => q.id === tienDaTra) && chiMinhNo(l))) {
        for (const l of new Map(tuQuy.map((x) => [`${x.ctLoai}:${x.ctId}`, x])).values()) huySo(nc, { loai: l.ctLoai, id: l.ctId, so: l.ctSo }, { lyDo, o: 'id' });
      } else if (tienDaTra === 'tra_truoc') {
        const khoanId = moKhoan(nc, { so: 'tra_truoc', nccId: n.id, gocLoai: 'phieu_mua', gocId: id, gocSo: p.so, ngay: nc.homNay, dienGiai: `Tiền đã trả cho ${p.so}` });
        ghiSo(nc, { ct: { loai: 'hoan_mua', id, so: p.so }, ngay: nc.homNay, oNgay: 'id', dienGiai: `${p.so} đã hủy, giữ tiền làm tiền trả trước`, no: [{ khoanId: k.id, soTien: daTra, loai: 'tra' }, { khoanId, soTien: daTra, loai: 'tra_truoc' }] });
      } else {
        ghiSo(nc, { ct: { loai: 'hoan_mua', id, so: p.so }, ngay: nc.homNay, oNgay: 'id', dienGiai: `${n.ten} trả lại tiền phiếu ${p.so}`, quy: [{ quyId: tienDaTra as number, soTien: daTra, nhom: 'ncc_hoan', doiTuong: n.ten }], no: [{ khoanId: k.id, soTien: daTra, loai: 'tra' }] });
      }
    }
    if (p.trangThai === 'da_nhap' && db.$client.prepare("SELECT 1 FROM the_kho WHERE ct_loai = 'phieu_mua' AND ct_id = ? UNION SELECT 1 FROM cong_no WHERE ct_loai = 'phieu_mua' AND ct_id = ?").get(id, id)) {
      huySo(nc, ctMua(p), { lyDo, o: 'id', loiKho: (_con, thieu, ten) => `Đã bán ${sl(thieu)} ${(db.select().from(matHang).where(eq(matHang.ma, ten.split(',')[0] ?? '')).get()?.dvt ?? 'cái').toLowerCase()} của phiếu này. Dùng Trả hàng thay cho hủy.` });
    }
    db.update(phieuMua).set({ trangThai: 'da_huy', huyLuc: nc.luc, huyNguoi: nc.nguoi.ten, huyLyDo: lyDo }).where(eq(phieuMua.id, id)).run();
    const tong = k ? cong(dongCuaPhieu(db, id), (d) => d.tienDaNhan) + p.vanChuyen : 0;
    nc.canDuyet(`Hủy phiếu mua ${p.so} của ${n.ten}${tong ? `, ${tien(tong)}` : ''}. Lý do: ${lyDo}.`);
    nc.ghi(`Hủy phiếu mua ${p.so}`, { loai: 'phieu_mua', id, truocSau: `${n.ten}${tong ? `, kho và nợ trở lại như trước, ${tien(tong)}` : ', hàng chưa về'}${daTra ? `. ${tienDaTra === 'tra_truoc' ? 'Giữ làm tiền trả trước' : 'Nhận lại tiền'} ${tien(daTra)}` : ''}`, lyDo: [lyDo, ghiChu].filter(Boolean).join('. ') });
    return { so: p.so, ngay: dinhDangNgay(p.ngayDat) };
  },
});
