import { dinhDangLuc } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Flex, Typography } from 'antd';
import { lay } from '../chung/api.ts';
import { useGui } from '../chung/gui.tsx';
import { Vung } from '../chung/hienThi.tsx';
import { usePhien } from '../chung/phien.tsx';

type YeuCau = { id: number; luc: number; nguoi: string; moTa: string };
export const useChoDuyet = () => useQuery({ queryKey: ['yeu-cau-duyet'], queryFn: () => lay<YeuCau[]>('/yeu-cau-duyet'), refetchInterval: 30_000 });

/** Danh sách việc kế toán gửi, chủ gara duyệt trên máy hoặc điện thoại. */
export function ChoDuyet() {
  const { data } = useChoDuyet();
  const { laChu } = usePhien();
  const gui = useGui();
  const { notification } = App.useApp();
  if (!data?.length) return null;
  return (
    <Vung ten={`Chờ chủ gara duyệt, ${data.length} việc`}>
      <Flex vertical gap={12}>
        {data.map((y) => (
          <Flex key={y.id} justify="space-between" align="center" gap={12} wrap>
            <div style={{ flex: 1, minWidth: 220 }}>
              <Typography.Text>{y.moTa}</Typography.Text>
              <br />
              <Typography.Text type="secondary" style={{ fontSize: 13 }}>{y.nguoi} gửi lúc {dinhDangLuc(y.luc)}</Typography.Text>
            </div>
            {laChu ? (
              <Flex gap={8}>
                <Button onClick={() => void gui('/yeu-cau-duyet/tu-choi', { id: y.id })}>Không duyệt</Button>
                <Button type="primary" onClick={async () => { if (await gui('/yeu-cau-duyet/duyet', { id: y.id })) notification.success({ title: 'Đã duyệt', description: y.moTa }); }}>Duyệt</Button>
              </Flex>
            ) : <Typography.Text type="secondary">Đang chờ</Typography.Text>}
          </Flex>
        ))}
      </Flex>
    </Vung>
  );
}
