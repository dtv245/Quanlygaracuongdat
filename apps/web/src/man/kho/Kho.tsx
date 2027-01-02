import { cong, dinhDangSoLuong, dinhDangTien, khopTim, TEN_KHO } from '@garapro/core';
import { DeleteOutlined, DownOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Dropdown, Flex, Input, Modal, Tabs, Tag, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { type MatHang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, cotTien, Luoi, MAU, The } from '../../chung/hienThi.tsx';
import { useXoa } from '../../chung/xoa.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormMatHang, FormQuyDoi } from './form.tsx';
import { FormChuyenKho, FormGiaBan, FormXuatKho } from './formKho.tsx';
import { HopTheKho } from './TheKho.tsx';

type DuBao = { matHangId: number; ma: string; ten: string; dvt: string; con: number; dung: number; toiThieu: number; cho: number; dangVe: number; ngayCon: number | null; nenNhap: number; soBaoGiaCho: number; nccId: number | null; dvtMua: string; soLuongMua: number };

export const TheKhoTen = ({ kho }: { kho: MatHang['kho'] }) => <Tag color={kho === 'son_go' ? 'purple' : 'blue'} style={{ margin: 0 }}>{TEN_KHO[kho]}</Tag>;
const cotSl = (title: string, lay: (m: MatHang) => number, dam?: boolean) => ({ title, align: 'right' as const, key: title, render: (_: unknown, m: MatHang) => (dam ? <b>{dinhDangSoLuong(lay(m))}</b> : dinhDangSoLuong(lay(m))) });

export function Kho() {
  const { data: dm } = useDanhMuc();
  const [muc, datMuc] = useState('tat-ca');
  const [tim, datTim] = useState('');
  const [sua, datSua] = useState<MatHang | 'moi' | null>(null);
  const [quyDoi, datQuyDoi] = useState<MatHang | true | null>(null);
  const [mo, datMo] = useState<'xuat' | 'chuyen' | 'gia' | null>(null);
  const [q, datQ] = useSearchParams();
  const the = Number(q.get('the')) || null;
  const [xoa, popup] = useXoa();
  const gui = useGui();
  const di = useNavigate();
  const { data: duBao } = useQuery({ queryKey: ['kho', 'du-bao'], queryFn: () => lay<DuBao[]>('/kho/du-bao') });
  const deXuat = new Map((duBao ?? []).map((d) => [d.matHangId, d]));
  const hang = dm?.matHang ?? [];
  const cua = (kho: MatHang['kho']) => hang.filter((m) => m.tonKho[kho] !== 0 || m.kho === kho);
  const giaTri = (kho: MatHang['kho']) => cong(hang, (m) => Math.round((m.tonKho[kho] * m.giaVon) / 1000));
  const theo = { 'tat-ca': hang, phu_tung: cua('phu_tung'), son_go: cua('son_go'), 'sap-het': hang.filter((m) => m.hoatDong && m.tonToiThieu !== null && m.ton < m.tonToiThieu) } as Record<string, MatHang[]>;
  const ds = (theo[muc] ?? []).filter((m) => khopTim(`${m.ma} ${m.ten} ${m.viTri ?? ''}`, tim));
  const doiDung = (m: MatHang, hoatDong: boolean) => gui('/mat-hang/luu', { ...m, hoatDong });
  return (
    <Trang ten="Kho" nut={
      <>
        <Dropdown trigger={['click']} menu={{
          items: [{ key: 'mat-hang', label: 'Thêm mặt hàng' }, { key: 'gia', label: 'Sửa giá bán' }, { key: 'chuyen', label: 'Chuyển kho' }, { key: 'quy-doi', label: 'Đơn vị mua và đơn vị xuất' }, { type: 'divider' }, { key: 'phieu-xuat', label: 'Xem phiếu xuất kho' }, { key: 'ton-dau', label: 'Nhập tồn ban đầu' }],
          onClick: ({ key }) => {
            if (key === 'mat-hang') datSua('moi');
            else if (key === 'quy-doi') datQuyDoi(true);
            else if (key === 'gia' || key === 'chuyen') datMo(key);
            else void di(`/kho/${key}`);
          },
        }}>
          <Button icon={<DownOutlined aria-hidden />} iconPlacement="end">Việc khác</Button>
        </Dropdown>
        <Button onClick={() => void di('/kho/ton-dau')}>Nhập từ Excel</Button>
        <Button onClick={() => void di('/kho/kiem-ke')}>Kiểm kê</Button>
        <Button onClick={() => datMo('xuat')}>Xuất kho nội bộ</Button>
        <Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => void di('/mua-hang/tao')}>Phiếu nhập kho</Button>
      </>
    }>
      <Luoi cot={3}>
        <The ten="Kho phụ tùng" so={dinhDangTien(giaTri('phu_tung'))} phu={`${cua('phu_tung').length} mặt hàng`} />
        <The ten="Kho sơn gò" so={dinhDangTien(giaTri('son_go'))} phu={`${cua('son_go').length} mặt hàng`} />
        <The ten="Tổng giá trị tồn" so={dinhDangTien(cong(hang, (m) => m.giaTri))} phu="Tính theo giá vốn" />
      </Luoi>
      {(duBao?.length ?? 0) > 0 && <KhungDuBao ds={duBao ?? []} />}
      <Card styles={{ body: { paddingTop: 8 } }}>
        <Tabs activeKey={muc} onChange={datMuc} items={([['tat-ca', 'Tất cả'], ['phu_tung', 'Kho phụ tùng'], ['son_go', 'Kho sơn gò'], ['sap-het', 'Dưới mức tối thiểu']] as const).map(([key, ten]) => ({ key, label: `${ten} (${theo[key]?.length ?? 0})` }))} />
        <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm tên hoặc mã hàng" aria-label="Tìm mặt hàng" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320, marginBottom: 16 }} />
        <Bang<MatHang>
          loading={!dm}
          dataSource={ds}
          locale={{ emptyText: tim ? 'Không tìm thấy' : hang.length ? 'Không có món nào' : <Flex vertical gap={12} align="center" style={{ padding: 24 }}><span>Chưa có mặt hàng nào</span><Button onClick={() => void di('/kho/ton-dau')}>Nhập tồn ban đầu</Button></Flex> }}
          columns={[
            { title: 'Mã hàng', dataIndex: 'ma' },
            { title: 'Tên hàng', render: (_, m) => <Flex vertical><b>{m.ten}</b>{m.viTri && <Typography.Text type="secondary" style={{ fontSize: 13 }}>{m.viTri}</Typography.Text>}</Flex> },
            { title: 'Kho', render: (_, m) => <TheKhoTen kho={m.kho} /> },
            { title: 'ĐVT', dataIndex: 'dvt' },
            cotSl('Đã nhập', (m) => m.nhap),
            cotSl('Đã xuất', (m) => m.xuat),
            { ...cotSl('Tồn', (m) => m.ton), render: (_, m) => <Flex vertical align="flex-end"><b style={{ color: m.tonToiThieu !== null && m.ton < m.tonToiThieu ? MAU.cam : undefined }}>{dinhDangSoLuong(m.ton)}</b>{m.giu > 0 && <Typography.Text type="secondary" style={{ fontSize: 13 }}>giữ {dinhDangSoLuong(m.giu)}</Typography.Text>}</Flex> },
            cotTien('Giá vốn', (m) => m.giaVon),
            cotTien('Giá bán', (m) => m.giaBan),
            cotTien('Giá trị tồn', (m) => m.giaTri),
            { title: 'Đề xuất', render: (_, m) => { const d = deXuat.get(m.id); return d && d.nenNhap > 0 && <span style={{ color: MAU.cam, whiteSpace: 'nowrap' }}>Nhập {dinhDangSoLuong(d.nenNhap)} {m.dvt.toLowerCase()}</span>; } },
            {
              title: '', align: 'right',
              render: (_, m) => (
                <Flex gap={8} justify="flex-end" align="center">
                  {!m.hoatDong && <Tag>Ngừng dùng</Tag>}
                  {!m.hoatDong && <Button size="small" onClick={() => void doiDung(m, true)}>Dùng lại</Button>}
                  <Button size="small" onClick={() => datQ({ the: String(m.id) })}>Thẻ kho</Button>
                  <Button size="small" onClick={() => datSua(m)}>Sửa</Button>
                  <Button size="small" type="text" icon={<DeleteOutlined aria-hidden />} aria-label={`Xóa ${m.ma}`} onClick={() => xoa({ duong: '/mat-hang/xoa', id: m.id, ten: `${m.ma}, ${m.ten}`, nut: 'Xóa mặt hàng', ngungDung: m.hoatDong ? () => doiDung(m, false) : undefined })} />
                </Flex>
              ),
            },
          ]}
        />
      </Card>
      {dm && sua && <FormMatHang dm={dm} cu={sua === 'moi' ? undefined : sua} dong={() => datSua(null)} />}
      {dm && quyDoi && <FormQuyDoi dm={dm} hang={quyDoi === true ? undefined : quyDoi} dong={() => datQuyDoi(null)} />}
      {dm && mo === 'xuat' && <FormXuatKho dm={dm} dong={() => datMo(null)} />}
      {dm && mo === 'chuyen' && <FormChuyenKho dm={dm} dong={() => datMo(null)} />}
      {dm && mo === 'gia' && <FormGiaBan dm={dm} dong={() => datMo(null)} />}
      {the && <HopTheKho id={the} dong={() => datQ({}, { replace: true })} />}
      {popup}
    </Trang>
  );
}

