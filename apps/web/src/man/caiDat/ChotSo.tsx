import { dinhDangLuc } from '@garapro/core';
import { Button, Flex, Typography } from 'antd';
import { useState } from 'react';
import { Bang, Dong, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { HopDatMatKhau, HopQuenMatKhau, useMatKhauChot } from '../tongQuan/formChot.tsx';

const AI_LAM_GI: [string, string, string][] = [
  ['Xem sổ, in sổ ngày đã chốt', 'Được làm', 'Được làm'],
  ['Chốt sổ cuối ngày', 'Được làm', 'Không'],
  ['Mở khóa sổ đã chốt để sửa', 'Được làm', 'Không'],
  ['Xem nhật ký ai đã sửa gì', 'Được làm', 'Được làm'],
  ['Nhận mã qua Gmail khi quên mật khẩu chốt sổ', 'Được làm', 'Không'],
];

/** Mật khẩu chốt sổ của kế toán, và ai được làm gì với sổ đã chốt. */
export function CaiDatChotSo() {
  const { laChu } = usePhien();
  const { data } = useMatKhauChot();
  const [mo, datMo] = useState<'dat' | 'quen' | null>(null);
  return (
    <Flex vertical gap={16}>
      <Vung ten="Mật khẩu chốt sổ" phai={!laChu && data && (data.daDat ? <Button onClick={() => datMo('quen')}>Quên hoặc đổi mật khẩu</Button> : <Button type="primary" onClick={() => datMo('dat')}>Đặt mật khẩu chốt sổ</Button>)}>
        <Dong a="Kế toán" b={data?.keToan?.ten ?? 'Chưa có tài khoản kế toán'} />
        <Dong a="Tình trạng" b={data?.daDat ? `Đã đặt lúc ${dinhDangLuc(data.luc ?? 0)}` : 'Chưa đặt, chưa chốt sổ được'} />
        <Dong a="Gmail nhận mã khi quên mật khẩu" b={data?.keToan?.gmailChe ?? 'Chưa có Gmail'} />
        <Typography.Text type="secondary">Đổi kế toán thì chủ gara đổi Gmail của tài khoản kế toán trước, rồi người mới bấm Quên hoặc đổi mật khẩu.</Typography.Text>
      </Vung>
      <Vung ten="Ai được làm gì với sổ đã chốt">
        <Bang rowKey={(d) => d[0]} dataSource={AI_LAM_GI} columns={[{ title: 'Việc', render: (_, d) => d[0] }, { title: 'Kế toán', render: (_, d) => d[1] }, { title: 'Chủ gara', render: (_, d) => (d[2] === 'Không' ? <Typography.Text type="secondary">{d[2]}</Typography.Text> : d[2]) }]} />
        <Typography.Paragraph type="secondary" style={{ margin: '12px 0 0' }}>Mở thẳng file dữ liệu trên máy cũng không đọc được sổ đã chốt. Ai sửa trộm vào file thì phần mềm báo ngày đó bị thay đổi.</Typography.Paragraph>
      </Vung>
      {mo === 'dat' && <HopDatMatKhau dong={() => datMo(null)} />}
      {mo === 'quen' && <HopQuenMatKhau dong={() => datMo(null)} />}
    </Flex>
  );
}
