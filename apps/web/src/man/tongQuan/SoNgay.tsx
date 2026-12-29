import { congNgay, dinhDangLuc, dinhDangNgay, dinhDangNgayNgan, dinhDangTien, gioCua, laNgay, ngayCua, tenGoi, thuongDau } from '@garapro/core';
import { LeftOutlined, LockFilled, LockOutlined, PlusOutlined, PrinterOutlined, RightOutlined, UnlockOutlined } from '@ant-design/icons';
import { Alert, Button, Flex, Result, Typography } from 'antd';
import { type ReactNode, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, Luoi, MAU, The, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormThu } from '../thuChi/FormThu.tsx';
import { BangDon, BangPhieu, type SoNgayDu, useSoNgay } from './chung.tsx';
import { HopChotLai, HopGhiThieu, HopMoKhoa } from './formChot.tsx';

const { Text } = Typography;
const Dai = ({ kieu, hinh, ten, noiDung }: { kieu: 'khoa' | 'mo' | 'chua'; hinh: ReactNode; ten: string; noiDung: string }) => {
  const m = { khoa: ['#f6ffed', '#b7eb8f', MAU.xanh], mo: ['#fff7e6', '#ffd591', MAU.cam], chua: ['#fffbe6', '#ffe58f', MAU.cam] }[kieu] as [string, string, string];
  return <Flex gap={12} align="center" style={{ background: m[0], border: `1px solid ${m[1]}`, borderRadius: 8, padding: '14px 20px' }}><span style={{ fontSize: 22, color: m[2] }}>{hinh}</span><div><b>{ten}</b><div>{noiDung}</div></div></Flex>;
};

/** Sổ của một ngày. Đã chốt thì mọi người chỉ xem, kế toán mở khóa mới sửa được. */
export function SoNgay() {
  const { ngay = '' } = useParams();
  const { homNay } = usePhien();
  const { data } = useSoNgay(laNgay(ngay) ? ngay : homNay);
  if (!laNgay(ngay) || ngay > homNay) return <Result status="404" title="Không có sổ của ngày này" extra={<Link to="/"><Button type="primary">Về Tổng quan</Button></Link>} />;
  return data ? <Xem key={ngay} d={data} /> : null;
}