const keDuBao = (d: DuBao) => {
  const dvt = d.dvt.toLowerCase();
  const sl = dinhDangSoLuong;
  return {
    con: `Còn ${sl(d.con)} ${dvt}, ${d.dung ? `30 ngày qua dùng ${sl(d.dung)} ${dvt}` : '30 ngày qua chưa dùng'}`,
    het: d.con < d.cho ? `Thiếu cho ${d.soBaoGiaCho} báo giá đang chờ` : d.cho > 0 && d.con === d.cho ? `Hết sau ${d.soBaoGiaCho} báo giá đang chờ` : d.ngayCon !== null ? `Đủ khoảng ${d.ngayCon} ngày` : `Dưới mức tối thiểu ${sl(d.toiThieu)} ${dvt}`,
  };
};
/** Hàng sắp hết, tính từ số đã dùng trong 30 ngày. */
function KhungDuBao({ ds }: { ds: DuBao[] }) {
  const [cach, datCach] = useState(false);
  const di = useNavigate();
  const mua = ds.filter((d) => d.nenNhap > 0);
  return (
    <Card title={`Dự báo ${ds.length} mặt hàng sắp hết`} extra={<Button type="link" size="small" onClick={() => datCach(true)}>Xem cách tính</Button>}>
      <Flex vertical gap={16}>
        <Luoi cot={3}>
          {ds.slice(0, 6).map((d) => <Flex vertical key={d.matHangId}><b>{d.ten}</b><span>{keDuBao(d).con}</span><Typography.Text style={{ color: MAU.cam }}>{keDuBao(d).het}</Typography.Text></Flex>)}
        </Luoi>
        {ds.length > 6 && <Typography.Text type="secondary">Và {ds.length - 6} món khác, xem cột Đề xuất ở bảng dưới.</Typography.Text>}
        {mua.length > 0 && <Button type="primary" ghost style={{ alignSelf: 'flex-start' }} onClick={() => void di(`/mua-hang/tao?mua=${mua.map((d) => `${d.matHangId}:${d.soLuongMua}:${d.dvtMua}`).join(',')}`)}>Tạo phiếu nhập cho {mua.length} mặt hàng</Button>}
      </Flex>
      <Modal open={cach} title="Cách tính hàng sắp hết" onCancel={() => datCach(false)} footer={<Button type="primary" onClick={() => datCach(false)}>Đóng</Button>}>
        <Flex vertical gap={8}>
          <span>Đủ mấy ngày: số đang có, trừ phần giữ cho xe chờ, chia cho số dùng mỗi ngày của 30 ngày qua. Số dùng gồm bán và xuất cho xưởng, đã trừ hàng trả lại.</span>
          <span>Sắp hết: đủ dưới 14 ngày, hoặc dưới mức tối thiểu, hoặc không đủ cho xe đang chờ.</span>
          <span>Nên nhập: đủ cho xe chờ và đủ dùng 30 ngày tới, hoặc đủ mức tối thiểu, lấy số lớn hơn. Hàng đã đặt mua mà chưa về thì trừ ra.</span>
        </Flex>
      </Modal>
    </Card>
  );
}
