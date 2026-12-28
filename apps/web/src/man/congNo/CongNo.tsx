import { cachNgay, CAU, cong, dinhDangNgay, dinhDangNgayNgan, dinhDangTien, khopTim, QtNoDau } from '@garapro/core';
import { SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Flex, Input, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { lay } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonKhach, chonNcc, chonXe, type DanhMuc, useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, BienSo, cotTien, Dong, Luoi, MAU, The, Vung } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormKhach } from '../khachXe/form.tsx';
import { FormNcc } from '../nhaCungCap/NhaCungCap.tsx';
import { FormTraNcc } from '../muaHang/form.tsx';
import { HopHuy } from '../quy/form.tsx';

export type Khoan = {
  id: number; so: 'phai_thu' | 'phai_tra'; khachId: number | null; nccId: number | null; ten: string; loaiKhach: string | null; bienSo: string | null;
  gocLoai: string; gocId: number; gocSo: string; ngay: string; hanTra: string | null; dienGiai: string; con: number;
};

/** "Quá hạn 12 ngày", "Còn 5 ngày", hoặc ngày đến hạn. */
export function HanTra({ han, homNay }: { han: string | null; homNay: string }) {
  if (!han) return <Typography.Text type="secondary">Chưa có hạn</Typography.Text>;
  const con = cachNgay(homNay, han);
  return (
    <Flex vertical>
      <span>{dinhDangNgay(han)}</span>
      {con < 0 ? <span style={{ color: MAU.do, fontSize: 13 }}>Quá hạn {-con} ngày</span> : con <= 7 ? <span style={{ color: MAU.cam, fontSize: 13 }}>{con === 0 ? 'Đến hạn hôm nay' : `Còn ${con} ngày`}</span> : null}
    </Flex>
  );
}

export function CongNo() {
  const { homNay } = usePhien();
  const { data: dm } = useDanhMuc();
  const { data } = useQuery({ queryKey: ['cong-no'], queryFn: () => lay<Khoan[]>('/cong-no') });
  const [tim, datTim] = useState('');
  const [nhap, datNhap] = useState(false);
  const [huy, datHuy] = useState<Khoan | null>(null);
  const [traCho, datTraCho] = useState<Khoan | null>(null);
  const di = useNavigate();
  const cua = (so: Khoan['so']) => (data ?? []).filter((k) => k.so === so);
  const [thu, tra] = [cua('phai_thu'), cua('phai_tra')];
  const loc = (ds: Khoan[]) => ds.filter((k) => khopTim(`${k.ten} ${k.bienSo ?? ''} ${k.gocSo} ${k.dienGiai}`, tim)).toReversed();
  const bang = (ds: Khoan[], cotAi: string) => (
    <Bang<Khoan>
      loading={!data}
      dataSource={loc(ds)}
      locale={{ emptyText: tim ? 'Không tìm thấy' : 'Không có khoản nợ nào' }}
      columns={[
        { title: 'Ngày', render: (_, k) => dinhDangNgayNgan(k.ngay) },
        { title: cotAi === 'Đối tượng' ? 'Mã đơn' : 'Mã phiếu', render: (_, k) => (k.gocLoai === 'phieu_mua' ? <Link to={`/mua-hang/${k.gocId}`}>{k.gocSo}</Link> : k.gocLoai === 'don_ban' ? <Link to={`/ban-hang/${k.gocId}`}>{k.gocSo}</Link> : k.gocSo) },
        { title: cotAi, render: (_, k) => <Flex vertical gap={2}><Flex gap={8} align="center">{k.bienSo && <BienSo so={k.bienSo} />}<Link to={k.nccId ? `/nha-cung-cap/${k.nccId}` : `/cong-no/khach/${k.khachId}`}>{k.ten}</Link></Flex><Typography.Text type="secondary" style={{ fontSize: 13 }}>{k.dienGiai}</Typography.Text></Flex> },
        { title: 'Hạn trả', render: (_, k) => <HanTra han={k.hanTra} homNay={homNay} /> },
        { ...cotTien<Khoan>('Số tiền', (k) => k.con), render: (_, k) => <b style={{ whiteSpace: 'nowrap' }}>{dinhDangTien(k.con)}</b> },
        { title: '', align: 'right', render: (_, k) => <Flex gap={8} justify="flex-end">{k.gocLoai === 'no_dau' && <Button size="small" onClick={() => datHuy(k)}>Hủy</Button>}{k.so === 'phai_tra' ? <Button size="small" onClick={() => datTraCho(k)}>Trả</Button> : <Button size="small" onClick={() => void di(k.gocLoai === 'don_ban' && !k.hanTra ? `/ban-hang/${k.gocId}?thu=1` : `/cong-no/khach/${k.khachId}?mo=thu`)}>Thu tiền</Button>}</Flex> },
      ]}
    />
  );
  return (
    <Trang ten="Công nợ" nut={<Button onClick={() => datNhap(true)}>Nhập nợ ban đầu</Button>}>
      <Luoi cot={2}>
        <The ten="Phải thu" so={dinhDangTien(cong(thu, (k) => k.con))} mau={MAU.cam} phu={`${thu.length} khoản khách và bảo hiểm nợ`} />
        <The ten="Phải trả" so={dinhDangTien(cong(tra, (k) => k.con))} mau={MAU.do} phu={`${tra.length} khoản nợ nhà cung cấp`} />
      </Luoi>
      <Card size="small"><Input allowClear prefix={<SearchOutlined />} placeholder="Tìm tên, biển số, mã phiếu" aria-label="Tìm khoản nợ" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320 }} /></Card>
      <Vung ten="Khách và bảo hiểm nợ gara">{bang(thu, 'Đối tượng')}</Vung>
      <Vung ten="Gara nợ nhà cung cấp">{bang(tra, 'Nhà cung cấp')}</Vung>
      {dm && nhap && <FormNoDau dm={dm} dong={() => datNhap(false)} />}
      {dm && traCho?.nccId && <FormTraNcc dm={dm} ncc={{ id: traCho.nccId, ten: traCho.ten }} no={tra.filter((k) => k.nccId === traCho.nccId).toSorted((a, b) => (a.hanTra ?? '9').localeCompare(b.hanTra ?? '9') || a.id - b.id).map((k) => ({ khoanId: k.id, gocSo: k.gocSo, hanTra: k.hanTra, con: k.con }))} dong={() => datTraCho(null)} />}
      {huy && (
        <HopHuy duong="/cong-no/huy-no-dau" id={huy.id} ten={`Hủy khoản nợ cũ của ${huy.ten}?`} nut="Hủy khoản nợ" dong={() => datHuy(null)}>
          {huy.so === 'phai_thu' ? 'Khách nợ gara' : 'Gara nợ nhà cung cấp'} giảm {dinhDangTien(huy.con)}. Quỹ và doanh thu không đổi.
        </HopHuy>
      )}
    </Trang>
  );
}

