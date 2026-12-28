import { KeyOutlined, LogoutOutlined, MobileOutlined } from '@ant-design/icons';
import { QtDoiMatKhau, TEN_VAI_TRO } from '@garapro/core';
import { useQueryClient } from '@tanstack/react-query';
import { App, Avatar, Button, Dropdown, Flex, Typography } from 'antd';
import { useState } from 'react';
import { guiTho } from '../chung/api.ts';
import { O, useBieuMau } from '../chung/bieuMau.tsx';
import { useGui } from '../chung/gui.tsx';
import { Dong, Luoi } from '../chung/hienThi.tsx';
import { HopForm } from '../chung/hopForm.tsx';
import { usePhien } from '../chung/phien.tsx';

export function NguoiDangDung() {
  const { nguoi } = usePhien();
  const [doi, datDoi] = useState(false);
  const kho = useQueryClient();
  const gui = useGui();
  const { notification } = App.useApp();
  const ten = nguoi.ten === TEN_VAI_TRO[nguoi.vaiTro] ? nguoi.ten : `${nguoi.ten}, ${TEN_VAI_TRO[nguoi.vaiTro].toLowerCase()}`;
  return (
    <>
      <Dropdown trigger={['click']} menu={{
        items: [
          { key: 'doi', icon: <KeyOutlined />, label: 'Đổi mật khẩu' },
          { key: 'may', icon: <MobileOutlined />, label: 'Đăng xuất các máy khác' },
          { key: 'ra', icon: <LogoutOutlined />, label: 'Đăng xuất' },
        ],
        onClick: async ({ key }) => {
          if (key === 'doi') datDoi(true);
          else if (key === 'may') {
            if (await gui('/dang-xuat-may-khac', {})) notification.success({ title: 'Các máy khác phải đăng nhập lại' });
          } else {
            await guiTho('/dang-xuat', {});
            await kho.resetQueries();
          }
        },
      }}>
        <Button type="text" style={{ height: 40, padding: '0 8px' }} aria-label={`Tài khoản ${ten}`}>
          <Flex gap={8} align="center">
            <Avatar size={32} style={{ background: '#1677ff', flex: 'none' }}>{(nguoi.vaiTro === 'chu_gara' ? nguoi.ten[0] : nguoi.ten.split(' ').pop()?.[0])?.toUpperCase()}</Avatar>
            <Typography.Text className="chi-may-tinh">{ten}</Typography.Text>
          </Flex>
        </Button>
      </Dropdown>
      {doi && <HopDoiMatKhau dong={() => datDoi(false)} />}
    </>
  );
}

function HopDoiMatKhau({ dong }: { dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtDoiMatKhau,
    dau: { hienTai: '', matKhau: '', nhapLai: '' },
    duong: '/doi-mat-khau',
    xong: () => { notification.success({ title: 'Đã đổi mật khẩu' }); dong(); },
  });
  return (
    <HopForm f={f} ten="Đổi mật khẩu" nut="Đổi mật khẩu" dong={dong}>
      <O f={f} o="hienTai" nhan="Mật khẩu hiện tại" batBuoc kieu="matKhau" tuDien="current-password" />
      <Luoi>
        <O f={f} o="matKhau" nhan="Mật khẩu mới" batBuoc kieu="matKhau" />
        <O f={f} o="nhapLai" nhan="Nhập lại mật khẩu mới" batBuoc kieu="matKhau" />
      </Luoi>
      <Dong a="Các máy khác đang đăng nhập" b="Phải đăng nhập lại" />
    </HopForm>
  );
}
