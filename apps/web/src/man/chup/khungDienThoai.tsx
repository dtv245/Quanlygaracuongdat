import { Button, Typography } from 'antd';
import type { ReactNode } from 'react';

const { Text, Title } = Typography;
/** Điện thoại đang nối bằng mã nào thì chỉ làm được việc đó. */
export type Toi = { viec: 'hoa_don' | 'kiem_xe'; nguoi: string; gara: string | null; daGui: number; luc: number; docBien: boolean };

export const KhungDt = ({ ten, tieuDe, children }: { ten?: string | undefined; tieuDe: string; children: ReactNode }) => (
  <main style={{ minHeight: '100vh', maxWidth: 520, margin: '0 auto', background: '#fff', padding: 20, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 16 }}>
    <div><Text type="secondary">{ten ?? 'GaraPro'}</Text><Title level={3} style={{ margin: 0 }}>{tieuDe}</Title></div>
    {children}
  </main>
);
export const NutTo = ({ children, chinh, icon, dang, khoa, onClick }: { children: ReactNode; chinh?: boolean; icon?: ReactNode; dang?: boolean; khoa?: boolean; onClick: () => void }) => (
  <Button size="large" block type={chinh ? 'primary' : 'default'} icon={icon} {...(dang === undefined ? {} : { loading: dang })} {...(khoa ? { disabled: true } : {})} onClick={onClick} style={{ height: 52, fontSize: 16 }}>{children}</Button>
);
