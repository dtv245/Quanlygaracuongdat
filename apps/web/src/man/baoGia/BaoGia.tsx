import { dinhDangDienThoai, dinhDangNgay, dinhDangNgayNgan, dinhDangTien, khopTim, LOAI_KHACH, ngayCua, thangCua, tinHoiBaoGia, type TrangThaiBg } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Flex, Input, Select, Tabs, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { CacBanNhap } from '../../chung/banNhap.tsx';
import { Bang, BienSo, MAU } from '../../chung/hienThi.tsx';
import { OThang } from '../../chung/oNgay.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { TheNhac } from '../tiepNhan/chung.tsx';
import { type BaoGiaTom, TheBg } from './chung.tsx';
import { HopTinZalo } from './hopKhach.tsx';

type Nhac = { id: number; loai: 'chua_tra_loi' | 'chua_coc'; cau: string };
const TAB: [string, string, TrangThaiBg[]][] = [
  ['nhap', 'Nháp', ['nhap']], ['cho-duyet', 'Chờ khách duyệt', ['cho_duyet']], ['da-duyet', 'Khách đã duyệt', ['da_duyet', 'cho_hang']],
  ['da-xong', 'Đã xong', ['cho_thu', 'da_xong']], ['tu-choi', 'Khách từ chối', ['tu_choi']], ['da-huy', 'Đã hủy', ['da_huy']],
];
const MOI_LAN = 20;

/** "Để sau" chỉ tắt lời nhắc trên máy này trong ngày hôm nay. */
function useDeSau(homNay: string): [Set<number>, (ids: number[]) => void] {
  const khoa = `garapro-de-sau-${homNay}`;
  const [ds, dat] = useState<Set<number>>(() => new Set(JSON.parse(localStorage.getItem(khoa) ?? '[]') as number[]));
  return [ds, (ids) => { const moi = new Set([...ds, ...ids]); localStorage.setItem(khoa, JSON.stringify([...moi])); dat(moi); }];
}

