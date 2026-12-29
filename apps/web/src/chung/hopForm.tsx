import { Button, Flex, Modal } from 'antd';
import type { ReactNode } from 'react';
import { type BieuMau, KhungLoi } from './bieuMau.tsx';

type Props = { f: BieuMau; ten: ReactNode; nut: string; dong: () => void; children: ReactNode; rong?: number; lam?: string; huy?: string; nutThem?: ReactNode; nguyHiem?: boolean; khoaNut?: boolean };

/** Popup có form: khung lỗi ở đầu, nút Hủy và nút chính ghi đúng việc sắp làm. Phím Esc chỉ đóng danh sách gợi ý, không đóng popup, để không mất phần đang nhập. */
export function HopForm({ f, ten, nut, dong, children, rong = 640, lam, huy = 'Hủy', nutThem, nguyHiem, khoaNut }: Props) {
  return (
    <Modal open width={rong} title={ten} onCancel={dong} mask={{ closable: false }} keyboard={false} destroyOnHidden
      footer={
        <Flex gap={8} justify="flex-end" wrap>
          {nutThem}
          <Button onClick={dong}>{huy}</Button>
          <Button type="primary" danger={nguyHiem} loading={f.dangGui} disabled={khoaNut} onClick={() => void f.gui()}>{nut}</Button>
        </Flex>
      }>
      <Flex vertical gap={16} style={{ paddingTop: 8 }}>
        <KhungLoi f={f} lam={lam} />
        {children}
      </Flex>
    </Modal>
  );
}
