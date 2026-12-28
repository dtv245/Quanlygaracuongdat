import { Button, Flex, Modal, Typography } from 'antd';
import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import { TREN_CUNG } from './gui.tsx';

/** Gắn vào lần chuyển màn ngay sau khi lưu xong, để không bị hỏi lại dù màn cũ chưa kịp vẽ lại. */
export const DA_LUU = { daLuu: true };

/** Đang nhập dở mà bấm sang màn khác hoặc đóng trang thì hỏi lại. */
export function RoiTrang({ chan, luuNhap, ke = 'Nội dung vừa nhập chưa lưu.' }: { chan: boolean; luuNhap?: (() => Promise<unknown>) | undefined; ke?: string }) {
  const b = useBlocker(({ currentLocation: a, nextLocation: c, historyAction }) => chan && a.pathname !== c.pathname && (historyAction === 'POP' || !(c.state as { daLuu?: boolean } | null)?.daLuu));
  useEffect(() => {
    if (!chan) return;
    const giu = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', giu);
    return () => window.removeEventListener('beforeunload', giu);
  }, [chan]);
  if (b.state !== 'blocked') return null;
  return (
    <Modal open zIndex={TREN_CUNG} width={480} title="Rời trang khi chưa lưu?" onCancel={() => b.reset()} mask={{ closable: false }}
      footer={
        <Flex gap={8} justify="flex-end" wrap>
          <Button danger onClick={() => b.proceed()}>Bỏ thay đổi</Button>
          {luuNhap && <Button onClick={() => void luuNhap().then((kq) => kq && b.proceed())}>Lưu nháp rồi rời</Button>}
          <Button type="primary" onClick={() => b.reset()}>Ở lại</Button>
        </Flex>
      }>
      <Typography.Text>{ke}</Typography.Text>
    </Modal>
  );
}
