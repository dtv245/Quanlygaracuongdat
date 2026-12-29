import { CAU_HOA_DON, dinhDangNgay, dinhDangNgayNgan, dinhDangTien, gioCua, ngayCua } from '@garapro/core';
import { FileTextOutlined, MobileOutlined, PictureOutlined, TableOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, App, Button, Card, Flex, Modal, QRCode, Select, Typography } from 'antd';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { guiTho, lay, LoiApi, taiLen } from '../../chung/api.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, Cau, cotTien, Luoi, Vung } from '../../chung/hienThi.tsx';
import { useTinhTrangAi } from '../../chung/oAi.tsx';
import { bayGio } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { CACH_NHAP, type HoaDonCho, TheTinhTrang, useHoaDon, useHoaDonCho } from './chungHoaDon.tsx';

const { Text } = Typography;
const TOI_DA = 10 * 1024 * 1024;
export const lucNgan = (luc: number) => `${dinhDangNgayNgan(ngayCua(luc))}, ${gioCua(luc)}`;

/** Đưa file vào danh sách chờ. File hỏng thì nói rõ tên file và lý do, các file khác vẫn vào. */
function useNhanTep() {
  const gui = useGui();
  const { modal, notification } = App.useApp();
  const [dang, datDang] = useState(false);
  const nhan = async (files: File[], xml: boolean) => {
    if (!files.length) return;
    if (files.length > 10) return void modal.error({ title: 'Tối đa 10 file một lần', content: `Bạn đang chọn ${files.length} file. Chọn lại, chia thành nhiều lần.`, okText: 'Đóng' });
    datDang(true);
    const loi: string[] = [];
    const xong: { id: number; anh: boolean }[] = [];
    for (const f of files) {
      if (f.size > TOI_DA) { loi.push(`${f.name}: lớn hơn 10 MB`); continue; }
      if (xml && !/\.xml$/i.test(f.name)) { loi.push(`${f.name}: không phải file XML`); continue; }
      try {
        const t = await taiLen(f);
        xong.push({ id: t.id, anh: t.kieu.startsWith('image/') });
      } catch (e) {
        loi.push(`${f.name}: ${e instanceof LoiApi ? e.message.charAt(0).toLowerCase() + e.message.slice(1) : 'chưa tải được'}`);
      }
    }
    const soAnh = xong.filter((x) => x.anh).length;
    const gop = soAnh > 1 ? await new Promise<boolean>((tl) => modal.confirm({ title: `${soAnh} ảnh này là mấy hóa đơn?`, content: 'Hóa đơn dài chụp nhiều trang thì gộp lại thành một.', okText: 'Mỗi ảnh một hóa đơn', cancelText: 'Các trang của một hóa đơn', onOk: () => tl(false), onCancel: () => tl(true) })) : false;
    if (xong.length) {
      const kq = await gui<{ ids: number[] }>('/hoa-don/nhan', { tepIds: xong.map((x) => x.id), gop });
      if (kq) notification.success({ title: `Đã nhận ${kq.ids.length} hóa đơn`, description: 'Kho và công nợ chưa thay đổi. Kiểm tra từng tờ ở danh sách dưới.' });
    }
    datDang(false);
    if (loi.length) modal.error({ title: `${loi.length} file chưa nhận được`, content: <Flex vertical gap={4}>{loi.map((c) => <span key={c}>{c}</span>)}</Flex>, okText: 'Đóng' });
  };
  return { nhan, dang };
}

function TheCach({ I, ten, ke, children, tha }: { I: typeof MobileOutlined; ten: string; ke: string; children: ReactNode; tha?: (f: File[]) => void }) {
  const [tren, datTren] = useState(false);
  return (
    <Card style={{ height: '100%', borderColor: tren ? '#1677ff' : undefined, borderStyle: tren ? 'dashed' : undefined }} styles={{ body: { height: '100%', boxSizing: 'border-box' } }}
      {...(tha ? { onDragOver: (e: React.DragEvent) => { e.preventDefault(); datTren(true); }, onDragLeave: () => datTren(false), onDrop: (e: React.DragEvent) => { e.preventDefault(); datTren(false); tha([...e.dataTransfer.files]); } } : {})}>
      <Flex gap={16} style={{ height: '100%' }}>
        <I style={{ fontSize: 28, color: '#1677ff', alignSelf: 'flex-start' }} />
        <Flex vertical gap={8} align="flex-start" style={{ flex: 1 }}>
          <Text strong style={{ fontSize: 16 }}>{ten}</Text>
          <Text type="secondary" style={{ flex: 1 }}>{ke}</Text>
          {children}
        </Flex>
      </Flex>
    </Card>
  );
}

