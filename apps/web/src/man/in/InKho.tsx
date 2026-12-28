import { cong, dinhDangNgay, dinhDangPhanTram, dinhDangSo, dinhDangSoLuong, dinhDangTien, type Kho, TEN_KHO, tienBangChu } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { useParams, useSearchParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import type { Ncc } from '../../chung/danhMuc.ts';
import type { PhieuXuat } from '../kho/formKho.tsx';
import { useKiemKe } from '../kho/KiemKe.tsx';
import { type DongThe, useTheKho } from '../kho/TheKho.tsx';
import { usePhieuMua } from '../muaHang/chung.tsx';
import { BangIn, BanIn, ChoIn, HaiBen } from './BanIn.tsx';

const sl = dinhDangSoLuong;
const tenKho = (ds: { kho: Kho }[]) => [...new Set(ds.map((d) => TEN_KHO[d.kho]))].join(' và ');

/** Phiếu nhập kho của một lần nhận hàng. */
export function InPhieuNhap() {
  const { id } = useParams();
  const [q] = useSearchParams();
  const { data: d, error } = usePhieuMua(id);
  if (!d) return <ChoIn loi={error} />;
  const lan = d.lanNhan.find((l) => l.id === Number(q.get('lan'))) ?? d.lanNhan[0];
  if (!lan) return <ChoIn loi={new Error('Hàng chưa vào kho.')} />;
  const dong = lan.dong.filter((x) => x.vaoKho > 0).map((x) => ({ ...x, g: d.dong.find((y) => y.id === x.phieuMuaDongId) }));
  const vanChuyen = lan.id === d.lanNhan[0]?.id ? d.phieu.vanChuyen : 0;
  const tong = cong(dong, (x) => x.thanhTien) + vanChuyen;
  const coGiam = dong.some((x) => x.g?.giam);
  return (
    <BanIn kho="A5" so={d.phieu.so} ten="Phiếu nhập kho" phu={`Ngày ${dinhDangNgay(lan.ngay)}, ${tenKho(dong.flatMap((x) => (x.g ? [x.g] : [])))}${d.lanNhan.length > 1 ? `, lần ${d.lanNhan.indexOf(lan) + 1}` : ''}`} ky={['Người giao', 'Thủ kho', 'Người lập']}>
      <HaiBen a="Nhà cung cấp" b={d.ncc.ten} />
      <HaiBen a="Hóa đơn" b={d.phieu.soHoaDon ? [d.phieu.kyHieu, `số ${d.phieu.soHoaDon}`].filter(Boolean).join(', ') : 'Không có'} />
      <BangIn ds={dong}
        cot={[
          { ten: 'Tên hàng', o: (x) => x.g?.ten }, { ten: 'ĐVT', o: (x) => x.g?.dvt }, { ten: 'SL', phai: true, o: (x) => sl(x.vaoKho) }, { ten: 'Đơn giá', phai: true, o: (x) => dinhDangSo(x.donGia) },
          ...(coGiam ? [{ ten: 'Giảm', phai: true, o: (x: (typeof dong)[number]) => (x.g?.giam ? `${dinhDangPhanTram(x.g.giam)}%` : '') }] : []),
          { ten: 'Thành tiền', phai: true, o: (x) => dinhDangSo(x.thanhTien) },
        ]} />
      {vanChuyen > 0 && <HaiBen a="Vận chuyển" b={dinhDangTien(vanChuyen)} />}
      <HaiBen dam a="Tổng cộng" b={dinhDangTien(tong)} />
      <p>Bằng chữ: {tienBangChu(tong)}.</p>
    </BanIn>
  );
}

export function InPhieuXuat() {
  const { id } = useParams();
  const { data: x, error } = useQuery({ queryKey: ['phieu-xuat', id], queryFn: () => lay<PhieuXuat>(`/kho/phieu-xuat/chi-tiet?id=${id}`) });
  if (!x) return <ChoIn loi={error} />;
  return (
    <BanIn kho="A5" so={x.so} ten="Phiếu xuất kho" phu={`Ngày ${dinhDangNgay(x.ngay)}, ${tenKho(x.dong)}${x.trangThai === 'da_huy' ? ', ĐÃ HỦY' : ''}`} ky={['Người nhận', 'Thủ kho', 'Người lập']}>
      <HaiBen a="Người nhận" b={x.nguoiNhan} />
      <HaiBen a={x.bienSo ? 'Dùng cho xe' : 'Dùng cho'} b={x.bienSo ?? 'Dùng chung'} />
      {x.ghiChu && <HaiBen a="Ghi chú" b={x.ghiChu} />}
      <BangIn ds={x.dong} cot={[{ ten: 'Tên hàng', o: (d) => d.ten }, { ten: 'ĐVT', o: (d) => d.dvt }, { ten: 'SL', phai: true, o: (d) => sl(d.soLuong) }]} />
    </BanIn>
  );
}

export function InTheKho() {
  const { id } = useParams();
  const { data: t, error } = useTheKho(id ?? null);
  if (!t) return <ChoIn loi={error} />;
  const m = t.matHang;
  return (
    <BanIn kho="A4" ten="Thẻ kho" phu={`${m.ma}, ${m.ten}`} ky={['Thủ kho', 'Người lập']}>
      <HaiBen a="Kho" b={TEN_KHO[m.kho]} />
      <HaiBen a="Vị trí" b={m.viTri ?? 'Chưa ghi'} />
      <HaiBen a="Tồn hiện tại" b={`${sl(t.ton)} ${m.dvt.toLowerCase()}`} />
      <BangIn<DongThe> ds={t.dong} cot={[{ ten: 'Ngày', o: (d) => dinhDangNgay(d.ngay) }, { ten: 'Chứng từ', o: (d) => d.so }, { ten: 'Diễn giải', o: (d) => d.dienGiai }, { ten: 'Nhập', phai: true, o: (d) => (d.nhap ? sl(d.nhap) : '') }, { ten: 'Xuất', phai: true, o: (d) => (d.xuat ? sl(d.xuat) : '') }, { ten: 'Tồn', phai: true, o: (d) => sl(d.ton) }]} />
    </BanIn>
  );
}

/** Phiếu đếm cầm tay đi đếm: đợt đang ẩn số thì không in số trên sổ. */
export function InPhieuDem() {
  const { id } = useParams();
  const { data: d, error } = useKiemKe(id);
  if (!d) return <ChoIn loi={error} />;
  const hienSo = !d.dot.anSo || d.dot.trangThai === 'da_chinh';
  return (
    <BanIn kho="A4" so={d.dot.so} ten="Phiếu đếm kho" phu={`Ngày ${dinhDangNgay(d.dot.ngay)}, ${d.dot.kho === 'ca_hai' ? 'cả hai kho' : TEN_KHO[d.dot.kho]}`} ky={['Người đếm', 'Chủ gara']}>
      <HaiBen a="Người đếm" b={d.nguoiDem} />
      <BangIn ds={d.dong}
        cot={[
          { ten: 'Mã hàng', o: (x) => x.ma }, { ten: 'Tên hàng', o: (x) => x.ten }, { ten: 'Kho', o: (x) => TEN_KHO[x.kho].replace('Kho ', '') }, { ten: 'Vị trí', o: (x) => x.viTri }, { ten: 'ĐVT', o: (x) => x.dvt },
          ...(hienSo ? [{ ten: 'Trên sổ', phai: true, o: (x: (typeof d.dong)[number]) => (x.trenSo === null ? '' : sl(x.trenSo)) }] : []),
          { ten: 'Đếm được', phai: true, o: (x) => (x.demDuoc === null ? '……' : sl(x.demDuoc)) }, { ten: 'Lý do lệch', o: (x) => x.lyDo ?? '' },
        ]} />
    </BanIn>
  );
}

type DoiChieu = { ncc: Ncc; tu: string; den: string; dauKy: number; cuoiKy: number; dong: { ngay: string; so: string; goc: string; dienGiai: string; tang: number; giam: number }[] };
export function InDoiChieuNcc() {
  const { id } = useParams();
  const [q] = useSearchParams();
  const { data: d, error } = useQuery({ queryKey: ['doi-chieu', id, q.toString()], queryFn: () => lay<DoiChieu>(`/ncc/doi-chieu?id=${id}&tu=${q.get('tu')}&den=${q.get('den')}`) });
  if (!d) return <ChoIn loi={error} />;
  const dong = d.dong.map((x, i) => ({ ...x, con: d.dauKy + cong(d.dong.slice(0, i + 1), (y) => y.tang - y.giam) }));
  return (
    <BanIn kho="A4" ten="Đối chiếu công nợ" phu={`Từ ngày ${dinhDangNgay(d.tu)} đến ngày ${dinhDangNgay(d.den)}`} ky={['Đại diện gara', 'Đại diện nhà cung cấp']}>
      <HaiBen a="Nhà cung cấp" b={d.ncc.ten} />
      {d.ncc.maSoThue && <HaiBen a="Mã số thuế" b={d.ncc.maSoThue} />}
      <HaiBen a="Gara nợ đầu kỳ" b={dinhDangTien(d.dauKy)} />
      <BangIn ds={dong} cot={[{ ten: 'Ngày', o: (x) => dinhDangNgay(x.ngay) }, { ten: 'Chứng từ', o: (x) => x.so }, { ten: 'Nội dung', o: (x) => x.dienGiai }, { ten: 'Mua thêm', phai: true, o: (x) => (x.tang ? dinhDangSo(x.tang) : '') }, { ten: 'Đã trả', phai: true, o: (x) => (x.giam ? dinhDangSo(x.giam) : '') }, { ten: 'Còn nợ', phai: true, o: (x) => dinhDangSo(x.con) }]} />
      <HaiBen a="Tổng mua thêm" b={dinhDangTien(cong(d.dong, (x) => x.tang))} />
      <HaiBen a="Tổng đã trả" b={dinhDangTien(cong(d.dong, (x) => x.giam))} />
      <HaiBen dam a="Gara còn nợ cuối kỳ" b={dinhDangTien(d.cuoiKy)} />
      <p>Bằng chữ: {tienBangChu(d.cuoiKy)}.</p>
    </BanIn>
  );
}
