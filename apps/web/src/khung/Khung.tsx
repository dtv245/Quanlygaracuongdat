import { CloudDownloadOutlined, CloudUploadOutlined, FileExcelOutlined, MenuOutlined, RobotOutlined, ToolOutlined } from '@ant-design/icons';
import { dinhDangNgayDay } from '@garapro/core';
import { Button, Drawer, Flex, Layout, Menu, Typography } from 'antd';
import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { usePhien } from '../chung/phien.tsx';
import { MENU, mucDangMo } from './menu.tsx';
import { OTim } from './OTim.tsx';
import { HopChiChuGara, HopKhoiPhuc, HopSaoLuu } from './SaoLuu.tsx';
import { DUONG_TRO_LY, TroLyProvider } from './troLy.tsx';
import { NguoiDangDung } from './NguoiDangDung.tsx';
import { ThongBao } from './ThongBao.tsx';
import { XuatExcel } from './XuatExcel.tsx';
import { HopMoDienThoai } from './HopMoDienThoai.tsx';

const { Text } = Typography;

function ThanhBen({ khiChon }: { khiChon?: () => void }) {
  const { pathname } = useLocation();
  const di = useNavigate();
  const { gara, laChu } = usePhien();
  const muc = mucDangMo(pathname);
  const [excel, datExcel] = useState(false);
  const [mo, datMo] = useState<'sao-luu' | 'khoi-phuc' | null>(null);
  const laNhanVien = MENU.some((m) => m.key === 'nhan-vien' && m.children?.some((c) => c.key === muc));
  return (
    <Flex vertical style={{ minHeight: '100%' }}>
      <Flex gap={10} align="center" style={{ height: 64, padding: '0 20px', flex: 'none' }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: '#1677ff', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 18 }}>
          <ToolOutlined />
        </div>
        <Flex vertical>
          <Text strong style={{ lineHeight: '20px' }}>{gara?.ten ?? 'Gara Cường Đạt'}</Text>
          <Text type="secondary" style={{ fontSize: 12, lineHeight: '16px' }}>{gara ? gara.diaChi.split(',').slice(-2).join(',').trim() : 'Ân Thi, Hưng Yên'}</Text>
        </Flex>
      </Flex>
      <nav aria-label="Menu chính" style={{ flex: 1 }}>
        <Menu
          mode="inline"
          selectedKeys={muc ? [muc] : []}
          defaultOpenKeys={laNhanVien ? ['nhan-vien'] : []}
          items={MENU}
          style={{ border: 0 }}
          onClick={({ key }) => {
            void di(key);
            khiChon?.();
          }}
        />
      </nav>
      <Flex vertical gap={8} style={{ padding: 12, borderTop: '1px solid #f0f0f0' }}>
        <HopMoDienThoai trenMayTinh={false} />
        <Button className="chi-dien-thoai" icon={<RobotOutlined aria-hidden />} block onClick={() => { void di(DUONG_TRO_LY); khiChon?.(); }}>Trợ lý AI</Button>
        <Button icon={<FileExcelOutlined aria-hidden />} block onClick={() => datExcel(true)}>Xuất Excel</Button>
        <Flex gap={8}>
          <Button size="small" icon={<CloudDownloadOutlined aria-hidden />} style={{ flex: 1 }} onClick={() => datMo('sao-luu')}>Sao lưu</Button>
          <Button size="small" icon={<CloudUploadOutlined aria-hidden />} style={{ flex: 1 }} onClick={() => datMo('khoi-phuc')}>Khôi phục</Button>
        </Flex>
      </Flex>
      {excel && <XuatExcel dong={() => datExcel(false)} />}
      {mo === 'sao-luu' && <HopSaoLuu dong={() => datMo(null)} />}
      {mo === 'khoi-phuc' && (laChu ? <HopKhoiPhuc dong={() => datMo(null)} /> : <HopChiChuGara dong={() => datMo(null)} />)}
    </Flex>
  );
}

export function Khung() {
  const di = useNavigate();
  const { pathname } = useLocation();
  const [moMenu, datMoMenu] = useState(false);
  const { homNay } = usePhien();
  return (
    <TroLyProvider><Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider width={232} theme="light" className="thanh-ben chi-may-tinh"><ThanhBen /></Layout.Sider>
      <Drawer placement="left" size={260} open={moMenu} onClose={() => datMoMenu(false)} closable={false} styles={{ body: { padding: 0 } }}>
        <ThanhBen khiChon={() => datMoMenu(false)} />
      </Drawer>
      <Layout style={{ minWidth: 0 }}>
        <Layout.Header className="dau-trang">
          <Flex align="center" justify="space-between" gap={12} style={{ height: 64 }}>
            <Flex gap={8} align="center" style={{ flex: 1, minWidth: 0 }}>
              <Button className="chi-dien-thoai" type="text" icon={<MenuOutlined aria-hidden />} aria-label="Mở menu" onClick={() => datMoMenu(true)} />
              <OTim />
            </Flex>
            <Flex gap={12} align="center">
              <HopMoDienThoai />
              <Button className="chi-may-tinh" type={pathname === DUONG_TRO_LY ? 'primary' : 'default'} ghost={pathname === DUONG_TRO_LY} icon={<RobotOutlined aria-hidden style={pathname === DUONG_TRO_LY ? undefined : { color: '#1d39c4' }} />} aria-current={pathname === DUONG_TRO_LY ? 'page' : undefined} onClick={() => void di(DUONG_TRO_LY)}>Trợ lý AI</Button>
              <Text type="secondary" className="chi-may-tinh">{dinhDangNgayDay(homNay)}</Text>
              <ThongBao />
              <NguoiDangDung />
            </Flex>
          </Flex>
        </Layout.Header>
        <Layout.Content className="noi-dung"><Outlet /></Layout.Content>
      </Layout>
    </Layout></TroLyProvider>
  );
}
