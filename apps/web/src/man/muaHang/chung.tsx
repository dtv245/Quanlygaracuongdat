import { dinhDangSoLuong, dinhDangTien, thuongDau } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Button, Tag, Tooltip } from 'antd';
import type { ReactNode } from 'react';
import { lay, type Tep } from '../../chung/api.ts';
import type { LuaChon } from '../../chung/bieuMau.tsx';
import { chonQuySoDu, type DanhMuc, type Ncc } from '../../chung/danhMuc.ts';

export type TrangThaiMua = 'cho_giao' | 'nhan_mot_phan' | 'da_nhap' | 'da_huy';
export type PhieuTom = {
  id: number; so: string; ngayDat: string; henGiao: string; nccId: number; soHoaDon: string | null; trangThai: TrangThaiMua; cachTra: 'quy' | 'ghi_no' | 'tra_truoc'; trongThang: boolean;
  hang: { ten: string; dvt: string; soLuong: number; choGiao: number }[]; tong: number; conNo: number; hanTra: string | null; daTraTu: string[];
};
export type DongPhieu = {
  id: number; matHangId: number; ma: string; ten: string; dvt: string; dvtKho: string; heSo: number; soLuong: number; donGia: number; giam: number; soLuongBo: number; baoGiaId: number | null; muaCho: { id: number; so: string; bienSo: string } | null;
  daNhan: number; daTra: number; choDoi: number; choGiao: number; tienDaNhan: number; kho: 'phu_tung' | 'son_go'; giaVonCu: number | null; giaBan: number; dangCho: number;
};
export type ChiTietMua = {
  phieu: {
    id: number; so: string; nccId: number; ngayDat: string; henGiao: string; nguoiDatId: number | null; kyHieu: string | null; soHoaDon: string | null; ngayHoaDon: string | null; cachTra: 'quy' | 'ghi_no' | 'tra_truoc'; quyId: number | null;
    hanTra: string | null; vanChuyen: number; ghiChu: string | null; trangThai: TrangThaiMua; huyLuc: number | null; huyNguoi: string | null; huyLyDo: string | null;
  };
  ncc: Ncc; nguoiDat: string | null; nguoiLap: string; dong: DongPhieu[]; tong: number; khoan: { id: number; hanTra: string | null; conNo: number } | null; noNcc: number; traTruoc: number;
  lanNhan: { id: number; ngay: string; nguoiNhan: string | null; nguoiGiao: string | null; xuLyLoi: 'doi' | 'tra' | null; dong: { id: number; phieuMuaDongId: number; thucNhan: number; loi: number; loiGi: string | null; vaoKho: number; hangDoi: number; donGia: number; thanhTien: number }[] }[];
  lanTra: { id: number; ngay: string; ctSo: string; ctLoai: string; soTien: number; quy: { id: number; ten: string; phieu: string | null; maGiaoDich: string | null }[] }[];
  traHang: { id: number; so: string; ngay: string; ten: string; dvt: string; soLuong: number; lyDo: string; cachXuLy: 'doi' | 'tru_no' | 'nhan_tien'; quy: string | null; soTien: number; trangThai: 'da_ghi' | 'da_huy'; tep: Tep[] }[];
  tep: (Tep & { nhom: string | null })[];
  nhatKy: { id: number; luc: number; nguoi: string; viec: string; truocSau: string | null; lyDo: string | null }[];
};
export type NccNo = Ncc & { dangNo: number; traTruoc: number; soPhieuNo: number; hanGanNhat: string | null };

export const usePhieuMua = (id: number | string | undefined) => useQuery({ queryKey: ['mua-hang', 'chi-tiet', String(id)], queryFn: () => lay<ChiTietMua>(`/mua-hang/chi-tiet?id=${id}`), enabled: Boolean(id) });
export const useNcc = () => useQuery({ queryKey: ['ncc'], queryFn: () => lay<NccNo[]>('/ncc') });

const GIAO: Record<TrangThaiMua, [string, string]> = { cho_giao: ['Chờ giao', 'gold'], nhan_mot_phan: ['Nhận một phần', 'orange'], da_nhap: ['Đã nhập kho', 'green'], da_huy: ['Đã hủy', 'default'] };
export const TheGiao = ({ t }: { t: TrangThaiMua }) => <Tag color={GIAO[t][1]} style={{ margin: 0 }}>{GIAO[t][0]}</Tag>;
export const TheNhap = () => <Tag style={{ margin: 0 }}>Nháp</Tag>;

export function TheTra({ p }: { p: Pick<PhieuTom, 'conNo' | 'daTraTu' | 'cachTra' | 'trangThai'> }) {
  if (p.trangThai === 'da_huy') return null;
  if (p.trangThai === 'cho_giao') return <Tag color="default" style={{ margin: 0 }}>{p.cachTra === 'ghi_no' ? 'Sẽ ghi nợ' : 'Trả khi nhận'}</Tag>;
  if (p.conNo > 0) return <Tag color="orange" style={{ margin: 0 }}>{p.daTraTu.length ? 'Còn nợ một phần' : 'Ghi nợ'}</Tag>;
  return <Tag color="blue" style={{ margin: 0 }}>{p.daTraTu.join(', ') || 'Đã trả đủ'}</Tag>;
}

export const slDvt = (n: number, dvt: string) => `${dinhDangSoLuong(n)} ${dvt.toLowerCase()}`;
/** "Cản trước Toyota Vios (2), đèn sương mù trái Vios (2)" */
export const keHang = (ds: { ten: string; soLuong: number }[]) => ds.map((h, i) => `${i ? thuongDau(h.ten) : h.ten} (${dinhDangSoLuong(h.soLuong)})`).join(', ');

/** Cách trả: ghi nợ, từng quỹ, và tiền đã trả trước nếu nhà cung cấp còn giữ. */
export const chonCachTra = (dm: DanhMuc, traTruoc: number, ghiNo = true): LuaChon[] => [
  ...(ghiNo ? [{ value: 'ghi_no', label: 'Ghi nợ' }] : []),
  ...chonQuySoDu(dm.quy),
  ...(traTruoc > 0 ? [{ value: 'tra_truoc', label: `Tiền trả trước, ${dinhDangTien(traTruoc)}` }] : []),
];

/** Nút bị khóa thì rê chuột vào sẽ thấy lý do. */
export function NutKhoa({ khoa, children, onClick, chinh, nguyHiem, nho }: { khoa?: string | false | null | undefined; children: ReactNode; onClick: () => void; chinh?: boolean; nguyHiem?: boolean; nho?: boolean }) {
  const nut = <Button size={nho ? 'small' : 'middle'} type={chinh ? 'primary' : 'default'} danger={nguyHiem} disabled={Boolean(khoa)} onClick={onClick}>{children}</Button>;
  return khoa ? <Tooltip title={khoa}><span>{nut}</span></Tooltip> : nut;
}
