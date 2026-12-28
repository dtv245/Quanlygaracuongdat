import { BellOutlined, CloudDownloadOutlined, CloudUploadOutlined, FileExcelOutlined, MenuOutlined, RobotOutlined, ToolOutlined } from '@ant-design/icons';
import { dinhDangNgayDay } from '@garapro/core';
import { Badge, Button, Drawer, Flex, Input, Layout, Menu, Typography } from 'antd';
import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { usePhien } from '../chung/phien.tsx';
import { useChoDuyet } from '../man/ChoDuyet.tsx';
import { MENU, mucDangMo } from './menu.tsx';
import { NguoiDangDung } from './NguoiDangDung.tsx';

const { Text } = Typography;

function ThanhBen({ khiChon }: { khiChon?: () => void }) {
  const { pathname } = useLocation();
  const di = useNavigate();
  const { gara } = usePhien();
  const muc = mucDangMo(pathname);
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
          selectedKeys={[muc]}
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
        <Button icon={<FileExcelOutlined aria-hidden />} block>Xuất Excel</Button>
        <Flex gap={8}>
          <Button size="small" icon={<CloudDownloadOutlined aria-hidden />} style={{ flex: 1 }}>Sao lưu</Button>
          <Button size="small" icon={<CloudUploadOutlined aria-hidden />} style={{ flex: 1 }}>Khôi phục</Button>
        </Flex>
      </Flex>
    </Flex>
  );
}

export function Khung() {
  const [moMenu, datMoMenu] = useState(false);
  const { homNay, laChu } = usePhien();
  const di = useNavigate();
  const { data: cho } = useChoDuyet();
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider width={232} theme="light" className="thanh-ben chi-may-tinh"><ThanhBen /></Layout.Sider>
      <Drawer placement="left" size={260} open={moMenu} onClose={() => datMoMenu(false)} closable={false} styles={{ body: { padding: 0 } }}>
        <ThanhBen khiChon={() => datMoMenu(false)} />
      </Drawer>
      <Layout style={{ minWidth: 0 }}>
        <Layout.Header className="dau-trang">
          <Flex align="center" justify="space-between" gap={12} style={{ height: 64 }}>
            <Flex gap={8} align="center" style={{ flex: 1, minWidth: 0 }}>
              <Button className="chi-dien-thoai" type="text" icon={<MenuOutlined aria-hidden />} aria-label="Mở menu" onClick={() => datMoMenu(true)} />
              <Input prefix={<RobotOutlined style={{ color: '#1d39c4' }} />} aria-label="Tìm kiếm" placeholder="Hỏi trợ lý AI, hoặc tìm biển số, khách, mã phiếu" style={{ maxWidth: 440 }} />
            </Flex>
            <Flex gap={12} align="center">
              <Text type="secondary" className="chi-may-tinh">{dinhDangNgayDay(homNay)}</Text>
              <Badge count={laChu ? cho?.length : 0} size="small"><Button type="text" shape="circle" icon={<BellOutlined style={{ fontSize: 18 }} />} aria-label="Thông báo" onClick={() => void di('/')} /></Badge>
              <NguoiDangDung />
            </Flex>
          </Flex>
        </Layout.Header>
        <Layout.Content className="noi-dung"><Outlet /></Layout.Content>
      </Layout>
    </Layout>
  );
}
