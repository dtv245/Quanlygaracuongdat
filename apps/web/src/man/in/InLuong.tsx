import { cong, dinhDangNgayNgan, dinhDangSo, dinhDangSoLuong, dinhDangThang, dinhDangTien, type LuongMotNguoi } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { lay } from '../../chung/api.ts';
import type { BangLuongThang, DongLuong } from '../nhanVien/chung.tsx';
import { BangIn, BanIn, ChoIn, type CotIn, HaiBen, KhungIn, ToGiay } from './BanIn.tsx';

const useIn = <T,>(duong: string) => useQuery({ queryKey: ['in', duong], queryFn: () => lay<T>(duong), staleTime: Number.POSITIVE_INFINITY });

type Phieu = LuongMotNguoi & { id: number; ten: string; viTri: string | null; thang: string; ngayTra: string };
/** Phiếu lương, mỗi người một tờ. Trả một lượt nhiều người thì in một lần. */
export function InPhieuLuong() {
  const { ids } = useParams();
  const { data, error } = useIn<Phieu[]>(`/in/phieu-luong?ids=${ids}`);
  if (!data?.[0]) return <ChoIn loi={error} />;
  const ten = `Phiếu lương ${dinhDangThang(data[0].thang).toLowerCase()}`;
  return (
    <KhungIn kho="A5" ten={ten}>
      {data.map((d) => (
        <ToGiay key={d.id} kho="A5" ten={ten} phu={<><b>{d.ten}</b>{d.viTri && `, ${d.viTri.toLowerCase()}`}</>} ky={['Người nhận', 'Đại diện gara']}>
          <HaiBen a={`Lương tháng ${dinhDangSo(d.luongThang)}, đi làm ${dinhDangSoLuong(d.soCong)} trên ${dinhDangSoLuong(d.congDuThang)} công`} b={dinhDangTien(d.theoCong)} />
          {d.khoan.filter((k) => k.soTien !== 0).map((k) => (
            <HaiBen key={k.khoanId} a={`${k.ten}${k.theo === 'ngay' && k.muc !== null && !k.tay ? `: ${dinhDangSoLuong(d.soNgay ?? d.soCong)} ngày x ${dinhDangSo(k.muc)}` : ''}`} b={dinhDangTien(k.dau === 'tru' ? -k.soTien : k.soTien)} />
          ))}
          {d.ung.map((u) => <HaiBen key={u.khoanId} a={`Đã ứng ngày ${dinhDangNgayNgan(u.ngay)}`} b={dinhDangTien(-u.soTien)} />)}
          {d.ungConLai > 0 && <HaiBen a="Ứng chưa trừ hết, chuyển sang tháng sau" b={dinhDangTien(d.ungConLai)} />}
          <hr style={{ border: 0, borderTop: '1px solid #bfbfbf', margin: '8px 0' }} />
          <HaiBen dam a="Còn nhận" b={dinhDangTien(d.conNhan)} />
          <p>Trả ngày {d.ngayTra}.</p>
        </ToGiay>
      ))}
    </KhungIn>
  );
}

export function InBangLuong() {
  const { thang } = useParams();
  const { data: b, error } = useIn<BangLuongThang>(`/bang-luong?thang=${thang}`);
  if (!b) return <ChoIn loi={error} />;
  const so = (ten: string, o: (d: DongLuong) => number): CotIn<DongLuong> => ({ ten, phai: true, o: (d) => dinhDangSo(o(d)) });
  const tong = [dinhDangSoLuong(b.tong.soCong), '', dinhDangSo(b.tong.theoCong), ...b.khoan.map((k) => dinhDangSo(k.dau === 'tru' ? -k.tong : k.tong)), dinhDangSo(-b.tong.daUng), dinhDangSo(b.tong.conNhan), ''];
  return (
    <BanIn kho="A4N" ten={`Bảng lương ${dinhDangThang(b.thang).toLowerCase()}`} phu={`Tính theo ${dinhDangSoLuong(b.congDuThang)} công. Đơn vị: đồng`} ky={['Người lập', 'Chủ gara']}>
      <BangIn<DongLuong> ds={b.dong}
        cot={[
          { ten: 'Nhân viên', o: (d) => <><b>{d.ten}</b>{d.viTri && <div>{d.viTri}</div>}</> },
          { ten: 'Ngày công', phai: true, o: (d) => dinhDangSoLuong(d.soCong) },
          so('Lương tháng', (d) => d.luongThang),
          so('Lương theo công', (d) => d.theoCong),
          ...b.khoan.map((k) => so(k.ten, (d) => cong(d.khoan.filter((x) => x.khoanId === k.id), (x) => (k.dau === 'tru' ? -x.soTien : x.soTien)))),
          so('Đã ứng', (d) => -d.daUng),
          { ten: 'Còn nhận', phai: true, o: (d) => <b>{dinhDangSo(d.conNhan)}</b> },
          { ten: 'Ký nhận', o: () => <div style={{ minWidth: 90 }} /> },
        ]}
        cuoi={
          <tr>
            <td><b>Tổng {b.tong.soNguoi} người</b></td>
            {/* oxlint-disable-next-line react/no-array-index-key -- ô tổng cố định theo cột */}
            {tong.map((o, i) => <td key={i} style={{ textAlign: 'right' }}><b>{o}</b></td>)}
          </tr>
        } />
    </BanIn>
  );
}
