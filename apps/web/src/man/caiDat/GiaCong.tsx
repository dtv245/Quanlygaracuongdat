import { boDau, CAU, cong, dinhDangSo, dinhDangTien, khopTim, NHOM_CONG, QtCongTho, QtGoiMau, thanhTien } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { App, Button, Flex, Input, Select, Tag } from 'antd';
import { useState } from 'react';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { OChonHang } from '../../chung/chonHang.tsx';
import { type CongTho, type DanhMuc, type DongGoi, type GoiMau, tuBang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, cotTien, Dong, Luoi, Vung } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { useXoa } from '../../chung/xoa.tsx';
import { OLoaiXe } from '../khachXe/form.tsx';

export function FormCongTho({ dm, cu, dong, xong, ten = '' }: { dm: DanhMuc; cu?: CongTho; ten?: string; dong: () => void; xong?: (kq: { id: number }) => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtCongTho, { id: number }>({
    schema: QtCongTho,
    dau: { id: cu?.id ?? null, ten: cu?.ten ?? ten, nhom: cu?.nhom ?? (null as never), donGia: cu?.donGia ?? (null as never), baoHanhThang: cu?.baoHanhThang ?? null, hoatDong: cu?.hoatDong ?? true },
    duong: '/cong-tho/luu',
    kiemThem: (gt) => {
      const c = dm.congTho.find((x) => x.id !== cu?.id && boDau(x.ten) === boDau(gt.ten.trim()));
      return { ten: c && CAU.trungViec(c.donGia) };
    },
    xong: (kq, dl) => {
      notification.success({ title: `Đã lưu ${dl.ten}` });
      xong?.(kq);
      dong();
    },
  });
  return (
    <HopForm f={f} ten="Danh mục công thợ" nut="Lưu công việc" dong={dong} rong={560}>
      <Luoi>
        <O f={f} o="ten" nhan="Tên việc" batBuoc rong={2} />
        <O f={f} o="nhom" nhan="Nhóm" batBuoc kieu="chon" luaChon={tuBang(NHOM_CONG)} />
        <O f={f} o="donGia" nhan="Đơn giá" batBuoc kieu="tien" />
        <O f={f} o="baoHanhThang" nhan="Bảo hành" kieu="so" hauTo="tháng" />
      </Luoi>
    </HopForm>
  );
}

const nutDong = (d: { hoatDong: boolean; ten: string }, sua: () => void, xoa: () => void, dungLai: () => void) => (
  <Flex gap={8} justify="flex-end" align="center">
    {!d.hoatDong && <Tag>Ngừng dùng</Tag>}
    {!d.hoatDong && <Button size="small" onClick={dungLai}>Dùng lại</Button>}
    <Button size="small" onClick={sua}>Sửa</Button>
    <Button size="small" aria-label={`Xóa ${d.ten}`} onClick={xoa}>Xóa</Button>
  </Flex>
);

export function BangGiaCong() {
  const { data: dm } = useDanhMuc();
  const [tim, datTim] = useState('');
  const [sua, datSua] = useState<CongTho | 'moi' | null>(null);
  const [xoa, popup] = useXoa();
  const gui = useGui();
  const doiDung = (c: CongTho, hoatDong: boolean) => gui('/cong-tho/luu', { ...c, hoatDong });
  return (
    <Vung ten="Bảng giá công, dùng để điền nhanh khi báo giá" phai={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Thêm việc</Button>}>
      <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm việc" aria-label="Tìm việc" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320, marginBottom: 16 }} />
      <Bang<CongTho> loading={!dm} dataSource={dm?.congTho.filter((c) => khopTim(c.ten, tim))} locale={{ emptyText: 'Chưa có việc nào' }}
        columns={[
          { title: 'Tên việc', render: (_, c) => <b>{c.ten}</b> },
          { title: 'Nhóm', render: (_, c) => NHOM_CONG[c.nhom] },
          cotTien('Đơn giá', (c) => c.donGia),
          { title: 'Bảo hành', render: (_, c) => (c.baoHanhThang ? `${c.baoHanhThang} tháng` : 'Không') },
          { title: '', align: 'right', render: (_, c) => nutDong(c, () => datSua(c), () => xoa({ duong: '/cong-tho/xoa', id: c.id, ten: c.ten, nut: 'Xóa công việc', ngungDung: c.hoatDong ? () => doiDung(c, false) : undefined }), () => void doiDung(c, true)) },
        ]} />
      {dm && sua && <FormCongTho dm={dm} cu={sua === 'moi' ? undefined : sua} dong={() => datSua(null)} />}
      {popup}
    </Vung>
  );
}

type DongNhap = Omit<DongGoi, 'id'>;
const DONG_TRONG = { loai: 'dich_vu', congThoId: null, matHangId: null, ten: '', soLuong: 1000, donGia: null };
const tienDong = (d: DongNhap) => (d.soLuong > 0 && d.donGia ? thanhTien(d.soLuong, d.donGia) : 0);

function FormGoi({ dm, cu, dong }: { dm: DanhMuc; cu?: GoiMau; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtGoiMau,
    dau: {
      id: cu?.id ?? null, ten: cu?.ten ?? '', dongXe: cu?.dongXe ?? '', nhacKm: cu?.nhacKm ?? null, hoatDong: cu?.hoatDong ?? true,
      dong: (cu?.dong.map(({ loai, congThoId, matHangId, ten, soLuong, donGia }) => ({ loai, congThoId, matHangId, ten, soLuong, donGia })) ?? [DONG_TRONG]) as never,
    },
    duong: '/goi-mau/luu',
    kiemThem: (gt) => ({ ten: gt.ten.trim() !== '' && dm.goiMau.some((g) => g.id !== cu?.id && boDau(g.ten) === boDau(gt.ten.trim())) && CAU.trungGoi }),
    xong: (_, dl) => {
      notification.success({ title: `Đã lưu gói ${dl.ten}` });
      dong();
    },
  });
  const ds = f.gt.dong as DongNhap[];
  const dat = (i: number, doi: Partial<DongNhap>) => f.datO(`dong.${i}`, { ...ds[i], ...doi });
  return (
    <HopForm f={f} ten="Gói sửa chữa mẫu" nut="Lưu gói" dong={dong} rong={980}>
      <Luoi cot={3}>
        <O f={f} o="ten" nhan="Tên gói" batBuoc cho="Ví dụ: Bảo dưỡng 5.000 km, Vios" />
        <OLoaiXe f={f} dm={dm} nhan="Dùng cho xe" batBuoc={false} />
        <O f={f} o="nhacKm" nhan="Nhắc làm lại sau" kieu="tien" hauTo="km" />
      </Luoi>
      <BangNhap f={f} dongMoi={() => ({ ...DONG_TRONG })}
        cot={[
          { ten: 'Loại', rong: 120, o: (i) => <Select aria-label={`Dòng ${i + 1}, loại`} value={ds[i]?.loai} style={{ width: '100%' }} options={[{ value: 'dich_vu', label: 'Dịch vụ' }, { value: 'hang_hoa', label: 'Hàng hóa' }]} onChange={(loai) => f.datO(`dong.${i}`, { ...DONG_TRONG, loai })} /> },
          {
            ten: 'Việc hoặc hàng', rong: 280,
            o: (i) => ds[i]?.loai === 'hang_hoa'
              ? <OChonHang f={f} o={`dong.${i}.matHangId`} nhan={`Dòng ${i + 1}, mã hàng`} anNhan ds={dm.matHang} khiDoi={(m) => m && dat(i, { matHangId: m.id, ten: m.ten, donGia: m.giaBan })} />
              : <O f={f} o={`dong.${i}.congThoId`} nhan={`Dòng ${i + 1}, tên việc`} anNhan kieu="chon" cho="Chọn việc trong bảng giá công" luaChon={dm.congTho.filter((c) => c.hoatDong).map((c) => ({ value: c.id, label: c.ten }))} khiDoi={(v) => { const c = dm.congTho.find((x) => x.id === v); if (c) dat(i, { congThoId: c.id, ten: c.ten, donGia: c.donGia }); }} />,
          },
          { ten: 'SL', rong: 90, phai: true, o: (i) => <O f={f} o={`dong.${i}.soLuong`} nhan={`Dòng ${i + 1}, số lượng`} anNhan kieu="sl" /> },
          { ten: 'Đơn giá', rong: 150, phai: true, o: (i) => <O f={f} o={`dong.${i}.donGia`} nhan={`Dòng ${i + 1}, đơn giá`} anNhan kieu="tien" /> },
          { ten: 'Thành tiền', rong: 110, phai: true, o: (i) => (ds[i] ? dinhDangSo(tienDong(ds[i])) : '') },
        ]} />
      <div>
        <Dong a="Giá cả gói" tien={cong(ds, tienDong)} dam />
        <Dong a="Khi báo giá" b="Lấy giá mới nhất trong kho, vẫn sửa được" />
      </div>
    </HopForm>
  );
}

