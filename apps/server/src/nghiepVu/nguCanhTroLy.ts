import { dinhDangNgay, dinhDangSo, dinhDangSoLuong, dinhDangTien, LOAI_KHACH, type LoaiNguCanh, tienDongBan, TRANG_THAI_BG, TRANG_THAI_DON, TRANG_THAI_NHAN, type TrangThaiBg, type TrangThaiDon } from '@garapro/core';
import type { khach, xe } from '../db/bang.ts';
import { khongCo } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { goiXem } from '../khung/viec.ts';
import { banChinh, banDaDuyet, dongCuaBan } from './baoGia.ts';
import type { BaoGiaTom } from './baoGiaXem.ts';
import type { DonBanTom } from './donBanXem.ts';
import { lichSuSua, type TiepNhanXem } from './tiepNhan.ts';

type Xe = typeof xe.$inferSelect;
type Khach = typeof khach.$inferSelect;
type HangMuc = { ten: string; soLuong: number; dvt: string; tien: number | null };
export type PhieuDangLam = { loai: 'tiep_nhan' | 'bao_gia' | 'don_ban'; id: number; so: string; ngay: string; /** Phiếu nhận xe của lần vào này. */ nhan: { so: string; ngay: string } | null; trangThai: string; hangMuc: HangMuc[]; tong: number | null; conNo: number | null; duong: string };
export type DangLamViec = {
  loai: LoaiNguCanh; id: number; ten: string;
  khach: { id: number; ten: string; loai: string; dienThoai: string | null; dangNo: number; soXe: number } | null;
  xe: { id: number; bienSo: string; dongXe: string; soKhung: string | null; soKm: number | null } | null;
  phieu: PhieuDangLam | null;
  lichSu: { id: number; so: string; ngay: string; tong: number; viec: string[] }[];
};

type KhachXem = Khach & { xe: Xe[]; dangNo: number };
const khachCua = (nc: NguCanh, id: number): { k: DangLamViec['khach']; xe: Xe[] } => {
  const k = goiXem<KhachXem[]>(nc, '/khach').find((x) => x.id === id);
  return { k: k ? { id, ten: k.ten, loai: k.loai === 'cong_ty_bh' ? 'Công ty bảo hiểm' : LOAI_KHACH[k.loai], dienThoai: k.dienThoai, dangNo: k.dangNo, soXe: k.xe.length } : null, xe: k?.xe ?? [] };
};
const rutXe = (x: Xe): NonNullable<DangLamViec['xe']> => ({ id: x.id, bienSo: x.bienSo, dongXe: x.dongXe, soKhung: x.soKhung, soKm: x.soKm });
const lichSuCua = (nc: NguCanh, ds: readonly Xe[]): DangLamViec['lichSu'] =>
  ds.flatMap((x) => lichSuSua(nc.db, x.id).map((d) => ({ id: d.id, so: d.so, ngay: d.ngay, tong: d.tong, viec: d.dong.map((v) => v.ten) }))).toSorted((a, b) => (a.ngay === b.ngay ? b.id - a.id : a.ngay < b.ngay ? 1 : -1)).slice(0, 5);

type BgXem = BaoGiaTom & { xe: Xe; chuXe: Khach; baoGia: { khachId: number; tiepNhanId: number | null } };
function phieuBaoGia(nc: NguCanh, id: number): { p: PhieuDangLam; xe: Xe; khachId: number } {
  const b = goiXem<BgXem>(nc, '/bao-gia/chi-tiet', { id });
  const nhan = b.baoGia.tiepNhanId ? goiXem<TiepNhanXem>(nc, '/tiep-nhan/chi-tiet', { id: b.baoGia.tiepNhanId }) : null;
  const duyet = banDaDuyet(nc.db, id).flatMap((x) => x.dong);
  const dong = duyet.length ? duyet : dongCuaBan(nc.db, banChinh(nc.db, id).id);
  return {
    p: { loai: 'bao_gia', id, so: b.so, ngay: b.ngay, nhan: nhan && { so: nhan.so, ngay: nhan.ngay }, trangThai: TRANG_THAI_BG[b.trangThai as TrangThaiBg], hangMuc: dong.map((d) => ({ ten: d.ten, soLuong: d.soLuong, dvt: d.dvt, tien: tienDongBan(d) })), tong: b.tong, conNo: null, duong: `/bao-gia/${id}` },
    xe: b.xe, khachId: b.baoGia.khachId,
  };
}

/**
 * Khách, xe, phiếu mà người dùng đang làm việc, đọc qua đúng các đường xem của màn hình nên đủ bước xét quyền.
 * Khung bên phải và lời dặn AI cùng lấy ở đây, nên người dùng thấy gì thì AI biết đúng chừng đó.
 */
