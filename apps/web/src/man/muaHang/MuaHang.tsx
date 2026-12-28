import { dinhDangNgay, dinhDangNgayNgan, dinhDangTien, khopTim, thangCua } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, DatePicker, Flex, Input, Tabs, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { lay } from '../../chung/api.ts';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, cotTien, Luoi, MAU, The } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { useXoa } from '../../chung/xoa.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { keHang, type PhieuTom, TheGiao, TheNhap, TheTra } from './chung.tsx';

type BanNhap = { id: number; loai: string; ten: string; ngay: string; nguoi: string };
const MOI_LAN = 20;

export function MuaHang() {
  const { homNay } = usePhien();
  const [thang, datThang] = useState(thangCua(homNay));
  const { data } = useQuery({ queryKey: ['mua-hang', thang], queryFn: () => lay<{ ds: PhieuTom[]; muaThang: number; conNo: number }>(`/mua-hang?thang=${thang}`) });
  const { data: nhap } = useQuery({ queryKey: ['nhap', 'phieu_mua'], queryFn: () => lay<BanNhap[]>('/nhap?loai=phieu_mua') });
  const { data: dm } = useDanhMuc();
  const [muc, datMuc] = useState('tat-ca');
  const [tim, datTim] = useState('');
  const [so, datSo] = useState(MOI_LAN);
  const [xoa, popup] = useXoa();
  const di = useNavigate();
  const tenNcc = (id: number) => dm?.ncc.find((n) => n.id === id)?.ten ?? '';
  const ds = data?.ds ?? [];
  const cho = ds.filter((p) => p.trangThai === 'cho_giao' || p.trangThai === 'nhan_mot_phan');
  const theo: Record<string, PhieuTom[]> = { 'tat-ca': ds.filter((p) => p.trongThang), cho, 'da-nhap': ds.filter((p) => p.trongThang && p.trangThai === 'da_nhap'), no: ds.filter((p) => p.conNo > 0) };
  const loc = (theo[muc] ?? []).filter((p) => khopTim(`${p.so} ${tenNcc(p.nccId)} ${p.soHoaDon ?? ''} ${p.hang.map((h) => h.ten).join(' ')}`, tim));
  const treHen = cho.toSorted((a, b) => a.henGiao.localeCompare(b.henGiao))[0];
  const soThang = Number(thang.slice(5));
  const chu = (p: PhieuTom, nd: React.ReactNode) => (p.trangThai === 'da_huy' ? <s style={{ color: MAU.xam }}>{nd}</s> : nd);
  return (
    <Trang ten="Mua hàng" nut={<><Button onClick={() => void di('/mua-hang/nhap-nhanh')}>Nhập nhanh</Button><Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => void di('/mua-hang/tao')}>Tạo phiếu mua</Button></>}>
      <Luoi cot={3}>
        <The ten={`Mua trong tháng ${soThang}`} so={dinhDangTien(data?.muaThang ?? 0)} phu="Tính cả phiếu ghi nợ" />
        <The ten="Đang chờ giao" so={`${cho.length} phiếu`} phu={treHen ? `${treHen.so}, hẹn ${treHen.henGiao === homNay ? 'hôm nay' : dinhDangNgayNgan(treHen.henGiao)}${treHen.henGiao < homNay ? ', đã quá hẹn' : ''}` : 'Không có phiếu nào'} />
        <The ten="Còn nợ nhà cung cấp" so={dinhDangTien(data?.conNo ?? 0)} mau={data?.conNo ? MAU.do : undefined} phu="Chưa tính phiếu đang chờ giao" />
      </Luoi>
      {nhap && nhap.length > 0 && (
        <Card size="small" title="Phiếu nháp">
          <Flex vertical gap={8}>
            {nhap.map((n) => (
              <Flex key={n.id} gap={12} align="center" wrap>
                <TheNhap />
                <Link to={`/mua-hang/tao?nhap=${n.id}`}>{n.ten}</Link>
                <Typography.Text type="secondary">{n.nguoi}, {dinhDangNgay(n.ngay)}</Typography.Text>
                <Flex gap={8} style={{ marginLeft: 'auto' }}>
                  <Button size="small" onClick={() => void di(`/mua-hang/tao?nhap=${n.id}`)}>Sửa</Button>
                  <Button size="small" onClick={() => xoa({ duong: '/nhap/xoa', id: n.id, ten: 'phiếu nháp này', nut: 'Xóa phiếu nháp' })}>Xóa</Button>
                </Flex>
              </Flex>
            ))}
          </Flex>
        </Card>
      )}
      <Card styles={{ body: { paddingTop: 8 } }}>
        <Tabs activeKey={muc} onChange={(k) => { datMuc(k); datSo(MOI_LAN); }} items={([['tat-ca', 'Tất cả'], ['cho', 'Chờ giao'], ['da-nhap', 'Đã nhập kho'], ['no', 'Còn nợ']] as const).map(([key, ten]) => ({ key, label: `${ten} (${theo[key]?.length ?? 0})` }))} />
        <Flex gap={12} wrap style={{ marginBottom: 16 }}>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm mã phiếu, nhà cung cấp, hàng, số hóa đơn" aria-label="Tìm phiếu mua" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 360 }} />
          <DatePicker picker="month" aria-label="Tháng" allowClear={false} format="[Tháng] M/YYYY" value={dayjs(`${thang}-01`)} onChange={(d) => { if (d) datThang(d.format('YYYY-MM')); datSo(MOI_LAN); }} />
        </Flex>
        <Bang<PhieuTom>
          loading={!data}
          dataSource={loc.slice(0, so)}
          locale={{ emptyText: tim ? 'Không tìm thấy' : muc === 'tat-ca' ? `Tháng ${soThang} chưa có phiếu mua nào` : 'Không có phiếu nào' }}
          columns={[
            { title: 'Mã phiếu', render: (_, p) => <Link to={`/mua-hang/${p.id}`}>{p.so}</Link> },
            { title: 'Ngày', render: (_, p) => dinhDangNgay(p.ngayDat) },
            { title: 'Nhà cung cấp', render: (_, p) => chu(p, tenNcc(p.nccId)) },
            { title: 'Hàng hóa', render: (_, p) => <div style={{ maxWidth: 360 }}>{chu(p, keHang(p.hang))}</div> },
            { ...cotTien<PhieuTom>('Tổng tiền', (p) => p.tong), render: (_, p) => <span style={{ whiteSpace: 'nowrap' }}>{chu(p, dinhDangTien(p.tong))}</span> },
            { title: 'Giao hàng', render: (_, p) => <TheGiao t={p.trangThai} /> },
            { title: 'Thanh toán', render: (_, p) => <TheTra p={p} /> },
            { title: '', align: 'right', render: (_, p) => <Link to={p.trangThai === 'cho_giao' || p.trangThai === 'nhan_mot_phan' ? `/mua-hang/${p.id}/nhan` : `/mua-hang/${p.id}`}>{p.trangThai === 'cho_giao' ? 'Nhận hàng' : p.trangThai === 'nhan_mot_phan' ? 'Nhận tiếp' : 'Xem'}</Link> },
          ]}
        />
        {loc.length > 0 && (
          <Flex justify="space-between" style={{ marginTop: 12 }}>
            <Typography.Text type="secondary">Đang xem {Math.min(so, loc.length)} trên {loc.length} phiếu{muc === 'tat-ca' || muc === 'da-nhap' ? ` của tháng ${soThang}` : ''}</Typography.Text>
            {so < loc.length && <Button type="link" size="small" onClick={() => datSo(so + MOI_LAN)}>Xem thêm</Button>}
          </Flex>
        )}
      </Card>
      {popup}
    </Trang>
  );
}
