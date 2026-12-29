import { dinhDangNgayNgan, dinhDangTien, gioCua, LOAI_KHACH, type LoaiKhach, ngayCua } from '@garapro/core';
import { LockOutlined, UnlockOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Flex, Tag, Typography } from 'antd';
import { Link } from 'react-router';
import { hoi, lay } from '../../chung/api.ts';
import { Bang, BienSo, MAU } from '../../chung/hienThi.tsx';

const { Text } = Typography;
export type DonKy = { id: number; so: string; ngay: string; luc: number; bienSo: string | null; khach: string; congTy: string | null; loaiKhach: LoaiKhach; tong: number; doanhThu?: number; daThu: number; conNo: number };
export type TraHang = { id: number; so: string; ngay: string; luc: number; donId: number; don: string; bienSo: string | null; khach: string; soTien: number };
export type PhieuNgay = { id: number; so: string; chieu: 'thu' | 'chi'; luc: number; dienGiai: string; quy: string; soTien: number };
export type TrangThaiSo = 'da_chot' | 'dang_sua';
export type SoTom = { trangThai: TrangThaiSo; luc: number; nguoi: string; tienDem: number | null; tienSo: number | null; nguoiDem: string | null; lyDoLech: string | null; soLanSua: number; moLuc: number | null; moNguoi: string | null; moLyDo: string | null };
export type Tong = { soDon: number; doanhThu: number; dichVu: number; phuTung: number; thu: number; soPhieuThu: number; chi: number; soPhieuChi: number };
export type SoCuaNgay = Tong & { ngay: string; so: SoTom | null; ghiNo: number; soDonNo: number; cuoi: { tongQuy: number; ket: number; khachNo: number; noNcc: number }; don: DonKy[]; traHang: TraHang[]; phieu: PhieuNgay[] };
export type Ket = { dau: number; thu: { so: number; tien: number }; chi: { so: number; tien: number }; khac: number; cuoi: number; phieu: { id: number; so: string; chieu: 'thu' | 'chi'; luc: number; dienGiai: string; soTien: number }[] };

export type SoNgayDu = SoCuaNgay & { ket: Ket; truocKhiSua: { thu: number; chi: number; doanhThu: number; ket: number } | null; biSua: string[]; lichSu: { id: number; luc: number; nguoi: string; viec: string; truocSau: string | null; lyDo: string | null }[] };
export const useSoNgay = (ngay: string) => useQuery({ queryKey: ['so-ngay', ngay], queryFn: () => lay<SoNgayDu>(hoi('/so-ngay', { ngay })) });
export type Nhac = { ma: string; cau: string; nut: string; duong: string };
export const useNhacViec = () => useQuery({ queryKey: ['nhac-viec'], queryFn: () => lay<Nhac[]>('/nhac-viec'), refetchInterval: 60_000 });

export const TheTrangThai = ({ so }: { so: { trangThai: TrangThaiSo } | null }) =>
  !so ? <Tag color="gold" style={{ margin: 0 }}>Chưa chốt sổ</Tag> : so.trangThai === 'dang_sua' ? <Tag color="orange" icon={<UnlockOutlined aria-hidden />} style={{ margin: 0 }}>Đang mở để sửa</Tag> : <Tag color="green" icon={<LockOutlined aria-hidden />} style={{ margin: 0 }}>Đã chốt sổ</Tag>;

/** Ghi lùi ngày thì giờ bấm lưu không có nghĩa nên để trống. */
const gio = (d: { ngay: string; luc: number }, caNgay?: boolean) => {
  const g = ngayCua(d.luc) === d.ngay ? gioCua(d.luc) : '';
  return caNgay ? [dinhDangNgayNgan(d.ngay), g].filter(Boolean).join(', ') : g;
};
type DongDon = { ma: string; loai: 'don'; d: DonKy } | { ma: string; loai: 'tra'; d: TraHang };

export function BangDon({ don, traHang = [], caNgay, trong = 'Chưa có đơn bán nào' }: { don: DonKy[] | undefined; traHang?: TraHang[] | undefined; caNgay?: boolean; trong?: string }) {
  const ds: DongDon[] = [...(don ?? []).map((d) => ({ ma: `d${d.id}`, loai: 'don' as const, d })), ...traHang.map((d) => ({ ma: `t${d.id}`, loai: 'tra' as const, d }))];
  const tien = (n: number) => <span style={{ whiteSpace: 'nowrap' }}>{dinhDangTien(n)}</span>;
  return (
    <Bang<DongDon> rowKey="ma" loading={!don} dataSource={ds} locale={{ emptyText: trong }}
      columns={[
        { title: 'Giờ', render: (_, x) => <span style={{ whiteSpace: 'nowrap' }}>{gio(x.d, caNgay)}</span> },
        { title: 'Đơn', render: (_, x) => (x.loai === 'don' ? <Link to={`/ban-hang/${x.d.id}`}>{x.d.so}</Link> : <Link to={`/ban-hang/${x.d.donId}`}>{x.d.so}</Link>) },
        { title: 'Biển số', render: (_, x) => <BienSo so={x.d.bienSo} /> },
        { title: 'Khách', render: (_, x) => <Flex vertical><span>{[x.d.khach, x.loai === 'don' && x.d.congTy].filter(Boolean).join(', ')}</span><Text type="secondary" style={{ fontSize: 13 }}>{x.loai === 'don' ? LOAI_KHACH[x.d.loaiKhach] : `Khách trả hàng, đơn ${x.d.don}`}</Text></Flex> },
        { title: 'Doanh thu', align: 'right', render: (_, x) => <b>{tien(x.loai === 'don' ? (x.d.doanhThu ?? x.d.tong) : -x.d.soTien)}</b> },
        { title: 'Đã thu', align: 'right', render: (_, x) => x.loai === 'don' && tien(x.d.daThu) },
        { title: 'Còn nợ', align: 'right', render: (_, x) => x.loai === 'don' && <span style={{ color: x.d.conNo > 0 ? MAU.cam : undefined }}>{tien(x.d.conNo)}</span> },
      ]} />
  );
}

export const BangPhieu = ({ phieu, coQuy = true, moi }: { phieu: (Omit<PhieuNgay, 'quy'> & { quy?: string })[] | undefined; coQuy?: boolean; /** Phiếu ghi sau lúc này là mới thêm khi mở sổ để sửa. */ moi?: number | null }) => (
  <Bang loading={!phieu} dataSource={phieu ?? []} locale={{ emptyText: 'Chưa có phiếu thu, phiếu chi nào' }}
    columns={[
      { title: 'Giờ', render: (_, p) => gioCua(p.luc) },
      { title: 'Phiếu', render: (_, p) => <Flex gap={8} align="center"><Link to={`/quy-tien/thu-chi?phieu=${p.id}`}>{p.so}</Link>{moi && p.luc >= moi && <Tag color="orange" style={{ margin: 0 }}>Mới thêm</Tag>}</Flex> },
      { title: 'Nội dung', dataIndex: 'dienGiai' },
      ...(coQuy ? [{ title: 'Quỹ', dataIndex: 'quy' }] : []),
      { title: 'Số tiền', align: 'right' as const, render: (_: unknown, p: Omit<PhieuNgay, 'quy'>) => <b style={{ color: p.chieu === 'thu' ? MAU.xanh : MAU.do, whiteSpace: 'nowrap' }}>{p.chieu === 'thu' ? '+' : '-'}{dinhDangTien(p.soTien)}</b> },
    ]} />
);