function FormNoDau({ dm, dong }: { dm: DanhMuc; dong: () => void }) {
  const { homNay } = usePhien();
  const { notification } = App.useApp();
  const [them, datThem] = useState(false);
  const f = useBieuMau({
    schema: QtNoDau,
    dau: { ben: null as never, khachId: null, nccId: null, soTien: null as never, ngay: null as never, hanTra: null as never, xeId: null, ghiChu: '' },
    duong: '/cong-no/no-dau',
    kiemThem: (gt) => ({ ngay: gt.ngay > homNay && CAU.chuaToi }),
    xong: (_, dl) => {
      notification.success({ title: 'Đã lưu nợ ban đầu', description: `${dl.ben === 'khach' ? 'Khách nợ gara' : 'Gara nợ nhà cung cấp'} tăng ${dinhDangTien(dl.soTien)}. Doanh thu không đổi.` });
      dong();
    },
  });
  const laNcc = f.gt.ben === 'ncc';
  const xe = dm.xe.filter((x) => x.khachId === f.gt.khachId);
  const nutThem = (ten: string) => <Button type="link" size="small" style={{ padding: 0 }} onClick={() => datThem(true)}>{ten}</Button>;
  return (
    <HopForm f={f} ten="Nhập nợ cũ khi bắt đầu dùng" nut="Lưu nợ ban đầu" dong={dong}>
      <Luoi>
        <O f={f} o="ben" nhan="Ai nợ ai" batBuoc kieu="chon" luaChon={[{ value: 'khach', label: 'Khách nợ gara' }, { value: 'ncc', label: 'Gara nợ nhà cung cấp' }]} khiDoi={() => f.dat({ khachId: null, nccId: null, xeId: null })} />
        {laNcc
          ? <O f={f} o="nccId" nhan="Nhà cung cấp" batBuoc kieu="chon" luaChon={chonNcc(dm.ncc)} phai={nutThem('Thêm mới')} />
          : <O f={f} o="khachId" nhan="Khách hàng" batBuoc kieu="chon" luaChon={chonKhach(dm.khach)} phai={nutThem('Thêm khách mới')} khiDoi={(v) => { const x = dm.xe.filter((c) => c.khachId === v); f.dat({ xeId: x.length === 1 ? x[0]?.id : null }); }} />}
        <O f={f} o="soTien" nhan="Số tiền còn nợ" batBuoc kieu="tien" />
        <O f={f} o="ngay" nhan="Nợ từ ngày" batBuoc kieu="ngay" />
        <O f={f} o="hanTra" nhan="Hạn trả" batBuoc kieu="ngay" />
        {!laNcc && <O f={f} o="xeId" nhan="Biển số" kieu="chon" luaChon={chonXe(xe.length ? xe : dm.xe)} chon={{ allowClear: true }} />}
        <O f={f} o="ghiChu" nhan="Ghi chú" kieu="dai" rong={2} />
      </Luoi>
      {f.gt.ben && f.gt.soTien > 0 && (
        <div>
          <Dong a={laNcc ? 'Tổng gara nợ tăng' : 'Tổng khách nợ tăng'} tien={f.gt.soTien} />
          <Dong a={laNcc ? 'Chi phí' : 'Doanh thu'} b="Không đổi, vì là nợ cũ" />
        </div>
      )}
      {them && (laNcc ? <FormNcc dong={() => datThem(false)} xong={(kq) => f.datO('nccId', kq.id)} /> : <FormKhach dm={dm} dong={() => datThem(false)} xong={(kq) => f.datO('khachId', kq.id)} />)}
    </HopForm>
  );
}
