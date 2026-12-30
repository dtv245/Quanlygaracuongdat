import {
  AuditOutlined, BarChartOutlined, CameraOutlined, CarFilled, CarOutlined, ContactsOutlined, FileTextOutlined, HomeOutlined, InboxOutlined,
  SettingOutlined, ShopFilled, ShopOutlined, ShoppingCartOutlined, TeamOutlined, WalletOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';

export type MucMenu = { key: string; label: string; icon?: ReactNode; children?: MucMenu[] };

/** Menu trái, đúng thứ tự và chữ trong bản vẽ. Khóa là đường dẫn của màn. */
export const MENU: MucMenu[] = [
  { key: '/', icon: <HomeOutlined aria-hidden />, label: 'Tổng quan' },
  { key: '/tiep-nhan', icon: <CarOutlined aria-hidden />, label: 'Tiếp nhận xe' },
  { key: '/xe-trong-gara', icon: <CarFilled aria-hidden />, label: 'Xe trong gara' },
  { key: '/bao-gia', icon: <FileTextOutlined aria-hidden />, label: 'Báo giá' },
  { key: '/ban-hang', icon: <ShopOutlined aria-hidden />, label: 'Bán hàng, xuất kho' },
  { key: '/mua-hang', icon: <ShoppingCartOutlined aria-hidden />, label: 'Mua hàng' },
  { key: '/hoa-don', icon: <CameraOutlined aria-hidden />, label: 'Hóa đơn mua vào' },
  { key: '/kho', icon: <InboxOutlined aria-hidden />, label: 'Kho' },
  { key: '/quy-tien', icon: <WalletOutlined aria-hidden />, label: 'Quỹ tiền' },
  { key: '/cong-no', icon: <AuditOutlined aria-hidden />, label: 'Công nợ' },
  { key: '/khach-xe', icon: <ContactsOutlined aria-hidden />, label: 'Khách và xe' },
  { key: '/nha-cung-cap', icon: <ShopFilled aria-hidden />, label: 'Nhà cung cấp' },
  {
    key: 'nhan-vien',
    icon: <TeamOutlined aria-hidden />,
    label: 'Nhân viên',
    children: [
      { key: '/nhan-vien', label: 'Danh sách' },
      { key: '/cham-cong', label: 'Chấm công' },
      { key: '/ung-luong', label: 'Ứng lương' },
      { key: '/bang-luong', label: 'Bảng lương' },
    ],
  },
  { key: '/bao-cao', icon: <BarChartOutlined aria-hidden />, label: 'Báo cáo' },
  { key: '/cai-dat', icon: <SettingOutlined aria-hidden />, label: 'Cài đặt' },
];

export const MOI_MAN = MENU.flatMap((m) => m.children ?? [m]);

/** Mục menu của đường dẫn đang mở: /ban-hang/12 thuộc mục /ban-hang. */
export function mucDangMo(duong: string): string {
  if (duong === '/chot-so') return '/quy-tien';
  if (duong === '/tro-ly') return '';
  return MOI_MAN.filter((m) => m.key !== '/' && (duong === m.key || duong.startsWith(`${m.key}/`))).map((m) => m.key)[0] ?? '/';
}
