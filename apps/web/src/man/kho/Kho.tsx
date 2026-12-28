import { cong, dinhDangSoLuong, dinhDangTien, khopTim, TEN_KHO } from '@garapro/core';
import { DeleteOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Input, Tabs, Tag, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { type MatHang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, cotTien, Luoi, MAU, The } from '../../chung/hienThi.tsx';
import { useXoa } from '../../chung/xoa.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormMatHang, FormQuyDoi } from './form.tsx';

export const TheKhoTen = ({ kho }: { kho: MatHang['kho'] }) => <Tag color={kho === 'son_go' ? 'purple' : 'blue'} style={{ margin: 0 }}>{TEN_KHO[kho]}</Tag>;
const cotSl = (title: string, lay: (m: MatHang) => number, dam?: boolean) => ({ title, align: 'right' as const, key: title, render: (_: unknown, m: MatHang) => (dam ? <b>{dinhDangSoLuong(lay(m))}</b> : dinhDangSoLuong(lay(m))) });

export function Kho() {
  const { data: dm } = useDanhMuc();
  const [muc, datMuc] = useState('tat-ca');
  const [tim, datTim] = useState('');
  const [sua, datSua] = useState<MatHang | 'moi' | null>(null);
  const [quyDoi, datQuyDoi] = useState<MatHang | true | null>(null);
  const [xoa, popup] = useXoa();
  const gui = useGui();
  const di = useNavigate();
  const hang = dm?.matHang ?? [];
  const cua = (kho: MatHang['kho']) => hang.filter((m) => m.tonKho[kho] !== 0 || m.kho === kho);
  const giaTri = (kho: MatHang['kho']) => cong(hang, (m) => Math.round((m.tonKho[kho] * m.giaVon) / 1000));
  const theo = { 'tat-ca': hang, phu_tung: cua('phu_tung'), son_go: cua('son_go'), 'sap-het': hang.filter((m) => m.hoatDong && m.tonToiThieu !== null && m.ton < m.tonToiThieu) } as Record<string, MatHang[]>;
  const ds = (theo[muc] ?? []).filter((m) => khopTim(`${m.ma} ${m.ten} ${m.viTri ?? ''}`, tim));
  const doiDung = (m: MatHang, hoatDong: boolean) => gui('/mat-hang/luu', { ...m, hoatDong });
  return (
    <Trang ten="Kho" nut={<><Button onClick={() => void di('/kho/ton-dau')}>Nhập tồn ban đầu</Button><Button onClick={() => datQuyDoi(true)}>Đơn vị mua và đơn vị xuất</Button><Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Thêm mặt hàng</Button></>}>
      <Luoi cot={3}>
        <The ten="Kho phụ tùng" so={dinhDangTien(giaTri('phu_tung'))} phu={`${cua('phu_tung').length} mặt hàng`} />
        <The ten="Kho sơn gò" so={dinhDangTien(giaTri('son_go'))} phu={`${cua('son_go').length} mặt hàng`} />
        <The ten="Tổng giá trị tồn" so={dinhDangTien(cong(hang, (m) => m.giaTri))} phu="Tính theo giá vốn" />
      </Luoi>
      <Card styles={{ body: { paddingTop: 8 } }}>
        <Tabs activeKey={muc} onChange={datMuc} items={([['tat-ca', 'Tất cả'], ['phu_tung', 'Kho phụ tùng'], ['son_go', 'Kho sơn gò'], ['sap-het', 'Dưới mức tối thiểu']] as const).map(([key, ten]) => ({ key, label: `${ten} (${theo[key]?.length ?? 0})` }))} />
        <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm tên hoặc mã hàng" aria-label="Tìm mặt hàng" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320, marginBottom: 16 }} />
        <Bang<MatHang>
          loading={!dm}
          dataSource={ds}
          locale={{ emptyText: tim ? 'Không tìm thấy' : 'Chưa có mặt hàng nào' }}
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
            {
              title: '', align: 'right',
              render: (_, m) => (
                <Flex gap={8} justify="flex-end" align="center">
                  {!m.hoatDong && <Tag>Ngừng dùng</Tag>}
                  {!m.hoatDong && <Button size="small" onClick={() => void doiDung(m, true)}>Dùng lại</Button>}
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
      {popup}
    </Trang>
  );
}
