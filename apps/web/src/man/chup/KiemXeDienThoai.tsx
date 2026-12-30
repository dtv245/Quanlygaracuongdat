import { CAU, chuanBienSo, dinhDangNgayNgan, dinhDangSo, gioCua, loiTheoO, ngayCua, QtTiepNhan } from '@garapro/core';
import { CameraOutlined, CheckCircleFilled } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, AutoComplete, Button, Checkbox, Flex, Input, Result, Spin, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { guiTho, hoi, lay, LoiApi } from '../../chung/api.ts';
import { BienSo, Cau, Dong, MAU } from '../../chung/hienThi.tsx';
import { useDauKiem } from '../xeTrongGara/chung.tsx';
import { useDocBien } from './docBien.tsx';
import { KhungDt, NutTo, type Toi } from './khungDienThoai.tsx';

const { Text, Title } = Typography;
type XeKiem = { tiepNhanId: number; bienSo: string; khach: string; dongXe: string; raTam: boolean };
type DaLuu = { luc: number; nguoi: string; khop: number; raTam: number; lech: number };
type DoiBien = { bienSo: string; trongSo: { tiepNhanId: number; raTam: boolean } | null; lanTruoc: string | null };
type TraBienDt = {
  bienSo: string; dangOXuong: string | null;
  xe: { dongXe: string; soKm: number | null; soKhung: string | null } | null;
  khach: { ten: string; dienThoai: string | null } | null;
  dongXeDs: string[];
};
const cauTom = (k: DaLuu) => [`${k.khop} xe khớp`, k.raTam && `${k.raTam} xe ra tạm`, k.lech ? `${k.lech} chỗ lệch chờ xử lý trên máy tính` : 'không lệch xe nào'].filter(Boolean).join(', ');

