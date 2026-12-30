import { Button, Flex, Result, Spin } from 'antd';
import { useMemo, useState } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { NguCanhPhien, useHeThong } from './chung/phien.tsx';
import { Khung } from './khung/Khung.tsx';
import { MOI_MAN } from './khung/menu.tsx';
import { BanHang } from './man/banHang/BanHang.tsx';
import { BanLe } from './man/banHang/BanLe.tsx';
import { DonBanChiTiet } from './man/banHang/ChiTiet.tsx';
import { TaoDon } from './man/banHang/TaoDon.tsx';
import { KhachTraHang } from './man/banHang/TraHang.tsx';
import { BaoGia } from './man/baoGia/BaoGia.tsx';
import { BaoGiaChiTiet } from './man/baoGia/ChiTiet.tsx';
import { LapBaoGia } from './man/baoGia/LapBaoGia.tsx';
import { PhatSinh } from './man/baoGia/PhatSinh.tsx';
import { SuaBan } from './man/baoGia/SuaBan.tsx';
import { CaiDat } from './man/caiDat/CaiDat.tsx';
import { ChuaLam } from './man/ChuaLam.tsx';
import { CongNo } from './man/congNo/CongNo.tsx';
import { KhachNo } from './man/congNo/KhachNo.tsx';
import { CaiDatLanDau, DangNhap } from './man/dangNhap/DangNhap.tsx';
import { HoSoXe } from './man/khachXe/HoSoXe.tsx';
import { KhachXe } from './man/khachXe/KhachXe.tsx';
import { InBaoGia } from './man/in/InBaoGia.tsx';
import { InDoiChieuKhach, InGiaoXe, InPhieuThuChi, InSoThuChi } from './man/in/InKhach.tsx';
import { InBaoCaoThuChi, InDonLoc, InLaiLo, InSoNgay } from './man/in/InSo.tsx';
import { InBangLuong, InPhieuLuong } from './man/in/InLuong.tsx';
import { InKiemXe, InXeTrongGara } from './man/in/InXe.tsx';
import { InDoiChieuNcc, InPhieuDem, InPhieuNhap, InPhieuXuat, InTheKho } from './man/in/InKho.tsx';
import { Kho } from './man/kho/Kho.tsx';
import { DotKiemKe, KiemKe } from './man/kho/KiemKe.tsx';
import { PhieuXuat } from './man/kho/PhieuXuat.tsx';
import { TonDau } from './man/kho/TonDau.tsx';
import { PhieuMua } from './man/muaHang/ChiTiet.tsx';
import { HoaDon } from './man/muaHang/HoaDon.tsx';
import { KhoLuuHoaDon } from './man/muaHang/KhoLuuHoaDon.tsx';
import { KiemTraHoaDon } from './man/muaHang/KiemTraHoaDon.tsx';
import { MuaHang } from './man/muaHang/MuaHang.tsx';
import { NhanHang } from './man/muaHang/NhanHang.tsx';
import { NhapNhanh } from './man/muaHang/NhapNhanh.tsx';
import { TaoPhieu } from './man/muaHang/TaoPhieu.tsx';
import { HoSoNcc } from './man/nhaCungCap/HoSoNcc.tsx';
import { NhaCungCap } from './man/nhaCungCap/NhaCungCap.tsx';
import { BangLuong } from './man/nhanVien/BangLuong.tsx';
import { ChamCong } from './man/nhanVien/ChamCong.tsx';
import { NhanVien } from './man/nhanVien/NhanVien.tsx';
import { UngLuong } from './man/nhanVien/UngLuong.tsx';
import { NhomThu, QuyTien } from './man/quy/QuyTien.tsx';
import { NhanXe } from './man/tiepNhan/NhanXe.tsx';
import { TiepNhan } from './man/tiepNhan/TiepNhan.tsx';
import { DinhKy } from './man/thuChi/DinhKy.tsx';
import { LapPhieuChi } from './man/thuChi/LapPhieuChi.tsx';
import { SoThuChi } from './man/thuChi/SoThuChi.tsx';
import { BaoCaoLaiLo, BaoCaoThuChi, KiemTraSo } from './man/baoCao/BaoCao.tsx';
import { ChotSo } from './man/tongQuan/ChotSo.tsx';
import { SoNgay } from './man/tongQuan/SoNgay.tsx';
import { TongQuan } from './man/tongQuan/TongQuan.tsx';
import { ManTroLy } from './man/troLy/ManTroLy.tsx';
import { KiemXe } from './man/xeTrongGara/KiemXe.tsx';
import { XeTrongGara } from './man/xeTrongGara/XeTrongGara.tsx';

