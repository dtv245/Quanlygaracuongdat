import { dinhDangDienThoai, dinhDangTien, khopTim, LOAI_KHACH } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Flex, Input, Tabs, Tag, Typography } from 'antd';
import { useState } from 'react';
import { Link } from 'react-router';
import { lay } from '../../chung/api.ts';
import { type Khach, useDanhMuc, type Xe } from '../../chung/danhMuc.ts';
import { Bang, BienSo, cotTien, MAU } from '../../chung/hienThi.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormCongTyBh, FormGop, FormKhach, FormKhachXe } from './form.tsx';

type KhachDs = Khach & { xe: Xe[]; dangNo: number; congTyBh: string | null };
const MAU_LOAI = { le: undefined, cong_ty: 'blue', bao_hiem: 'purple', cong_ty_bh: 'gold' } as const;

export function KhachXe() {
  const { data: dm } = useDanhMuc();
  const { data } = useQuery({ queryKey: ['khach'], queryFn: () => lay<KhachDs[]>('/khach') });
  const [tim, datTim] = useState('');
  const [muc, datMuc] = useState('khach');
  const [mo, datMo] = useState<'them' | 'gop' | 'bao-hiem' | null>(null);
  const [sua, datSua] = useState<Khach | null>(null);
  const [themXe, datThemXe] = useState<Khach | null>(null);
  const laBh = (k: Khach) => k.loai === 'cong_ty_bh';
  const [khach, baoHiem] = [(data ?? []).filter((k) => !laBh(k)), (data ?? []).filter(laBh)];
  const ds = (muc === 'khach' ? khach : baoHiem).filter((k) => khopTim([k.ten, k.dienThoai, k.congTyBh, ...k.xe.flatMap((x) => [x.bienSo, x.dongXe])].join(' '), tim));
  return (
    <Trang ten="Khách và xe" nut={<><Button onClick={() => datMo('gop')}>Gộp khách</Button><Button onClick={() => datMo('bao-hiem')}>Thêm công ty bảo hiểm</Button><Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datMo('them')}>Thêm khách và xe</Button></>}>
      <Card styles={{ body: { paddingTop: 8 } }}>
        <Tabs activeKey={muc} onChange={datMuc} items={[{ key: 'khach', label: `Khách hàng (${khach.length})` }, { key: 'bao-hiem', label: `Công ty bảo hiểm (${baoHiem.length})` }]}
          tabBarExtraContent={{ right: <Input className="chi-may-tinh" allowClear prefix={<SearchOutlined />} placeholder="Tìm tên, số điện thoại, biển số" aria-label="Tìm khách và xe" value={tim} onChange={(e) => datTim(e.target.value)} style={{ width: 280 }} /> }} />
        <Input className="chi-dien-thoai" allowClear prefix={<SearchOutlined />} placeholder="Tìm tên, số điện thoại, biển số" value={tim} onChange={(e) => datTim(e.target.value)} style={{ marginBottom: 12 }} />
        <Bang<KhachDs>
          dataSource={ds}
          loading={!data}
          locale={{ emptyText: tim ? 'Không tìm thấy' : 'Chưa có ai. Bấm Thêm khách và xe.' }}
          columns={[
            { title: 'Tên', render: (_, k) => <Flex vertical><Typography.Text strong>{k.ten}</Typography.Text>{k.congTyBh && <Typography.Text type="secondary" style={{ fontSize: 13 }}>{k.congTyBh}</Typography.Text>}</Flex> },
            { title: 'Điện thoại', render: (_, k) => dinhDangDienThoai(k.dienThoai) },
            ...(muc === 'khach'
              ? [
                  { title: 'Loại khách', render: (_: unknown, k: KhachDs) => (k.loai === 'cong_ty_bh' ? null : <Tag color={MAU_LOAI[k.loai]}>{LOAI_KHACH[k.loai]}</Tag>) },
                  { title: 'Xe', render: (_: unknown, k: KhachDs) => <Flex gap={6} wrap>{k.xe.map((x) => <Link key={x.id} to={`/khach-xe/xe/${x.id}`} title={x.dongXe}><BienSo so={x.bienSo} /></Link>)}{!k.xe.length && <Typography.Text type="secondary">Chưa có xe</Typography.Text>}</Flex> },
                ]
              : [{ title: 'Địa chỉ', render: (_: unknown, k: KhachDs) => k.diaChi }]),
            { ...cotTien<KhachDs>('Đang nợ', (k) => k.dangNo), render: (_, k) => (k.dangNo ? <span style={{ color: MAU.cam, fontWeight: 600, whiteSpace: 'nowrap' }}>{dinhDangTien(k.dangNo)}</span> : <Typography.Text type="secondary">Không nợ</Typography.Text>) },
            { title: '', align: 'right', render: (_, k) => <Flex gap={8} justify="flex-end">{k.loai !== 'cong_ty_bh' && <Button size="small" onClick={() => datThemXe(k)}>Thêm xe</Button>}<Button size="small" onClick={() => datSua(k)}>Sửa</Button></Flex> },
          ]}
        />
      </Card>
      {dm && mo === 'them' && <FormKhachXe dm={dm} dong={() => datMo(null)} />}
      {dm && mo === 'gop' && <FormGop dm={dm} dong={() => datMo(null)} />}
      {mo === 'bao-hiem' && <FormCongTyBh dong={() => { datMo(null); datMuc('bao-hiem'); }} />}
      {dm && themXe && <FormKhachXe dm={dm} chonSan={themXe} dong={() => datThemXe(null)} />}
      {dm && sua && (sua.loai === 'cong_ty_bh' ? <FormCongTyBh cu={sua} dong={() => datSua(null)} /> : <FormKhach dm={dm} cu={sua} dong={() => datSua(null)} />)}
    </Trang>
  );
}