function Xem({ d }: { d: SoNgayDu }) {
  const { homNay, laChu } = usePhien();
  const di = useNavigate();
  const { data: dm } = useDanhMuc();
  const [mo, datMo] = useState<'mo-khoa' | 'chot-lai' | 'chi' | 'thu' | null>(null);
  const { ngay, so, truocKhiSua: cu } = d;
  const n = dinhDangNgayNgan(ngay);
  const [truoc, sau] = [congNgay(ngay, -1), congNgay(ngay, 1)];
  const dangSua = so?.trangThai === 'dang_sua';
  const luc = so && `${gioCua(so.luc)}, ${dinhDangNgay(ngayCua(so.luc))}`;
  const khopDem = so?.tienDem === d.ket.cuoi;
  return (
    <Trang duong={[<Link key="t" to="/">Tổng quan</Link>]} ten={`Sổ ngày ${dinhDangNgay(ngay)}`}
      nut={
        <>
          <Button icon={<LeftOutlined aria-hidden />} onClick={() => void di(`/so-ngay/${truoc}`)}>{dinhDangNgayNgan(truoc)}</Button>
          <Button disabled={sau > homNay} onClick={() => void di(`/so-ngay/${sau}`)}>{dinhDangNgayNgan(sau)} <RightOutlined aria-hidden /></Button>
          <Button icon={<PrinterOutlined aria-hidden />} onClick={() => window.open(`/in/so-ngay/${ngay}`, '_blank')}>In sổ ngày</Button>
          {dangSua && <><Button icon={<PlusOutlined aria-hidden />} onClick={() => datMo('chi')}>Phiếu chi</Button><Button icon={<PlusOutlined aria-hidden />} onClick={() => datMo('thu')}>Phiếu thu</Button></>}
          {!laChu && (dangSua ? <Button type="primary" icon={<LockOutlined aria-hidden />} onClick={() => datMo('chot-lai')}>Chốt lại sổ</Button> : so ? <Button type="primary" icon={<UnlockOutlined aria-hidden />} onClick={() => datMo('mo-khoa')}>Mở khóa để sửa</Button> : <Button type="primary" icon={<LockOutlined aria-hidden />} onClick={() => void di(`/chot-so?ngay=${ngay}`)}>Chốt sổ</Button>)}
        </>
      }>
      {d.biSua.length > 0 && <Alert type="error" showIcon title={`Sổ ngày ${n} bị thay đổi sau khi chốt`} description={<><div>Dữ liệu bây giờ khác với bản chụp lúc kế toán chốt sổ. Có người đã sửa thẳng vào file dữ liệu.</div>{d.biSua.slice(0, 10).map((c) => <div key={c}>{c}</div>)}{d.biSua.length > 10 && <div>Và {d.biSua.length - 10} chỗ khác.</div>}</>} />}
      {!so && <Dai kieu="chua" hinh={<UnlockOutlined aria-hidden />} ten={`Sổ ngày ${n} chưa chốt`} noiDung="Kế toán đếm két rồi chốt sổ. Chưa chốt thì vẫn ghi, vẫn hủy phiếu của ngày này được." />}
      {so?.trangThai === 'da_chot' && <Dai kieu="khoa" hinh={<LockFilled aria-hidden />} ten={`Sổ đã chốt lúc ${luc}, người chốt ${so.nguoi}`} noiDung={laChu ? 'Sổ đã mã hóa. Bạn xem và in được, chỉ kế toán mới sửa được.' : 'Sổ đã mã hóa. Bạn là kế toán nên có thể mở khóa để sửa.'} />}
      {dangSua && <Dai kieu="mo" hinh={<UnlockOutlined aria-hidden />} ten={`Sổ ngày ${n} đang mở để sửa`} noiDung={`${tenGoi(so.moNguoi ?? '')} mở lúc ${so.moLuc ? dinhDangLuc(so.moLuc).split(', ').toReversed().join(', ') : ''}. Lý do: ${thuongDau((so.moLyDo ?? '').replace(/\.$/, ''))}. Sửa xong bấm Chốt lại sổ.`} />}
      <Luoi cot={4}>
        <The ten="Doanh thu" so={dinhDangTien(d.doanhThu)} phu={`${d.soDon} đơn${cu && cu.doanhThu !== d.doanhThu ? `, trước khi sửa ${dinhDangTien(cu.doanhThu)}` : ''}`} />
        <The ten="Tiền thu vào" so={dinhDangTien(d.thu)} mau={MAU.xanh} phu={`${d.soPhieuThu} phiếu thu${cu && cu.thu !== d.thu ? `, trước khi sửa ${dinhDangTien(cu.thu)}` : ''}`} />
        <The ten="Tiền chi ra" so={dinhDangTien(d.chi)} mau={MAU.do} phu={`${d.soPhieuChi} phiếu chi${cu && cu.chi !== d.chi ? `, trước khi sửa ${dinhDangTien(cu.chi)}` : ''}`} />
        <The ten="Tiền mặt cuối ngày" so={dinhDangTien(d.ket.cuoi)} phu={!so || so.tienDem === null ? 'Chưa đếm két' : khopDem ? 'Khớp với tiền đếm' : dangSua ? `Trước khi sửa ${dinhDangTien(so.tienDem)}` : `Đếm hôm chốt ${dinhDangTien(so.tienDem)}`} />
      </Luoi>
      <Vung ten="Đơn bán trong ngày"><BangDon don={d.don} traHang={d.traHang} trong="Ngày này không có đơn bán nào" /></Vung>
      <Vung ten="Thu chi trong ngày"><BangPhieu phieu={d.phieu} moi={so?.moLuc ?? null} /></Vung>
      {d.lichSu.length > 0 && (
        <Vung ten="Lịch sử sửa sổ ngày này">
          <Bang<SoNgayDu['lichSu'][number]> dataSource={d.lichSu} columns={[
            { title: 'Lúc', render: (_, x) => <span style={{ whiteSpace: 'nowrap' }}>{dinhDangLuc(x.luc)}</span> },
            { title: 'Ai', dataIndex: 'nguoi' },
            { title: 'Làm gì', dataIndex: 'viec' },
            { title: 'Trước và sau, lý do', render: (_, x) => <>{x.truocSau}{x.lyDo && <div><Text type="secondary">Lý do: {x.lyDo}</Text></div>}</> },
          ]} />
        </Vung>
      )}
      {mo === 'mo-khoa' && <HopMoKhoa ngay={ngay} dong={() => datMo(null)} xong={(x) => { datMo(null); if (x !== ngay) void di(`/so-ngay/${x}`); }} />}
      {mo === 'chot-lai' && so && <HopChotLai ngay={ngay} ket={d.ket.cuoi} tienDem={so.tienDem} dong={() => datMo(null)} />}
      {mo === 'chi' && <HopGhiThieu ngay={ngay} soTien={null as never} goiY={null} dong={() => datMo(null)} />}
      {mo === 'thu' && dm && <FormThu dm={dm} ngay={ngay} dong={() => datMo(null)} />}
    </Trang>
  );
}
