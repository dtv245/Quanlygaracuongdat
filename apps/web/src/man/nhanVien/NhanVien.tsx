import { dinhDangDienThoai, dinhDangNgay, NHAN_LUONG_QUA } from '@garapro/core';
import { PlusOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card } from 'antd';
import { useState } from 'react';
import { lay } from '../../chung/api.ts';
import { Bang, cotTien } from '../../chung/hienThi.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormNhanVien, type NhanVienDu } from './form.tsx';

/** Danh sách nhân viên. Chấm công, ứng lương và bảng lương làm ở giai đoạn 6. */
export function NhanVien() {
  const { data } = useQuery({ queryKey: ['nhan-vien'], queryFn: () => lay<NhanVienDu[]>('/nhan-vien') });
  const [sua, datSua] = useState<NhanVienDu | 'moi' | null>(null);
  return (
    <Trang ten="Danh sách nhân viên" nut={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Thêm nhân viên</Button>}>
      <Card>
        <Bang<NhanVienDu> loading={!data} dataSource={data ?? []} locale={{ emptyText: 'Chưa có nhân viên nào' }}
          columns={[
            { title: 'Họ và tên', render: (_, n) => <b>{n.ten}</b> },
            { title: 'Vị trí', dataIndex: 'viTri' },
            { title: 'Số điện thoại', render: (_, n) => dinhDangDienThoai(n.dienThoai) },
            { title: 'Ngày vào làm', render: (_, n) => n.ngayVao && dinhDangNgay(n.ngayVao) },
            cotTien('Lương tháng', (n) => n.luongThang),
            { title: 'Nhận lương qua', render: (_, n) => NHAN_LUONG_QUA[n.nhanQua] },
            { title: '', align: 'right', render: (_, n) => <Button size="small" onClick={() => datSua(n)}>Sửa</Button> },
          ]} />
      </Card>
      {sua && <FormNhanVien cu={sua === 'moi' ? undefined : sua} dong={() => datSua(null)} />}
    </Trang>
  );
}
