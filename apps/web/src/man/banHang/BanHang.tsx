import { dinhDangNgay, dinhDangSoLuong, dinhDangTien, khopTim, LOAI_KHACH, QtHangLoi, thangCua, thuongDau, TRANG_THAI_DON, type TrangThaiDon, XU_LY_HANG_LOI, type XuLyHangLoi } from '@garapro/core';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, App, Button, Card, DatePicker, Flex, Input, Select, Tabs, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { lay } from '../../chung/api.ts';
import { CacBanNhap } from '../../chung/banNhap.tsx';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { chonQuySoDu, type DanhMuc, tuBang, useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, BienSo, cotTien, Dong, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { TheDon } from '../baoGia/chung.tsx';
import { HopHoanCoc } from '../baoGia/hopKhach.tsx';
import { HanTra } from '../congNo/CongNo.tsx';
import { type CocKhach, type DonTom, quyThu } from './chung.tsx';

type DonDs = DonTom & { trongThang: boolean };
type ChoDon = { id: number; so: string; bienSo: string; tong: number };
type HangLoi = { id: number; matHangId: number; soLuong: number; giaVon: number; nccId: number; cach: XuLyHangLoi | null; ma: string; ten: string; dvt: string; ncc: string; phieu: string; lyDo: string; ngay: string; donId: number; don: string; noNcc: number };
const TAB: [string, string, TrangThaiDon][] = [['cho-thu', 'Chờ thu tiền', 'cho_thu'], ['con-no', 'Còn nợ', 'con_no'], ['thu-du', 'Đã thu đủ', 'thu_du'], ['da-huy', 'Đã hủy', 'da_huy']];
const MOI_LAN = 20;

export function BanHang() {
  const { homNay } = usePhien();
  const di = useNavigate();
  const [thang, datThang] = useState(thangCua(homNay));
  const { data } = useQuery({ queryKey: ['don-ban', thang], queryFn: () => lay<{ ds: DonDs[]; choDon: ChoDon[] }>(`/don-ban?thang=${thang}`) });
  const { data: coc } = useQuery({ queryKey: ['coc'], queryFn: () => lay<CocKhach[]>('/coc') });
  const { data: loi } = useQuery({ queryKey: ['hang-loi'], queryFn: () => lay<HangLoi[]>('/hang-loi') });
  const { data: dm } = useDanhMuc();
  const [muc, datMuc] = useState('tat-ca');
  const [tim, datTim] = useState('');
  const [loai, datLoai] = useState('moi');
  const [so, datSo] = useState(MOI_LAN);
  const [hoan, datHoan] = useState<CocKhach | null>(null);
  const [xuLy, datXuLy] = useState<HangLoi | null>(null);
  const tatCa = data?.ds ?? [];
  const trong = (t: TrangThaiDon) => tatCa.filter((d) => d.trangThai === t);
  const theo = TAB.find((t) => t[0] === muc)?.[2];
  const loc = (theo ? trong(theo) : tatCa).filter((d) => (loai === 'moi' || d.loaiKhach === loai) && khopTim(`${d.so} ${d.bienSo ?? ''} ${d.khach} ${d.congTy ?? ''}`, tim));
  const conCoc = (coc ?? []).filter((c) => c.con > 0);
  const choTra = (loi ?? []).filter((l) => !l.cach);
  const laDon = muc !== 'coc' && muc !== 'hang-loi';
  return (
    <Trang ten="Bán hàng, xuất kho" nut={<><Button onClick={() => void di('/bao-gia')}>Tạo từ báo giá</Button><Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => void di('/ban-hang/ban-le')}>Tạo đơn bán lẻ</Button></>}>
      {(data?.choDon.length ?? 0) > 0 && (
        <Alert type="info" showIcon title={`${data?.choDon.length} xe đã làm xong, chưa tạo đơn bán`}
          description={<Flex vertical gap={4}>{data?.choDon.map((c) => <span key={c.id}><BienSo so={c.bienSo} /> {c.so}, {dinhDangTien(c.tong)}. <Link to={`/ban-hang/tu-bao-gia/${c.id}`}>Tạo đơn bán</Link></span>)}</Flex>} />
      )}
      <CacBanNhap loai="don_ban" tieuDe="Đơn bán đang nhập dở" duong={(n) => `/ban-hang/tu-bao-gia/${n.duLieu.baoGiaId}?nhap=${n.id}`} />
      <CacBanNhap loai="don_ban_le" tieuDe="Đơn bán lẻ đang nhập dở" duong={(n) => `/ban-hang/ban-le?nhap=${n.id}`} />
      <Card styles={{ body: { paddingTop: 8 } }}>
        <Tabs activeKey={muc} onChange={(k) => { datMuc(k); datSo(MOI_LAN); }}
          items={[{ key: 'tat-ca', label: `Tất cả (${tatCa.length})` }, ...TAB.map(([key, ten, t]) => ({ key, label: `${ten} (${trong(t).length})` })), { key: 'coc', label: `Tiền cọc (${conCoc.length})` }, { key: 'hang-loi', label: `Hàng lỗi chờ trả (${choTra.length})` }]} />
        {laDon && (
          <>
            <Flex gap={12} wrap style={{ marginBottom: 16 }}>
              <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm biển số, khách, mã phiếu" aria-label="Tìm đơn bán" value={tim} onChange={(e) => datTim(e.target.value)} style={{ maxWidth: 320 }} />
              <Select aria-label="Loại khách" value={loai} onChange={datLoai} style={{ width: 170 }} options={[{ value: 'moi', label: 'Mọi loại khách' }, ...tuBang(LOAI_KHACH)]} />
              <DatePicker picker="month" aria-label="Tháng" allowClear={false} format="[Tháng] M/YYYY" value={dayjs(`${thang}-01`)} onChange={(d) => { if (d) datThang(d.format('YYYY-MM')); datSo(MOI_LAN); }} />
            </Flex>
            <Bang<DonDs> loading={!data} dataSource={loc.slice(0, so)} rowClassName={(d) => (d.trangThai === 'da_huy' ? 'da-huy' : '')} locale={{ emptyText: tim ? 'Không tìm thấy' : 'Chưa có đơn bán nào' }}
              columns={[
                { title: 'Đơn', render: (_, d) => <Link to={`/ban-hang/${d.id}`}>{d.so}</Link> }, { title: 'Ngày', render: (_, d) => dinhDangNgay(d.ngay) }, { title: 'Biển số', render: (_, d) => <BienSo so={d.bienSo} /> },
                { title: 'Khách', render: (_, d) => <Flex vertical><span>{d.khach}</span>{d.congTy && <Typography.Text type="secondary" style={{ fontSize: 13 }}>{d.congTy}</Typography.Text>}</Flex> },
                cotTien('Tổng đơn', (d) => d.tong), cotTien('Còn phải thu', (d) => (d.conNo ? d.conNo : null), () => MAU.cam),
                { title: 'Trạng thái', render: (_, d) => <Flex vertical gap={2} align="flex-start"><TheDon t={d.trangThai} ten={TRANG_THAI_DON[d.trangThai]} />{d.trangThai === 'con_no' && <HanTra han={d.hanTra} homNay={homNay} />}</Flex> },
                { title: 'Giao xe', render: (_, d) => (!d.bienSo || d.trangThai === 'da_huy' ? '' : d.daGiao ? <span style={{ color: MAU.xanh }}>Đã giao</span> : 'Chưa giao') },
                { title: '', align: 'right', render: (_, d) => d.trangThai === 'cho_thu' && <Button size="small" type="primary" onClick={() => void di(`/ban-hang/${d.id}?thu=1`)}>Thu tiền</Button> },
              ]} />
            {loc.length > 0 && <Flex justify="space-between" style={{ marginTop: 12 }}><Typography.Text type="secondary">Đang xem {Math.min(so, loc.length)} trên {loc.length} đơn</Typography.Text>{so < loc.length && <Button type="link" size="small" onClick={() => datSo(so + MOI_LAN)}>Xem thêm</Button>}</Flex>}
          </>
        )}
        {muc === 'coc' && (
          <Bang<CocKhach> rowKey="khoanId" dataSource={conCoc} locale={{ emptyText: 'Không còn tiền cọc nào' }}
            columns={[{ title: 'Khách', dataIndex: 'khach' }, { title: 'Phiếu thu', dataIndex: 'so' }, { title: 'Báo giá', render: (_, c) => (c.baoGiaId ? <Link to={`/bao-gia/${c.baoGiaId}`}>{c.baoGia}</Link> : 'Tiền trả thừa giữ lại') }, cotTien('Còn giữ', (c) => c.con), { title: '', align: 'right', render: (_, c) => <Button size="small" onClick={() => datHoan(c)}>Hoàn cọc</Button> }]} />
        )}
        {muc === 'hang-loi' && (
          <Bang<HangLoi> dataSource={loi ?? []} locale={{ emptyText: 'Không có hàng lỗi nào chờ trả' }}
            columns={[
              { title: 'Hàng lỗi', render: (_, l) => `${l.ma}, ${thuongDau(l.ten)}` }, { title: 'SL', align: 'right', render: (_, l) => `${dinhDangSoLuong(l.soLuong)} ${l.dvt.toLowerCase()}` }, { title: 'Nhà cung cấp', dataIndex: 'ncc' },
              { title: 'Từ phiếu', render: (_, l) => <><Link to={`/ban-hang/${l.donId}`}>{l.don}</Link>, {l.phieu}, {dinhDangNgay(l.ngay)}</> }, cotTien('Giá vốn', (l) => Math.round((l.soLuong * l.giaVon) / 1000)),
              { title: '', align: 'right', render: (_, l) => (l.cach ? <Typography.Text type="secondary">{XU_LY_HANG_LOI[l.cach]}</Typography.Text> : <Button size="small" type="primary" onClick={() => datXuLy(l)}>Trả nhà cung cấp</Button>) },
            ]} />
        )}
      </Card>
      {hoan && dm && <HopHoanCoc coc={[hoan]} ten={hoan.khach} dm={dm} dong={() => datHoan(null)} />}
      {xuLy && dm && <FormHangLoi l={xuLy} dm={dm} dong={() => datXuLy(null)} />}
    </Trang>
  );
}

