import { dinhDangNgay, dinhDangNgayNgan, dinhDangTien, gioCua, ngayCua } from '@garapro/core';
import { CameraOutlined, CheckCircleFilled, WifiOutlined } from '@ant-design/icons';
import { Alert, Button, Flex, Image, Result, Spin, Typography } from 'antd';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { guiTho, lay, LoiApi, taiLen } from '../../chung/api.ts';
import { Cau, Dong, KhoiKq } from '../../chung/hienThi.tsx';
import { type AnhCho, catAnh, layAnh, thuNho, xoaAnh } from './khoAnh.ts';

const { Text, Title } = Typography;
type Toi = { nguoi: string; gara: string | null; daGui: number };
type KetQua = {
  trangThai: 'cho_doc' | 'dang_doc' | 'doc_xong' | 'chua_doc_duoc' | 'da_luu' | 'da_bo'; loi: string | null; luc: number;
  doc: { ncc: string | null; soHoaDon: string | null; ngay: string | null; soDong: number; tong: number | null; chuaChac: string[]; thieu: [string, string][] } | null;
};

const Khung = ({ ten, children }: { ten?: string | undefined; children: ReactNode }) => (
  <main style={{ minHeight: '100vh', maxWidth: 520, margin: '0 auto', background: '#fff', padding: 20, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 16 }}>
    <div><Text type="secondary">{ten ?? 'GaraPro'}</Text><Title level={3} style={{ margin: 0 }}>Hóa đơn mua vào</Title></div>
    {children}
  </main>
);
const NutTo = ({ children, chinh, onClick }: { children: ReactNode; chinh?: boolean; onClick: () => void }) => <Button size="large" block type={chinh ? 'primary' : 'default'} onClick={onClick} style={{ height: 52, fontSize: 16 }}>{children}</Button>;

/** Trang trên điện thoại, mở bằng mã QR. Không cần tài khoản, chỉ gửi được ảnh hóa đơn. */
export function ChupHoaDon() {
  const [toi, datToi] = useState<Toi | null>(null);
  const [loi, datLoi] = useState<string | null>(null);
  const taiToi = useCallback(async () => datToi(await lay<Toi>('/chup/toi')), []);
  useEffect(() => {
    const ma = window.location.pathname.split('/')[2] ?? '';
    // Quét mã mới thì nối bằng mã đó. Mở lại trang cũ thì dùng lần nối trước.
    guiTho('/chup/noi', { ma }).catch(async (e: LoiApi) => { if (e.http === 0) throw e; await lay('/chup/toi').catch(() => { throw e; }); }).then(taiToi).catch((e: Error) => datLoi(e.message));
  }, [taiToi]);
  if (loi) return <Khung><Result status="warning" title="Chưa nối được" subTitle={loi} extra={<Button size="large" onClick={() => window.location.reload()}>Thử lại</Button>} /></Khung>;
  if (!toi) return <Khung><Flex justify="center" style={{ padding: 80 }}><Spin size="large" /></Flex></Khung>;
  return <Chup toi={toi} taiToi={taiToi} />;
}

