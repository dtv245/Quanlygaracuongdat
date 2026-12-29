import { CAU, chuanBienSo, dinhDangNgayNgan, gioCua, ngayCua } from '@garapro/core';
import { CameraOutlined, CheckCircleFilled } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Flex, Input, Result, Spin, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { guiTho, hoi, lay } from '../../chung/api.ts';
import { BienSo, Cau, Dong, MAU } from '../../chung/hienThi.tsx';
import { useDauKiem } from '../xeTrongGara/chung.tsx';
import { useDocBien } from './docBien.tsx';
import { KhungDt, NutTo, type Toi } from './khungDienThoai.tsx';

const { Text, Title } = Typography;
type XeKiem = { tiepNhanId: number; bienSo: string; khach: string; dongXe: string; raTam: boolean };
type DaLuu = { luc: number; nguoi: string; khop: number; raTam: number; lech: number };
type DoiBien = { bienSo: string; trongSo: { tiepNhanId: number; raTam: boolean } | null; lanTruoc: string | null };
const cauTom = (k: DaLuu) => [`${k.khop} xe khớp`, k.raTam && `${k.raTam} xe ra tạm`, k.lech ? `${k.lech} chỗ lệch chờ xử lý trên máy tính` : 'không lệch xe nào'].filter(Boolean).join(', ');

