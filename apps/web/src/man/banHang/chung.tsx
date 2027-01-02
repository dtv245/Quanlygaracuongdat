import type { AiTra, CachTraHang, LoaiDong, PhuongAn, PhuTungCu, TinhTrangHangTra, TrangThaiDon, XuLyHangLoi } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { lay, type Tep } from '../../chung/api.ts';
import type { DanhMuc, Khach, Quy, Xe } from '../../chung/danhMuc.ts';
import type { ChiaTien, LoaiKhachBan, NhatKyDong } from '../baoGia/chung.tsx';

export type DonTom = { id: number; so: string; ngay: string; luc: number; bienSo: string | null; dongXe: string | null; khach: string; congTy: string | null; loaiKhach: LoaiKhachBan; tong: number; conNo: number; hanTra: string | null; trangThai: TrangThaiDon; daGiao: boolean; baoGiaId: number | null };
export type DongDon = { id: number; loai: LoaiDong; matHangId: number | null; congThoId: number | null; ten: string; dvt: string; soLuong: number; donGia: number; giam: number; giamTien: number; phuongAn: PhuongAn | null; xuatXu: string | null; mienPhi: boolean; aiTra: AiTra; giaVon: number; baoHanhThang: number; ma: string | null; thanhTien: number; tho: string | null; daTra: number; giaTra: number };
export type KhoanDon = { id: number; khachId: number | null; ten: string; loaiKhach: string | null; dienThoai: string | null; hanTra: string | null; con: number; phaiTra: number; noCu: { quaHan: { gocSo: string; hanTra: string; con: number }[]; tongNo: number } | null };
export type CocKhach = { khoanId: number; khachId: number; baoGiaId: number | null; baoGia: string | null; so: string; khach: string; con: number };
export type PhieuTra = {
  id: number; so: string; ngay: string; lyDo: string; cachXuLy: CachTraHang; soTien: number; trangThai: 'da_ghi' | 'da_huy'; ncc: string | null; tho: string | null; tep: Tep[]; hangLoi: { id: number; cach: XuLyHangLoi | null }[];
  dong: { id: number; donBanDongId: number; soLuong: number; tinhTrang: TinhTrangHangTra | null; soTien: number; ten: string; dvt: string }[];
};
export type ChiTietDon = DonTom & {
  don: { id: number; khachId: number; xeId: number | null; tienHang: number; chietKhau: number; ghiChu: string | null; thuLuc: number | null; luc: number; huyLuc: number | null; huyNguoi: string | null; huyLyDo: string | null };
  xe: Xe | null; chuXe: Khach; nguoiLap: string; baoGia: { id: number; so: string; soKm: number | null; tiepNhanId: number | null } | null; dong: DongDon[]; khoan: KhoanDon[];
  phieu: { id: number; so: string; chieu: 'thu' | 'chi'; ngay: string; luc: number; soTien: number; doiTuong: string | null; dienGiai: string | null; maGiaoDich: string | null; trangThai: string; quy: string; loaiQuy: 'tien_mat' | 'ngan_hang'; nguonLoai: string; tongPhieu: number }[]; daTra: number;
  truCoc: { soTien: number; dienGiai: string | null; ngay: string; luc: number; ten: string | null }[]; coc: CocKhach[]; phiThe: number; traHang: PhieuTra[];
  giao: { id: number; nguoiNhan: string; dienThoaiNhan: string | null; soKm: number | null; giaoLuc: number; phuTungCu: PhuTungCu; kiemTra: string[]; tep: Tep[] } | null;
  kiemGiao: string[]; baoHanh: { id: number; donBanDongId: number; ten: string; tuNgay: string; denNgay: string }[]; doiLai: { kho: string[]; quy: { ten: string; soTien: number }[]; no: { ten: string; soTien: number }[] }; nhatKy: NhatKyDong[];
  lai: { khachTra: number; phuTung: number; vatTu: number; chiRieng: number; thuKhac: number; haoHut: number; conLai: number } | null;
};
export const useDon = (id: string | number | undefined) => useQuery({ queryKey: ['don-ban', 'chi-tiet', String(id)], queryFn: () => lay<ChiTietDon>(`/don-ban/chi-tiet?id=${id}`), enabled: Boolean(id) });

export type DongXem = {
  id: number; loai: LoaiDong; ten: string; ma: string | null; dvt: string; soLuong: number; donGia: number; giam: number; phuongAn: PhuongAn | null; xuatXu: string | null; mienPhi: boolean; aiTra: AiTra; phatSinh: boolean; thanhTien: number; matHangId: number | null; giaVon: number | null;
  hang: { ton: number; giuXeKhac: number; dungDuoc: number } | null; baoHanhThang: number; thieu: number;
};
export type MonThieu = { dongId: number; matHangId: number; ma: string; ten: string; dvt: string; ton: number; dungDuoc: number; can: number; thieu: number; ncc: { nccId: number; ten: string; donGia: number; ngay: string; soNgay: number }[] };
export type XemTruoc = {
  baoGia: { id: number; so: string; ngay: string; loaiKhach: LoaiKhachBan }; xe: Xe; chuXe: Khach; congTy: string | null; dong: DongXem[]; tien: { congTho: number; phuTung: number; tienHang: number; chietKhau: number; giamTien: number; tong: number }; chia: ChiaTien | null; laiTruocCong: number; phatSinhCho: boolean;
  don: { id: number; so: string } | null; thieu: MonThieu[];
};

/** Quỹ nhận tiền trực tiếp. Quỹ "Tiền thẻ chờ về" chỉ dùng khi quẹt thẻ nên không cho chọn thẳng. */
export const quyThu = (dm: DanhMuc): Quy[] => dm.quy.filter((q) => q.hoatDong && (q.loai === 'tien_mat' || q.soTaiKhoan));
