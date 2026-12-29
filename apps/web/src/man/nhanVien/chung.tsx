import type { LuongMotNguoi, NHAN_LUONG_QUA, TheoKhoan } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Flex, Typography } from 'antd';
import { hoi, lay } from '../../chung/api.ts';

export type NhanVienDu = {
  id: number; ten: string; dienThoai: string | null; viTri: string | null; ngayVao: string | null; nhanQua: keyof typeof NHAN_LUONG_QUA; hoatDong: boolean; ngayNghi: string | null; luongThang: number; tuThang: string;
  phuCap: { khoanId: number; ten: string; theo: TheoKhoan; soTien: number }[]; khoaXoa: string | null; soCong: number; daUng: number; conNhan: number; daTra: boolean; chuaTra: { thang: string; soTien: number }[];
};
export type CotKhoan = { id: number; ten: string; dau: 'cong' | 'tru'; theo: TheoKhoan; muc: number | null; moiThang: boolean; tong: number };
export type DongLuong = LuongMotNguoi & { id: number; ten: string; viTri: string | null; nhanQua: keyof typeof NHAN_LUONG_QUA; hoatDong: boolean; tra: { id: number; ngay: string; quy: string | null; phieu: { id: number; so: string } | null } | null };
export type BangLuongThang = { thang: string; congDuThang: number; khoan: CotKhoan[]; dong: DongLuong[]; tong: { soNguoi: number; soCong: number; theoCong: number; daUng: number; conNhan: number; chiPhi: number }; chuaTra: { soNguoi: number; soTien: number }; daTra: number };

export const useNhanVien = () => useQuery({ queryKey: ['nhan-vien'], queryFn: () => lay<NhanVienDu[]>('/nhan-vien') });
export const useBangLuong = (thang: string) => useQuery({ queryKey: ['bang-luong', thang], queryFn: () => lay<BangLuongThang>(hoi('/bang-luong', { thang })) });

export const TenVaViec = ({ ten, viTri }: { ten: string; viTri: string | null }) => (
  <Flex vertical style={{ lineHeight: '20px' }}><b>{ten}</b>{viTri && <Typography.Text type="secondary" style={{ fontSize: 13 }}>{viTri}</Typography.Text>}</Flex>
);
