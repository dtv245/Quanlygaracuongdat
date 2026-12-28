import { Card, Empty } from 'antd';
import { Trang } from '../khung/Trang.tsx';

/** Chỗ của các màn sẽ làm ở giai đoạn sau. */
export function ChuaLam({ ten }: { ten: string }) {
  return (
    <Trang ten={ten}>
      <Card><Empty description="Màn này đang được xây" /></Card>
    </Trang>
  );
}
