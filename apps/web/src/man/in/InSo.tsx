import { cong, congThang, dinhDangLuc, dinhDangNgay, dinhDangNgayNgan, dinhDangSo, dinhDangThang, dinhDangTien, gioCua, LOAI_KHACH, LOC_KHACH, LOC_NHOM, LOC_TRA, type LocKhach, type LocNhom, type LocTra, ngayCua, vietThang } from '@garapro/core';
import { useParams, useSearchParams } from 'react-router';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { type LaiLoBc, type ThuChiBc, useLaiLo, useThuChiBc } from '../baoCao/BaoCao.tsx';
import { type DonKy, type PhieuNgay, useSoNgay } from '../tongQuan/chung.tsx';
import { useLoc } from '../tongQuan/TongQuan.tsx';
import { BangIn, BanIn, ChoIn, HaiBen } from './BanIn.tsx';

const gio = (d: { ngay: string; luc: number }) => (ngayCua(d.luc) === d.ngay ? gioCua(d.luc) : '');
const InDon = ({ don, caNgay }: { don: DonKy[]; caNgay?: boolean }) => (
  <BangIn<DonKy> ds={don}
    cot={[
      { ten: caNgay ? 'Ngày' : 'Giờ', o: (d) => (caNgay ? dinhDangNgay(d.ngay) : gio(d)) }, { ten: 'Đơn', o: (d) => d.so }, { ten: 'Biển số', o: (d) => d.bienSo ?? '' }, { ten: 'Khách', o: (d) => `${[d.khach, d.congTy].filter(Boolean).join(', ')}, ${LOAI_KHACH[d.loaiKhach].toLowerCase()}` },
      { ten: 'Doanh thu', phai: true, o: (d) => dinhDangSo(d.doanhThu ?? d.tong) }, { ten: 'Đã thu', phai: true, o: (d) => dinhDangSo(d.daThu) }, { ten: 'Còn nợ', phai: true, o: (d) => dinhDangSo(d.conNo) },
    ]}
    cuoi={<tr><td colSpan={4}><b>Tổng {don.length} đơn</b></td>{[cong(don, (d) => d.doanhThu ?? d.tong), cong(don, (d) => d.daThu), cong(don, (d) => d.conNo)].map((n, i) => <td key={['dt', 'thu', 'no'][i]} style={{ textAlign: 'right' }}><b>{dinhDangSo(n)}</b></td>)}</tr>} />
);

/** Sổ của một ngày: đủ số để kẹp vào sổ giấy sau khi chốt. */
export function InSoNgay() {
  const { ngay = '' } = useParams();
  const { data: d, error } = useSoNgay(ngay);
  if (!d) return <ChoIn loi={error} />;
  const { so } = d;
  return (
    <BanIn kho="A4" ten={`Sổ ngày ${dinhDangNgay(ngay)}`} ky={['Kế toán', 'Chủ gara']}
      phu={so?.trangThai === 'da_chot' ? `Đã chốt lúc ${dinhDangLuc(so.luc).split(', ').toReversed().join(', ')}, người chốt ${so.nguoi}${so.soLanSua ? `, đã sửa ${so.soLanSua} lần` : ''}` : so ? 'Đang mở để sửa, chưa chốt lại' : 'Chưa chốt sổ'}>
      <HaiBen a={`Doanh thu, ${d.soDon} đơn`} b={dinhDangTien(d.doanhThu)} />
      <HaiBen a={`Tiền thu vào, ${d.soPhieuThu} phiếu`} b={dinhDangTien(d.thu)} />
      <HaiBen a={`Tiền chi ra, ${d.soPhieuChi} phiếu`} b={dinhDangTien(d.chi)} />
      <HaiBen a={`Khách ghi nợ, ${d.soDonNo} đơn`} b={dinhDangTien(d.ghiNo)} />
      <HaiBen a="Tiền mặt đầu ngày" b={dinhDangTien(d.ket.dau)} />
      <HaiBen dam a="Tiền mặt cuối ngày" b={dinhDangTien(d.ket.cuoi)} />
      {so?.tienDem != null && <HaiBen a={`Tiền đếm trong két${so.nguoiDem ? `, ${so.nguoiDem} đếm` : ''}`} b={dinhDangTien(so.tienDem)} />}
      {so?.lyDoLech && <HaiBen a="Lý do lệch" b={so.lyDoLech} />}
      <HaiBen a="Tổng quỹ cuối ngày" b={dinhDangTien(d.cuoi.tongQuy)} />
      <h2>Đơn bán trong ngày</h2>
      {d.don.length ? <InDon don={d.don} /> : <p>Không có đơn bán.</p>}
      {d.traHang.map((t) => <HaiBen key={t.id} a={`${t.so}, khách trả hàng của đơn ${t.don}`} b={dinhDangTien(-t.soTien)} />)}
      <h2>Thu chi trong ngày</h2>
      {d.phieu.length ? <BangIn<PhieuNgay> ds={d.phieu.toReversed()} cot={[{ ten: 'Giờ', o: (p) => gio({ ngay, luc: p.luc }) }, { ten: 'Phiếu', o: (p) => p.so }, { ten: 'Nội dung', o: (p) => p.dienGiai }, { ten: 'Quỹ', o: (p) => p.quy }, { ten: 'Thu', phai: true, o: (p) => (p.chieu === 'thu' ? dinhDangSo(p.soTien) : '') }, { ten: 'Chi', phai: true, o: (p) => (p.chieu === 'chi' ? dinhDangSo(p.soTien) : '') }]} /> : <p>Không có phiếu thu chi.</p>}
    </BanIn>
  );
}

