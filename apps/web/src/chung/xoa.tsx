import { App, Button, Flex, Modal, Typography } from 'antd';
import { type ReactNode, useState } from 'react';
import type { LoiApi } from './api.ts';
import { useGui } from './gui.tsx';

type ViecXoa = {
  duong: string;
  id: number;
  ten: string;
  /** Chữ trên nút, ví dụ "Xóa mặt hàng". */
  nut: string;
  ngungDung?: () => Promise<unknown>;
  /** Nút thêm trong popup chặn, ví dụ "Xem công nợ". */
  nutKhac?: { ten: string; lam: () => void };
};

/** Hỏi lại trước khi xóa. Đã có phiếu thì máy chủ chặn, popup chỉ cách Ngừng dùng. */
export function useXoa(): [(v: ViecXoa) => void, ReactNode] {
  const [v, datV] = useState<ViecXoa | null>(null);
  const [chan, datChan] = useState<{ tieuDe: string; noiDung: string } | null>(null);
  const [dang, datDang] = useState(false);
  const gui = useGui();
  const { notification } = App.useApp();
  const dong = () => {
    datV(null);
    datChan(null);
  };
  const lam = async (viec: () => Promise<unknown>, xong: string) => {
    datDang(true);
    const kq = await viec().finally(() => datDang(false));
    if (!kq) return;
    notification.success({ title: xong });
    dong();
  };
  if (!v) return [datV, null];
  const xoa = () =>
    lam(
      () => gui(v.duong, { id: v.id }, {
        khiLoi: (e: LoiApi) => {
          if (e.nd.ma !== 'CHUA_XOA_DUOC') return false;
          datChan({ tieuDe: String(e.nd.tieuDe), noiDung: e.message });
          return true;
        },
      }),
      `Đã xóa ${v.ten}`,
    );
  return [
    datV,
    <Modal key="xoa" open width={480} title={chan?.tieuDe ?? `Xóa ${v.ten}?`} onCancel={dong} mask={{ closable: false }}
      footer={
        <Flex gap={8} justify="flex-end" wrap>
          {!chan && <Button onClick={dong}>Không xóa</Button>}
          {!chan && <Button danger type="primary" loading={dang} onClick={() => void xoa()}>{v.nut}</Button>}
          {chan && <Button onClick={dong}>Đóng</Button>}
          {chan && v.nutKhac && <Button onClick={() => { v.nutKhac?.lam(); dong(); }}>{v.nutKhac.ten}</Button>}
          {chan && v.ngungDung && <Button type="primary" loading={dang} onClick={() => void lam(v.ngungDung as () => Promise<unknown>, `Đã ngừng dùng ${v.ten}`)}>Ngừng dùng</Button>}
        </Flex>
      }>
      <Typography.Text>{chan?.noiDung ?? 'Xóa rồi thì không lấy lại được. Nhật ký vẫn ghi ai đã xóa.'}</Typography.Text>
    </Modal>,
  ];
}
