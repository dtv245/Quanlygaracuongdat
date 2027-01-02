import { CAU_BAN, dinhDangLuc, dinhDangNgay, dinhDangTien, lucTu, ngayGioCua, QtTiepNhan, thuongDau } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, Button } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import { type BanNhap, useBanNhap } from '../../chung/banNhap.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { type DanhMuc, useDanhMuc } from '../../chung/danhMuc.ts';
import { Luoi, Vung } from '../../chung/hienThi.tsx';
import { loiPin, OMatKhauDoiNgay } from '../../chung/matKhau6So.tsx';
import { bayGio, usePhien } from '../../chung/phien.tsx';
import { DA_LUU, RoiTrang } from '../../chung/roiTrang.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { OLoaiXe, OSoKhung } from '../khachXe/form.tsx';
import { ghiNhanXeVaoKiem } from '../xeTrongGara/chung.tsx';
import { loiKm, OBienSo, OSoKm, useChupBien, useDienXe, useTraBien } from './chung.tsx';

export function NhanXe() {
  const [q] = useSearchParams();
  const maNhap = q.get('nhap');
  const ve = q.get('ve');
  const { data: dm } = useDanhMuc();
  const { data: nhap } = useBanNhap('tiep_nhan', Boolean(maNhap));
  const { data: soTiep } = useQuery({ queryKey: ['so-tiep'], queryFn: () => lay<Record<string, string>>('/so-tiep') });
  if (!dm || (maNhap && !nhap)) return null;
  const n = nhap?.find((x) => x.id === Number(maNhap));
  return <Form key={n?.id ?? 0} dm={dm} nhap={n} soTiep={soTiep?.TN ?? ''} bien={q.get('bien') ?? ''} ve={ve === 'kiem-xe' || ve === 'lan-kiem' ? ve : null} />;
}

function Form({ dm, nhap, soTiep, bien: bienDau, ve }: { dm: DanhMuc; nhap?: BanNhap | undefined; soTiep: string; bien: string; ve: 'kiem-xe' | 'lan-kiem' | null }) {
  const { homNay } = usePhien();
  const di = useNavigate();
  const { notification } = App.useApp();
  const veDuong = ve === 'kiem-xe' ? '/xe-trong-gara/kiem-xe' : ve === 'lan-kiem' ? '/xe-trong-gara?muc=kiem' : '/tiep-nhan';
  const duong = ve === 'kiem-xe'
    ? [<Link key="x" to="/xe-trong-gara">Xe trong gara</Link>, <Link key="k" to="/xe-trong-gara/kiem-xe">Kiểm xe</Link>]
    : ve === 'lan-kiem'
      ? [<Link key="x" to="/xe-trong-gara?muc=kiem">Xe trong gara</Link>]
      : [<Link key="t" to="/tiep-nhan">Tiếp nhận xe</Link>];
  const cu = nhap?.duLieu.form as { bienSo?: string; tenKhach?: string; dienThoai?: string; dongXe?: string; soKm?: number | null } | undefined;
  const [bien, datBien] = useState(cu?.bienSo ?? bienDau);
  const [xong, datXong] = useState(false);
  const [moLuc] = useState(bayGio);
  const moGio = ngayGioCua(moLuc);
  const doiGio = (luc: string | null | undefined) => Boolean(luc) && luc !== moGio;
  const tra = useTraBien(bien);
  const xe = tra?.xe ? tra : null;
  const f = useBieuMau<typeof QtTiepNhan, { id: number; so: string }>({
    schema: QtTiepNhan,
    dau: { bienSo: cu?.bienSo ?? bienDau, dongXe: cu?.dongXe ?? '', tenKhach: cu?.tenKhach ?? '', dienThoai: cu?.dienThoai ?? '', soKm: cu?.soKm ?? null, soKhung: '', thayDongHo: false, nhapId: nhap?.id ?? null, luc: moGio, matKhau: '' },
    duong: '/tiep-nhan/nhan',
    // Không đổi giờ thì để máy chủ lấy đúng lúc bấm Nhận xe.
    doi: (gt) => (doiGio(gt.luc) ? gt : { ...gt, luc: null, matKhau: null }),
    kiemThem: (gt) => ({
      bienSo: Boolean(xe?.phieu) && CAU_BAN.dangOXuong(xe?.phieu?.so ?? ''), soKm: loiKm(tra, gt),
      luc: gt.luc ? doiGio(gt.luc) && lucTu(gt.luc) > bayGio() && CAU_BAN.chuaToiGio : 'Nhập giờ xe vào',
      matKhau: loiPin(gt, doiGio(gt.luc)),
    }),
    xong: (kq, dl) => {
      if (ve === 'kiem-xe') ghiNhanXeVaoKiem(homNay, kq.id, dl.bienSo);
      notification.success({ title: `Đã nhận xe ${dl.bienSo}, phiếu ${kq.so}`, btn: <Button size="small" onClick={() => void di(`/bao-gia/lap?bien=${dl.bienSo}`)}>Lập báo giá</Button> });
      datXong(true);
      void di(veDuong, { replace: true, state: DA_LUU });
    },
  });
  useDienXe(f, tra, (x) => ({ soKhung: x.xe.soKhung ?? '' }));
  const chupBien = useChupBien(f, datBien);
  return (
    <Trang duong={duong} ten="Tiếp nhận xe" phu={`Phiếu ${soTiep}, ${dinhDangLuc(moLuc)}`}
      nut={<><Button onClick={() => void di(veDuong)}>Hủy</Button><Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>Nhận xe</Button></>}>
      <KhungLoi f={f} />
      <Vung ten="Thông tin xe" phai={xe && <Link to={`/khach-xe/xe/${xe.xe.id}`}>Mở hồ sơ xe</Link>}>
        <Luoi cot={3}>
          <OBienSo f={f} tra={tra} doiBien={datBien} thu={(n) => `Đã có hồ sơ, vào lần thứ ${n + 1}`} chupBien={chupBien} />
          <OLoaiXe f={f} dm={dm} />
          <O f={f} o="tenKhach" nhan="Tên chủ xe" batBuoc />
          <O f={f} o="dienThoai" nhan="Số điện thoại" batBuoc />
          <OSoKm f={f} tra={tra} />
          <OSoKhung f={f} />
          <O f={f} o="luc" nhan="Vào lúc" batBuoc kieu="ngayGio" goiY="Nhập sau khi xe đã vào thì chọn lại ngày giờ" />
          <OMatKhauDoiNgay f={f} hien={doiGio(f.gt.luc)} />
        </Luoi>
        {xe && xe.dangNo > 0 && (
          <div role="status" style={{ marginTop: 20, background: '#fffbe6', border: '1px solid #ffe58f', borderRadius: 8, padding: '10px 16px' }}>
            Xe này còn nợ <b>{dinhDangTien(xe.dangNo)}</b>, {xe.no.map((n, i) => <span key={n.khoanId}>{i > 0 && ', '}đơn {n.so} ngày {dinhDangNgay(n.ngay)}</span>)}.
          </div>
        )}
      </Vung>
      <RoiTrang chan={f.daDoi && !xong} ke={`Phiếu nhận xe ${thuongDau(f.gt.bienSo ?? '').toUpperCase() || 'đang nhập'} chưa lưu.`} />
    </Trang>
  );
}