export function InDonLoc() {
  const [q] = useSearchParams();
  const ky = { tu: q.get('tu') ?? '', den: q.get('den') ?? '' };
  const loc = { nhom: (q.get('nhom') ?? 'tat_ca') as LocNhom, khach: (q.get('khach') ?? 'tat_ca') as LocKhach, tra: (q.get('tra') ?? 'tat_ca') as LocTra };
  const { data: d, error } = useLoc(ky, loc);
  if (!d) return <ChoIn loi={error} />;
  return (
    <BanIn kho="A4" ten="Danh sách đơn bán" phu={<><div>{ky.tu === ky.den ? `Ngày ${dinhDangNgay(ky.tu)}` : `Từ ${dinhDangNgay(ky.tu)} đến ${dinhDangNgay(ky.den)}`}</div><div>{[LOC_NHOM[loc.nhom], LOC_KHACH[loc.khach], LOC_TRA[loc.tra]].join(', ')}</div></>}>
      <InDon don={d.don} caNgay />
    </BanIn>
  );
}

const cot = (t: string) => [{ ten: vietThang(t).replace('t', 'T'), phai: true, o: (x: { nay: number }) => dinhDangSo(x.nay) }, { ten: vietThang(congThang(t, -1)).replace('t', 'T'), phai: true, o: (x: { truoc: number }) => dinhDangSo(x.truoc) }, { ten: 'Thay đổi', phai: true, o: (x: { doi: string | null }) => x.doi ?? '' }];
export function InLaiLo() {
  const { thang = '' } = useParams();
  const { data: d, error } = useLaiLo(thang);
  if (!d) return <ChoIn loi={error} />;
  return (
    <BanIn kho="A4" ten="Báo cáo lãi lỗ" phu={`${dinhDangThang(thang)}. Đơn vị: đồng`} ky={['Người lập', 'Chủ gara']}>
      <BangIn<LaiLoBc['dong'][number]> ds={d.dong} cot={[{ ten: 'Khoản mục', o: (x) => (x.dam ? <b>{x.ten}</b> : x.ten) }, ...cot(thang)]} />
      <p>{d.giaiThich}</p>
    </BanIn>
  );
}
export function InBaoCaoThuChi() {
  const { thang = '' } = useParams();
  const [q] = useSearchParams();
  const quyId = Number(q.get('quy')) || null;
  const { data: dm } = useDanhMuc();
  const { data: d, error } = useThuChiBc(thang, quyId);
  if (!d || !dm) return <ChoIn loi={error} />;
  const bang = (ds: ThuChiBc['thu'], t: ThuChiBc['tongThu']) => <BangIn ds={[...ds, { ...t, ten: 'Tổng', ma: 'tong', nhom: '' }]} cot={[{ ten: 'Nhóm', o: (x) => (x.ma === 'tong' ? <b>{x.ten}</b> : x.ten) }, ...cot(thang)]} />;
  return (
    <BanIn kho="A4" ten="Báo cáo thu chi" phu={`${dinhDangThang(thang)}, ${(dm.quy.find((x) => x.id === quyId)?.ten ?? 'mọi quỹ')}. Đơn vị: đồng`} ky={['Người lập', 'Chủ gara']}>
      <HaiBen a={`Đầu tháng, ${dinhDangNgayNgan(`${thang}-01`)}`} b={dinhDangTien(d.dauKy)} />
      <h2>Tiền thu theo nhóm</h2>{bang(d.thu, d.tongThu)}
      <h2>Tiền chi theo nhóm</h2>{bang(d.chi, d.tongChi)}
      {d.khac !== 0 && <HaiBen a="Chuyển quỹ, số dư ban đầu" b={dinhDangTien(d.khac)} />}
      <HaiBen dam a="Cuối tháng" b={dinhDangTien(d.cuoiKy)} />
    </BanIn>
  );
}