function NutChonTep({ nut, nhan, chapNhan, chon, dang }: { nut: string; nhan: string; chapNhan: string; chon: (f: File[]) => void; dang: boolean }) {
  const o = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button loading={dang} onClick={() => o.current?.click()}>{nut}</Button>
      <input ref={o} type="file" hidden multiple accept={chapNhan} aria-label={nhan} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; chon(f); }} />
    </>
  );
}

export function HoaDon() {
  const { data } = useHoaDonCho();
  const ai = useTinhTrangAi();
  const { nhan, dang } = useNhanTep();
  const [qr, datQr] = useState(false);
  const [so, datSo] = useState<number | null>(null);
  const { notification } = App.useApp();
  const di = useNavigate();
  const gui = useGui();
  const mo = (h: HoaDonCho) => void di(`/hoa-don/${h.id}`);
  return (
    <Trang ten="Hóa đơn mua vào" phu="Nhập một lần, phần mềm tự ghi kho, quỹ và công nợ" nut={<Button onClick={() => void di('/hoa-don/kho-luu')}>Mở kho lưu hóa đơn</Button>}>
      {ai && ai !== 'san_sang' && <Alert type="info" showIcon title={ai === 'tat' ? 'AI đang tắt' : 'Chưa có khóa API nên AI chưa đọc ảnh được'} description="File XML vẫn đọc đúng từng số. Ảnh và PDF vẫn lưu được, bấm Nhập tay để vừa xem ảnh vừa gõ. Chủ gara bật ở Cài đặt, mục Trợ lý AI." />}
      <Luoi>
        <TheCach I={MobileOutlined} ten="Chụp bằng điện thoại" ke="Quét mã QR, chụp hóa đơn giấy. Ảnh hiện ngay trên máy tính."><Button type="primary" onClick={() => datQr(true)}>Hiện mã QR</Button></TheCach>
        <TheCach I={FileTextOutlined} ten="File XML hóa đơn điện tử" ke="Đọc đúng từng số, không cần AI đoán. Nên dùng khi nhà cung cấp gửi hóa đơn qua email." tha={(f) => void nhan(f, true)}><NutChonTep nut="Chọn file XML" nhan="Chọn file XML hóa đơn" chapNhan=".xml,text/xml,application/xml" dang={dang} chon={(f) => void nhan(f, true)} /></TheCach>
        <TheCach I={PictureOutlined} ten="Ảnh hoặc PDF có sẵn" ke="Kéo thả tối đa 10 file một lần. Nhận JPG, PNG, HEIC, PDF dưới 10 MB." tha={(f) => void nhan(f, false)}><NutChonTep nut="Chọn file" nhan="Chọn ảnh hoặc PDF hóa đơn" chapNhan="image/*,application/pdf" dang={dang} chon={(f) => void nhan(f, false)} /></TheCach>
        <TheCach I={TableOutlined} ten="Nhập nhanh bằng tay" ke="Dùng khi mua lẻ không có hóa đơn. Gõ mã hàng, số lượng, giá rồi Enter.">
          <Flex gap={8} wrap><Button onClick={() => void di('/mua-hang/nhap-nhanh')}>Mở bảng nhập</Button><Button type="link" onClick={() => void di('/mua-hang/tao')}>Tạo phiếu mua có hóa đơn</Button></Flex>
        </TheCach>
      </Luoi>
      <Vung ten="Hóa đơn đang chờ xử lý">
        <Bang<HoaDonCho> loading={!data} dataSource={data ?? []} locale={{ emptyText: 'Không còn hóa đơn nào chờ xử lý' }}
          columns={[
            { title: 'Nhận lúc', render: (_, h) => <span style={{ whiteSpace: 'nowrap' }}>{lucNgan(h.luc)}</span> },
            { title: 'Cách nhập', render: (_, h) => CACH_NHAP[h.nguon] },
            { title: 'Nhà cung cấp', render: (_, h) => h.ncc ?? <Text type="secondary">Chưa rõ</Text> },
            { title: 'Số hóa đơn', render: (_, h) => h.soHoaDon ?? <Text type="secondary">Chưa rõ</Text> },
            { ...cotTien<HoaDonCho>('Tổng tiền', (h) => h.tong), render: (_, h) => (h.tong === null ? <Text type="secondary">Chưa rõ</Text> : <span style={{ whiteSpace: 'nowrap' }}>{dinhDangTien(h.tong)}</span>) },
            { title: 'Tình trạng', render: (_, h) => <div style={{ maxWidth: 260 }}><TheTinhTrang t={h.tinhTrang} />{h.loi && <Text type="secondary" style={{ display: 'block', fontSize: 13 }}>{h.loi}</Text>}</div> },
            {
              title: '', align: 'right',
              render: (_, h) => (
                <Flex gap={8} justify="flex-end">
                  {h.tinhTrang === 'can_sua' && <Button size="small" type="primary" onClick={() => mo(h)}>Sửa</Button>}
                  {h.tinhTrang === 'cho_xac_nhan' && <Button size="small" type="primary" onClick={() => mo(h)}>Xem và lưu</Button>}
                  {h.tinhTrang === 'nghi_trung' && <Button size="small" onClick={() => { notification.destroy(); datSo(h.id); }}>So sánh</Button>}
                  {(h.tinhTrang === 'chua_doc_duoc' || h.tinhTrang === 'cho_doc') && (
                    <>
                      <Button size="small" onClick={() => mo(h)}>Nhập tay</Button>
                      {h.nguon !== 'xml' && ai === 'san_sang' && <Button size="small" onClick={() => void gui('/hoa-don/doc-lai', { id: h.id })}>Đọc lại</Button>}
                      {h.tinhTrang === 'chua_doc_duoc' && h.nguon !== 'xml' && <Button size="small" onClick={() => datQr(true)}>Chụp lại</Button>}
                    </>
                  )}
                  {h.tinhTrang !== 'dang_doc' && <NutBo h={h} />}
                </Flex>
              ),
            },
          ]} />
      </Vung>
      {qr && <HopMaQr dong={() => datQr(false)} />}
      {so !== null && <HopSoSanh id={so} dong={() => datSo(null)} />}
    </Trang>
  );
}

