import { dinhDangNgayNgan, gioCua, type LoaiChi, lucCua, ngayCua, NHOM_CO_SAN } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { hoi, lay, type Tep } from '../../chung/api.ts';
import type { LuaChon } from '../../chung/bieuMau.tsx';
import type { DanhMuc, Quy } from '../../chung/danhMuc.ts';

export type PhieuTom = {
  id: number; so: string; chieu: 'thu' | 'chi'; ngay: string; luc: number; quyId: number; quy: string; loaiQuy: Quy['loai']; soTien: number; doiTuong: string | null; dienGiai: string; maGiaoDich: string | null;
  trangThai: 'da_ghi' | 'da_huy'; nguonLoai: string; nguonId: number; nguonSo: string; nhom: string; soAnh: number; thieuAnh: boolean;
};
export type SoThuChi = { ds: PhieuTom[]; dauKy: number; tongThu: number; tongChi: number; cuoiKy: number; tienMat: number | null; khac: number };
export type ChiTietPhieu = PhieuTom & {
  nguoi: string; bienSo: string | null; dong: { id: number; nhomId: number; nhom: string; noiDung: string; soTien: number; mucBaoCao: string }[]; coNo: boolean; goc: string | null; daChot: boolean; huyLyDo: string | null;
  tep: (Tep & { nhom: string | null })[]; thayDoi: string[]; lichSu: { luc: number; cau: string }[];
};
export type DinhKyDs = {
  id: number; ten: string; nhomId: number; nhom: string; soTien: number | null; lapLai: 'thang' | 'quy' | 'nam'; ngayTra: number; nhacTruoc: number; quyId: number; quy: string; nguoiNhan: string | null; kyDau: string; hoatDong: boolean;
  lap: string; ky: string; ngay: string; tinhTrang: { cau: string; muc: 'tot' | 'nhac' | 'loi' | 'thuong' }; lanTruoc: number | null; soPhieu: number; soDuQuy: number; nhac: boolean;
};
export type GoiY = { nguoiNhan: string[]; xe: number[]; don: { id: number; so: string; ngay: string; ten: string; bienSo: string | null; daTra: number }[]; coc: { khoanId: number; so: string; ten: string; con: number }[] };

export const useSoThuChi = (q: { tu: string; den: string; quyId: number | null }) => useQuery({ queryKey: ['thu-chi', q], queryFn: () => lay<SoThuChi>(hoi('/thu-chi', q)) });
export const usePhieu = (id: number | null) => useQuery({ queryKey: ['thu-chi', 'chi-tiet', id], queryFn: () => lay<ChiTietPhieu>(`/thu-chi/chi-tiet?id=${id}`), enabled: id !== null });
export const useDinhKy = () => useQuery({ queryKey: ['dinh-ky'], queryFn: () => lay<DinhKyDs[]>('/dinh-ky') });
export const useGoiY = () => useQuery({ queryKey: ['thu-chi', 'goi-y'], queryFn: () => lay<GoiY>('/thu-chi/goi-y') });

/** Phiếu ghi lùi ngày thì giờ bấm lưu không có nghĩa, chỉ hiện ngày. Đơn thu lùi ngày lưu đầu ngày đó cũng vậy. */
export const lucPhieu = (d: { ngay: string; luc: number }) => (ngayCua(d.luc) === d.ngay && d.luc !== lucCua(d.ngay) ? `${dinhDangNgayNgan(d.ngay)}, ${gioCua(d.luc)}` : dinhDangNgayNgan(d.ngay));

/** Nhóm người dùng tự chọn được. Nhóm gắn với đơn, công nợ, lương thì phần mềm tự ghi. */
export const chonNhomTay = (dm: DanhMuc, chieu: 'thu' | 'chi', chiPhi = false): LuaChon[] =>
  dm.nhom.filter((n) => n.chieu === chieu && n.hoatDong && !(n.ma && NHOM_CO_SAN.includes(n.ma)) && (!chiPhi || n.mucBaoCao === 'chi_phi')).map((n) => ({ value: n.id, label: n.ten, tim: `${n.ten} ${n.viDu ?? ''}` }));

export const DUONG_CHI = '/quy-tien/phieu-chi';
export const duongChi = (loai: LoaiChi) => `${DUONG_CHI}?loai=${loai}`;
export const duongLapDinhKy = (d: Pick<DinhKyDs, 'id'>) => `${DUONG_CHI}?dinhKy=${d.id}`;

type Dien = { chieu: 'thu' | 'chi'; loaiChi: LoaiChi; soTien: number | null; quyId: number | null; nhomId: number | null; nguoiNhan: string; lyDo: string; ngay: string };
/** Đường mở form thu hoặc chi với các ô đã điền sẵn. Người dùng xem lại rồi mới lưu. */
export const duongDienPhieu = (p: Dien): string => {
  const dien = { soTien: p.soTien, quyId: p.quyId, nhomId: p.nhomId, nguoiNhan: p.nguoiNhan, lyDo: p.lyDo, ngay: p.ngay };
  return p.chieu === 'chi' ? hoi(DUONG_CHI, { loai: p.loaiChi, ...dien }) : hoi('/quy-tien/thu-chi', { thu: 'khac', ...dien });
};
export const docDien = (q: URLSearchParams) => ({ soTien: Number(q.get('soTien')) || null, quyId: Number(q.get('quyId')) || null, nhomId: Number(q.get('nhomId')) || null, nguoiNhan: q.get('nguoiNhan') ?? '', lyDo: q.get('lyDo') ?? '', ngay: q.get('ngay') });
