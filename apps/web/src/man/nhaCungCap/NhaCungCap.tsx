import { CAU, chiSo, dinhDangDienThoai, dinhDangNgay, khopTim, NGAN_HANG, NHOM_HANG, QtNcc } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Flex, Input, Tag, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { lay } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { type Ncc, tuDs, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, cotTien, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { useXoa } from '../../chung/xoa.tsx';
import { Trang } from '../../khung/Trang.tsx';

type NccDs = Ncc & { dangNo: number; soPhieuNo: number; hanGanNhat: string | null };

export function FormNcc({ cu, dau, dong, xong }: { cu?: Ncc; /** Tên, mã số thuế đọc từ hóa đơn. */ dau?: { ten: string; maSoThue: string }; dong: () => void; xong?: (kq: { id: number }) => void }) {
  const { data: dm } = useDanhMuc();
  const { notification } = App.useApp();
  const trung = (mst: unknown) => (typeof mst === 'string' && chiSo(mst) ? dm?.ncc.find((n) => n.id !== cu?.id && n.maSoThue === chiSo(mst)) : undefined);
  const f = useBieuMau<typeof QtNcc, { id: number }>({
    schema: QtNcc,
    dau: {
      id: cu?.id ?? null, ten: cu?.ten ?? dau?.ten ?? '', maSoThue: cu?.maSoThue ?? dau?.maSoThue ?? '', dienThoai: dinhDangDienThoai(cu?.dienThoai), email: cu?.email ?? '', nhomHang: cu?.nhomHang ?? [], soNgayNo: cu?.soNgayNo ?? 30, hanMucNo: cu?.hanMucNo ?? null,
      nganHang: cu?.nganHang ?? null, soTaiKhoan: cu?.soTaiKhoan ?? '', hoatDong: cu?.hoatDong ?? true,
    },
    duong: '/ncc/luu',
    kiemThem: (gt) => {
      const n = trung(gt.maSoThue);
      return { maSoThue: n && CAU.trungMst(n.ten) };
    },
    xong: (kq, dl) => {
      notification.success({ title: `Đã lưu nhà cung cấp ${dl.ten}` });
      xong?.(kq);
      dong();
    },
  });
  const mst = chiSo(f.gt.maSoThue ?? '');
  return (
    <HopForm f={f} ten={cu ? `Sửa ${cu.ten}` : 'Nhà cung cấp'} nut="Lưu nhà cung cấp" dong={dong}>
      <Luoi>
        <O f={f} o="ten" nhan="Tên nhà cung cấp" batBuoc rong={2} />
        <O f={f} o="maSoThue" nhan="Mã số thuế" tot={mst !== '' && !f.moiLoi.maSoThue && 'Chưa có ai dùng mã này'} />
        <O f={f} o="dienThoai" nhan="Điện thoại" batBuoc />
        <O f={f} o="email" nhan="Email nhận hóa đơn" />
        <O f={f} o="nhomHang" nhan="Nhóm hàng" batBuoc kieu="chonNhieu" luaChon={tuDs(NHOM_HANG)} />
        <O f={f} o="soNgayNo" nhan="Số ngày cho nợ" batBuoc kieu="so" hauTo="ngày" />
        <O f={f} o="hanMucNo" nhan="Hạn mức nợ" kieu="tien" />
        <O f={f} o="nganHang" nhan="Ngân hàng" kieu="chon" luaChon={tuDs(Object.keys(NGAN_HANG))} chon={{ allowClear: true }} />
        <O f={f} o="soTaiKhoan" nhan="Số tài khoản" batBuoc={Boolean(f.gt.nganHang)} />
      </Luoi>
    </HopForm>
  );
}

export const nganhHang = (n: Ncc) => n.nhomHang.join(', ');

export function NhaCungCap() {
  const { data } = useQuery({ queryKey: ['ncc'], queryFn: () => lay<NccDs[]>('/ncc') });
  const [tim, datTim] = useState('');
  const [sua, datSua] = useState<Ncc | 'moi' | null>(null);
  const [xoa, popup] = useXoa();
  const gui = useGui();
  const di = useNavigate();
  const doiDung = (n: Ncc, hoatDong: boolean) => gui('/ncc/luu', { ...n, hoatDong });
  return (
    <Trang ten="Nhà cung cấp" nut={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Thêm nhà cung cấp</Button>}>
      <Card>
        <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm tên, mã số thuế, số điện thoại" aria-label="Tìm nhà cung cấp" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320, marginBottom: 16 }} />
        <Bang<NccDs>
          loading={!data}
          dataSource={(data ?? []).filter((n) => khopTim([n.ten, n.maSoThue, n.dienThoai, ...n.nhomHang].join(' '), tim))}
          locale={{ emptyText: tim ? 'Không tìm thấy' : 'Chưa có nhà cung cấp nào' }}
          columns={[
            { title: 'Nhà cung cấp', render: (_, n) => <Flex vertical><Link to={`/nha-cung-cap/${n.id}`}><b>{n.ten}</b></Link><Typography.Text type="secondary" style={{ fontSize: 13 }}>{nganhHang(n)}</Typography.Text></Flex> },
            { title: 'Mã số thuế', dataIndex: 'maSoThue' },
            { title: 'Điện thoại', render: (_, n) => dinhDangDienThoai(n.dienThoai) },
            { title: 'Cho nợ', render: (_, n) => `${n.soNgayNo} ngày` },
            cotTien<NccDs>('Gara đang nợ', (n) => n.dangNo, (n) => (n.dangNo ? MAU.do : MAU.xam)),
            { title: 'Hạn gần nhất', render: (_, n) => n.hanGanNhat && dinhDangNgay(n.hanGanNhat) },
            {
              title: '', align: 'right',
              render: (_, n) => (
                <Flex gap={8} justify="flex-end" align="center">
                  {!n.hoatDong && <Tag>Ngừng dùng</Tag>}
                  {!n.hoatDong && <Button size="small" onClick={() => void doiDung(n, true)}>Dùng lại</Button>}
                  <Button size="small" onClick={() => datSua(n)}>Sửa</Button>
                  <Button size="small" onClick={() => xoa({ duong: '/ncc/xoa', id: n.id, ten: n.ten, nut: 'Xóa nhà cung cấp', ngungDung: n.hoatDong ? () => doiDung(n, false) : undefined, nutKhac: n.dangNo ? { ten: 'Xem công nợ', lam: () => void di('/cong-no') } : undefined })}>Xóa</Button>
                </Flex>
              ),
            },
          ]}
        />
      </Card>
      {sua && <FormNcc cu={sua === 'moi' ? undefined : sua} dong={() => datSua(null)} />}
      {popup}
    </Trang>
  );
}
