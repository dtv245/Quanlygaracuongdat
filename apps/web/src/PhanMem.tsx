import { Button, Flex, Result, Spin } from 'antd';
import { useMemo, useState } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { NguCanhPhien, useHeThong } from './chung/phien.tsx';
import { Khung } from './khung/Khung.tsx';
import { MOI_MAN } from './khung/menu.tsx';
import { CaiDat } from './man/caiDat/CaiDat.tsx';
import { ChuaLam } from './man/ChuaLam.tsx';
import { CaiDatLanDau, DangNhap } from './man/dangNhap/DangNhap.tsx';
import { TongQuan } from './man/TongQuan.tsx';

const MAN: RouteObject[] = [
  { path: '/', element: <TongQuan /> },
  { path: '/cai-dat/:muc?', element: <CaiDat /> },
];
const daCo = new Set(MAN.map((m) => m.path?.split('/:')[0]));
const duong = createBrowserRouter([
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
