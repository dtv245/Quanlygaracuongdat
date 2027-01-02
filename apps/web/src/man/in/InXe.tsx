import { cong, dinhDangDienThoai, dinhDangLuc, dinhDangNgay, dinhDangSo, dinhDangTien, gioCua, type KetQuaKiem } from '@garapro/core';
import { useParams, useSearchParams } from 'react-router';
import { bayGio, usePhien } from '../../chung/phien.tsx';
import { cauHen, type ChuaTra, type DongRa, type DongVao, type InKiem, useChuaTra, useInKiem, useNgayXe, useXeTrong, type XeTrong } from '../xeTrongGara/chung.tsx';
import { bayGioODau, cauConNo } from '../xeTrongGara/cau.ts';
import { BangIn, BanIn, ChoIn, HaiBen } from './BanIn.tsx';

const xe = (x: { khach: string | null; dongXe: string | null }) => [x.khach, x.dongXe].filter(Boolean).join(', ');

/** In danh sách đang mở ở màn Xe trong gara. */
export function InXeTrongGara() {
  const [q] = useSearchParams();
  const { homNay } = usePhien();
  const muc = q.get('muc');
  return muc === 'vao-ra' ? <InVaoRa ngay={q.get('ngay') ?? homNay} /> : muc === 'chua-tra' ? <InChuaTra /> : <InTrong />;
}
function InTrong() {
  const { homNay } = usePhien();
  const { data, error } = useXeTrong();
  if (!data) return <ChoIn loi={error} />;
  const raTam = data.filter((x) => x.raTam).length;
  return (
    <BanIn kho="A4" ten="Xe đang ở trong gara" phu={`Lúc ${gioCua(bayGio())} ngày ${dinhDangNgay(homNay)}. ${data.length} xe${raTam ? `, trong đó ${raTam} xe đang ra tạm` : ''}`}>
      <BangIn<XeTrong> ds={data} cot={[
        { ten: 'STT', o: (_, i) => i + 1 }, { ten: 'Biển số', o: (x) => x.bienSo }, { ten: 'Loại xe', o: (x) => x.dongXe }, { ten: 'Tên chủ xe', o: (x) => x.khach }, { ten: 'Số điện thoại', o: (x) => dinhDangDienThoai(x.dienThoai) },
        { ten: 'Số km', phai: true, o: (x) => (x.soKm === null ? '' : dinhDangSo(x.soKm)) }, { ten: 'Vào lúc', o: (x) => dinhDangLuc(x.luc) },
        { ten: 'Ghi chú', o: (x) => [x.raTam && `Đang ra tạm, ${cauHen(x.raTam, homNay)}`, x.noCu > 0 && `Còn nợ cũ ${dinhDangTien(x.noCu)}`].filter(Boolean).join('. ') },
      ]} />
    </BanIn>
  );
}
function InVaoRa({ ngay }: { ngay: string }) {
  const { data: d, error } = useNgayXe(ngay);
  if (!d) return <ChoIn loi={error} />;
  return (
    <BanIn kho="A4" ten="Xe vào, xe ra trong ngày" phu={`Ngày ${dinhDangNgay(ngay)}. Còn từ hôm trước ${d.dau} xe, vào ${d.vao} xe, ra ${d.ra} xe, còn ${d.con} xe`}>
      <h2>Xe ra</h2>
      {d.xeRa.length ? <BangIn<DongRa> ds={d.xeRa} cot={[
        { ten: 'Giờ ra', o: (r) => gioCua(r.luc) }, { ten: 'Biển số', o: (r) => r.bienSo }, { ten: 'Xe', o: xe }, { ten: 'Lý do ra', o: (r) => r.lyDo }, { ten: 'Người lấy xe', o: (r) => r.nguoiLay },
        { ten: 'Đơn bán', o: (r) => r.don?.so ?? '' }, { ten: 'Đã trả', phai: true, o: (r) => dinhDangSo(r.daTra) }, { ten: 'Còn nợ', phai: true, o: cauConNo },
      ]} /> : <p>Không có xe nào ra.</p>}
      <h2>Xe vào</h2>
      {d.xeVao.length ? <BangIn<DongVao> ds={d.xeVao} cot={[{ ten: 'Giờ vào', o: (r) => gioCua(r.luc) }, { ten: 'Biển số', o: (r) => r.bienSo }, { ten: 'Xe', o: xe }, { ten: 'Phiếu nhận xe', o: (r) => r.so }, { ten: 'Bây giờ', o: (r) => bayGioODau(r, ngay) }]} /> : <p>Không có xe nào vào.</p>}
    </BanIn>
  );
}
function InChuaTra() {
  const { homNay } = usePhien();
  const { data: d, error } = useChuaTra();
  if (!d) return <ChoIn loi={error} />;
  return (
    <BanIn kho="A4N" ten="Xe đã ra, chưa trả tiền" phu={`Ngày ${dinhDangNgay(homNay)}`}>
      <BangIn<ChuaTra> ds={d.ds} cot={[
        { ten: 'Ra lúc', o: (k) => (k.raLuc ? dinhDangLuc(k.raLuc) : dinhDangNgay(k.ngay)) }, { ten: 'Biển số', o: (k) => k.bienSo }, { ten: 'Xe', o: (k) => xe({ khach: k.chuXe, dongXe: k.dongXe }) }, { ten: 'Đơn bán', o: (k) => k.so },
        { ten: 'Ai còn nợ', o: (k) => k.aiNo }, { ten: 'Tổng đơn', phai: true, o: (k) => dinhDangSo(k.tong) }, { ten: 'Đã trả', phai: true, o: (k) => dinhDangSo(k.daTra) }, { ten: 'Còn nợ', phai: true, o: (k) => dinhDangSo(k.con) },
        { ten: 'Hạn trả', o: (k) => `${k.hanTra ? dinhDangNgay(k.hanTra) : 'Chưa có hạn'}${k.quaHan ? ', quá hạn' : ''}` },
      ]} />
      <HaiBen dam a="Còn phải thu" b={dinhDangTien(cong(d.ds, (k) => k.con))} />
    </BanIn>
  );
}

const TEN: Record<KetQuaKiem, string> = { co_xe: 'Có xe', khong_thay: 'Không thấy', ra_tam: 'Đang ra tạm', xe_la: 'Chưa có trong sổ' };
export function InKiemXe() {
  const { id } = useParams();
  const { data: k, error } = useInKiem(id);
  if (!k) return <ChoIn loi={error} />;
  return (
    <BanIn kho="A4" ten="Kiểm xe cuối ngày" phu={`Lúc ${gioCua(k.luc)} ngày ${dinhDangNgay(k.ngay)}, người kiểm ${k.nguoi}`} ky={['Người kiểm', 'Chủ gara']}>
      <HaiBen a="Xe trong sổ" b={`${k.trongSo} xe`} />
      <HaiBen a="Khớp với sổ" b={`${k.khop} xe`} />
      {k.raTam > 0 && <HaiBen a="Đang ra tạm" b={`${k.raTam} xe`} />}
      <HaiBen dam a="Lệch" b={k.lech ? `${k.lech} xe` : 'Không lệch xe nào'} />
      <BangIn<InKiem['dong'][number]> ds={k.dong} cot={[{ ten: 'STT', o: (_, i) => i + 1 }, { ten: 'Biển số', o: (d) => d.bienSo }, { ten: 'Xe', o: xe }, { ten: 'Ngoài bãi', o: (d) => TEN[d.ketQua] }, { ten: 'Đã xử lý', o: (d) => d.xuLy ?? '' }]} />
    </BanIn>
  );
}