export function dangLamViec(nc: NguCanh, loai: LoaiNguCanh, id: number): DangLamViec {
  if (loai === 'khach') {
    const { k, xe } = khachCua(nc, id);
    if (!k) throw khongCo('khách này');
    const mot = xe.length === 1 ? xe[0] : undefined;
    return { loai, id, ten: k.ten, khach: k, xe: mot ? rutXe(mot) : null, phieu: null, lichSu: lichSuCua(nc, xe) };
  }
  if (loai === 'bao_gia') {
    const { p, xe, khachId } = phieuBaoGia(nc, id);
    return { loai, id, ten: `${p.so}, xe ${xe.bienSo}`, khach: khachCua(nc, khachId).k, xe: rutXe(xe), phieu: p, lichSu: lichSuCua(nc, [xe]) };
  }
  if (loai === 'don_ban') {
    const d = goiXem<DonBanTom & { don: { khachId: number }; xe: Xe | null; dong: { ten: string; soLuong: number; dvt: string; thanhTien: number }[] }>(nc, '/don-ban/chi-tiet', { id });
    return {
      loai, id, ten: d.bienSo ? `${d.so}, xe ${d.bienSo}` : `${d.so}, ${d.khach}`, khach: khachCua(nc, d.don.khachId).k, xe: d.xe && rutXe(d.xe),
      phieu: { loai, id, so: d.so, ngay: d.ngay, nhan: null, trangThai: TRANG_THAI_DON[d.trangThai as TrangThaiDon], hangMuc: d.dong.map((x) => ({ ten: x.ten, soLuong: x.soLuong, dvt: x.dvt, tien: x.thanhTien })), tong: d.tong, conNo: d.conNo, duong: `/ban-hang/${id}` },
      lichSu: d.xe ? lichSuCua(nc, [d.xe]) : [],
    };
  }
  const { xe, chu } = goiXem<{ xe: Xe; chu: Khach | undefined }>(nc, '/xe/chi-tiet', { id });
  const { phieu: mo } = goiXem<{ phieu: { id: number } | null }>(nc, '/xe/tra-bien', { bienSo: xe.bienSo });
  const nhan = mo && goiXem<TiepNhanXem>(nc, '/tiep-nhan/chi-tiet', { id: mo.id });
  const bg = nhan?.baoGia.find((b) => b.trangThai !== 'da_huy' && b.trangThai !== 'tu_choi');
  const phieu: PhieuDangLam | null = bg ? phieuBaoGia(nc, bg.id).p : nhan && { loai: 'tiep_nhan', id: nhan.id, so: nhan.so, ngay: nhan.ngay, nhan: { so: nhan.so, ngay: nhan.ngay }, trangThai: TRANG_THAI_NHAN[nhan.trangThai], hangMuc: nhan.viec.map((ten) => ({ ten, soLuong: 1000, dvt: '', tien: null })), tong: null, conNo: null, duong: `/tiep-nhan?phieu=${nhan.id}` };
  return { loai, id, ten: `${xe.bienSo}, ${xe.dongXe}`, khach: chu ? khachCua(nc, chu.id).k : null, xe: rutXe(xe), phieu, lichSu: lichSuCua(nc, [xe]) };
}

const tien = (n: number | null) => (n === null ? null : dinhDangTien(n));
/** Phần gửi cho AI. Số điện thoại và số khung không cần để trả lời nên không gửi. */
export function chuDangLamViec(d: DangLamViec): string {
  return JSON.stringify({
    dang_chon: d.ten,
    ...(d.khach ? { khach: { ten: d.khach.ten, loai: d.khach.loai, dang_no: tien(d.khach.dangNo), so_xe: d.khach.soXe } } : {}),
    ...(d.xe ? { xe: { bien_so: d.xe.bienSo, loai_xe: d.xe.dongXe, so_km: d.xe.soKm === null ? null : dinhDangSo(d.xe.soKm) } } : {}),
    ...(d.phieu ? { phieu: { so: d.phieu.so, ngay: dinhDangNgay(d.phieu.ngay), nhan_xe: d.phieu.nhan && `${d.phieu.nhan.so}, ngày ${dinhDangNgay(d.phieu.nhan.ngay)}`, tinh_trang: d.phieu.trangThai, tong: tien(d.phieu.tong), con_no: tien(d.phieu.conNo), hang_muc: d.phieu.hangMuc.slice(0, 30).map((h) => ({ ten: h.ten, so_luong: `${dinhDangSoLuong(h.soLuong)} ${h.dvt.toLowerCase()}`.trim(), tien: tien(h.tien) })) } } : {}),
    lan_sua_truoc: d.lichSu.map((l) => ({ don: l.so, ngay: dinhDangNgay(l.ngay), tong: tien(l.tong), viec: l.viec.slice(0, 12) })),
  });
}