export function BaoGia() {
  const { homNay, gara } = usePhien();
  const di = useNavigate();
  const [thang, datThang] = useState(thangCua(homNay));
  const { data } = useQuery({ queryKey: ['bao-gia', thang], queryFn: () => lay<{ ds: BaoGiaTom[]; nhac: Nhac[] }>(`/bao-gia?thang=${thang}`) });
  const [q] = useSearchParams();
  const [muc, datMuc] = useState(TAB.some(([k]) => k === q.get('loc')) ? (q.get('loc') as string) : 'tat-ca');
  const [tim, datTim] = useState('');
  const [loai, datLoai] = useState('moi');
  const [so, datSo] = useState(MOI_LAN);
  const [deSau, them] = useDeSau(homNay);
  const [hoi, datHoi] = useState<BaoGiaTom | null>(null);
  const tatCa = data?.ds ?? [];
  const trong = (t: readonly TrangThaiBg[]) => tatCa.filter((b) => t.includes(b.trangThai));
  const theo = muc === 'tat-ca' ? tatCa : trong(TAB.find((t) => t[0] === muc)?.[2] ?? []);
  const loc = theo.filter((b) => (loai === 'moi' || b.loaiKhach === loai) && khopTim(`${b.so} ${b.bienSo} ${b.khach} ${b.nguoiTra} ${b.dienThoai ?? ''}`, tim));
  const nhac = (data?.nhac ?? []).filter((n) => !deSau.has(n.id));
  const chuaTraLoi = nhac.find((n) => n.loai === 'chua_tra_loi');
  return (
    <Trang ten="Báo giá" nut={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => void di('/bao-gia/lap')}>Lập báo giá</Button>}>
      {nhac.length > 0 && (
        <TheNhac ten="AI nhắc báo giá để lâu" nut={<>{chuaTraLoi && <Button type="primary" onClick={() => datHoi(tatCa.find((b) => b.id === chuaTraLoi.id) ?? null)}>Soạn tin hỏi khách</Button>}<Button onClick={() => them(nhac.map((n) => n.id))}>Để sau</Button></>}>
          {nhac.slice(0, 4).map((n) => <div key={n.id}><Link to={`/bao-gia/${n.id}`}>{n.cau.split(' ')[0]}</Link> {n.cau.split(' ').slice(1).join(' ')}</div>)}
          {nhac.length > 4 && <div>Còn {nhac.length - 4} báo giá khác cần nhắc.</div>}
        </TheNhac>
      )}
      <CacBanNhap loai="bao_gia" tieuDe="Báo giá đang nhập dở" duong={(n) => `/bao-gia/lap?nhap=${n.id}`} />
      <Card styles={{ body: { paddingTop: 8 } }}>
        <Tabs activeKey={muc} onChange={(k) => { datMuc(k); datSo(MOI_LAN); }} items={[{ key: 'tat-ca', label: `Tất cả (${tatCa.length})` }, ...TAB.map(([key, ten, t]) => ({ key, label: `${ten} (${trong(t).length})` }))]} />
        <Flex gap={12} wrap style={{ marginBottom: 16 }}>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm biển số, khách, mã phiếu" aria-label="Tìm báo giá" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320 }} />
          <Select aria-label="Loại khách" value={loai} onChange={datLoai} style={{ width: 170 }} options={[{ value: 'moi', label: 'Mọi loại khách' }, ...Object.entries(LOAI_KHACH).map(([value, label]) => ({ value, label }))]} />
          <OThang viet="[Tháng] M/YYYY" allowClear={false} giaTri={thang} doi={(v) => { if (v) datThang(v); datSo(MOI_LAN); }} />
        </Flex>
        <Bang<BaoGiaTom> loading={!data} dataSource={loc.slice(0, so)} locale={{ emptyText: tim ? 'Không tìm thấy' : 'Chưa có báo giá nào' }}
          columns={[
            { title: 'Mã phiếu', render: (_, b) => <Flex vertical><Link to={`/bao-gia/${b.id}`}>{b.so}</Link>{b.ban > 1 && <Typography.Text type="secondary" style={{ fontSize: 13 }}>bản {b.ban}</Typography.Text>}</Flex> },
            { title: 'Ngày', render: (_, b) => dinhDangNgay(b.ngay) },
            { title: 'Biển số', render: (_, b) => <BienSo so={b.bienSo} /> },
            { title: 'Khách, xe', render: (_, b) => <Flex vertical><span>{b.khach}{b.nguoiTra !== b.khach ? `, ${b.nguoiTra}` : ''}</span><Typography.Text type="secondary" style={{ fontSize: 13 }}>{[b.dongXe, dinhDangDienThoai(b.dienThoai)].filter(Boolean).join(', ')}</Typography.Text></Flex> },
            { title: 'Tổng tiền', align: 'right', render: (_, b) => <span style={{ whiteSpace: 'nowrap' }}>{dinhDangTien(b.tong)}</span> },
            { title: 'Trạng thái', render: (_, b) => <Flex vertical gap={2} align="flex-start"><TheBg t={b.trangThai} />{b.hetHan && <span style={{ color: MAU.do, fontSize: 13 }}>Quá hạn {dinhDangNgayNgan(b.hieuLuc)}</span>}{b.phatSinhCho && <span style={{ color: MAU.cam, fontSize: 13 }}>Chờ khách trả lời phát sinh</span>}{b.thieu > 0 && <span style={{ color: MAU.cam, fontSize: 13 }}>Thiếu {b.thieu} món</span>}</Flex> },
            { title: '', align: 'right', render: (_, b) => (b.don ? <Link to={`/ban-hang/${b.don.id}`}>{b.don.so}</Link> : <Link to={b.trangThai === 'da_duyet' && !b.phatSinhCho ? `/ban-hang/tu-bao-gia/${b.id}` : `/bao-gia/${b.id}`}>{b.trangThai === 'da_duyet' && !b.phatSinhCho ? 'Tạo đơn bán' : 'Mở phiếu'}</Link>) },
          ]} />
        {loc.length > 0 && (
          <Flex justify="space-between" style={{ marginTop: 12 }}>
            <Typography.Text type="secondary">Đang xem {Math.min(so, loc.length)} trên {loc.length} báo giá</Typography.Text>
            {so < loc.length && <Button type="link" size="small" onClick={() => datSo(so + MOI_LAN)}>Xem thêm</Button>}
          </Flex>
        )}
      </Card>
      {hoi && <HopTinZalo ten={`Hỏi khách về ${hoi.so}`} dienThoai={hoi.dienThoai} tin={tinHoiBaoGia({ ten: hoi.khach, so: hoi.so, bienSo: hoi.bienSo, ngayGui: ngayCua(hoi.guiLuc ?? 0), tenGara: gara?.ten ?? 'gara' })} dong={() => datHoi(null)} />}
    </Trang>
  );
}
