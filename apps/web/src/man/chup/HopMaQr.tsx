import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Flex, Modal, QRCode, Select, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { guiTho, lay } from '../../chung/api.ts';
import { Cau } from '../../chung/hienThi.tsx';
import { bayGio } from '../../chung/phien.tsx';
import { CacBuocCai } from './CaiChungChi.tsx';
import { layCongHttps } from './https.ts';

const { Text } = Typography;
type MaQr = { id: number; hetHan: number; diaChi: string[]; chiMayNay: boolean };
type Props = { viec: 'hoa_don' | 'kiem_xe'; ten: string; buoc: string[]; dong: () => void };
/** Mã QR nối điện thoại vào phần mềm. Mỗi mã chỉ mở cho một việc: chụp hóa đơn, hoặc kiểm xe. */
export function HopMaQr({ viec, ten: tieuDe, buoc, dong }: Props) {
  const [lan, datLan] = useState(0);
  const [chon, datChon] = useState(0);
  const { data: m, error } = useQuery({ queryKey: ['chup', 'tao-ma', viec, lan], queryFn: () => guiTho<MaQr>('/chup/tao-ma', { viec }), staleTime: Number.POSITIVE_INFINITY, gcTime: 0 });
  const { data: tt } = useQuery({ queryKey: ['chup', 'ma', m?.id], queryFn: () => lay<{ noi: string | null; hetHan: number }>(`/chup/ma/${m?.id}`), enabled: Boolean(m), refetchInterval: 2000 });
  const [luc, datLuc] = useState(bayGio());
  useEffect(() => { const h = setInterval(() => datLuc(bayGio()), 1000); return () => clearInterval(h); }, []);
  const con = m ? Math.max(0, m.hetHan - luc) : 0;
  const het = Boolean(m) && con === 0 && !tt?.noi;
  const diaChi = m?.diaChi[chon] ?? m?.diaChi[0];
  const ten = (s: string) => new URL(s).host;
  const [cai, datCai] = useState(false);
  const { data: https } = useQuery({ queryKey: ['chup', 'https'], queryFn: layCongHttps });
  return (
    <Modal open width={480} title={tieuDe} onCancel={dong} footer={<Button type="primary" onClick={dong}>Đóng</Button>}>
      <Flex vertical gap={16} align="center">
        <Flex vertical gap={4} style={{ alignSelf: 'stretch' }}>
          {buoc.map((b, i) => <span key={b}>{i + 1}. {b}</span>)}
        </Flex>
        {error ? <Cau>{error.message}</Cau> : diaChi && <QRCode value={diaChi} size={220} errorLevel="M" status={het ? 'expired' : tt?.noi ? 'scanned' : 'active'} onRefresh={() => datLan((x) => x + 1)} />}
        {diaChi && <Text copyable={{ text: diaChi }} type="secondary" style={{ fontSize: 13 }}>{ten(diaChi)}</Text>}
        {(m?.diaChi.length ?? 0) > 1 && <Select aria-label="Địa chỉ máy chính" value={chon} onChange={datChon} style={{ width: 240 }} options={m?.diaChi.map((d, i) => ({ value: i, label: `Mạng ${ten(d)}` }))} />}
        {tt?.noi
          ? <Alert type="success" showIcon title={`Đã nối: điện thoại của ${tt.noi.split(' ').at(-1)}`} action={<Button size="small" onClick={() => datLan((x) => x + 1)}>Nối máy khác</Button>} style={{ alignSelf: 'stretch' }} />
          : <Text type="secondary">Mã có hiệu lực 10 phút, chỉ dùng trong mạng của gara.{m && !het && ` Còn ${Math.ceil(con / 60_000)} phút.`}</Text>}
        {m?.chiMayNay && <Alert type="warning" showIcon title="Máy chính chưa mở cho máy khác trong mạng" description="Điện thoại chưa vào được. Cài phần mềm bằng bộ cài trên máy Windows của gara thì tự mở." style={{ alignSelf: 'stretch' }} />}
        {https?.cong && diaChi && <Text>Lần đầu muốn chụp tự động thì <Typography.Link onClick={() => datCai(true)}>cài một lần cho điện thoại</Typography.Link>.</Text>}
        <div style={{ alignSelf: 'stretch', background: '#fafafa', borderRadius: 8, padding: '10px 14px' }}>
          <Text strong>Quét mã mà điện thoại không mở được trang</Text>
          <div>Điện thoại đang dùng 4G hoặc Wi-Fi khác. Chuyển về Wi-Fi của gara rồi quét lại.</div>
        </div>
      </Flex>
      {cai && diaChi && (
        <Modal open width={720} title="Cài một lần cho mỗi điện thoại, chỉ cần cho chụp tự động" onCancel={() => datCai(false)} footer={<Button type="primary" onClick={() => datCai(false)}>Đóng</Button>}>
          <Flex gap={24} wrap align="flex-start">
            <Flex vertical gap={8} align="center"><QRCode value={`${new URL(diaChi).origin}/cai-chung-chi`} size={180} errorLevel="M" /><Text type="secondary" style={{ fontSize: 13 }}>{ten(diaChi)}</Text></Flex>
            <div style={{ flex: 1, minWidth: 280 }}><CacBuocCai ten={https?.tenChungChi ?? ''} /></div>
          </Flex>
        </Modal>
      )}
    </Modal>
  );
}
