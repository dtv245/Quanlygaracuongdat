import { DownloadOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Flex, Spin, Typography } from 'antd';
import { layCongHttps } from './https.ts';
import { KhungDt } from './khungDienThoai.tsx';

const { Text, Title } = Typography;
const BUOC = {
  iphone: { ten: 'iPhone', buoc: (ten: string, tai: string) => [`${tai} Phải mở bằng Safari.`, 'Mở Cài đặt, bấm Đã tải về hồ sơ, bấm Cài đặt.', `Cài đặt chung, Giới thiệu, Cài đặt tin cậy chứng nhận, bật cho ${ten}.`, 'Mở lại trang chụp, bấm Cho phép dùng camera.'] },
  android: { ten: 'Android', buoc: (_ten: string, tai: string) => [tai, 'Mở Cài đặt, tìm "chứng chỉ CA", chọn file vừa tải.', 'Mở lại trang chụp, bấm Cho phép dùng camera.'] },
} as const;
type May = keyof typeof BUOC;

/** Các bước cài chứng chỉ của gara, dùng ở cả hộp mã QR trên máy tính và trang trên điện thoại. */
export const CacBuocCai = ({ ten, tai = 'Quét mã, tải chứng chỉ của gara.', may = ['iphone', 'android'] }: { ten: string; tai?: string; may?: readonly May[] }) => (
  <Flex vertical gap={20}>
    {may.map((m) => (
      <div key={m}>
        <Text strong style={{ fontSize: 16 }}>{BUOC[m].ten}</Text>
        <ol style={{ margin: '6px 0 0', paddingInlineStart: 22 }}>{BUOC[m].buoc(ten, tai).map((b) => <li key={b} style={{ marginBottom: 6 }}>{b}</li>)}</ol>
      </div>
    ))}
  </Flex>
);

/** Trang trên điện thoại để tải chứng chỉ. Không cần đăng nhập, vì chứng chỉ chỉ có phần công khai. */
export function CaiChungChi() {
  const { data } = useQuery({ queryKey: ['chup', 'https'], queryFn: layCongHttps });
  const laAndroid = /android/i.test(navigator.userAgent);
  return (
    <KhungDt tieuDe="Cài một lần để chụp tự động">
      {!data ? <Flex justify="center" style={{ padding: 60 }}><Spin size="large" /></Flex> : !data.cong
        ? <Alert type="warning" showIcon title="Máy chính chưa mở được phần chụp tự động" description="Vẫn chụp được bằng máy ảnh của điện thoại, không phải cài gì." />
        : (
          <>
            <Text style={{ fontSize: 16 }}>Mỗi điện thoại cài một lần, chỉ cần cho chụp tự động. Không cài thì vẫn chụp được bằng máy ảnh của điện thoại.</Text>
            <Button type="primary" size="large" block icon={<DownloadOutlined aria-hidden />} href="/chung-chi/garapro.crt" style={{ height: 52, fontSize: 16 }}>Tải chứng chỉ của gara</Button>
            <Text>Tên chứng chỉ là <Text strong>{data.tenChungChi}</Text>. Chứng chỉ này chỉ dùng được cho máy chính trong Wi-Fi của gara.</Text>
            <Title level={4} style={{ margin: 0 }}>Các bước</Title>
            <CacBuocCai ten={data.tenChungChi ?? ''} tai="Bấm nút ở trên để tải chứng chỉ của gara." may={laAndroid ? ['android', 'iphone'] : ['iphone', 'android']} />
          </>
        )}
    </KhungDt>
  );
}