type NoNcc = { khoanId: number; gocSo: string; hanTra: string | null; con: number };
/** Hàng lỗi khách trả: nhà cung cấp đổi cái mới, trừ nợ, trả tiền, hoặc không nhận. */
function FormHangLoi({ l, dm, dong }: { l: HangLoi; dm: DanhMuc; dong: () => void }) {
  const { notification } = App.useApp();
  const { data: ncc } = useQuery({ queryKey: ['ncc', String(l.nccId)], queryFn: () => lay<{ no: NoNcc[] }>(`/ncc/chi-tiet?id=${l.nccId}`) });
  const giaTri = Math.round((l.soLuong * l.giaVon) / 1000);
  const f = useBieuMau({
    schema: QtHangLoi,
    dau: { id: l.id, cach: null as never, khoanId: null, quyId: null },
    duong: '/hang-loi/xu-ly',
    xong: () => { notification.success({ title: `Đã ghi ${thuongDau(l.ten)} trả ${l.ncc}` }); dong(); },
  });
  return (
    <HopForm f={f} ten="Trả hàng lỗi cho nhà cung cấp" nut="Xác nhận" dong={dong} rong={520}>
      <span>{dinhDangSoLuong(l.soLuong)} {l.dvt.toLowerCase()} {thuongDau(l.ten)}, {l.ncc}. Giá vốn {dinhDangTien(giaTri)}.</span>
      <O f={f} o="cach" nhan="Nhà cung cấp xử lý" batBuoc kieu="chon" luaChon={tuBang(XU_LY_HANG_LOI)} />
      {f.gt.cach === 'tru_no' && <O f={f} o="khoanId" nhan="Trừ vào phiếu mua" batBuoc kieu="chon" luaChon={(ncc?.no ?? []).map((k) => ({ value: k.khoanId, label: `${k.gocSo}, còn nợ ${dinhDangTien(k.con)}` }))} />}
      {f.gt.cach === 'nhan_tien' && <O f={f} o="quyId" nhan="Nhận vào quỹ" batBuoc kieu="chon" luaChon={chonQuySoDu(quyThu(dm))} />}
      {f.gt.cach === 'doi' && <Dong a="Kho tăng" b={`${dinhDangSoLuong(l.soLuong)} ${l.dvt.toLowerCase()}`} />}
      {f.gt.cach === 'bo' && <Typography.Text type="secondary">Gara chịu {dinhDangTien(giaTri)}, đã tính vào hao hụt.</Typography.Text>}
    </HopForm>
  );
}