/** Cầm điện thoại đi quanh bãi, thấy xe nào thì bấm Có xe. Dấu đã đánh giữ trong điện thoại, mất Wi-Fi không mất. */
export function KiemXeDienThoai({ toi }: { toi: Toi }) {
  const ngay = ngayCua(toi.luc);
  const dau = useDauKiem(ngay);
  const { data, error, refetch } = useQuery({ queryKey: ['chup', 'kiem-xe'], queryFn: () => lay<XeKiem[]>('/chup/kiem-xe'), refetchInterval: 30_000 });
  const [buoc, datBuoc] = useState<'danh' | 'xe-la' | 'lech'>('danh');
  const [luu, datLuu] = useState<DaLuu | null>(null);
  const [nghi, datNghi] = useState(false);
  const [dang, datDang] = useState(false);
  const [loi, datLoi] = useState<string | null>(null);
  const khung = { ten: toi.gara ?? undefined, tieuDe: 'Kiểm xe' };
  if (nghi) return <KhungDt {...khung}><Result status="success" title="Xong" subTitle="Đóng trang này được rồi. Muốn kiểm lại thì không phải quét lại mã." extra={<Button size="large" onClick={() => { datNghi(false); datLuu(null); datBuoc('danh'); void refetch(); }}>Kiểm lại</Button>} /></KhungDt>;
  if (luu) {
    return (
      <KhungDt {...khung}>
        <Flex vertical align="center" gap={12} style={{ paddingTop: 48, textAlign: 'center' }}>
          <CheckCircleFilled style={{ fontSize: 56, color: MAU.xanh }} /><Title level={4} style={{ margin: 0 }}>Đã lưu lần kiểm xe</Title><Text>{cauTom(luu)}.</Text>
        </Flex>
        <div style={{ background: '#f5f5f5', borderRadius: 8, padding: 12 }}><Dong a="Người kiểm" b={luu.nguoi} /><Dong a="Lúc" b={`${gioCua(luu.luc)}, ${dinhDangNgayNgan(ngayCua(luu.luc))}`} /></div>
        <div style={{ marginTop: 'auto' }}><NutTo chinh onClick={() => datNghi(true)}>Xong</NutTo></div>
      </KhungDt>
    );
  }
  if (!data) return <KhungDt {...khung}>{error ? <Result status="warning" title="Chưa mở được danh sách xe" subTitle={error.message} extra={<Button size="large" onClick={() => void refetch()}>Thử lại</Button>} /> : <Flex justify="center" style={{ padding: 80 }}><Spin size="large" /></Flex>}</KhungDt>;
  const canTim = data.filter((x) => !x.raTam);
  const co = (x: XeKiem) => dau.thay.includes(x.tiepNhanId);
  const thay = canTim.filter(co);
  const chua = canTim.filter((x) => !co(x));
  const raTam = data.filter((x) => x.raTam);
  const xeLa = dau.xeLa.filter((b) => !data.some((x) => x.bienSo === b));
  const luuLan = async () => {
    datDang(true);
    datLoi(null);
    try {
      datLuu(await guiTho<DaLuu>('/chup/kiem-xe', { thay: thay.map((x) => x.tiepNhanId), xeLa }));
      dau.xoa();
    } catch (e) {
      datLoi((e as Error).message);
    } finally {
      datDang(false);
    }
  };
  if (buoc === 'xe-la') return <XeLa toi={toi} khung={khung} data={data} them={(b) => { const x = data.find((y) => y.bienSo === b); if (x) dau.danh(x.tiepNhanId, true); else dau.themLa(b); datBuoc('danh'); }} ve={() => datBuoc('danh')} />;
  if (buoc === 'lech') {
    const soLech = chua.length + xeLa.length;
    return (
      <KhungDt {...khung}>
        <Title level={4} style={{ margin: 0 }}>{soLech ? `Có ${soLech} chỗ lệch` : 'Khớp với sổ'}</Title>
        {chua.map((x) => <TheLech key={x.tiepNhanId} bien={x.bienSo} cau="Trong sổ còn, ngoài bãi không thấy." />)}
        {xeLa.map((b) => <TheLech key={b} bien={b} cau="Ngoài bãi có, trong sổ chưa có." />)}
        {!soLech && <Text>{thay.length} xe trong sổ đều thấy ngoài bãi.</Text>}
        {loi && <Alert type="error" showIcon title={loi} description="Các dấu đã đánh vẫn giữ trên điện thoại. Có mạng lại thì bấm Lưu lần kiểm." />}
        <Flex vertical gap={12} style={{ marginTop: 'auto' }}><NutTo chinh dang={dang} onClick={() => void luuLan()}>Lưu lần kiểm</NutTo><NutTo onClick={() => datBuoc('danh')}>Kiểm tiếp</NutTo></Flex>
      </KhungDt>
    );
  }
  return (
    <KhungDt {...khung}>
      <Title level={4} style={{ margin: 0 }}>Kiểm xe, {thay.length} trên {canTim.length}</Title>
      <div>
        {/* Xe chưa thấy nằm trên cùng. */}
        {[...chua, ...thay].map((x) => (
          <Flex key={x.tiepNhanId} align="center" justify="space-between" gap={12} style={{ padding: '9px 0', borderBottom: '1px solid #f0f0f0' }}>
            <Flex vertical gap={2} align="flex-start" style={{ minWidth: 0 }}><BienSo so={x.bienSo} /><Text type="secondary" style={{ fontSize: 13 }}>{x.khach}, {x.dongXe}</Text></Flex>
            {co(x)
              ? <Button type="text" aria-label={`Bỏ dấu xe ${x.bienSo}`} icon={<CheckCircleFilled aria-hidden style={{ fontSize: 26, color: MAU.xanh }} />} onClick={() => dau.danh(x.tiepNhanId, false)} style={{ width: 44, height: 44 }} />
              : <Button size="large" aria-label={`Có xe ${x.bienSo}`} onClick={() => dau.danh(x.tiepNhanId, true)}>Có xe</Button>}
          </Flex>
        ))}
        {!canTim.length && <Text type="secondary">Trong sổ không có xe nào phải tìm.</Text>}
      </div>
      {raTam.length > 0 && <Text type="secondary">{raTam.map((x) => x.bienSo).join(', ')} đang ra tạm, không cần tìm.</Text>}
      {xeLa.map((b) => <Flex key={b} gap={12} align="center" justify="space-between"><Flex gap={8} align="center" wrap><BienSo so={b} /><span style={{ color: MAU.do, fontSize: 13 }}>Không có trong sổ</span></Flex><Button type="link" aria-label={`Bỏ xe ${b}`} onClick={() => dau.boLa(b)}>Bỏ</Button></Flex>)}
      <Flex vertical gap={12} style={{ marginTop: 'auto', paddingTop: 12 }}>
        <NutTo chinh onClick={() => datBuoc('lech')}>{chua.length ? `Xong, còn ${chua.length} xe chưa thấy` : 'Xong'}</NutTo>
        <NutTo icon={<CameraOutlined aria-hidden />} onClick={() => datBuoc('xe-la')}>Xe không có trong sổ</NutTo>
      </Flex>
    </KhungDt>
  );
}
const TheLech = ({ bien, cau }: { bien: string; cau: string }) => <div style={{ background: '#fff2f0', border: '1px solid #ffccc7', borderRadius: 8, padding: 12 }}><BienSo so={bien} /><div style={{ marginTop: 6 }}>{cau}</div></div>;

