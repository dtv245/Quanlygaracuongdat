import { cong, dinhDangDienThoai, dinhDangNgay, dinhDangSo, dinhDangTien, thuongDau, TRANG_THAI_BG, type TrangThaiBg } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Flex, Result, Tabs, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { type Khach, useDanhMuc, type Xe } from '../../chung/danhMuc.ts';
import { Bang, cotTien, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { type LichSuSua, useTraBien } from '../tiepNhan/chung.tsx';
import { FormDoiChu, FormXe, tuNgayDen } from './form.tsx';

type KhoanNo = { khoanId: number; ten: string; gocSo: string; ngay: string; hanTra: string | null; dienGiai: string; con: number };
type HoSo = { xe: Xe; chu: Khach; cacChu: { id: number; ten: string; tuNgay: string; denNgay: string | null }[]; no: KhoanNo[] };
type BaoGiaXe = { id: number; so: string; ngay: string; trangThai: TrangThaiBg; tong: number };

export function HoSoXe() {
  const { id } = useParams();
  const { data: dm } = useDanhMuc();
  const { data, error } = useQuery({ queryKey: ['xe', id], queryFn: () => lay<HoSo>(`/xe/chi-tiet?id=${id}`) });
  const { data: baoGia = [] } = useQuery({ queryKey: ['bao-gia', 'cua-xe', id], queryFn: () => lay<BaoGiaXe[]>(`/bao-gia/cua-xe?id=${id}`) });
  const tra = useTraBien(data?.xe.bienSo);
  const di = useNavigate();
  const { homNay } = usePhien();
  const [mo, datMo] = useState<'sua' | 'doi-chu' | null>(null);
  if (error) return <Result status="404" title={error.message} extra={<Link to="/khach-xe"><Button type="primary">Về danh sách khách và xe</Button></Link>} />;
  if (!data) return null;
  const { xe, chu, cacChu, no } = data;
  const dangNo = cong(no, (k) => k.con);
  const [lichSu, oXuong] = tra?.xe ? [tra.lichSu, tra.phieu] : [[], null];
  const baoHanh = lichSu.flatMap((l) => l.dong.filter((x) => x.denNgay).map((x) => ({ ...x, donId: l.id, so: l.so })));
  return (
    <Trang duong={[<Link key="k" to="/khach-xe">Khách và xe</Link>]} ten={xe.bienSo} phu="Hồ sơ xe"
      nut={<><Button onClick={() => datMo('doi-chu')}>Đổi chủ xe</Button><Button onClick={() => datMo('sua')}>Sửa hồ sơ</Button>{oXuong ? <Button type="primary" onClick={() => void di(`/tiep-nhan?phieu=${oXuong.id}`)}>Xem phiếu {oXuong.so}</Button> : <Button type="primary" onClick={() => void di(`/tiep-nhan/nhan?bien=${encodeURIComponent(xe.bienSo)}`)}>Nhận xe vào xưởng</Button>}</>}>
      <Vung ten="Thông tin xe">
        <Luoi cot={3}>
          {([['Loại xe', xe.dongXe], ['Tên chủ xe', chu.ten], ['Số điện thoại', dinhDangDienThoai(chu.dienThoai) || 'Chưa ghi'], ['Số km', xe.soKm === null ? 'Chưa ghi' : `${dinhDangSo(xe.soKm)} km`], ['Số khung', xe.soKhung ?? 'Không có'], ['Đang nợ', dangNo ? dinhDangTien(dangNo) : 'Không nợ']] as const).map(([a, b]) => (
            <Flex key={a} vertical gap={4}><Typography.Text type="secondary">{a}</Typography.Text><Typography.Text strong style={{ color: a === 'Đang nợ' && dangNo ? MAU.cam : undefined }}>{b}</Typography.Text></Flex>
          ))}
        </Luoi>
      </Vung>
      <Card styles={{ body: { paddingTop: 8 } }}>
        <Tabs
          items={[
            {
              key: 'sua', label: `Lịch sử sửa chữa (${lichSu.length})`,
              children: <Bang<LichSuSua> dataSource={lichSu} locale={{ emptyText: 'Xe chưa sửa lần nào ở gara' }}
                columns={[{ title: 'Ngày', render: (_, l) => dinhDangNgay(l.ngay) }, { title: 'Đơn', render: (_, l) => <Link to={`/ban-hang/${l.id}`}>{l.so}</Link> }, { title: 'Nội dung', render: (_, l) => l.dong.map((x, i) => (i ? thuongDau(x.ten) : x.ten)).join(', ') }, cotTien('Số tiền', (l) => l.tong)]} />,
            },
            {
              key: 'bao-gia', label: `Báo giá (${baoGia.length})`,
              children: <Bang<BaoGiaXe> dataSource={baoGia} locale={{ emptyText: 'Xe chưa có báo giá nào' }}
                columns={[{ title: 'Ngày', render: (_, b) => dinhDangNgay(b.ngay) }, { title: 'Báo giá', render: (_, b) => <Link to={`/bao-gia/${b.id}`}>{b.so}</Link> }, { title: 'Trạng thái', render: (_, b) => TRANG_THAI_BG[b.trangThai] }, cotTien('Số tiền', (b) => b.tong)]} />,
            },
            {
              key: 'bao-hanh', label: `Bảo hành (${baoHanh.filter((b) => (b.denNgay ?? '') >= homNay).length})`,
              children: <Bang dataSource={baoHanh} locale={{ emptyText: 'Chưa có hạng mục nào được bảo hành' }}
                columns={[{ title: 'Hạng mục', dataIndex: 'ten' }, { title: 'Đơn', render: (_, b) => <Link to={`/ban-hang/${b.donId}`}>{b.so}</Link> }, { title: 'Bảo hành', render: (_, b) => `${b.baoHanhThang} tháng` }, { title: 'Đến ngày', render: (_, b) => ((b.denNgay ?? '') >= homNay ? <span style={{ color: MAU.xanh }}>{dinhDangNgay(b.denNgay ?? '')}</span> : `${dinhDangNgay(b.denNgay ?? '')}, đã hết`) }]} />,
            },
            {
              key: 'no', label: `Còn nợ (${no.length})`,
              children: <Bang<KhoanNo> rowKey="khoanId" dataSource={no} locale={{ emptyText: 'Xe này không còn nợ' }} columns={[{ title: 'Ngày', render: (_, k) => dinhDangNgay(k.ngay) }, { title: 'Phiếu', dataIndex: 'gocSo' }, { title: 'Người trả', dataIndex: 'ten' }, { title: 'Nội dung', dataIndex: 'dienGiai' }, { title: 'Hạn trả', render: (_, k) => k.hanTra && dinhDangNgay(k.hanTra) }, cotTien('Còn nợ', (k) => k.con)]} />,
            },
            { key: 'chu', label: 'Các đời chủ', children: <Bang dataSource={cacChu} columns={[{ title: 'Chủ xe', dataIndex: 'ten' }, { title: 'Thời gian', render: (_, c) => tuNgayDen(c.tuNgay, c.denNgay) }]} /> },
          ]}
        />
      </Card>
      {dm && mo === 'sua' && <FormXe dm={dm} xe={xe} dong={() => datMo(null)} />}
      {dm && mo === 'doi-chu' && <FormDoiChu dm={dm} xe={xe} chuCu={chu} dong={() => datMo(null)} />}
    </Trang>
  );
}
