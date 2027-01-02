import { dinhDangDienThoai, dinhDangNgay, dinhDangPhanTram, dinhDangSo, dinhDangSoLuong, PHUONG_AN, type PhuongAn, tienBangChuChan } from '@garapro/core';
import { type CSSProperties, Fragment, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { usePhien } from '../../chung/phien.tsx';
import { duongTep } from '../../chung/TaiTep.tsx';
import { vietTienDong } from '../baoGia/chung.tsx';
import { chuBaoGia } from '../caiDat/ThongTinGara.tsx';
import { ChoIn, KhungIn } from './BanIn.tsx';
import { useDemIn, useIn, type XeKhach } from './InKhach.tsx';

/*
 * Tờ báo giá vẽ theo đúng tờ mẫu của gara: docs/man-hinh/mau-bao-gia.png và docs/ban-ve/src/mauin.jsx.
 * Kích thước tính bằng điểm ảnh ở 96 dpi, khổ A4 rộng 794 cao 1.122.
 */
const DAM = '#17325c';
const NHAT = '#e6ecf5';
const VIEN = '1px solid #b9bec6';
const LE = { tren: 28, ngang: 32, duoi: 19 };
const CAO_TRONG = 1122 - LE.tren - LE.duoi;
/** Một dòng của bảng hạng mục, tính cả nét kẻ. */
const CAO_DONG = 22;

type InBg = XeKhach & {
  so: string; ngay: string; hieuLucNgay: number; soKm: number | null; diaChi: string | null; tinhTrang: string | null; soKhung: string | null; loai: 'chinh' | 'phat_sinh'; ban: number; trangThai: string; moTa: string | null; ghiChuKhach: string | null; chietKhau: number; baoHiem: string | null;
  dong: { ten: string; phuongAn: PhuongAn | null; xuatXu: string | null; dvt: string; soLuong: number; donGia: number; giam: number; mienPhi: boolean; thanhTien: number }[];
  tien: { tienHang: number; chietKhau: number; giamTien: number; tong: number }; chia: { baoHiem: number; khach: number } | null; tongMoi: number | null; soLan: number; banId: number;
};

const o = (them: CSSProperties = {}): CSSProperties => ({ border: VIEN, padding: '0 8px', height: 21, lineHeight: '20px', overflowWrap: 'anywhere', ...them });
const nhan = o({ fontWeight: 700, background: '#f5f8fd' });
const phai = { textAlign: 'right' } as const;
const tong = o({ ...phai, fontWeight: 700, background: DAM, color: '#fff', height: 25, fontSize: 15 });
const CAN = ['center', 'left', 'center', 'center', 'center', 'center', 'right', 'right'] as const;

const Muc = ({ children }: { children: ReactNode }) => <div className="muc-in" style={{ background: NHAT, border: VIEN, borderLeft: `4px solid ${DAM}`, color: DAM, fontWeight: 700, fontSize: 15, padding: '3px 10px' }}>{children}</div>;
const BangKe = ({ cot, children, style }: { cot: (number | undefined)[]; children: ReactNode; style?: CSSProperties }) => (
  <table style={{ borderCollapse: 'collapse', width: '100%', tableLayout: 'fixed', ...style }}>
    {/* oxlint-disable-next-line react/no-array-index-key -- cột cố định */}
    <colgroup>{cot.map((rong, i) => <col key={i} style={{ width: rong }} />)}</colgroup>
    {children}
  </table>
);

function ToBaoGia({ d }: { d: InBg }) {
  const { gara } = usePhien();
  const { gioiThieu, dieuKhoan } = chuBaoGia(gara);
  const nhap = d.trangThai === 'nhap';
  const huy = d.trangThai === 'da_huy';
  const ps = d.loai === 'phat_sinh';
  const giay = useRef<HTMLDivElement>(null);
  const [trong, datTrong] = useState(0);
  // Thêm dòng trống cho đầy một trang. Đo thật trên giấy, vì tên dài hoặc ghi chú dài thì còn ít chỗ hơn.
  useLayoutEffect(() => {
    const to = giay.current;
    if (!to) return;
    const doGiay = () => {
      const cao = to.getBoundingClientRect().height - to.querySelectorAll('.dong-trong').length * CAO_DONG;
      datTrong(Math.max(0, Math.floor((CAO_TRONG - cao) / CAO_DONG)));
    };
    doGiay();
    const xem = new ResizeObserver(doGiay);
    xem.observe(to);
    return () => xem.disconnect();
  }, []);
  const dauPhieu = [!ps && d.ban > 1 && `Bản ${d.ban}`, d.soLan > 0 && !nhap && `Bản in lại lần ${d.soLan + 1}`].filter(Boolean).join(', ');
  const cacDieu = dieuKhoan.split('\n').map((x) => x.replace(/^\s*[•*-]\s*/, '').trim()).filter(Boolean);
  const ghiChu = [ps && d.moTa && `Vì sao phát sinh: ${d.moTa}`, d.ghiChuKhach && `Ghi chú: ${d.ghiChuKhach}`].filter((x): x is string => Boolean(x));
  const lienHe = [gara?.diaChi && `Địa chỉ: ${gara.diaChi}`, gara?.dienThoai && `ĐT / Zalo: ${dinhDangDienThoai(gara.dienThoai)}`].filter(Boolean).join(' | ');
  const xe: [string, ReactNode, string, ReactNode][] = [
    ['Khách hàng:', `${d.khach?.ten ?? ''}${d.baoHiem ? ` (${d.baoHiem})` : ''}`, 'Biển kiểm soát:', <b key="b">{d.xe?.bienSo}</b>],
    ['Số điện thoại:', dinhDangDienThoai(d.khach?.dienThoai), 'Hãng / Dòng xe:', d.xe?.dongXe],
    ['Địa chỉ:', d.diaChi, 'Số km:', d.soKm === null ? '' : `${dinhDangSo(d.soKm)} km`],
    ['Tình trạng:', d.tinhTrang, 'Số khung:', d.soKhung],
  ];
  const hang = (cacO: ReactNode[], khoa: string, lop?: string) => (
    // oxlint-disable-next-line react/no-array-index-key -- tám cột cố định
    <tr key={khoa} className={lop}>{cacO.map((x, j) => <td key={j} style={o({ textAlign: CAN[j], fontWeight: j === 7 ? 700 : 400, padding: j === 1 || j > 5 ? '0 8px' : '0 2px' })}>{x}</td>)}</tr>
  );
  const dongCuoi = (ten: string, tien: number) => <tr key={ten}><td colSpan={7} style={o(phai)}>{ten}</td><td style={o(phai)}>{dinhDangSo(tien)}</td></tr>;
  return (
    <article className="to-bao-gia" style={{ padding: `${LE.tren}px ${LE.ngang}px ${LE.duoi}px` }}>
      <div ref={giay} style={{ position: 'relative' }}>
        {(huy || nhap) && <div className="chu-cheo" aria-label={huy ? 'Phiếu đã hủy' : 'Bản nháp'}>{huy ? 'Đã hủy' : 'Nháp'}</div>}
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, borderBottom: `3px solid ${DAM}`, paddingBottom: 8 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {gara?.logoId && <img src={duongTep(gara.logoId)} alt="" style={{ height: 60, maxWidth: 90, objectFit: 'contain' }} />}
            <div>
              <div style={{ fontSize: 20, lineHeight: '26px', fontWeight: 700, color: DAM, textTransform: 'uppercase' }}>{gara?.ten}</div>
              {gioiThieu && <div style={{ fontStyle: 'italic' }}>{gioiThieu}</div>}
              <div>{lienHe}</div>
            </div>
          </div>
          <BangKe cot={[92, 108]} style={{ width: 200, flex: 'none' }}>
            <tbody>
              {([['Số báo giá:', nhap ? '' : d.so], ['Ngày lập:', dinhDangNgay(d.ngay)], ['Hiệu lực:', `${d.hieuLucNgay} ngày`]] as const).map(([a, b], i) => (
                <tr key={a}><td style={o({ background: NHAT, color: DAM, fontWeight: 700, ...phai })}>{a}</td><td style={o({ textAlign: 'center', fontWeight: i ? 400 : 700, padding: '0 2px' })}>{b}</td></tr>
              ))}
            </tbody>
          </BangKe>
        </header>
        <div style={{ position: 'relative', margin: '10px 0' }}>
          <h1 style={{ textAlign: 'center', fontSize: 23, lineHeight: '30px', fontWeight: 700, color: DAM, letterSpacing: 0.5, margin: 0 }}>{ps ? 'BẢNG BÁO GIÁ PHÁT SINH' : 'BẢNG BÁO GIÁ SỬA CHỮA Ô TÔ'}</h1>
          {dauPhieu && <i style={{ position: 'absolute', right: 0, top: 6 }}>{dauPhieu}</i>}
        </div>
        <Muc>1. THÔNG TIN KHÁCH HÀNG VÀ PHƯƠNG TIỆN</Muc>
        <BangKe cot={[118, undefined, 122, 190]}><tbody>{xe.map((r) => <tr key={r[0]}><td style={nhan}>{r[0]}</td><td style={o()}>{r[1]}</td><td style={nhan}>{r[2]}</td><td style={o()}>{r[3]}</td></tr>)}</tbody></BangKe>
        <div style={{ height: 10 }} />
        <Muc>2. CHI TIẾT HẠNG MỤC BÁO GIÁ (Đơn vị tính: VNĐ)</Muc>
        <BangKe cot={[38, undefined, 86, 82, 58, 42, 92, 104]}>
          <thead><tr>{['STT', 'Hạng mục công việc / Tên phụ tùng', 'Phương án', 'Xuất xứ', 'ĐVT', 'SL', 'Đơn giá', 'Thành tiền'].map((x) => <th key={x} style={o({ background: DAM, color: '#fff', fontWeight: 700, textAlign: 'center', height: 34, padding: '0 4px' })}>{x}</th>)}</tr></thead>
          <tbody>
            {d.dong.map((x, i) => hang([i + 1, `${x.ten}${x.giam && !x.mienPhi ? ` (giảm ${dinhDangPhanTram(x.giam)}%)` : ''}`, x.phuongAn && PHUONG_AN[x.phuongAn], x.xuatXu, x.dvt, dinhDangSoLuong(x.soLuong), dinhDangSo(x.donGia), vietTienDong(x, x.thanhTien)], `d${i}`))}
            {Array.from({ length: trong }, (_, i) => hang(Array(8).fill(''), `t${i}`, 'dong-trong'))}
            <tr><td colSpan={7} style={o({ ...phai, fontWeight: 700 })}>Cộng tiền hàng</td><td style={o({ ...phai, fontWeight: 700 })}>{dinhDangSo(d.tien.tienHang)}</td></tr>
            <tr><td colSpan={6} style={o(phai)}>Giảm giá</td><td style={o({ textAlign: 'center' })}>{dinhDangPhanTram(d.chietKhau)}%</td><td style={o(phai)}>{d.tien.chietKhau ? `-${dinhDangSo(d.tien.chietKhau)}` : '-'}</td></tr>
            {d.tien.giamTien > 0 && <tr><td colSpan={7} style={o(phai)}>Giảm tiền</td><td style={o(phai)}>-{dinhDangSo(d.tien.giamTien)}</td></tr>}
            <tr><td colSpan={7} style={tong}>TỔNG CỘNG THANH TOÁN</td><td style={tong}>{dinhDangSo(d.tien.tong)}</td></tr>
            {d.chia && <Fragment>{dongCuoi('Bảo hiểm trả', d.chia.baoHiem)}{dongCuoi('Khách trả', d.chia.khach)}</Fragment>}
            {d.tongMoi !== null && dongCuoi('Tổng mới, gồm phần đã duyệt', d.tongMoi)}
            <tr><td colSpan={8} style={o({ background: '#eef3fb', fontStyle: 'italic', height: 24 })}><b>Bằng chữ:</b> {tienBangChuChan(d.tien.tong)}.</td></tr>
          </tbody>
        </BangKe>
        {(cacDieu.length > 0 || ghiChu.length > 0) && (
          <>
            <div style={{ height: 10 }} />
            {cacDieu.length > 0 && <Muc>3. ĐIỀU KHOẢN THỰC HIỆN & BẢO HÀNH</Muc>}
            <div style={{ padding: '6px 10px 0', fontSize: 13.5 }}>{[...cacDieu, ...ghiChu].map((x) => <div key={x}>• {x}</div>)}</div>
          </>
        )}
        <div className="ky-bao-gia" style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center', marginTop: 16, height: 96 }}>
          {['XÁC NHẬN CỦA KHÁCH HÀNG', 'ĐẠI DIỆN GARA / NGƯỜI LẬP BÁO GIÁ'].map((x) => <div key={x}><b>{x}</b><div style={{ fontStyle: 'italic' }}>(Ký, ghi rõ họ tên)</div></div>)}
        </div>
      </div>
    </article>
  );
}

/** Bản in và bản PDF của báo giá, báo phát sinh. Luôn là khổ A4. */
export function InBaoGia() {
  const { id } = useParams();
  const [q] = useSearchParams();
  const { data: d, error } = useIn<InBg>(`/in/bao-gia?id=${id}${q.get('ban') ? `&ban=${q.get('ban')}` : ''}`);
  const nhap = d?.trangThai === 'nhap';
  const nhac = useDemIn('bao_gia', d?.banId, !nhap);
  if (!d) return <ChoIn loi={error} />;
  return <KhungIn kho="A4" le={`${LE.tren}px ${LE.ngang}px ${LE.duoi}px`} ten={`Báo giá ${d.loai === 'phat_sinh' ? 'phát sinh ' : ''}${nhap ? 'nháp' : d.so}`} ngang={nhac}><ToBaoGia d={d} /></KhungIn>;
}
