import { donViCong, donViHang, type Kho, type LoaiKhach, type MucDonVi, type MucNhom, type NhomCong, type QuyTac, TEN_KHO, dinhDangDienThoai, dinhDangTien } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { lay } from './api.ts';
import type { LuaChon } from './bieuMau.tsx';

export type Khach = { id: number; ten: string; dienThoai: string | null; loai: LoaiKhach | 'cong_ty_bh'; congTyBhId: number | null; diaChi: string | null; maSoThue: string | null; ghiChu: string | null; hoatDong: boolean };
export type Xe = { id: number; bienSo: string; dongXe: string; soKhung: string | null; khachId: number; soKm: number | null; baoDuongKm: number | null };
export type Ncc = { id: number; ten: string; maSoThue: string | null; dienThoai: string; email: string | null; nhomHang: string[]; soNgayNo: number; hanMucNo: number | null; nganHang: string | null; soTaiKhoan: string | null; hoatDong: boolean };
export type MatHang = {
  id: number; ma: string; ten: string; kho: Kho; dvt: string; giaVon: number; giaBan: number; tonToiThieu: number | null; viTri: string | null; xuatXu: string | null; hoatDong: boolean;
  ton: number; tonKho: Record<Kho, number>; nhap: number; xuat: number; giu: number; giaTri: number;
  /** Đã từng có trong kho, nên giá vốn là giá lần trước chứ không phải giá đoán lúc tạo mã. */
  tungCo: boolean;
  /** Nhà cung cấp bán gần nhất. */
  nccId: number | null;
};
export type NhanVien = { id: number; ten: string; viTri: string | null; hoatDong: boolean };
export type QuyDoi = { id: number; matHangId: number; dvtMua: string; heSo: number; giaMua: number };
export type CongTho = { id: number; ten: string; nhom: NhomCong; donGia: number; baoHanhThang: number; hoatDong: boolean };
export type DongGoi = { id: number; loai: 'dich_vu' | 'hang_hoa'; congThoId: number | null; matHangId: number | null; ten: string; soLuong: number; donGia: number };
export type GoiMau = { id: number; ten: string; dongXe: string | null; nhacKm: number | null; hoatDong: boolean; dong: DongGoi[] };
export type Quy = { id: number; ten: string; loai: 'tien_mat' | 'ngan_hang'; nganHang: string | null; soTaiKhoan: string | null; chuTaiKhoan: string | null; hoatDong: boolean; soDu: number };
export type NhomThuChi = { id: number; ma: string | null; ten: string; chieu: 'thu' | 'chi'; mucBaoCao: MucNhom; viDu: string | null; hoatDong: boolean };

export type DanhMuc = {
  khach: Khach[]; xe: Xe[]; dongXe: string[]; ncc: Ncc[]; matHang: MatHang[]; quyDoi: QuyDoi[]; congTho: CongTho[]; goiMau: GoiMau[]; quy: Quy[]; nhom: NhomThuChi[]; nhanVien: NhanVien[]; donVi: MucDonVi[]; quyTac: QuyTac;
};

/** Mọi danh sách để chọn. Lưu xong việc nào thì tự tải lại. */
export const useDanhMuc = () => useQuery({ queryKey: ['danh-muc'], queryFn: () => lay<DanhMuc>('/danh-muc'), staleTime: 30_000 });

const chuoi = (...a: (string | null | undefined)[]) => a.filter(Boolean).join(', ');

export const chonKhach = (ds: Khach[]): LuaChon[] =>
  ds.map((k) => ({ value: k.id, label: chuoi(k.ten, dinhDangDienThoai(k.dienThoai)), tim: chuoi(k.ten, k.dienThoai) }));
export const chonNcc = (ds: Ncc[]): LuaChon[] => ds.filter((n) => n.hoatDong).map((n) => ({ value: n.id, label: n.ten, tim: chuoi(n.ten, n.maSoThue, n.dienThoai) }));
export const chonXe = (ds: Xe[]): LuaChon[] => ds.map((x) => ({ value: x.id, label: chuoi(x.bienSo, x.dongXe) }));
export const chonHang = (ds: MatHang[]): LuaChon[] => ds.filter((m) => m.hoatDong).map((m) => ({ value: m.id, label: `${m.ma}, ${m.ten}` }));
export const chonQuy = (ds: Quy[]): LuaChon[] => ds.filter((q) => q.hoatDong).map((q) => ({ value: q.id, label: q.ten, tim: q.ten }));
export const chonQuySoDu = (ds: Quy[]): LuaChon[] => ds.filter((q) => q.hoatDong).map((q) => ({ value: q.id, label: `${q.ten}, ${dinhDangTien(q.soDu)}`, tim: q.ten }));
export const chonNhanVien = (ds: NhanVien[]): LuaChon[] => ds.filter((n) => n.hoatDong).map((n) => ({ value: n.id, label: n.ten }));
/** Các đơn vị mua được của một món: đơn vị trong kho và các đơn vị đã khai cách đổi. */
export const chonDvtMua = (dm: DanhMuc, m: MatHang | undefined): LuaChon[] => (m ? tuDs([m.dvt, ...dm.quyDoi.filter((q) => q.matHangId === m.id).map((q) => q.dvtMua)]) : []);
/** Số đơn vị kho trong một đơn vị mua, nhân 1.000. */
export const heSoMua = (dm: DanhMuc, m: MatHang | undefined, dvt: string | null | undefined): number => (m && dvt !== m.dvt ? (dm.quyDoi.find((q) => q.matHangId === m.id && q.dvtMua === dvt)?.heSo ?? 1000) : 1000);
export const CHON_KHO: LuaChon[] = Object.entries(TEN_KHO).map(([value, label]) => ({ value, label }));
export const tuBang = (b: Record<string, string>): LuaChon[] => Object.entries(b).map(([value, label]) => ({ value, label }));
export const tuDs = (ds: readonly string[]): LuaChon[] => ds.map((value) => ({ value, label: value }));
/** Các đơn vị của phụ tùng, vật tư. Nếu mặt hàng cũ đang dùng đơn vị khác thì vẫn giữ để không mất giá trị. */
export const chonDonViHang = (dm: Pick<DanhMuc, 'donVi'> | undefined, giu?: string | null): LuaChon[] => {
  const ds = donViHang(dm?.donVi);
  return tuDs(giu && !ds.includes(giu) ? [...ds, giu] : ds);
};
/** Các đơn vị của công thợ, dịch vụ. */
export const chonDonViCong = (dm: Pick<DanhMuc, 'donVi'> | undefined, giu?: string | null): LuaChon[] => {
  const ds = donViCong(dm?.donVi);
  return tuDs(giu && !ds.includes(giu) ? [...ds, giu] : ds);
};