const MAN: RouteObject[] = [
  { path: '/', element: <TongQuan /> },
  { path: '/tiep-nhan', element: <TiepNhan /> },
  { path: '/tiep-nhan/nhan', element: <NhanXe /> },
  { path: '/xe-trong-gara', element: <XeTrongGara /> },
  { path: '/xe-trong-gara/kiem-xe', element: <KiemXe /> },
  { path: '/bao-gia', element: <BaoGia /> },
  { path: '/bao-gia/lap', element: <LapBaoGia /> },
  { path: '/bao-gia/:id', element: <BaoGiaChiTiet /> },
  { path: '/bao-gia/:id/sua', element: <LapBaoGia /> },
  { path: '/bao-gia/:id/ban-moi', element: <SuaBan /> },
  { path: '/bao-gia/:id/phat-sinh', element: <PhatSinh /> },
  { path: '/ban-hang', element: <BanHang /> },
  { path: '/ban-hang/ban-le', element: <BanLe /> },
  { path: '/ban-hang/tu-bao-gia/:id', element: <TaoDon /> },
  { path: '/ban-hang/:id', element: <DonBanChiTiet /> },
  { path: '/ban-hang/:id/tra-hang', element: <KhachTraHang /> },
  { path: '/mua-hang', element: <MuaHang /> },
  { path: '/mua-hang/tao', element: <TaoPhieu /> },
  { path: '/mua-hang/nhap-nhanh', element: <NhapNhanh /> },
  { path: '/mua-hang/:id', element: <PhieuMua /> },
  { path: '/mua-hang/:id/sua', element: <TaoPhieu /> },
  { path: '/mua-hang/:id/nhan', element: <NhanHang /> },
  { path: '/hoa-don', element: <HoaDon /> },
  { path: '/hoa-don/kho-luu', element: <KhoLuuHoaDon /> },
  { path: '/hoa-don/:id', element: <KiemTraHoaDon /> },
  { path: '/kho', element: <Kho /> },
  { path: '/kho/ton-dau', element: <TonDau /> },
  { path: '/kho/phieu-xuat', element: <PhieuXuat /> },
  { path: '/kho/kiem-ke', element: <KiemKe /> },
  { path: '/kho/kiem-ke/:id', element: <DotKiemKe /> },
  { path: '/quy-tien', element: <QuyTien /> },
  { path: '/quy-tien/nhom', element: <NhomThu /> },
  { path: '/quy-tien/thu-chi', element: <SoThuChi /> },
  { path: '/quy-tien/phieu-chi', element: <LapPhieuChi /> },
  { path: '/quy-tien/dinh-ky', element: <DinhKy /> },
  { path: '/cong-no', element: <CongNo /> },
  { path: '/cong-no/khach/:id', element: <KhachNo /> },
  { path: '/khach-xe', element: <KhachXe /> },
  { path: '/khach-xe/xe/:id', element: <HoSoXe /> },
  { path: '/nha-cung-cap', element: <NhaCungCap /> },
  { path: '/nha-cung-cap/:id', element: <HoSoNcc /> },
  { path: '/nhan-vien', element: <NhanVien /> },
  { path: '/chot-so', element: <ChotSo /> },
  { path: '/so-ngay/:ngay', element: <SoNgay /> },
  { path: '/bao-cao', element: <BaoCaoLaiLo /> },
  { path: '/bao-cao/thu-chi', element: <BaoCaoThuChi /> },
  { path: '/bao-cao/kiem-tra', element: <KiemTraSo /> },
  { path: '/cham-cong', element: <ChamCong /> },
  { path: '/ung-luong', element: <UngLuong /> },
  { path: '/bang-luong', element: <BangLuong /> },
  { path: '/tro-ly', element: <ManTroLy /> },
  { path: '/cai-dat/:muc?', element: <CaiDat /> },
];
/** Bản in mở ở cửa sổ riêng, không có menu. */
const IN: RouteObject[] = [
  { path: '/in/bao-gia/:id', element: <InBaoGia /> },
  { path: '/in/phieu/:id', element: <InPhieuThuChi /> },
  { path: '/in/giao-xe/:id', element: <InGiaoXe /> },
  { path: '/in/phieu-nhap/:id', element: <InPhieuNhap /> },
  { path: '/in/phieu-xuat/:id', element: <InPhieuXuat /> },
  { path: '/in/the-kho/:id', element: <InTheKho /> },
  { path: '/in/phieu-dem/:id', element: <InPhieuDem /> },
  { path: '/in/doi-chieu/:id', element: <InDoiChieuNcc /> },
  { path: '/in/doi-chieu-khach/:id', element: <InDoiChieuKhach /> },
  { path: '/in/so-thu-chi/:id', element: <InSoThuChi /> },
  { path: '/in/so-ngay/:ngay', element: <InSoNgay /> },
  { path: '/in/don-loc', element: <InDonLoc /> },
  { path: '/in/lai-lo/:thang', element: <InLaiLo /> },
  { path: '/in/bao-cao-thu-chi/:thang', element: <InBaoCaoThuChi /> },
  { path: '/in/phieu-luong/:ids', element: <InPhieuLuong /> },
  { path: '/in/bang-luong/:thang', element: <InBangLuong /> },
  { path: '/in/xe-trong-gara', element: <InXeTrongGara /> },
  { path: '/in/kiem-xe/:id', element: <InKiemXe /> },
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