/** Cầm điện thoại đi quanh bãi, thấy xe nào thì bấm Có xe. Xe chưa có trong sổ có thể đưa thẳng vào tiếp nhận xe. */
export function KiemXeDienThoai({ toi }: { toi: Toi }) {
  const ngay = ngayCua(toi.luc);
  const dau = useDauKiem(ngay);
  const { data, error, refetch } = useQuery({ queryKey: ['chup', 'kiem-xe'], queryFn: () => lay<XeKiem[]>('/chup/kiem-xe'), refetchInterval: 30_000 });
  const [buoc, datBuoc] = useState<'danh' | 'xe-la' | 'lech' | 'nhan-xe'>('danh');
  const [bienNhan, datBienNhan] = useState<string>('');
  const [vuaNhan, datVuaNhan] = useState<string | null>(null);
  const [luu, datLuu] = useState<DaLuu | null>(null);
  const [nghi, datNghi] = useState(false);
  const [dang, datDang] = useState(false);
  const [loi, datLoi] = useState<string | null>(null);
  const khung = { ten: toi.gara ?? undefined, tieuDe: 'Kiểm xe' };
  const moNhanXe = (b: string) => { datBienNhan(b); datBuoc('nhan-xe'); };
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
  if (buoc === 'nhan-xe') {
    return (
      <NhanXeDt
        khung={khung}
        bienSo={bienNhan}
        xong={async (kq) => {
          dau.nhanXong(kq.id, kq.bienSo);
          datVuaNhan(`Đã tiếp nhận xe ${kq.bienSo}, phiếu ${kq.so}. Đã đánh dấu Có xe.`);
          datBuoc('danh');
          await refetch();
        }}
        ve={() => datBuoc('danh')}
      />
    );
  }
  if (buoc === 'xe-la') {
    return (
      <XeLa
        toi={toi}
        khung={khung}
        data={data}
        them={(b) => { const x = data.find((y) => y.bienSo === b); if (x) dau.danh(x.tiepNhanId, true); else dau.themLa(b); datBuoc('danh'); }}
        nhanXe={moNhanXe}
        ve={() => datBuoc('danh')}
      />
    );
  }
  if (buoc === 'lech') {
    const soLech = chua.length + xeLa.length;
    return (
      <KhungDt {...khung}>
        <Title level={4} style={{ margin: 0 }}>{soLech ? `Có ${soLech} chỗ lệch` : 'Khớp với sổ'}</Title>
        {chua.map((x) => <TheLech key={x.tiepNhanId} bien={x.bienSo} cau="Trong sổ còn, ngoài bãi không thấy." />)}
        {xeLa.map((b) => (
          <TheLech key={b} bien={b} cau="Ngoài bãi có, trong sổ chưa có." nut={<Button type="primary" size="small" style={{ marginTop: 8 }} onClick={() => moNhanXe(b)}>Tiếp nhận xe</Button>} />
        ))}
        {!soLech && <Text>{thay.length} xe trong sổ đều thấy ngoài bãi.</Text>}
        {loi && <Alert type="error" showIcon title={loi} description="Các dấu đã đánh vẫn giữ trên điện thoại. Có mạng lại thì bấm Lưu lần kiểm." />}
        <Flex vertical gap={12} style={{ marginTop: 'auto' }}><NutTo chinh dang={dang} onClick={() => void luuLan()}>Lưu lần kiểm</NutTo><NutTo onClick={() => datBuoc('danh')}>Kiểm tiếp</NutTo></Flex>
      </KhungDt>
    );
  }
  return (
    <KhungDt {...khung}>
      <Title level={4} style={{ margin: 0 }}>Kiểm xe, {thay.length} trên {canTim.length}</Title>
      {vuaNhan && <Alert type="success" showIcon closable title={vuaNhan} onClose={() => datVuaNhan(null)} />}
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
      {xeLa.map((b) => (
        <Flex key={b} gap={8} align="center" justify="space-between" wrap>
          <Flex gap={8} align="center" wrap><BienSo so={b} /><span style={{ color: MAU.do, fontSize: 13 }}>Không có trong sổ</span></Flex>
          <Flex gap={4} align="center">
            <Button type="primary" size="small" onClick={() => moNhanXe(b)}>Tiếp nhận xe</Button>
            <Button type="link" size="small" aria-label={`Bỏ xe ${b}`} onClick={() => dau.boLa(b)}>Bỏ</Button>
          </Flex>
        </Flex>
      ))}
      <Flex vertical gap={12} style={{ marginTop: 'auto', paddingTop: 12 }}>
        <NutTo chinh onClick={() => datBuoc('lech')}>{chua.length ? `Xong, còn ${chua.length} xe chưa thấy` : 'Xong'}</NutTo>
        <NutTo icon={<CameraOutlined aria-hidden />} onClick={() => datBuoc('xe-la')}>Xe không có trong sổ</NutTo>
      </Flex>
    </KhungDt>
  );
}
const TheLech = ({ bien, cau, nut }: { bien: string; cau: string; nut?: React.ReactNode }) => (
  <div style={{ background: '#fff2f0', border: '1px solid #ffccc7', borderRadius: 8, padding: 12 }}><BienSo so={bien} /><div style={{ marginTop: 6 }}>{cau}</div>{nut}</div>
);

/** Xe ngoài bãi mà trong sổ chưa có: chụp biển hoặc gõ tay, đưa vào tiếp nhận xe ngay hoặc thêm vào lần kiểm. */
function XeLa({ toi, khung, data, them, nhanXe, ve }: { toi: Toi; khung: { ten: string | undefined; tieuDe: string }; data: XeKiem[]; them: (bien: string) => void; nhanXe: (bien: string) => void; ve: () => void }) {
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
        {b && !trong && <NutTo chinh onClick={() => nhanXe(b)}>Cho vào tiếp nhận xe</NutTo>}
        <NutTo chinh={Boolean(trong) || (!b && !toi.docBien)} onClick={() => (b ? them(b) : datLoi(true))}>Thêm vào lần kiểm</NutTo>
        {toi.docBien && <NutTo chinh={!bien} icon={<CameraOutlined aria-hidden />} onClick={mo}>{anh ? 'Chụp lại' : 'Chụp biển số'}</NutTo>}
        <NutTo onClick={ve}>Quay lại</NutTo>
      </Flex>
    </KhungDt>
  );
}

