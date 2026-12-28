import { CAU_BAN, dinhDangNgayGioNgan, khopTim, lucTu, QtPhanCong, TRANG_THAI_VIEC, type TrangThaiViec } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, DatePicker, Flex, Input, Select, Tabs, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonNhanVien, type DanhMuc, tuBang, useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, BienSo, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { bayGio } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import type { ViecXem } from '../baoGia/chung.tsx';
import { useXeOXuong } from '../tiepNhan/chung.tsx';

/** Ai đang làm xe nào. Đổi thợ, đổi trạng thái ngay trong bảng. */
export function PhanCong() {
  const { data } = useQuery({ queryKey: ['phan-cong'], queryFn: () => lay<ViecXem[]>('/phan-cong') });
  const { data: dm } = useDanhMuc();
  const gui = useGui();
  const [q] = useSearchParams();
  const [muc, datMuc] = useState('tat-ca');
  const [tim, datTim] = useState(q.get('xe') ?? '');
  const [them, datThem] = useState(false);
  const [sua, datSua] = useState<number | null>(null);
  const tatCa = data ?? [];
  const loc = tatCa.filter((v) => (muc === 'tat-ca' || v.trangThai === muc) && khopTim(`${v.bienSo} ${v.viec} ${v.tho ?? ''} ${v.baoGia ?? ''}`, tim));
  const luu = (v: ViecXem, doi: Partial<Pick<ViecXem, 'thoId' | 'henXong' | 'trangThai'>>) => gui('/phan-cong/luu', { id: v.id, thoId: v.thoId, henXong: v.henXong, trangThai: v.trangThai, ...doi });
  return (
    <Trang duong={[<Link key="n" to="/nhan-vien">Nhân viên</Link>]} ten="Phân công việc" phu="Để biết ai đang làm xe nào. Không dùng để tính lương" nut={<Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => datThem(true)}>Thêm việc</Button>}>
      <Card styles={{ body: { paddingTop: 8 } }}>
        <Tabs activeKey={muc} onChange={datMuc} items={[{ key: 'tat-ca', label: `Tất cả (${tatCa.length})` }, ...Object.entries(TRANG_THAI_VIEC).map(([key, ten]) => ({ key, label: `${ten} (${tatCa.filter((v) => v.trangThai === key).length})` }))]} />
        <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm biển số, việc, tên thợ" aria-label="Tìm việc" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320, marginBottom: 16 }} />
        <Bang<ViecXem> loading={!data} dataSource={loc} locale={{ emptyText: tim ? 'Không tìm thấy' : 'Chưa có việc nào. Khách đồng ý báo giá thì việc tự hiện ở đây.' }}
          columns={[
            { title: 'Biển số', render: (_, v) => <BienSo so={v.bienSo} /> },
            { title: 'Việc', render: (_, v) => <Flex vertical><span>{v.viec}</span><Typography.Text type="secondary" style={{ fontSize: 13 }}>{v.baoGiaId ? <Link to={`/bao-gia/${v.baoGiaId}`}>{v.baoGia}</Link> : 'Việc thêm riêng'}{v.ghiChu ? `, ${v.ghiChu}` : ''}</Typography.Text></Flex> },
            { title: 'Thợ làm', width: 220, render: (_, v) => <Select aria-label={`Thợ làm ${v.viec}`} style={{ width: 200 }} value={v.thoId} placeholder="Chọn thợ" allowClear options={dm ? chonNhanVien(dm.nhanVien.filter((n) => n.hoatDong || n.id === v.thoId)) : []} onChange={(thoId) => void luu(v, { thoId: thoId ?? null })} /> },
            { title: 'Hẹn xong', render: (_, v) => { const tre = v.trangThai !== 'da_xong' && v.henXong !== null && lucTu(v.henXong) < bayGio(); return sua === v.id ? <DatePicker autoFocus showTime={{ format: 'HH:mm' }} format="DD/MM/YYYY, HH:mm" aria-label={`Hẹn xong ${v.viec}`} defaultValue={v.henXong ? dayjs(v.henXong) : null} onOpenChange={(m) => !m && datSua(null)} defaultOpen onChange={(d) => { datSua(null); void luu(v, { henXong: d ? d.format('YYYY-MM-DDTHH:mm') : null }); }} /> : <Button type="link" style={{ padding: 0, color: tre ? MAU.do : undefined }} onClick={() => datSua(v.id)}>{v.henXong ? `${dinhDangNgayGioNgan(v.henXong)}${tre ? ', đã trễ' : ''}` : 'Chọn giờ'}</Button>; } },
            { title: 'Trạng thái', width: 150, render: (_, v) => <Select<TrangThaiViec> aria-label={`Trạng thái ${v.viec}`} style={{ width: 130 }} value={v.trangThai} options={tuBang(TRANG_THAI_VIEC) as { value: TrangThaiViec; label: string }[]} onChange={(trangThai) => void luu(v, { trangThai })} /> },
          ]} />
      </Card>
      {them && dm && <FormThemViec dm={dm} dong={() => datThem(false)} />}
    </Trang>
  );
}

function FormThemViec({ dm, dong }: { dm: DanhMuc; dong: () => void }) {
  const { notification } = App.useApp();
  const { data: xe } = useXeOXuong();
  const f = useBieuMau({
    schema: QtPhanCong,
    dau: { id: null, xeId: null, viec: '', thoId: null, henXong: null, trangThai: 'cho_lam' },
    duong: '/phan-cong/luu',
    kiemThem: (gt) => ({ henXong: Boolean(gt.henXong && lucTu(gt.henXong) <= bayGio()) && CAU_BAN.gioNayQua }),
    xong: () => { notification.success({ title: 'Đã thêm việc' }); dong(); },
  });
  return (
    <HopForm f={f} ten="Thêm việc" nut="Lưu việc" dong={dong} rong={560}>
      <Luoi>
        <O f={f} o="xeId" nhan="Biển số" batBuoc kieu="chon" luaChon={(xe ?? []).map((x) => ({ value: x.xeId, label: `${x.bienSo}, ${x.dongXe}` }))} goiY="Xe đang ở xưởng" />
        <O f={f} o="thoId" nhan="Thợ làm" kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} chon={{ allowClear: true }} />
        <O f={f} o="viec" nhan="Việc" batBuoc rong={2} />
        <O f={f} o="henXong" nhan="Hẹn xong" kieu="ngayGio" />
      </Luoi>
      <Typography.Text type="secondary">Việc thêm ở đây không tính tiền khách. Muốn tính tiền thì báo phát sinh ở báo giá.</Typography.Text>
    </HopForm>
  );
}
