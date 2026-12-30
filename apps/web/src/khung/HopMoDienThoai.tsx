import { QrcodeOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Flex, Modal, QRCode, Select, Typography } from 'antd';
import { useState } from 'react';
import { lay } from '../chung/api.ts';

const { Text } = Typography;
type DiaChiMang = { diaChi: string[]; chiMayNay: boolean };

export function HopMoDienThoai({ trenMayTinh = true }: { trenMayTinh?: boolean }) {
  const [mo, datMo] = useState(false);
  const [chon, datChon] = useState(0);
  const { data, error, isLoading } = useQuery({
    queryKey: ['dia-chi-mang'],
    queryFn: () => lay<DiaChiMang>('/dia-chi-mang'),
    enabled: mo,
    staleTime: 60_000,
  });
  const diaChi = data?.diaChi[chon] ?? data?.diaChi[0];

  return <>
    <Button className={trenMayTinh ? 'chi-may-tinh' : 'chi-dien-thoai'} icon={<QrcodeOutlined aria-hidden />} block={!trenMayTinh} onClick={() => datMo(true)}>Mở trên điện thoại</Button>
    <Modal open={mo} width={420} title="Mở GaraPro trên điện thoại" onCancel={() => datMo(false)} footer={<Button type="primary" onClick={() => datMo(false)}>Đóng</Button>}>
      <Flex vertical align="center" gap={14}>
        {error && <Alert type="error" showIcon message={error.message} style={{ alignSelf: 'stretch' }} />}
        {isLoading && <Text type="secondary">Đang lấy địa chỉ mạng…</Text>}
        {diaChi && <QRCode value={diaChi} size={220} errorLevel="M" />}
        {diaChi && <Text copyable={{ text: diaChi }} type="secondary">{new URL(diaChi).host}</Text>}
        {(data?.diaChi.length ?? 0) > 1 && <Select aria-label="Địa chỉ mạng gara" value={chon} onChange={datChon} style={{ width: 260 }} options={data?.diaChi.map((d, i) => ({ value: i, label: `Mạng ${new URL(d).host}` }))} />}
        <Text type="secondary" style={{ textAlign: 'center' }}>Quét bằng camera điện thoại. Điện thoại cần cùng Wi‑Fi với máy chạy GaraPro; sau đó đăng nhập tài khoản của bạn.</Text>
        {data?.chiMayNay && <Alert type="warning" showIcon message="Máy chủ chưa mở cho điện thoại trong mạng nội bộ." description="Khởi động GaraPro với địa chỉ nghe 0.0.0.0 rồi quét lại mã." style={{ alignSelf: 'stretch' }} />}
        {data && !data.chiMayNay && !data.diaChi.length && <Alert type="warning" showIcon message="Không tìm thấy địa chỉ Wi‑Fi của máy này." description="Kết nối máy tính vào cùng mạng Wi‑Fi với điện thoại rồi mở lại mã." style={{ alignSelf: 'stretch' }} />}
      </Flex>
    </Modal>
  </>;
}