const TRONG: AnhCho = { hoaDonId: null, trang: [] };
function Chup({ toi, taiToi }: { toi: Toi; taiToi: () => Promise<void> }) {
  const [anh, datAnh] = useState<AnhCho>(TRONG);
  const [matMang, datMatMang] = useState(false);
  const [loi, datLoi] = useState<string | null>(null);
  const [kq, datKq] = useState<KetQua | null>(null);
  const [daGui, datDaGui] = useState(false);
  const [xuLy, datXuLy] = useState(false);
  const [nghi, datNghi] = useState(false);
  const oChup = useRef<HTMLInputElement>(null);
  const oChon = useRef<HTMLInputElement>(null);
  const lamLai = useRef(false);
  const dangGui = useRef(false);

  const guiLen = useCallback(async (dau: AnhCho): Promise<void> => {
    if (dangGui.current) return;
    dangGui.current = true;
    datLoi(null);
    let a = dau;
    try {
      for (let i = 0; i < a.trang.length; i++) {
        const t = a.trang[i];
        if (!t || t.tepId !== null) continue;
        const { id } = await taiLen(new File([t.nd], `hoa-don-${i + 1}.jpg`, { type: t.nd.type }), '/chup/tep');
        a = { ...a, trang: a.trang.map((x, k) => (k === i ? { ...x, tepId: id } : x)) };
        datAnh(a);
        void catAnh(a);
      }
      const { id } = await guiTho<{ id: number }>('/chup/hoa-don', { id: a.hoaDonId, tepIds: a.trang.map((t) => t.tepId) });
      datAnh({ ...a, hoaDonId: id });
      datMatMang(false);
      void xoaAnh();
    } catch (e) {
      const l = e as LoiApi;
      // Tờ này thuộc lần nối trước, đã hết hạn: gửi thành tờ mới, không để mất ảnh.
      if (l.http === 404 && a.hoaDonId !== null) {
        dangGui.current = false;
        return gui.current({ ...a, hoaDonId: null });
      }
      datMatMang(l.http === 0);
      if (l.http !== 0) datLoi(l.message);
    } finally {
      dangGui.current = false;
    }
  }, []);
  const gui = useRef(guiLen);

  // Lần trước gửi dở vì mất Wi-Fi thì gửi tiếp.
  useEffect(() => void layAnh().then((a) => { if (a?.trang.length) { datAnh(a); void gui.current(a); } }), []);
  useEffect(() => {
    if (!matMang) return;
    const thu = () => void gui.current(anh);
    const h = setInterval(thu, 4000);
    window.addEventListener('online', thu);
    return () => { clearInterval(h); window.removeEventListener('online', thu); };
  }, [matMang, anh]);

  const choDoc = anh.hoaDonId !== null && !matMang && !loi && anh.trang.every((t) => t.tepId !== null);
  const dangDoc = !kq || kq.trangThai === 'dang_doc' || (kq.trangThai === 'cho_doc' && !kq.loi);
  useEffect(() => {
    if (!choDoc || !dangDoc) return;
    const hoi = () => lay<KetQua>(`/chup/hoa-don/${anh.hoaDonId}`).then(datKq).catch(() => undefined);
    const h = setInterval(hoi, 1500);
    void hoi();
    return () => clearInterval(h);
  }, [choDoc, dangDoc, anh.hoaDonId]);

  const them = async (files: FileList | null) => {
    if (!files?.length) return;
    datXuLy(true);
    const moi = [];
    for (const f of files) moi.push({ nd: await thuNho(f), tepId: null });
    datXuLy(false);
    const a: AnhCho = { hoaDonId: anh.hoaDonId, trang: lamLai.current ? moi : [...anh.trang, ...moi].slice(0, 10) };
    datKq(null);
    datDaGui(false);
    datAnh(a);
    await catAnh(a);
    void gui.current(a);
  };
  const chup = (lai: boolean) => { lamLai.current = lai; oChup.current?.click(); };
  const khac = () => { datAnh(TRONG); datKq(null); datDaGui(false); datLoi(null); void xoaAnh(); void taiToi().catch(() => undefined); };
  const xemAnh = useMemo(() => anh.trang.map((t) => URL.createObjectURL(t.nd)), [anh.trang]);
  useEffect(() => () => xemAnh.forEach((u) => URL.revokeObjectURL(u)), [xemAnh]);
  const cacAnh = anh.trang.length > 0 && <Flex gap={8} wrap>{xemAnh.map((u, i) => <Image key={u} src={u} alt={`Trang ${i + 1}`} width={anh.trang.length > 1 ? 104 : '100%'} style={{ borderRadius: 8, maxHeight: 260, objectFit: 'cover', objectPosition: 'top' }} />)}</Flex>;

  const oAn = (
    <>
      <input ref={oChup} type="file" accept="image/*" capture="environment" hidden aria-label="Chụp hóa đơn" onChange={(e) => { void them(e.target.files); e.target.value = ''; }} />
      <input ref={oChon} type="file" accept="image/*" multiple hidden aria-label="Chọn ảnh có sẵn" onChange={(e) => { lamLai.current = false; void them(e.target.files); e.target.value = ''; }} />
    </>
  );
  const ten = toi.gara ?? undefined;

  if (nghi) return <Khung ten={ten}><Result status="success" title="Xong" subTitle="Đóng trang này được rồi. Còn hóa đơn khác thì chụp tiếp, không phải quét lại mã." extra={<Button size="large" onClick={() => { datNghi(false); khac(); }}>Chụp hóa đơn khác</Button>} /></Khung>;
  if (!anh.trang.length) {
    return (
      <Khung ten={ten}>
        {oAn}
        <Text style={{ fontSize: 16 }}>Để hóa đơn lên mặt phẳng, chụp thẳng từ trên xuống.</Text>
        <Flex vertical gap={4}><Cau k="tot">Thấy đủ 4 góc tờ giấy</Cau><Cau k="tot">Đọc rõ số hóa đơn và tổng tiền</Cau><Cau k="tot">Không bị bóng tay che chữ</Cau></Flex>
        {toi.daGui > 0 && <Text type="secondary">Hôm nay đã gửi {toi.daGui} hóa đơn</Text>}
        <Flex vertical gap={12} style={{ marginTop: 'auto' }}>
          <Button size="large" block type="primary" loading={xuLy} icon={<CameraOutlined aria-hidden />} onClick={() => chup(false)} style={{ height: 56, fontSize: 17 }}>Chụp hóa đơn</Button>
          <NutTo onClick={() => oChon.current?.click()}>Chọn ảnh có sẵn</NutTo>
          <Text type="secondary" style={{ textAlign: 'center' }}>Có thể chụp nhiều trang cho một hóa đơn.</Text>
        </Flex>
      </Khung>
    );
  }
  if (matMang || loi) {
    return (
      <Khung ten={ten}>
        {oAn}{cacAnh}
        {matMang
          ? <Alert type="warning" showIcon icon={<WifiOutlined />} title="Mất Wi-Fi, ảnh đang giữ trên điện thoại" description="Có mạng lại thì tự gửi. Đừng xóa trang này." />
          : <Alert type="error" showIcon title={loi} />}
        <Flex vertical gap={12} style={{ marginTop: 'auto' }}><NutTo chinh onClick={() => void gui.current(anh)}>Gửi lại ngay</NutTo><NutTo onClick={khac}>Bỏ ảnh này, chụp hóa đơn khác</NutTo></Flex>
      </Khung>
    );
  }
  if (!choDoc || dangDoc) {
    return <Khung ten={ten}>{oAn}{cacAnh}<Flex vertical align="center" gap={12} style={{ padding: 32 }}><Spin size="large" /><Text style={{ fontSize: 16 }}>{choDoc ? 'Máy tính đã nhận ảnh. AI đang đọc.' : 'Đang gửi ảnh về máy tính.'}</Text></Flex></Khung>;
  }
  const d = kq.doc;
  if (daGui || kq.trangThai === 'cho_doc' || kq.trangThai === 'da_luu' || kq.trangThai === 'da_bo') {
    return (
      <Khung ten={ten}>
        <Flex vertical align="center" gap={8} style={{ padding: '24px 0' }}>
          <CheckCircleFilled style={{ fontSize: 56, color: '#237804' }} />
          <Title level={4} style={{ margin: 0 }}>Máy tính đã nhận</Title>
          <Text style={{ textAlign: 'center' }}>{d?.soHoaDon ? `Hóa đơn ${d.soHoaDon}` : 'Hóa đơn'} đang chờ kế toán kiểm tra. Kho và quỹ chưa thay đổi.</Text>
        </Flex>
        {kq.loi && <Alert type="info" showIcon title={kq.loi} />}
        <div><Dong a="Người gửi" b={toi.nguoi} /><Dong a="Lúc" b={`${gioCua(kq.luc)}, ${dinhDangNgayNgan(ngayCua(kq.luc))}`} /></div>
        <Flex vertical gap={12} style={{ marginTop: 'auto' }}><NutTo chinh onClick={khac}>Chụp hóa đơn khác</NutTo><NutTo onClick={() => datNghi(true)}>Xong</NutTo></Flex>
      </Khung>
    );
  }
  const thieu = kq.trangThai === 'chua_doc_duoc' && !d?.thieu.length ? [['Chưa đọc được', kq.loi ?? 'Chụp lại ở nơi đủ sáng.'] as [string, string]] : (d?.thieu ?? []);
  if (thieu.length) {
    return (
      <Khung ten={ten}>
        {oAn}{cacAnh}
        {thieu.map(([t, ke]) => <Alert key={t} type="error" showIcon title={t} description={ke} />)}
        <Flex vertical gap={12} style={{ marginTop: 'auto' }}>
          <NutTo chinh onClick={() => chup(true)}>Chụp lại</NutTo>
          {d?.thieu.some(([t]) => t !== 'Ảnh bị mờ') && <NutTo onClick={() => chup(false)}>Chụp thêm trang</NutTo>}
          <NutTo onClick={() => datDaGui(true)}>Vẫn gửi, nhập tay sau</NutTo>
        </Flex>
      </Khung>
    );
  }
  return (
    <Khung ten={ten}>
      {oAn}{cacAnh}
      <div>
        <Title level={4} style={{ margin: 0 }}>{d?.ncc ?? 'Chưa rõ nhà cung cấp'}</Title>
        <Text type="secondary">Số {d?.soHoaDon ?? 'chưa rõ'}{d?.ngay && `, ngày ${/^\d{4}-\d\d-\d\d$/.test(d.ngay) ? dinhDangNgay(d.ngay) : d.ngay}`}</Text>
      </div>
      <div><Dong a="Số dòng hàng" b={d?.soDong} /><Dong a="Tổng thanh toán" b={d?.tong == null ? 'Chưa rõ' : dinhDangTien(d.tong)} dam /></div>
      {(d?.chuaChac.length ?? 0) > 0
        ? <Alert type="warning" showIcon title={`${d?.chuaChac.length} ô cần kiểm tra`} description={`${d?.chuaChac.join(', ')}. Kế toán sẽ xem lại trên máy tính.`} />
        : <KhoiKq>AI đọc rõ mọi ô. Kế toán vẫn xem lại trước khi lưu.</KhoiKq>}
      <Flex vertical gap={12} style={{ marginTop: 'auto' }}>
        <NutTo chinh onClick={() => datDaGui(true)}>Gửi về máy tính</NutTo>
        <NutTo onClick={() => chup(false)}>Chụp thêm trang</NutTo>
        <NutTo onClick={() => chup(true)}>Chụp lại</NutTo>
      </Flex>
    </Khung>
  );
}
