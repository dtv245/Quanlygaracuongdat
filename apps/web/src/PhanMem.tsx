import { Button, Flex, Result, Spin } from 'antd';
import { useMemo, useState } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { NguCanhPhien, useHeThong } from './chung/phien.tsx';
import { Khung } from './khung/Khung.tsx';
import { MOI_MAN } from './khung/menu.tsx';
import { CaiDat } from './man/caiDat/CaiDat.tsx';
import { ChuaLam } from './man/ChuaLam.tsx';
import { CongNo } from './man/congNo/CongNo.tsx';
import { CaiDatLanDau, DangNhap } from './man/dangNhap/DangNhap.tsx';
import { HoSoXe } from './man/khachXe/HoSoXe.tsx';
import { KhachXe } from './man/khachXe/KhachXe.tsx';
import { InDoiChieuNcc, InPhieuDem, InPhieuNhap, InPhieuXuat, InTheKho } from './man/in/InKho.tsx';
import { Kho } from './man/kho/Kho.tsx';
import { DotKiemKe, KiemKe } from './man/kho/KiemKe.tsx';
import { PhieuXuat } from './man/kho/PhieuXuat.tsx';
import { TonDau } from './man/kho/TonDau.tsx';
import { PhieuMua } from './man/muaHang/ChiTiet.tsx';
import { HoaDon } from './man/muaHang/HoaDon.tsx';
import { MuaHang } from './man/muaHang/MuaHang.tsx';
import { NhanHang } from './man/muaHang/NhanHang.tsx';
import { NhapNhanh } from './man/muaHang/NhapNhanh.tsx';
import { TaoPhieu } from './man/muaHang/TaoPhieu.tsx';
import { HoSoNcc } from './man/nhaCungCap/HoSoNcc.tsx';
import { NhaCungCap } from './man/nhaCungCap/NhaCungCap.tsx';
import { NhanVien } from './man/nhanVien/NhanVien.tsx';
import { NhomThu, QuyTien } from './man/quy/QuyTien.tsx';
import { TongQuan } from './man/TongQuan.tsx';

const MAN: RouteObject[] = [
  { path: '/', element: <TongQuan /> },
  { path: '/mua-hang', element: <MuaHang /> },
  { path: '/mua-hang/tao', element: <TaoPhieu /> },
  { path: '/mua-hang/nhap-nhanh', element: <NhapNhanh /> },
  { path: '/mua-hang/:id', element: <PhieuMua /> },
  { path: '/mua-hang/:id/sua', element: <TaoPhieu /> },
  { path: '/mua-hang/:id/nhan', element: <NhanHang /> },
  { path: '/hoa-don', element: <HoaDon /> },
  { path: '/kho', element: <Kho /> },
  { path: '/kho/ton-dau', element: <TonDau /> },
  { path: '/kho/phieu-xuat', element: <PhieuXuat /> },
  { path: '/kho/kiem-ke', element: <KiemKe /> },
  { path: '/kho/kiem-ke/:id', element: <DotKiemKe /> },
  { path: '/quy-tien', element: <QuyTien /> },
  { path: '/quy-tien/nhom', element: <NhomThu /> },
  { path: '/cong-no', element: <CongNo /> },
  { path: '/khach-xe', element: <KhachXe /> },
  { path: '/khach-xe/xe/:id', element: <HoSoXe /> },
  { path: '/nha-cung-cap', element: <NhaCungCap /> },
  { path: '/nha-cung-cap/:id', element: <HoSoNcc /> },
  { path: '/nhan-vien', element: <NhanVien /> },
  { path: '/cai-dat/:muc?', element: <CaiDat /> },
];
/** Bản in mở ở cửa sổ riêng, không có menu. */
const IN: RouteObject[] = [
  { path: '/in/phieu-nhap/:id', element: <InPhieuNhap /> },
  { path: '/in/phieu-xuat/:id', element: <InPhieuXuat /> },
  { path: '/in/the-kho/:id', element: <InTheKho /> },
  { path: '/in/phieu-dem/:id', element: <InPhieuDem /> },
  { path: '/in/doi-chieu/:id', element: <InDoiChieuNcc /> },
];
const daCo = new Set(MAN.map((m) => m.path?.split('/:')[0]));
const duong = createBrowserRouter([
  ...IN,
  {
    path: '/',
    element: <Khung />,
    children: [...MAN, ...MOI_MAN.filter((m) => !daCo.has(m.key)).map((m) => ({ path: m.key, element: <ChuaLam ten={m.label} /> })), { path: '*', element: <ChuaLam ten="Không có trang này" /> }],
  },
]);

/** Chưa có tài khoản thì mở màn cài đặt lần đầu, chưa đăng nhập thì mở màn đăng nhập. */
export function PhanMem() {
  const { data, error, refetch } = useHeThong();
  const [buoc, datBuoc] = useState<number | null>(null);
  const phien = useMemo(() => (data?.nguoi ? { ...data, nguoi: data.nguoi, laChu: data.nguoi.vaiTro === 'chu_gara' } : null), [data]);
  if (!data) {
    return error ? <Result status="warning" title="Không nối được tới máy chính" subTitle={error.message} extra={<Button type="primary" onClick={() => void refetch()}>Thử nối lại</Button>} /> : <Flex justify="center" style={{ padding: 120 }}><Spin size="large" /></Flex>;
  }
  if (data.chuaCaiDat || (buoc !== null && buoc < 3)) {
    return <CaiDatLanDau buoc={buoc ?? 0} datBuoc={(b) => { datBuoc(b); void refetch(); }} />;
  }
  if (!phien) return <DangNhap />;
  return (
    <NguCanhPhien.Provider value={phien}><RouterProvider router={duong} /></NguCanhPhien.Provider>
  );
}
