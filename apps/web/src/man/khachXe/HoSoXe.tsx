import { cong, dinhDangDienThoai, dinhDangNgay, dinhDangSo, dinhDangTien } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Result, Tabs } from 'antd';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { type Khach, useDanhMuc, type Xe } from '../../chung/danhMuc.ts';
import { Bang, cotTien, Luoi, MAU, The } from '../../chung/hienThi.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormDoiChu, FormXe, tuNgayDen } from './form.tsx';

type KhoanNo = { khoanId: number; ten: string; gocSo: string; ngay: string; hanTra: string | null; dienGiai: string; con: number };
type HoSo = { xe: Xe; chu: Khach; cacChu: { id: number; ten: string; tuNgay: string; denNgay: string | null }[]; no: KhoanNo[] };

export function HoSoXe() {
  const { id } = useParams();
  const { data: dm } = useDanhMuc();
  const { data, error } = useQuery({ queryKey: ['xe', id], queryFn: () => lay<HoSo>(`/xe/chi-tiet?id=${id}`) });
  const [mo, datMo] = useState<'sua' | 'doi-chu' | null>(null);
  if (error) return <Result status="404" title={error.message} extra={<Link to="/khach-xe"><Button type="primary">Về danh sách khách và xe</Button></Link>} />;
  if (!data) return null;
  const { xe, chu, cacChu, no } = data;
  const dangNo = cong(no, (k) => k.con);
  return (
    <Trang duong={[<Link key="k" to="/khach-xe">Khách và xe</Link>]} ten={`${xe.bienSo}, ${xe.dongXe}${xe.namSx ? ` ${xe.namSx}` : ''}`} phu={`Chủ xe: ${chu.ten}${chu.dienThoai ? `, ${dinhDangDienThoai(chu.dienThoai)}` : ''}`}
      nut={<><Button onClick={() => datMo('doi-chu')}>Đổi chủ xe</Button><Button onClick={() => datMo('sua')}>Sửa hồ sơ</Button></>}>
      <Luoi cot={3}>
        <The ten="Đang nợ" so={dinhDangTien(dangNo)} mau={dangNo ? MAU.cam : undefined} phu={dangNo ? `${[...new Set(no.map((k) => k.ten))].join(', ')} trả` : 'Không nợ'} />
        <The ten="Số km hiện tại" so={xe.soKm === null ? 'Chưa ghi' : `${dinhDangSo(xe.soKm)} km`} phu="Ghi khi nhận xe" />
        <The ten="Lần bảo dưỡng tới" so={xe.baoDuongKm === null ? 'Chưa ghi' : `${dinhDangSo(xe.baoDuongKm)} km`} phu={xe.soKhung ? `Số khung ${xe.soKhung}` : undefined} />
      </Luoi>
      <Card styles={{ body: { paddingTop: 8 } }}>
        <Tabs
          items={[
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
