import type { AiChiuChenh, LoaiKhach } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { lay } from '../../chung/api.ts';

export type Giay = { ten: string; co: { ten: string; ngay: string; tepId: number; tep: string; kieu: string } | null };
export type HoSoBh = { id: number; soHoSo: string; giamDinh: string | null; dienThoaiGiamDinh: string | null; donId: number; so: string; ngayBan: string; giay: Giay[]; thieu: string[] };
export type KhoanKhach = {
  id: number; so: string; gocLoai: string; donId: number | null; ngay: string; bienSo: string | null; con: number; hanTra: string | null; quaHan: number | null; dienGiai: string; hoSo: HoSoBh | null; soLanDoiHan: number; nhacCuoi: number | null;
  /** Tên chủ xe, khi người đang nợ khoản này không phải chủ xe. */
  chuXe: string | null;
};
type Nhom = { tong: number; don: string[] };
export type KhachNo = {
  khach: { id: number; ten: string; loai: LoaiKhach | 'cong_ty_bh'; dienThoai: string | null; giayTo: string[] | null }; tuoi: { tatCa: Nhom; chuaDenHan: Nhom; duoi30: Nhom; tren30: Nhom }; khoan: KhoanKhach[];
  daTra: { id: number; so: string; donId: number | null; ngay: string; bienSo: string | null }[];
  giamNo: { id: number; khoanId: number; so: string; soTien: number; aiChiu: AiChiuChenh; lyDo: string; trangThai: 'da_ghi' | 'da_huy'; luc: number }[];
  coc: { khoanId: number; so: string; con: number }[]; lichSu: { luc: number; ngay: string | null; cau: string }[]; viec: { id: number; loai: string; khoanId: number | null; noiDung: string; ngay: string }[];
  cham: { so: string; cau: string } | null; tenGara: string; nguoiLienHe: { nguoiNhan: string; dienThoai: string } | null;
};
export const useKhachNo = (id: number | string | undefined) => useQuery({ queryKey: ['cong-no', 'khach', String(id)], queryFn: () => lay<KhachNo>(`/cong-no/khach?id=${id}`), enabled: Boolean(id) });
/** Đơn đã ghi nợ có hẹn ngày trả, hoặc nợ cũ. Đơn chưa thu lần nào thì phải thu ở đơn bán. */
export const daGhiNo = (k: KhoanKhach) => k.gocLoai !== 'don_ban' || k.hanTra !== null;