export function GoiMauDs() {
  const { data: dm } = useDanhMuc();
  const [sua, datSua] = useState<GoiMau | 'moi' | null>(null);
  const [xoa, popup] = useXoa();
  const gui = useGui();
  const doiDung = (g: GoiMau, hoatDong: boolean) => gui('/goi-mau/luu', { ...g, hoatDong });
  return (
    <Vung ten="Gói sửa chữa mẫu, bấm một lần khi báo giá là đủ các dòng" phai={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datSua('moi')}>Thêm gói</Button>}>
      <Bang<GoiMau> loading={!dm} dataSource={dm?.goiMau} locale={{ emptyText: 'Chưa có gói nào' }}
        columns={[
          { title: 'Tên gói', render: (_, g) => <b>{g.ten}</b> },
          { title: 'Dùng cho xe', render: (_, g) => g.dongXe ?? 'Mọi xe' },
          { title: 'Gồm', render: (_, g) => g.dong.map((d) => d.ten).join(', ') },
          { title: 'Nhắc làm lại sau', render: (_, g) => g.nhacKm && `${dinhDangSo(g.nhacKm)} km` },
          { title: 'Giá cả gói', align: 'right', render: (_, g) => <span style={{ whiteSpace: 'nowrap' }}>{dinhDangTien(cong(g.dong, tienDong))}</span> },
          { title: '', align: 'right', render: (_, g) => nutDong(g, () => datSua(g), () => xoa({ duong: '/goi-mau/xoa', id: g.id, ten: g.ten, nut: 'Xóa gói', ngungDung: g.hoatDong ? () => doiDung(g, false) : undefined }), () => void doiDung(g, true)) },
        ]} />
      {dm && sua && <FormGoi dm={dm} cu={sua === 'moi' ? undefined : sua} dong={() => datSua(null)} />}
      {popup}
    </Vung>
  );
}
