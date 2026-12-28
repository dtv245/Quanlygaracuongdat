import { dinhDangNgay, khopTim } from '@garapro/core';
import { SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Flex, Input, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { lay } from '../../chung/api.ts';
import { Bang, cotTien, Vung } from '../../chung/hienThi.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { TheGiao, type TrangThaiMua } from './chung.tsx';

type HoaDonLuu = { id: number; so: string; ncc: string; kyHieu: string | null; soHoaDon: string | null; ngayHoaDon: string | null; ngayDat: string; trangThai: TrangThaiMua; soTep: number; tong: number };

/** Hóa đơn đã nhập. Chụp bằng điện thoại, đọc XML và AI đọc ảnh làm ở giai đoạn 8. */
export function HoaDon() {
  const { data } = useQuery({ queryKey: ['hoa-don'], queryFn: () => lay<HoaDonLuu[]>('/hoa-don') });
  const [tim, datTim] = useState('');
  const di = useNavigate();
  return (
    <Trang ten="Hóa đơn mua vào" phu="Nhập một lần, phần mềm tự ghi kho, quỹ và công nợ">
      <Vung ten="Nhập nhanh bằng tay">
        <Flex justify="space-between" align="center" gap={16} wrap>
          <Typography.Text>Dùng khi mua lẻ không có hóa đơn. Gõ mã hàng, số lượng, giá rồi Enter.</Typography.Text>
          <Flex gap={8}><Button onClick={() => void di('/mua-hang/tao')}>Tạo phiếu mua có hóa đơn</Button><Button type="primary" onClick={() => void di('/mua-hang/nhap-nhanh')}>Mở bảng nhập</Button></Flex>
        </Flex>
      </Vung>
      <Card title="Hóa đơn đã nhập">
        <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm số hóa đơn, nhà cung cấp, mã phiếu" aria-label="Tìm hóa đơn" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 360, marginBottom: 16 }} />
        <Bang<HoaDonLuu> loading={!data} dataSource={(data ?? []).filter((h) => khopTim(`${h.so} ${h.ncc} ${h.soHoaDon ?? ''} ${h.kyHieu ?? ''}`, tim))} locale={{ emptyText: tim ? 'Không tìm thấy' : 'Chưa có hóa đơn nào' }}
          columns={[
            { title: 'Số hóa đơn', render: (_, h) => (h.soHoaDon ? [h.kyHieu, h.soHoaDon].filter(Boolean).join(', số ') : <Typography.Text type="secondary">Không có hóa đơn</Typography.Text>) },
            { title: 'Ngày', render: (_, h) => dinhDangNgay(h.ngayHoaDon ?? h.ngayDat) },
            { title: 'Nhà cung cấp', dataIndex: 'ncc' },
            { title: 'Phiếu mua', render: (_, h) => <Link to={`/mua-hang/${h.id}`}>{h.so}</Link> },
            cotTien('Tổng tiền', (h) => h.tong),
            { title: 'Ảnh', render: (_, h) => (h.soTep ? `${h.soTep} ảnh` : 'Chưa có ảnh') },
            { title: 'Tình trạng', render: (_, h) => <TheGiao t={h.trangThai} /> },
          ]} />
      </Card>
    </Trang>
  );
}
