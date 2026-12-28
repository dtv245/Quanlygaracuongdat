import {
  AuditOutlined, BarChartOutlined, CameraOutlined, CarOutlined, ContactsOutlined, FileTextOutlined, HomeOutlined, InboxOutlined,
  SettingOutlined, ShopFilled, ShopOutlined, ShoppingCartOutlined, TeamOutlined, WalletOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';

export type MucMenu = { key: string; label: string; icon?: ReactNode; children?: MucMenu[] };

/** Menu trái, đúng thứ tự và chữ trong bản vẽ. Khóa là đường dẫn của màn. */
export const MENU: MucMenu[] = [
  { key: '/', icon: <HomeOutlined />, label: 'Tổng quan' },
  { key: '/tiep-nhan', icon: <CarOutlined />, label: 'Tiếp nhận xe' },
  { key: '/bao-gia', icon: <FileTextOutlined />, label: 'Báo giá' },
  { key: '/ban-hang', icon: <ShopOutlined />, label: 'Bán hàng, xuất kho' },
  { key: '/mua-hang', icon: <ShoppingCartOutlined />, label: 'Mua hàng' },
  { key: '/hoa-don', icon: <CameraOutlined />, label: 'Hóa đơn mua vào' },
  { key: '/kho', icon: <InboxOutlined />, label: 'Kho' },
  { key: '/quy-tien', icon: <WalletOutlined />, label: 'Quỹ tiền' },
  { key: '/cong-no', icon: <AuditOutlined />, label: 'Công nợ' },
  { key: '/khach-xe', icon: <ContactsOutlined />, label: 'Khách và xe' },
  { key: '/nha-cung-cap', icon: <ShopFilled />, label: 'Nhà cung cấp' },
  {
    key: 'nhan-vien',
    icon: <TeamOutlined />,
    label: 'Nhân viên',
    children: [
      { key: '/nhan-vien', label: 'Danh sách' },
      { key: '/cham-cong', label: 'Chấm công' },
      { key: '/ung-luong', label: 'Ứng lương' },
      { key: '/bang-luong', label: 'Bảng lương' },
      { key: '/phan-cong', label: 'Phân công việc' },
    ],
  },
  { key: '/bao-cao', icon: <BarChartOutlined />, label: 'Báo cáo' },
  { key: '/cai-dat', icon: <SettingOutlined />, label: 'Cài đặt' },
];

export const MOI_MAN = MENU.flatMap((m) => m.children ?? [m]);

/** Mục menu của đường dẫn đang mở: /ban-hang/12 thuộc mục /ban-hang. */
export function mucDangMo(duong: string): string {
  return MOI_MAN.filter((m) => m.key !== '/' && (duong === m.key || duong.startsWith(`${m.key}/`))).map((m) => m.key)[0] ?? '/';
}