/** Form tiếp nhận xe gọn trên điện thoại khi kiểm xe gặp xe chưa có trong sổ. */
function NhanXeDt({ khung, bienSo, xong, ve }: { khung: { ten: string | undefined; tieuDe: string }; bienSo: string; xong: (kq: { id: number; so: string; bienSo: string }) => Promise<void>; ve: () => void }) {
  const { data: tra } = useQuery({ queryKey: ['chup', 'tra-bien', bienSo], queryFn: () => lay<TraBienDt>(hoi('/chup/tra-bien', { bien: bienSo })) });
  const [dongXe, datDongXe] = useState('');
  const [tenKhach, datTenKhach] = useState('');
  const [dienThoai, datDienThoai] = useState('');
  const [soKm, datSoKm] = useState('');
  const [soKhung, datSoKhung] = useState('');
  const [thayDongHo, datThayDongHo] = useState(false);
  const [daDien, datDaDien] = useState(false);
  const [loiO, datLoiO] = useState<Record<string, string>>({});
  const [loiChung, datLoiChung] = useState<string | null>(null);
  const [dang, datDang] = useState(false);

  if (tra && !daDien) {
    datDaDien(true);
    if (tra.xe) {
      datDongXe(tra.xe.dongXe);
      datSoKhung(tra.xe.soKhung ?? '');
    }
    if (tra.khach) {
      datTenKhach(tra.khach.ten);
      datDienThoai(tra.khach.dienThoai ?? '');
    }
  }

  const kmSo = soKm.trim() === '' ? null : Number(soKm.replace(/[^\d]/g, ''));
  const kmTruoc = tra?.xe?.soKm ?? null;
  const kmThap = kmSo !== null && kmTruoc !== null && kmSo < kmTruoc;

  const gui = async () => {
    datLoiChung(null);
    const duLieu = {
      bienSo,
      dongXe: dongXe.trim(),
      tenKhach: tenKhach.trim(),
      dienThoai: dienThoai.trim(),
      soKm: kmSo as number,
      soKhung: soKhung.trim() || null,
      thayDongHo,
      nhapId: null,
    };
    const kq = QtTiepNhan.safeParse(duLieu);
    if (!kq.success) {
      datLoiO(loiTheoO(kq.error));
      return;
    }
    if (kmThap && !thayDongHo) {
      datLoiO({ soKm: `Nhỏ hơn lần trước (${dinhDangSo(kmTruoc)} km). Đánh dấu Đã thay đồng hồ nếu đúng.` });
      return;
    }
    datLoiO({});
    datDang(true);
    try {
      const ra = await guiTho<{ id: number; so: string; bienSo: string }>('/chup/tiep-nhan', kq.data);
      await xong(ra);
    } catch (e) {
      if (e instanceof LoiApi && e.nd.loi) datLoiO(e.nd.loi);
      else datLoiChung((e as Error).message);
    } finally {
      datDang(false);
    }
  };

  return (
    <KhungDt {...khung}>
      <Flex align="center" justify="space-between" gap={8}>
        <Title level={4} style={{ margin: 0 }}>Tiếp nhận xe</Title>
        <BienSo so={bienSo} />
      </Flex>
      {tra?.xe && <Text type="secondary">Xe quen, đã điền sẵn thông tin chủ xe{kmTruoc !== null ? `. Lần trước ${dinhDangSo(kmTruoc)} km` : ''}.</Text>}
      {tra?.dangOXuong && <Alert type="warning" showIcon title={`Xe này đang ở xưởng theo phiếu ${tra.dangOXuong}.`} />}
      {loiChung && <Alert type="error" showIcon title={loiChung} />}
      <Flex vertical gap={12}>
        <div>
          <label htmlFor="dt-dong-xe">Loại xe <span aria-hidden style={{ color: '#cf1322' }}>*</span></label>
          <AutoComplete
            id="dt-dong-xe"
            style={{ width: '100%', marginTop: 4 }}
            size="large"
            value={dongXe}
            status={loiO.dongXe ? 'error' : ''}
            placeholder="Ví dụ: Toyota Vios"
            options={(tra?.dongXeDs ?? []).map((x) => ({ value: x }))}
            showSearch={{ filterOption: (tim, x) => String(x?.value).toLowerCase().includes(tim.toLowerCase()) }}
            onChange={(v) => { datDongXe(v); datLoiO((cu) => ({ ...cu, dongXe: '' })); }}
          />
          {loiO.dongXe && <Cau>{loiO.dongXe}</Cau>}
        </div>
        <div>
          <label htmlFor="dt-ten-khach">Tên chủ xe <span aria-hidden style={{ color: '#cf1322' }}>*</span></label>
          <Input id="dt-ten-khach" size="large" value={tenKhach} status={loiO.tenKhach ? 'error' : ''} placeholder="A. Bình" style={{ marginTop: 4 }} onChange={(e) => { datTenKhach(e.target.value); datLoiO((cu) => ({ ...cu, tenKhach: '' })); }} />
          {loiO.tenKhach && <Cau>{loiO.tenKhach}</Cau>}
        </div>
        <div>
          <label htmlFor="dt-sdt">Số điện thoại <span aria-hidden style={{ color: '#cf1322' }}>*</span></label>
          <Input id="dt-sdt" size="large" inputMode="tel" value={dienThoai} status={loiO.dienThoai ? 'error' : ''} placeholder="0900 000 720" style={{ marginTop: 4 }} onChange={(e) => { datDienThoai(e.target.value); datLoiO((cu) => ({ ...cu, dienThoai: '' })); }} />
          {loiO.dienThoai && <Cau>{loiO.dienThoai}</Cau>}
        </div>
        <div>
          <label htmlFor="dt-km">Số km <span aria-hidden style={{ color: '#cf1322' }}>*</span></label>
          <Input id="dt-km" size="large" inputMode="numeric" value={soKm} status={loiO.soKm ? 'error' : ''} placeholder={kmTruoc !== null ? `Lần trước ${dinhDangSo(kmTruoc)}` : '12000'} style={{ marginTop: 4 }} onChange={(e) => { datSoKm(e.target.value); datLoiO((cu) => ({ ...cu, soKm: '' })); }} />
          {loiO.soKm && <Cau>{loiO.soKm}</Cau>}
          {kmThap && <Checkbox checked={thayDongHo} onChange={(e) => datThayDongHo(e.target.checked)} style={{ marginTop: 6 }}>Đã thay đồng hồ km</Checkbox>}
        </div>
        <div>
          <label htmlFor="dt-so-khung">Số khung (không bắt buộc)</label>
          <Input id="dt-so-khung" size="large" value={soKhung} status={loiO.soKhung ? 'error' : ''} placeholder="17 ký tự" style={{ marginTop: 4 }} onChange={(e) => { datSoKhung(e.target.value.toUpperCase()); datLoiO((cu) => ({ ...cu, soKhung: '' })); }} />
          {loiO.soKhung && <Cau>{loiO.soKhung}</Cau>}
        </div>
      </Flex>
      <Flex vertical gap={12} style={{ marginTop: 'auto', paddingTop: 12 }}>
        <NutTo chinh dang={dang} khoa={Boolean(tra?.dangOXuong)} onClick={() => void gui()}>Nhận xe vào xưởng</NutTo>
        <NutTo onClick={ve}>Quay lại</NutTo>
      </Flex>
    </KhungDt>
  );
}
