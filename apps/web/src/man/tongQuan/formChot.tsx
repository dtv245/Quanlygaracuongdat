import {
  CAU, CAU_CHOT, dinhDangNgay, dinhDangNgayNgan, dinhDangTien, QtChotLai, QtChotSo, QtDatMatKhauChot, QtMoKhoa, QtPhieuChi, QtQuenMatKhauChot,
} from '@garapro/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Flex, Modal, Typography } from 'antd';
import { useState } from 'react';
import { guiTho, lay, LoiApi } from '../../chung/api.ts';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonNhanVien, chonQuySoDu, useDanhMuc } from '../../chung/danhMuc.ts';
import { Dong, KhoiKq, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { chonNhomTay } from '../thuChi/chung.tsx';

const { Text } = Typography;
export type MatKhauChot = { daDat: boolean; luc: number | null; keToan: { id: number; ten: string; gmail: string | null; gmailChe: string | null } | null };
export const useMatKhauChot = () => useQuery({ queryKey: ['chot-so', 'mat-khau'], queryFn: () => lay<MatKhauChot>('/chot-so/mat-khau') });

/** Kế toán đặt một lần khi bắt đầu dùng. */
export function HopDatMatKhau({ dong, xong }: { dong: () => void; xong?: () => void }) {
  const { data } = useMatKhauChot();
  return data ? <FormDat d={data} dong={dong} xong={xong} /> : null;
}
function FormDat({ d, dong, xong }: { d: MatKhauChot; dong: () => void; xong?: (() => void) | undefined }) {
  const { notification } = App.useApp();
  const f = useBieuMau({
    schema: QtDatMatKhauChot,
    dau: { nguoiId: d.keToan?.id ?? (null as never), matKhau: '', nhapLai: '', gmail: d.keToan?.gmail ?? '' },
    duong: '/chot-so/dat-mat-khau',
    xong: () => { notification.success({ title: 'Đã đặt mật khẩu chốt sổ' }); (xong ?? dong)(); },
  });
  return (
    <HopForm f={f} ten="Đặt mật khẩu chốt sổ" nut="Lưu mật khẩu" dong={dong}>
      <Text type="secondary">Mật khẩu này riêng cho việc chốt sổ và mở khóa sổ, khác mật khẩu đăng nhập. Chủ gara không có mật khẩu này.</Text>
      <Luoi>
        <O f={f} o="nguoiId" nhan="Kế toán" batBuoc rong={2} kieu="chon" luaChon={d.keToan ? [{ value: d.keToan.id, label: d.keToan.ten }] : []} />
        <O f={f} o="matKhau" nhan="Mật khẩu mới" batBuoc kieu="matKhau" />
        <O f={f} o="nhapLai" nhan="Nhập lại mật khẩu" batBuoc kieu="matKhau" />
        <O f={f} o="gmail" nhan="Gmail nhận mã khi quên mật khẩu" batBuoc rong={2} tot={f.gt.gmail !== '' && f.gt.gmail === d.keToan?.gmail && 'Gmail đã đăng ký'} />
      </Luoi>
      <KhoiKq><Dong a="Dùng để" b="Chốt sổ và mở khóa sổ" /></KhoiKq>
    </HopForm>
  );
}

/** Lấy lại mật khẩu chốt sổ bằng mã gửi về Gmail của kế toán. */
export function HopQuenMatKhau({ dong }: { dong: () => void }) {
  const { data } = useMatKhauChot();
  const { notification } = App.useApp();
  const kho = useQueryClient();
  const [gio, datGio] = useState('');
  const [loiGui, datLoiGui] = useState('');
  const [dang, datDang] = useState(false);
  const f = useBieuMau({
    schema: QtQuenMatKhauChot,
    dau: { ma: '', matKhau: '', nhapLai: '' },
    khiGui: async (dl) => { const kq = await guiTho('/chot-so/quen/dat-lai', dl); await kho.invalidateQueries(); return kq; },
    xong: () => { notification.success({ title: 'Đã đổi mật khẩu chốt sổ', description: 'Sổ các ngày đã chốt giữ nguyên, vẫn khóa.' }); dong(); },
  });
  const gui = async () => {
    datDang(true);
    datLoiGui('');
    try {
      datGio((await guiTho<{ gio: string }>('/chot-so/quen/gui-ma', {})).gio);
    } catch (e) {
      if (!(e instanceof LoiApi)) throw e;
      datLoiGui(Object.values(e.nd.loi ?? {})[0] ?? e.message);
    } finally {
      datDang(false);
    }
  };
  return (
    <Modal open width={560} title="Quên mật khẩu chốt sổ" onCancel={dong} mask={{ closable: false }} zIndex={1200}
      footer={<Flex gap={8} justify="flex-end" wrap><Button onClick={dong}>Hủy</Button><Button loading={dang} onClick={() => void gui()}>{gio ? 'Gửi lại mã' : 'Gửi mã'}</Button><Button type="primary" disabled={!gio} loading={f.dangGui} onClick={() => void f.gui()}>Đổi mật khẩu</Button></Flex>}>
      <Flex vertical gap={16} style={{ paddingTop: 8 }}>
        <KhungLoi f={f} />
        <div>
          <div>Gửi mã về Gmail</div>
          <b>{data?.keToan?.gmailChe ?? 'Chưa có Gmail'}</b>
          <div>{loiGui || (data && !data.keToan?.gmail) ? <Text type="danger">{loiGui || CAU_CHOT.chuaCoGmail}</Text> : <Text type="secondary">{gio ? `Đã gửi mã lúc ${gio}. Mã dùng một lần, hết hạn sau 10 phút.` : 'Bấm Gửi mã. Máy cần có mạng.'}</Text>}</div>
        </div>
        <Luoi>
          <O f={f} o="ma" nhan="Mã trong thư" batBuoc rong={2} khoa={!gio} tuDien="one-time-code" />
          <O f={f} o="matKhau" nhan="Mật khẩu mới" batBuoc kieu="matKhau" khoa={!gio} />
          <O f={f} o="nhapLai" nhan="Nhập lại mật khẩu" batBuoc kieu="matKhau" khoa={!gio} />
        </Luoi>
        <KhoiKq><Dong a="Sổ các ngày đã chốt" b="Giữ nguyên, vẫn khóa" /><Dong a="Nhật ký" b="Ghi người đổi, giờ đổi" /></KhoiKq>
      </Flex>
    </Modal>
  );
}

const Quen = ({ mo }: { mo: () => void }) => <Button type="link" style={{ padding: 0, height: 20 }} onClick={mo}>Quên mật khẩu</Button>;

type ChotProps = { ngay: string; daChot: boolean; tienSo: number; tienDem: number | null; doanhThu: number; tongQuy: number; nguoiDem: number | null; doiNgay: (ngay: string) => void; dong: () => void; xong: () => void; ghiThieu: () => void };
export function HopChot({ ngay, daChot, tienSo, tienDem, doanhThu, tongQuy, nguoiDem, doiNgay, dong, xong, ghiThieu }: ChotProps) {
  const { homNay } = usePhien();
  const { data: dm } = useDanhMuc();
  const { notification } = App.useApp();
  const [quen, datQuen] = useState(false);
  const f = useBieuMau<typeof QtChotSo, { lech: number; phieu: string | null }>({
    schema: QtChotSo,
    dau: { ngay, tienDem: tienDem as number, nguoiDemId: nguoiDem, lyDoLech: '', matKhau: '' },
    duong: '/chot-so/chot',
    kiemThem: (gt) => {
      const lech = typeof gt.tienDem === 'number' ? gt.tienDem - tienSo : 0;
      return { ngay: gt.ngay > homNay ? CAU.chuaToi : gt.ngay === ngay && daChot && CAU_CHOT.daChot(ngay), lyDoLech: lech !== 0 && (gt.lyDoLech ?? '').trim().length < 5 && CAU_CHOT.lech(lech), nguoiDemId: lech !== 0 && !gt.nguoiDemId && CAU_CHOT.nguoiDem };
    },
    xong: (kq, dl) => {
      notification.success({ title: `Đã chốt sổ ngày ${dinhDangNgayNgan(dl.ngay)}`, description: kq.phieu ? `Phần lệch ${dinhDangTien(Math.abs(kq.lech))} đã ghi ở phiếu ${kq.phieu}.` : undefined });
      xong();
    },
  });
  const dem = f.gt.tienDem;
  const lech = typeof dem === 'number' ? dem - tienSo : null;
  const n = dinhDangNgayNgan(ngay);
  return (
    <>
      <HopForm f={f} ten={`Chốt sổ ngày ${dinhDangNgay(ngay)}`} nut="Chốt và khóa sổ" lam="chốt" dong={dong} rong={600}
        nutThem={lech ? <Flex gap={8} style={{ marginRight: 'auto' }}><Button onClick={dong}>Đếm lại</Button>{lech < 0 && <Button onClick={ghiThieu}>Ghi phiếu còn thiếu</Button>}</Flex> : undefined}>
        <KhoiKq sai={Boolean(lech)}>
          <Dong a="Doanh thu" tien={doanhThu} />
          <Dong a="Tổng quỹ cuối ngày" tien={tongQuy} />
          {lech !== null && lech !== 0 && <><Dong a="Phải có trong két" tien={tienSo} /><Dong a="Đếm được" tien={dem as number} /><Dong dam a={lech < 0 ? 'Thiếu' : 'Thừa'} tien={Math.abs(lech)} mau="#cf1322" /></>}
        </KhoiKq>
        <Luoi>
          <O f={f} o="ngay" nhan="Ngày chốt" batBuoc kieu="ngay" khiDoi={(v) => typeof v === 'string' && !v.startsWith('!') && v <= homNay && doiNgay(v)} />
          <O f={f} o="tienDem" nhan="Tiền đếm trong két" batBuoc kieu="tien" tot={lech === 0 && 'Khớp với sổ'} />
          {Boolean(lech) && (
            <>
              <O f={f} o="nguoiDemId" nhan="Người đếm" batBuoc kieu="chon" luaChon={chonNhanVien(dm?.nhanVien ?? [])} />
              <O f={f} o="xuLy" nhan="Xử lý phần lệch" con={({ id }) => <div id={id} style={{ lineHeight: '32px' }}>{(lech ?? 0) < 0 ? 'Ghi vào chi phí khác' : 'Ghi vào thu nhập khác'}</div>} />
              <O f={f} o="lyDoLech" nhan="Lý do lệch" batBuoc rong={2} />
            </>
          )}
          <O f={f} o="matKhau" nhan="Mật khẩu chốt sổ" batBuoc rong={2} kieu="matKhau" tuDien="off" phai={<Quen mo={() => datQuen(true)} />} />
        </Luoi>
        <Text>Sau khi chốt, sổ ngày {n} được mã hóa. Mọi người chỉ xem được, chỉ kế toán mở khóa để sửa.</Text>
      </HopForm>
      {quen && <HopQuenMatKhau dong={() => datQuen(false)} />}
    </>
  );
}

export function HopMoKhoa({ ngay, dong, xong }: { ngay: string; dong: () => void; xong: (ngay: string) => void }) {
  const { notification } = App.useApp();
  const [quen, datQuen] = useState(false);
  const f = useBieuMau({
    schema: QtMoKhoa,
    dau: { ngay, matKhau: '', lyDo: '' },
    duong: '/chot-so/mo-khoa',
    xong: (_, dl) => { notification.success({ title: `Đã mở khóa sổ ngày ${dinhDangNgayNgan(dl.ngay)}`, description: 'Sửa xong bấm Chốt lại sổ.' }); xong(dl.ngay); },
  });
  return (
    <>
      <HopForm f={f} ten={`Mở khóa sổ ngày ${dinhDangNgay(ngay)}`} nut="Mở khóa" lam="mở khóa" dong={dong} rong={560}>
        <O f={f} o="ngay" nhan="Ngày cần mở" batBuoc kieu="ngay" />
        <O f={f} o="matKhau" nhan="Mật khẩu chốt sổ" batBuoc kieu="matKhau" tuDien="off" phai={<Quen mo={() => datQuen(true)} />} />
        <O f={f} o="lyDo" nhan="Lý do sửa" batBuoc kieu="dai" />
        <KhoiKq><Dong a="Sửa xong" b="Chốt lại sổ ngày này" /><Dong a="Nhật ký" b="Ghi người mở, giờ mở, lý do" /></KhoiKq>
        <Text type="secondary">Lý do và mọi chỗ đã sửa được lưu vào nhật ký, chủ gara xem được.</Text>
      </HopForm>
      {quen && <HopQuenMatKhau dong={() => datQuen(false)} />}
    </>
  );
}

export function HopChotLai({ ngay, ket, tienDem, dong }: { ngay: string; ket: number; tienDem: number | null; dong: () => void }) {
  const { notification } = App.useApp();
  const [quen, datQuen] = useState(false);
  const f = useBieuMau({ schema: QtChotLai, dau: { ngay, matKhau: '' }, duong: '/chot-so/chot-lai', xong: () => { notification.success({ title: `Đã chốt lại sổ ngày ${dinhDangNgayNgan(ngay)}` }); dong(); } });
  return (
    <>
      <HopForm f={f} ten={`Chốt lại sổ ngày ${dinhDangNgay(ngay)}`} nut="Chốt lại sổ" lam="chốt" dong={dong} rong={520}>
        <KhoiKq><Dong dam a="Tiền mặt cuối ngày theo sổ" tien={ket} />{tienDem !== null && <Dong a="Đã đếm hôm chốt" tien={tienDem} />}</KhoiKq>
        <O f={f} o="matKhau" nhan="Mật khẩu chốt sổ" batBuoc kieu="matKhau" tuDien="off" phai={<Quen mo={() => datQuen(true)} />} />
        <Text type="secondary">Tiền đầu ngày của các ngày sau tự tính lại. Các ngày sau vẫn giữ trạng thái đã chốt.</Text>
      </HopForm>
      {quen && <HopQuenMatKhau dong={() => datQuen(false)} />}
    </>
  );
}

export type KhoanQuen = { noiDung: string; soTien: number; soNgay: number; tongNgay: number; nhomId: number; nhom: string; quyId: number };
/** Ghi ngay khoản chi bị quên mà không rời màn chốt sổ, để không phải đếm két lại. */
export function HopGhiThieu({ ngay, soTien, goiY, dong }: { ngay: string; soTien: number; goiY: KhoanQuen | null; dong: () => void }) {
  const { data: dm } = useDanhMuc();
  return dm ? <FormGhiThieu dm={dm} ngay={ngay} soTien={soTien} goiY={goiY} dong={dong} /> : null;
}
function FormGhiThieu({ dm, ngay, soTien, goiY, dong }: { dm: NonNullable<ReturnType<typeof useDanhMuc>['data']>; ngay: string; soTien: number; goiY: KhoanQuen | null; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtPhieuChi, { so: string }>({
    schema: QtPhieuChi,
    dau: { loai: 'chi_phi', soTien, quyId: goiY?.quyId ?? dm.quy.find((q) => q.loai === 'tien_mat' && q.hoatDong)?.id ?? (null as never), ngay, nhomId: goiY?.nhomId ?? null, nguoiNhan: '', xeId: null, lyDo: goiY ? `${goiY.noiDung} ngày ${dinhDangNgayNgan(ngay)}` : '', maGiaoDich: '', dong: null, dinhKy: null, tepIds: [] },
    duong: '/thu-chi/chi',
    hoiMayChu: true,
    xong: (kq, dl) => { notification.success({ title: `Đã lưu phiếu chi ${kq.so}, ${dinhDangTien(dl.soTien)}` }); dong(); },
  });
  return (
    <HopForm f={f} ten="Ghi phiếu còn thiếu" nut={`Ghi phiếu chi ${dinhDangTien(Math.max(0, f.gt.soTien ?? 0))}`} dong={dong} rong={560}>
      <Luoi>
        <O f={f} o="soTien" nhan="Số tiền" batBuoc kieu="tien" />
        <O f={f} o="quyId" nhan="Trả từ quỹ" batBuoc kieu="chon" luaChon={chonQuySoDu(dm.quy)} />
        <O f={f} o="nhomId" nhan="Nhóm chi" batBuoc kieu="chon" luaChon={chonNhomTay(dm, 'chi')} />
        <O f={f} o="nguoiNhan" nhan="Người nhận" />
        <O f={f} o="lyDo" nhan="Lý do chi" batBuoc rong={2} />
      </Luoi>
    </HopForm>
  );
}
