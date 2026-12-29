import type { DongDien } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Tag } from 'antd';
import { lay, type Tep } from '../../chung/api.ts';
import type { TrangThaiMua } from './chung.tsx';

export type TinhTrang = 'can_sua' | 'cho_xac_nhan' | 'nghi_trung' | 'chua_doc_duoc' | 'dang_doc' | 'cho_doc';
export type Nguon = 'dien_thoai' | 'anh' | 'xml';
export type HoaDonCho = { id: number; luc: number; nguon: Nguon; ncc: string | null; soHoaDon: string | null; tong: number | null; tinhTrang: TinhTrang; loi: string | null; trung: { id: number; so: string } | null };
export type FormHoaDon = { nccId: number | null; maSoThue: string; kyHieu: string; soHoaDon: string; ngayHoaDon: string | null; tongHoaDon: number | null; dong: DongDien[]; cachTra: number | string; hanTra: string | null; maGiaoDich: string };
export type HoaDonXem = {
  id: number; nguon: Nguon; trangThai: 'cho_doc' | 'dang_doc' | 'doc_xong' | 'chua_doc_duoc' | 'da_luu' | 'da_bo'; luc: number; nguoi: string; loi: string | null; phieuMuaId: number | null; tep: Tep[];
  goc: FormHoaDon; form: FormHoaDon; coNhap: boolean; tenNcc: string | null; xemLai: string[]; daCongThue: boolean; thieu: string[];
  trung: { id: number; so: string; trangThai: TrangThaiMua; kyHieu: string | null; soHoaDon: string | null; ngayHoaDon: string | null; ngayDat: string; tong: number; nguoi: string; luc: number } | null;
};
export const CACH_NHAP: Record<Nguon, string> = { dien_thoai: 'Ảnh điện thoại', anh: 'Ảnh hoặc PDF', xml: 'File XML' };
const TINH_TRANG: Record<TinhTrang, [string, string]> = { can_sua: ['Cần sửa', 'red'], cho_xac_nhan: ['Chờ xác nhận', 'gold'], nghi_trung: ['Nghi trùng', 'orange'], chua_doc_duoc: ['Chưa đọc được', 'default'], dang_doc: ['AI đang đọc', 'blue'], cho_doc: ['Chờ đọc', 'default'] };
export const TheTinhTrang = ({ t }: { t: TinhTrang }) => <Tag color={TINH_TRANG[t][1]} style={{ margin: 0 }}>{TINH_TRANG[t][0]}</Tag>;

/** Điện thoại gửi ảnh lúc nào cũng được, nên danh sách tự tải lại mỗi 3 giây khi đang mở. */
export const useHoaDonCho = () => useQuery({ queryKey: ['hoa-don', 'cho'], queryFn: () => lay<HoaDonCho[]>('/hoa-don/cho'), refetchInterval: 3000 });
export const useHoaDon = (id: string | number | undefined) =>
  useQuery({ queryKey: ['hoa-don', 'xem', String(id)], queryFn: () => lay<HoaDonXem>(`/hoa-don/xem?id=${id}`), enabled: Boolean(id), refetchInterval: (q) => (q.state.data && ['cho_doc', 'dang_doc'].includes(q.state.data.trangThai) ? 2000 : false) });
