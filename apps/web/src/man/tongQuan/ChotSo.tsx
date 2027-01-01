import { dinhDangNgay, dinhDangNgayNgan, dinhDangSo, dinhDangTien, gioCua, MENH_GIA, tongDem } from '@garapro/core';
import { CheckCircleFilled, ExclamationCircleFilled, LockOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, Flex, Result, Typography } from 'antd';
import { type ReactNode, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { hoi, lay } from '../../chung/api.ts';
import { useChuSo } from '../../chung/bieuMau.tsx';
import { Dong, KhoiKq, Luoi, MAU, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { BangPhieu, type Ket, type SoCuaNgay } from './chung.tsx';
import { HopChot, HopDatMatKhau, HopGhiThieu, type KhoanQuen } from './formChot.tsx';

const { Text } = Typography;
type MucKiem = { ma: string; ten: string; khop: boolean; ketQua: string; chiTiet: string; chan: boolean };
type Du = SoCuaNgay & { ket: Ket; daDat: boolean; nhap: { id: number; loai: string; ten: string }[]; khoanQuen: KhoanQuen | null; chuaChot: string[]; kiemTra: MucKiem[]; nguoiDemGoiY: number | null; kiemXe: { luc: number; nguoi: string; khop: number; lech: number; chuaXuLy: number } | null };
type SoTo = Record<number, number | null>;

/** Chốt sổ cuối ngày: đếm két, tìm khoản bị quên, xem lại số liệu rồi khóa. */
export function ChotSo() {
  const { homNay, laChu } = usePhien();
  const [q, datQ] = useSearchParams();
  const di = useNavigate();
  const ngay = q.get('ngay') ?? homNay;
  const { data: d } = useQuery({ queryKey: ['chot-so', 'man', ngay], queryFn: () => lay<Du>(hoi('/chot-so', { ngay })), placeholderData: (cu) => cu });
  // Số tờ giữ riêng cho từng ngày, vì mỗi ngày đếm một lần.
  const [cacNgay, datCacNgay] = useState<Record<string, SoTo>>({});
  const [mo, datMo] = useState<'chot' | 'dat' | 'ghi' | null>(null);
  const [boQua, datBoQua] = useState(false);
  if (laChu) return <Result status="info" title="Chỉ kế toán chốt được sổ" extra={<Link to="/"><Button type="primary">Về Tổng quan</Button></Link>} />;
  if (!d || d.ngay !== ngay) return null;
  const soTo = cacNgay[ngay] ?? {};
  const daDem = Object.values(soTo).some((n) => n !== null);
  const dem = daDem ? tongDem(soTo) : null;
  const lech = dem === null ? null : dem - d.ket.cuoi;
  const quen = d.khoanQuen && !boQua && (lech === null || lech < 0) ? d.khoanQuen : null;
  const n = dinhDangNgayNgan(ngay);
  const bam = () => datMo(d.daDat ? 'chot' : 'dat');
  return (
    <Trang duong={[<Link key="q" to="/quy-tien">Quỹ tiền</Link>]} ten={`Chốt sổ ngày ${dinhDangNgay(ngay)}`} phu="Kiểm tra lại một lượt, đúng rồi thì chốt"
      nut={<><Button onClick={() => void di(`/so-ngay/${ngay}`)}>Xem sổ ngày</Button><Button type="primary" icon={<LockOutlined aria-hidden />} disabled={Boolean(d.so)} onClick={bam}>Chốt sổ</Button></>}>
      {d.so && <Alert showIcon type="info" title={d.so.trangThai === 'da_chot' ? `Ngày ${n} đã chốt rồi` : `Sổ ngày ${n} đang mở để sửa`} action={<Link to={`/so-ngay/${ngay}`}><Button size="small">Xem sổ ngày</Button></Link>} />}
      {d.chuaChot.length > 0 && <Alert showIcon type="warning" title={`Còn ${d.chuaChot.length} ngày trước chưa chốt: ${d.chuaChot.slice(0, 5).map(dinhDangNgayNgan).join(', ')}`} action={<Button size="small" onClick={() => datQ({ ngay: d.chuaChot[0] as string })}>Chốt ngày {dinhDangNgayNgan(d.chuaChot[0] as string)}</Button>} />}
      <Luoi>
        <Vung ten="Đếm tiền trong két">
          <table className="bang-nhap" aria-label="Đếm tiền trong két">
            <thead><tr><th style={{ textAlign: 'left' }}>Mệnh giá</th><th style={{ width: 120, textAlign: 'right' }}>Số tờ</th><th style={{ textAlign: 'right' }}>Thành tiền</th></tr></thead>
            <tbody>{MENH_GIA.map((m) => <DongTo key={m} menhGia={m} so={soTo[m] ?? null} doi={(v) => datCacNgay({ ...cacNgay, [ngay]: { ...soTo, [m]: v } })} />)}</tbody>
          </table>
          <Dong dam a="Tổng đếm được" tien={dem ?? 0} />
        </Vung>
        <Flex vertical gap={16}>
          <Vung ten="Theo sổ quỹ">
            <Dong a="Tồn đầu ngày" tien={d.ket.dau} />
            <Dong a={`Thu tiền mặt, ${d.ket.thu.so} phiếu`} b={`+${dinhDangTien(d.ket.thu.tien)}`} mau={MAU.xanh} />
            <Dong a={`Chi tiền mặt, ${d.ket.chi.so} phiếu`} b={d.ket.chi.tien ? `-${dinhDangTien(d.ket.chi.tien)}` : dinhDangTien(0)} mau={d.ket.chi.tien ? MAU.do : undefined} />
            {d.ket.khac !== 0 && <Dong a="Chuyển quỹ, số dư ban đầu" b={`${d.ket.khac > 0 ? '+' : ''}${dinhDangTien(d.ket.khac)}`} />}
            <Dong dam a="Phải có trong két" tien={d.ket.cuoi} />
            {lech !== null && <KhoiKq sai={lech !== 0}><Dong dam a={lech === 0 ? 'Khớp với sổ' : 'Lệch so với số đếm'} b={lech === 0 ? '' : dinhDangTien(lech)} mau={lech === 0 ? MAU.xanh : MAU.do} /></KhoiKq>}
          </Vung>
          {quen && (
            <Vung ten="Khoản có thể quên ghi">
              <Flex vertical gap={12}>
                <Text>{lech !== null && lech < 0 ? `Két thiếu ${dinhDangTien(-lech)}. ` : ''}Ngày {n} chưa có phiếu {quen.noiDung.toLowerCase()}, trong khi {quen.soNgay} trên {quen.tongNgay} ngày gần đây có. Có thể đã chi mà chưa ghi sổ.</Text>
                <Flex gap={8}><Button type="primary" onClick={() => datMo('ghi')}>Ghi phiếu chi {dinhDangTien(lech !== null && lech < 0 ? -lech : quen.soTien)}</Button><Button onClick={() => datBoQua(true)}>Không phải</Button></Flex>
              </Flex>
            </Vung>
          )}
        </Flex>
        <Vung ten="Số liệu trong ngày">
          <Dong dam a={`Doanh thu, ${d.soDon} đơn`} tien={d.doanhThu} />
          <Dong a={`Tiền thu vào, ${d.soPhieuThu} phiếu`} b={`+${dinhDangTien(d.thu)}`} mau={MAU.xanh} />
          <Dong a={`Tiền chi ra, ${d.soPhieuChi} phiếu`} b={d.chi ? `-${dinhDangTien(d.chi)}` : dinhDangTien(0)} mau={d.chi ? MAU.do : undefined} />
          <Dong a={`Khách ghi nợ, ${d.soDonNo} đơn`} tien={d.ghiNo} />
          <Dong dam a="Tổng quỹ cuối ngày" tien={d.cuoi.tongQuy} />
        </Vung>
        <Vung ten="Phần mềm đã kiểm tra" phai={<Link to="/bao-cao/kiem-tra">Xem cả bảng</Link>}>
          <Muc tot={lech === 0} ten={lech === null ? 'Chưa đếm tiền trong két' : lech === 0 ? 'Tiền đếm trong két khớp với sổ' : 'Tiền đếm trong két lệch với sổ'} so={dem === null ? '' : dinhDangTien(dem)} />
          <Muc tot={!d.nhap.length} ten={d.nhap.length ? 'Còn phiếu nháp' : 'Không còn phiếu nháp'} so={`${d.nhap.length} phiếu`} />
          <MucKiemXe k={d.kiemXe} />
          {d.kiemTra.filter((m) => m.ma !== 'ket').map((m) => <Muc key={m.ma} tot={m.khop} ten={m.khop ? `${m.ten} khớp nhau`.replace('liên tục khớp nhau', 'liên tục').replace('đã chốt khớp nhau', 'đã chốt không bị sửa') : `${m.ten}: ${m.ketQua.toLowerCase()}`} so={m.chiTiet} />)}
        </Vung>
      </Luoi>
      <Card title="Thu chi trong ngày"><BangPhieu phieu={d.phieu} /></Card>
      {mo === 'dat' && <HopDatMatKhau dong={() => datMo(null)} xong={() => datMo('chot')} />}
      {mo === 'chot' && <HopChot ngay={ngay} daChot={Boolean(d.so)} tienSo={d.ket.cuoi} tienDem={dem} doanhThu={d.doanhThu} tongQuy={d.cuoi.tongQuy} nguoiDem={d.nguoiDemGoiY} doiNgay={(v) => datQ({ ngay: v }, { replace: true })} dong={() => datMo(null)} xong={() => void di(`/so-ngay/${ngay}`)} ghiThieu={() => datMo('ghi')} />}
      {mo === 'ghi' && <HopGhiThieu ngay={ngay} soTien={lech !== null && lech < 0 ? -lech : (d.khoanQuen?.soTien ?? 0)} goiY={d.khoanQuen} dong={() => datMo(null)} />}
    </Trang>
  );
}

function DongTo({ menhGia, so, doi }: { menhGia: number; so: number | null; doi: (v: number | null) => void }) {
  const o = useChuSo({ giaTri: so, doi, kieu: 'so' });
  return (
    <tr>
      <td>{dinhDangTien(menhGia)}</td>
      <td><input {...o} className="o-so-to" aria-label={`Số tờ ${dinhDangTien(menhGia)}`} autoComplete="off" /></td>
      <td style={{ textAlign: 'right' }}>{dinhDangSo(menhGia * Math.max(0, so ?? 0))} đ</td>
    </tr>
  );
}
/** Kết quả kiểm xe trong ngày. Còn lệch vẫn chốt được. */
function MucKiemXe({ k }: { k: Du['kiemXe'] }) {
  if (!k) return <Muc tot={false} ten="Chưa kiểm xe trong ngày" so={<Link to="/xe-trong-gara/kiem-xe">Kiểm xe</Link>} />;
  const ke = `${gioCua(k.luc)}, ${k.khop} xe khớp`;
  if (k.chuaXuLy) return <Muc tot={false} ten={`Kiểm xe còn lệch ${k.chuaXuLy} xe, vẫn chốt được`} so={<Link to="/xe-trong-gara?muc=kiem">{k.khop} xe khớp</Link>} />;
  return <Muc tot ten={k.lech ? 'Kiểm xe, chỗ lệch đã xử lý xong' : 'Kiểm xe khớp với sổ'} so={ke} />;
}
const Muc = ({ tot, ten, so }: { tot: boolean; ten: string; so: ReactNode }) => (
  <Flex gap={10} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
    {tot ? <CheckCircleFilled aria-label="Đạt" style={{ color: '#389e0d', marginTop: 4, alignSelf: 'flex-start' }} /> : <ExclamationCircleFilled aria-label="Cần xem lại" style={{ color: MAU.cam, marginTop: 4, alignSelf: 'flex-start' }} />}
    <Text style={{ flex: 1 }}>{ten}</Text><Text strong style={{ textAlign: 'right', maxWidth: '55%' }}>{so}</Text>
  </Flex>
);
