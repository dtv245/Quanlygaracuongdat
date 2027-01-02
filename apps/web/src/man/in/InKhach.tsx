import { dinhDangDienThoai, dinhDangLuc, dinhDangNgay, dinhDangSo, dinhDangSoLuong, dinhDangTien, gioCua, ngayCua, PHU_TUNG_CU, type PhuTungCu, thuongDau, tienBangChu } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Typography } from 'antd';
import { type ReactNode, useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { guiTho, lay } from '../../chung/api.ts';
import { usePhien } from '../../chung/phien.tsx';
import { BangIn, BanIn, ChoIn, HaiBen, type Kho } from './BanIn.tsx';

export type XeKhach = { xe: { bienSo: string; dongXe: string; } | null; khach: { ten: string; dienThoai: string | null; diaChi: string | null } | null };
export const useIn = <T,>(duong: string) => useQuery({ queryKey: ['in', duong], queryFn: () => lay<T>(duong), staleTime: Number.POSITIVE_INFINITY });

/** Đếm số lần in mỗi khi máy mở hộp thoại in, để lần sau tờ giấy có chữ "Bản in lại lần N". */
export function useDemIn(loai: 'bao_gia' | 'phieu' | 'giao_xe' | 'bien_nhan', id: number | undefined, bat = true) {
  const [q] = useSearchParams();
  const daMo = useRef(false);
  useEffect(() => {
    if (!id || !bat) return;
    const dem = () => void guiTho('/in/dem', { dl: { loai, id } }).catch(() => undefined);
    window.addEventListener('afterprint', dem);
    return () => window.removeEventListener('afterprint', dem);
  }, [loai, id, bat]);
  // Bấm Tải PDF thì mở luôn hộp thoại in, chọn máy in "Lưu thành PDF".
  const pdf = q.get('pdf') === '1';
  useEffect(() => {
    if (!pdf || !id || daMo.current) return;
    daMo.current = true;
    const hen = setTimeout(() => window.print(), 400);
    return () => clearTimeout(hen);
  }, [pdf, id]);
  return pdf ? <Typography.Text>Ở ô Máy in, chọn Lưu dưới dạng PDF.</Typography.Text> : null;
}
/** Phiếu cho khách theo khổ giấy đã chọn trong Cài đặt. Giấy cuộn chỉ vừa phiếu thu, phiếu chi. */
function useKho(nho: boolean): Kho {
  const kho = usePhien().gara?.khoGiay ?? 'A4';
  return nho ? (kho === 'A4' ? 'A5' : kho) : kho === 'K80' ? 'A4' : kho;
}
const DauPhieu = ({ soLan, huy, nhap, children }: { soLan: number; huy?: boolean; nhap?: boolean; children?: ReactNode }) => (
  <>
    {children}
    {soLan > 0 && <div><i>Bản in lại lần {soLan + 1}</i></div>}
    {(huy || nhap) && <div className="chu-cheo" aria-label={huy ? 'Phiếu đã hủy' : 'Bản nháp'}>{huy ? 'Đã hủy' : 'Nháp'}</div>}
  </>
);
const Bien = ({ so }: { so: string | undefined }) => (so ? <div style={{ display: 'inline-block', border: '1.5px solid #000', borderRadius: 4, padding: '2px 10px', fontWeight: 700, fontSize: '1.15em' }}>{so}</div> : null);
const tenXe = (x: XeKhach['xe']) => x?.dongXe ?? '';
const tenKhach = (k: XeKhach['khach']) => [k?.ten, dinhDangDienThoai(k?.dienThoai)].filter(Boolean).join(', ');

type InPhieu = { so: string; chieu: 'thu' | 'chi'; ngay: string; luc: number; doiTuong: string | null; dienGiai: string | null; soTien: number; maGiaoDich: string | null; trangThai: string; quy: string; loaiQuy: 'tien_mat' | 'ngan_hang'; nhom: string; choPhieu: string | null; bienSo: string | null; nguoiLap: string; soLan: number };
export function InPhieuThuChi() {
  const { id } = useParams();
  const { data: d, error } = useIn<InPhieu>(`/in/phieu?id=${id}`);
  const nhac = useDemIn('phieu', d && Number(id));
  const kho = useKho(true);
  if (!d) return <ChoIn loi={error} />;
  const thu = d.chieu === 'thu';
  return (
    <BanIn kho={kho} ten={thu ? 'Phiếu thu' : 'Phiếu chi'} ky={thu ? ['Người nộp', 'Người thu', 'Chủ gara'] : ['Người nhận', 'Người chi', 'Chủ gara']} ngang={nhac}
      phu={<DauPhieu soLan={d.soLan} huy={d.trangThai === 'da_huy'}><Bien so={d.bienSo ?? undefined} /><div>Số {d.so}, {ngayCua(d.luc) === d.ngay && `${gioCua(d.luc)} `}ngày {dinhDangNgay(d.ngay)}</div></DauPhieu>}>
      <HaiBen a={thu ? 'Người nộp' : 'Người nhận'} b={d.doiTuong ?? ''} />
      {d.choPhieu && <HaiBen a={thu ? 'Nộp cho phiếu' : 'Chi cho phiếu'} b={d.choPhieu} />}
      <HaiBen a="Lý do" b={d.dienGiai ?? d.nhom} />
      <HaiBen a={thu ? 'Thu vào' : 'Trả từ'} b={d.quy} />
      {d.maGiaoDich && <HaiBen a="Mã giao dịch" b={d.maGiaoDich} />}
      <HaiBen dam a="Số tiền" b={dinhDangTien(d.soTien)} />
      <p>Bằng chữ: {tienBangChu(d.soTien)}.</p>
    </BanIn>
  );
}

type InGx = XeKhach & { so: string; trangThai: string; giaoLuc: number; nguoiNhan: string; dienThoaiNhan: string | null; soKm: number | null; phuTungCu: PhuTungCu; kiemTra: string[]; tong: number; dong: { ten: string; dvt: string; soLuong: number; denNgay: string | null }[]; daBao: string[]; nguoiLap: string; soLan: number; giaoXeId: number };
export function InGiaoXe() {
  const { id } = useParams();
  const { data: d, error } = useIn<InGx>(`/in/giao-xe?donBanId=${id}`);
  const nhac = useDemIn('giao_xe', d?.giaoXeId);
  const kho = useKho(false);
  if (!d) return <ChoIn loi={error} />;
  return (
    <BanIn kho={kho} ten="Phiếu giao xe" ky={['Người nhận xe', 'Người giao xe']} ngang={nhac} phu={<DauPhieu soLan={d.soLan} huy={d.trangThai === 'da_huy'}><Bien so={d.xe?.bienSo} /><div>Đơn {d.so}, giao lúc {dinhDangLuc(d.giaoLuc)}</div></DauPhieu>}>
      <HaiBen a="Chủ xe" b={tenKhach(d.khach)} />
      <HaiBen a="Người nhận" b={[d.nguoiNhan, dinhDangDienThoai(d.dienThoaiNhan)].filter(Boolean).join(', ')} />
      <HaiBen a="Xe" b={`${tenXe(d.xe)}${d.soKm !== null ? `, ${dinhDangSo(d.soKm)} km` : ''}`} />
      <BangIn ds={d.dong} cot={[{ ten: 'STT', o: (_, i) => i + 1 }, { ten: 'Đã làm', o: (x) => x.ten }, { ten: 'ĐVT', o: (x) => x.dvt }, { ten: 'SL', phai: true, o: (x) => dinhDangSoLuong(x.soLuong) }, { ten: 'Bảo hành đến', o: (x) => (x.denNgay ? dinhDangNgay(x.denNgay) : 'Không') }]} />
      <HaiBen dam a="Tổng tiền" b={dinhDangTien(d.tong)} />
      <HaiBen a="Phụ tùng cũ" b={PHU_TUNG_CU[d.phuTungCu]} />
      {d.kiemTra.length > 0 && <p><b>Đã kiểm tra khi giao:</b> {d.kiemTra.map(thuongDau).join(', ')}.</p>}
      {d.daBao.length > 0 && <p>Khách đã được báo về {d.daBao.map(thuongDau).join(', ')}, chưa làm lần này.</p>}
      <p>Khách mang phiếu này khi cần bảo hành.</p>
    </BanIn>
  );
}

type InDc = { khach: { ten: string; dienThoai: string | null; diaChi: string | null }; tu: string; den: string; dong: { ngay: string; so: string; bienSo: string | null; tong: number; daThu: number; con: number; nguoiKhacNo: number }[]; tongCon: number };
/** Biên bản đối chiếu công nợ gửi khách ký xác nhận. */
export function InDoiChieuKhach() {
  const { id } = useParams();
  const [q] = useSearchParams();
  const { data: d, error } = useIn<InDc>(`/in/doi-chieu-khach?id=${id}&tu=${q.get('tu')}&den=${q.get('den')}`);
  if (!d) return <ChoIn loi={error} />;
  const khac = d.dong.filter((x) => x.nguoiKhacNo > 0);
  return (
    <BanIn kho="A4" ten="Biên bản đối chiếu công nợ" phu={`Từ ${dinhDangNgay(d.tu)} đến ${dinhDangNgay(d.den)}`} ky={['Đại diện khách hàng', 'Đại diện gara']}>
      <HaiBen a="Khách hàng" b={d.khach.ten} />
      {d.khach.diaChi && <HaiBen a="Địa chỉ" b={d.khach.diaChi} />}
      <BangIn ds={d.dong} cot={[{ ten: 'Ngày', o: (x) => dinhDangNgay(x.ngay) }, { ten: 'Đơn', o: (x) => x.so }, { ten: 'Biển số', o: (x) => x.bienSo ?? '' }, { ten: 'Tổng đơn', phai: true, o: (x) => dinhDangSo(x.tong) }, { ten: 'Đã thu', phai: true, o: (x) => dinhDangSo(x.daThu) }, { ten: 'Còn nợ', phai: true, o: (x) => dinhDangSo(x.con) }]} />
      {khac.map((x) => <p key={x.so}>Đơn {x.so} còn {dinhDangTien(x.nguoiKhacNo)} do người khác trả, không tính vào bảng này.</p>)}
      <HaiBen dam a="Tổng còn nợ" b={dinhDangTien(d.tongCon)} />
      <p>Bằng chữ: {tienBangChu(d.tongCon)}.</p>
    </BanIn>
  );
}

type InSo = { quy: string; tu: string; den: string; dau: number; cuoi: number; dong: { ngay: string; ngayNgan: string; so: string; noiDung: string; soTien: number; con: number }[] };
/** Sổ thu chi của một quỹ, có số còn lại sau từng phiếu. */
export function InSoThuChi() {
  const { id } = useParams();
  const [q] = useSearchParams();
  const { data: d, error } = useIn<InSo>(`/in/so-thu-chi?quyId=${id}&tu=${q.get('tu')}&den=${q.get('den')}`);
  if (!d) return <ChoIn loi={error} />;
  const motNgay = d.tu === d.den;
  type Dong = { ngayNgan: string; so: string; noiDung: string; soTien: number | null; con: number };
  const ds: Dong[] = [{ ngayNgan: '', so: '', noiDung: motNgay ? 'Tồn đầu ngày' : 'Tồn đầu kỳ', soTien: null, con: d.dau }, ...d.dong];
  return (
    <BanIn kho="A4" ten="Sổ thu chi" phu={<><div>Quỹ: {d.quy}</div><div>{motNgay ? `Ngày ${dinhDangNgay(d.tu)}` : `Từ ${dinhDangNgay(d.tu)} đến ${dinhDangNgay(d.den)}`}</div></>} ky={['Người lập', 'Chủ gara']}>
      <BangIn ds={ds} cot={[...(motNgay ? [] : [{ ten: 'Ngày', o: (x: Dong) => x.ngayNgan }]), { ten: 'Phiếu', o: (x) => x.so }, { ten: 'Nội dung', o: (x) => x.noiDung }, { ten: 'Thu, chi', phai: true, o: (x) => (x.soTien === null ? '' : `${x.soTien > 0 ? '+' : ''}${dinhDangSo(x.soTien)}`) }, { ten: 'Còn lại', phai: true, o: (x) => dinhDangSo(x.con) }]} />
      <HaiBen dam a={motNgay ? 'Tồn cuối ngày' : 'Tồn cuối kỳ'} b={dinhDangTien(d.cuoi)} />
    </BanIn>
  );
}
