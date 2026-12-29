import { BellOutlined } from '@ant-design/icons';
import { App, Badge, Button, Flex, Popover, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { usePhien } from '../chung/phien.tsx';
import { useChoDuyet } from '../man/ChoDuyet.tsx';
import { useDinhKy } from '../man/thuChi/chung.tsx';
import { useNhacViec } from '../man/tongQuan/chung.tsx';

/** Chuông trên đầu trang: việc chờ duyệt và các việc cần nhắc. Đến 17:30 mà chưa chốt sổ thì tự hiện một lần. */
export function ThongBao() {
  const { laChu, homNay } = usePhien();
  const { data: cho } = useChoDuyet();
  const { data: nhac } = useNhacViec();
  const { data: dinhKy } = useDinhKy();
  const { notification } = App.useApp();
  const di = useNavigate();
  const [mo, datMo] = useState(false);
  const mucDk = (dinhKy ?? []).filter((d) => d.nhac).length;
  const ds = [
    ...(cho?.length ? [{ ma: 'cho_duyet', cau: laChu ? `${cho.length} việc chờ bạn duyệt` : `${cho.length} việc đang chờ chủ gara duyệt`, nut: 'Xem', duong: '/' }] : []),
    ...(nhac ?? []),
    ...(mucDk ? [{ ma: 'dinh_ky', cau: `${mucDk} khoản chi sắp đến hạn`, nut: 'Xem', duong: '/quy-tien/dinh-ky' }] : []),
  ];
  const { pathname } = useLocation();
  // Lời nhắc ở lại đến khi đóng, nên đặt góc dưới để không che nút của màn đang mở.
  const denGio = !laChu && pathname !== '/chot-so' && (nhac ?? []).some((n) => n.ma === 'chot_so');
  useEffect(() => {
    const khoa = `garapro-nhac-chot-${homNay}`;
    if (!denGio || localStorage.getItem(khoa)) return;
    localStorage.setItem(khoa, '1');
    notification.warning({
      key: khoa, duration: 0, placement: 'bottomRight', title: 'Đến giờ chốt sổ hôm nay', description: 'Đã 17:30. Đếm két và chốt trước khi về.',
      btn: <Button size="small" type="primary" onClick={() => { notification.destroy(khoa); void di(`/chot-so?ngay=${homNay}`); }}>Chốt sổ</Button>,
    });
  }, [denGio, homNay, notification, di]);
  // Cùng cách: sao lưu hỏng thì hiện một lần mỗi ngày, ở lại đến khi đóng.
  const saoLuu = pathname !== '/cai-dat/sao-luu' ? (nhac ?? []).find((n) => n.ma === 'sao_luu')?.cau : undefined;
  useEffect(() => {
    const khoa = `garapro-sao-luu-${homNay}`;
    if (!saoLuu || localStorage.getItem(khoa)) return;
    localStorage.setItem(khoa, '1');
    notification.error({
      key: khoa, duration: 0, placement: 'bottomRight', title: 'Sao lưu tự động bị lỗi', description: saoLuu.replace(/^Sao lưu tự động bị lỗi\. /, ''),
      btn: <Button size="small" type="primary" onClick={() => { notification.destroy(khoa); void di('/cai-dat/sao-luu'); }}>Chọn nơi lưu khác</Button>,
    });
  }, [saoLuu, homNay, notification, di]);
  return (
    <Popover open={mo} onOpenChange={datMo} trigger="click" placement="bottomRight" title="Việc cần làm"
      content={
        <Flex vertical style={{ width: 340, maxWidth: '80vw', maxHeight: '60vh', overflowY: 'auto' }}>
          {ds.map((n) => <Flex key={n.ma} align="center" gap={12} style={{ padding: '8px 0', borderTop: '1px solid #f0f0f0' }}><span style={{ flex: 1 }}>{n.cau}</span><Button size="small" onClick={() => { datMo(false); void di(n.duong); }}>{n.nut}</Button></Flex>)}
          {!ds.length && <Typography.Text type="secondary">Không có việc nào cần nhắc.</Typography.Text>}
        </Flex>
      }>
      <Badge count={ds.length} size="small"><Button type="text" shape="circle" icon={<BellOutlined style={{ fontSize: 18 }} />} aria-label="Thông báo" /></Badge>
    </Popover>
  );
}
