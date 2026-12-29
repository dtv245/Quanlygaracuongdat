import { dinhDangDienThoai, dinhDangNgay, dinhDangSoLuong, khopTim, thangCua, vietThang } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Input, Tabs, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Bang, cotTien } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { type NhanVienDu, TenVaViec, useNhanVien } from './chung.tsx';
import { FormNhanVien } from './form.tsx';

export function NhanVien() {
  const { homNay } = usePhien();
  const { data } = useNhanVien();
  const di = useNavigate();
  const [sua, datSua] = useState<NhanVienDu | 'moi' | null>(null);
  const [tim, datTim] = useState('');
  const [muc, datMuc] = useState('dang_lam');
  const tatCa = data ?? [];
  const daNghi = tatCa.filter((n) => !n.hoatDong);
  const dangLam = muc === 'dang_lam' || !daNghi.length;
  const loc = (dangLam ? tatCa.filter((n) => n.hoatDong) : daNghi).filter((n) => khopTim(`${n.ten} ${n.viTri ?? ''} ${n.dienThoai ?? ''} ${dinhDangDienThoai(n.dienThoai)}`, tim));
  const thang = vietThang(thangCua(homNay));
  return (
    <Trang ten="Danh sách nhân viên" nut={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Thêm nhân viên</Button>}>
      <Card>
        {daNghi.length > 0 && <Tabs activeKey={dangLam ? 'dang_lam' : 'da_nghi'} onChange={datMuc} items={[{ key: 'dang_lam', label: `Đang làm (${tatCa.length - daNghi.length})` }, { key: 'da_nghi', label: `Đã nghỉ việc (${daNghi.length})` }]} style={{ marginTop: -12 }} />}
        <Input allowClear prefix={<SearchOutlined aria-hidden />} placeholder="Tìm tên hoặc số điện thoại" aria-label="Tìm nhân viên" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320, marginBottom: 16 }} />
        <Bang<NhanVienDu> loading={!data} dataSource={loc} locale={{ emptyText: tim ? 'Không tìm thấy' : 'Chưa có nhân viên nào' }}
          columns={[
            { title: 'Nhân viên', render: (_, n) => <TenVaViec ten={n.ten} viTri={n.viTri} /> },
            { title: 'Điện thoại', render: (_, n) => dinhDangDienThoai(n.dienThoai) },
            cotTien('Lương tháng', (n) => n.luongThang),
            { title: `Ngày công ${thang}`, align: 'right', render: (_, n) => dinhDangSoLuong(n.soCong) },
            cotTien('Đã ứng', (n) => n.daUng),
            { title: 'Còn nhận', align: 'right', render: (_, n) => (n.daTra ? <Typography.Text type="secondary">Đã trả lương {thang}</Typography.Text> : <b>{cotTien<NhanVienDu>('', (x) => x.conNhan).render(null, n)}</b>) },
            {
              title: '', align: 'right',
              render: (_, n) => (
                <Flex gap={8} justify="flex-end" align="center">
                  {!n.hoatDong && n.ngayNghi && <Typography.Text type="secondary">Nghỉ từ {dinhDangNgay(n.ngayNghi)}</Typography.Text>}
                  <Button size="small" onClick={() => datSua(n)}>Sửa</Button>
                  {n.hoatDong && <Button size="small" onClick={() => void di(`/ung-luong?nhanVien=${n.id}`)}>Ứng lương</Button>}
                </Flex>
              ),
            },
          ]} />
      </Card>
      {sua && <FormNhanVien cu={sua === 'moi' ? undefined : sua} dong={() => datSua(null)} />}
    </Trang>
  );
}