/** Xe ngoài bãi mà trong sổ chưa có: chụp biển hoặc gõ tay, xem lại rồi mới thêm. */
function XeLa({ toi, khung, data, them, ve }: { toi: Toi; khung: { ten: string | undefined; tieuDe: string }; data: XeKiem[]; them: (bien: string) => void; ve: () => void }) {
  const [bien, datBien] = useState('');
  const [anh, datAnh] = useState<string | null>(null);
  const [loi, datLoi] = useState(false);
  const { dang, mo, o } = useDocBien({ duong: '/chup/bien-so', truoc: (t) => datAnh(URL.createObjectURL(t)), xong: (kq) => { datBien(kq.bienSo); datLoi(false); } });
  useEffect(() => () => { if (anh) URL.revokeObjectURL(anh); }, [anh]);
  const b = chuanBienSo(bien);
  const { data: d } = useQuery({ queryKey: ['chup', 'doi-bien', b], queryFn: () => lay<DoiBien>(hoi('/chup/doi-bien', { bien: b })), enabled: Boolean(b) });
  const trong = b && data.find((x) => x.bienSo === b);
  const cau = trong ? (trong.raTam ? 'Xe này có trong sổ, đang ghi là ra tạm. Bấm Xe đã về trên máy tính.' : 'Xe này có trong sổ. Bấm Thêm để đánh dấu Có xe.') : b && d?.bienSo === b ? (d.lanTruoc ? `Xe này từng đến gara, ${d.lanTruoc}. Lần này chưa có phiếu nhận xe.` : 'Xe này chưa đến gara lần nào. Chưa có phiếu nhận xe.') : null;
  return (
    <KhungDt {...khung}>
      <Title level={4} style={{ margin: 0 }}>Xe không có trong sổ</Title>
      {o}
      {anh && <img src={anh} alt="Ảnh biển số vừa chụp" style={{ width: '100%', maxHeight: 220, objectFit: 'contain', background: '#f5f5f5', borderRadius: 8 }} />}
      {dang && <Flex gap={12} align="center"><Spin /><Text>Đang đọc biển số</Text></Flex>}
      <div>
        <label htmlFor="bien-xe-la">Biển số</label>
        <Input id="bien-xe-la" size="large" value={bien} status={loi ? 'error' : ''} placeholder="89A-477.20" autoComplete="off" onChange={(e) => { datBien(e.target.value.toUpperCase()); datLoi(false); }} style={{ marginTop: 6 }} />
        {loi && <Cau>{CAU.bienSo}</Cau>}
      </div>
      {cau && <Text>{cau}</Text>}
      <Flex vertical gap={12} style={{ marginTop: 'auto' }}>
        <NutTo chinh={Boolean(bien) || !toi.docBien} onClick={() => (b ? them(b) : datLoi(true))}>Thêm vào lần kiểm</NutTo>
        {toi.docBien && <NutTo chinh={!bien} icon={<CameraOutlined aria-hidden />} onClick={mo}>{anh ? 'Chụp lại' : 'Chụp biển số'}</NutTo>}
        <NutTo onClick={ve}>Quay lại</NutTo>
      </Flex>
    </KhungDt>
  );
}