function NutBo({ h }: { h: HoaDonCho }) {
  const gui = useGui();
  const { modal } = App.useApp();
  return (
    <Button size="small" type="text" aria-label={`Bỏ hóa đơn ${h.soHoaDon ?? lucNgan(h.luc)}`}
      onClick={() => modal.confirm({ title: `Bỏ hóa đơn ${h.soHoaDon ?? 'này'}?`, content: 'Hóa đơn ra khỏi danh sách chờ. Kho, quỹ và công nợ không đổi.', okText: 'Bỏ hóa đơn', okButtonProps: { danger: true }, cancelText: 'Giữ lại', onOk: () => gui('/hoa-don/bo', { id: h.id }) })}>Bỏ</Button>
  );
}

// ---------- Mã QR nối điện thoại
type MaQr = { id: number; hetHan: number; diaChi: string[]; chiMayNay: boolean };
function HopMaQr({ dong }: { dong: () => void }) {
  const [lan, datLan] = useState(0);
  const [chon, datChon] = useState(0);
  const { data: m, error } = useQuery({ queryKey: ['chup', 'tao-ma', lan], queryFn: () => guiTho<MaQr>('/chup/tao-ma', {}), staleTime: Number.POSITIVE_INFINITY, gcTime: 0 });
  const { data: tt } = useQuery({ queryKey: ['chup', 'ma', m?.id], queryFn: () => lay<{ noi: string | null; hetHan: number }>(`/chup/ma/${m?.id}`), enabled: Boolean(m), refetchInterval: 2000 });
  const [luc, datLuc] = useState(bayGio());
  useEffect(() => { const h = setInterval(() => datLuc(bayGio()), 1000); return () => clearInterval(h); }, []);
  const con = m ? Math.max(0, m.hetHan - luc) : 0;
  const het = Boolean(m) && con === 0 && !tt?.noi;
  const diaChi = m?.diaChi[chon] ?? m?.diaChi[0];
  const ten = (s: string) => new URL(s).host;
  return (
    <Modal open width={480} title="Chụp hóa đơn bằng điện thoại" onCancel={dong} footer={<Button type="primary" onClick={dong}>Đóng</Button>}>
      <Flex vertical gap={16} align="center">
        <Flex vertical gap={4} style={{ alignSelf: 'stretch' }}>
          <span>1. Nối điện thoại vào Wi-Fi của gara.</span>
          <span>2. Mở máy ảnh, quét mã này.</span>
          <span>3. Chụp hóa đơn, ảnh sẽ hiện trên máy tính.</span>
        </Flex>
        {error ? <Cau>{error.message}</Cau> : diaChi && <QRCode value={diaChi} size={220} errorLevel="M" status={het ? 'expired' : tt?.noi ? 'scanned' : 'active'} onRefresh={() => datLan((x) => x + 1)} />}
        {diaChi && <Text copyable={{ text: diaChi }} type="secondary" style={{ fontSize: 13 }}>{ten(diaChi)}</Text>}
        {(m?.diaChi.length ?? 0) > 1 && <Select aria-label="Địa chỉ máy chính" value={chon} onChange={datChon} style={{ width: 240 }} options={m?.diaChi.map((d, i) => ({ value: i, label: `Mạng ${ten(d)}` }))} />}
        {tt?.noi
          ? <Alert type="success" showIcon title={`Đã nối: điện thoại của ${tt.noi.split(' ').at(-1)}`} action={<Button size="small" onClick={() => datLan((x) => x + 1)}>Nối máy khác</Button>} style={{ alignSelf: 'stretch' }} />
          : <Text type="secondary">Mã có hiệu lực 10 phút, chỉ dùng trong mạng của gara.{m && !het && ` Còn ${Math.ceil(con / 60_000)} phút.`}</Text>}
        {m?.chiMayNay && <Alert type="warning" showIcon title="Máy chính chưa mở cho máy khác trong mạng" description="Điện thoại chưa vào được. Cài phần mềm bằng bộ cài trên máy Windows của gara thì tự mở." style={{ alignSelf: 'stretch' }} />}
        <div style={{ alignSelf: 'stretch', background: '#fafafa', borderRadius: 8, padding: '10px 14px' }}>
          <Text strong>Quét mã mà điện thoại không mở được trang</Text>
          <div>Điện thoại đang dùng 4G hoặc Wi-Fi khác. Chuyển về Wi-Fi của gara rồi quét lại.</div>
        </div>
      </Flex>
    </Modal>
  );
}

// ---------- Hóa đơn bị trùng
export function HopSoSanh({ id, dong }: { id: number; dong: () => void }) {
  const { data: h } = useHoaDon(id);
  const gui = useGui();
  const di = useNavigate();
  const t = h?.trung;
  if (!h || !t) return null;
  const f = h.form;
  const kyHieu = (k: string | null, s: string | null) => [k, s].filter(Boolean).join(', ');
  const dongSo: [string, ReactNode, ReactNode][] = [
    ['Nhà cung cấp', h.tenNcc ?? '', h.tenNcc ?? ''],
    ['Ký hiệu, số', kyHieu(t.kyHieu, t.soHoaDon), kyHieu(f.kyHieu, f.soHoaDon)],
    ['Ngày hóa đơn', t.ngayHoaDon ? dinhDangNgay(t.ngayHoaDon) : 'Không ghi', f.ngayHoaDon ? dinhDangNgay(f.ngayHoaDon) : 'Chưa rõ'],
    ['Tổng tiền', dinhDangTien(t.tong), f.tongHoaDon === null ? 'Chưa rõ' : dinhDangTien(f.tongHoaDon)],
    ['Phiếu mua', `${t.so}, ${t.trangThai === 'da_nhap' ? 'đã nhập kho' : 'chờ giao hàng'}`, 'Chưa lưu'],
    ['Người nhập', `${t.nguoi}, ${dinhDangNgayNgan(ngayCua(t.luc))}`, `${h.nguoi}, ${dinhDangNgayNgan(ngayCua(h.luc))}`],
  ];
  return (
    <Modal open width={720} title={CAU_HOA_DON.daNhap(f.soHoaDon, dinhDangNgayNgan(t.ngayDat))} onCancel={dong}
      footer={
        <Flex gap={8} justify="flex-end" wrap>
          <Button onClick={() => window.open(`/mua-hang/${t.id}`, '_blank')}>Mở {t.so}</Button>
          <Button onClick={() => { dong(); void di(`/hoa-don/${id}`); }}>Đây là hóa đơn khác, sửa lại số</Button>
          <Button type="primary" danger onClick={() => void gui('/hoa-don/bo', { id }).then((kq) => { if (kq) { dong(); void di('/hoa-don'); } })}>Bỏ ảnh mới</Button>
        </Flex>
      }>
      <Flex vertical gap={12}>
        <Text>{CAU_HOA_DON.khongLuuTrung}</Text>
        <Bang rowKey={(d) => d[0]} dataSource={dongSo} scroll={{}} columns={[{ title: '', render: (_, d) => d[0] }, { title: 'Đã có trong phần mềm', render: (_, d) => d[1] }, { title: h.nguon === 'xml' ? 'File vừa gửi' : 'Ảnh vừa gửi', render: (_, d) => d[2] }]} />
      </Flex>
    </Modal>
  );
}
