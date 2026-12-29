import {
  congNgay, congThang, cuoiThang, dauThang, dinhDangNgay, dinhDangNgayDay, dinhDangNgayNgan, dinhDangTien, gioCua, LOC_KHACH, LOC_NHOM, LOC_TRA, type LocKhach, type LocNhom, type LocTra, phanTramDoi, tenThu, thangCua, thuongDau, vietThang,
} from '@garapro/core';
import { FilterOutlined, LeftOutlined, LockFilled, LockOutlined, PlusOutlined, PrinterOutlined, RightOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, DatePicker, Flex, Segmented, Select, Typography } from 'antd';
import dayjs from 'dayjs';
import { type ReactNode, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { hoi, lay } from '../../chung/api.ts';
import { BieuDoCot } from '../../chung/bieuDo.tsx';
import { tuBang } from '../../chung/danhMuc.ts';
import { Bang, cotTien, Luoi, MAU, The, Vung } from '../../chung/hienThi.tsx';
import { type Ky, laNgaySai, OKhoangNgay, ONgay, OThang } from '../../chung/oNgay.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { ChoDuyet } from '../ChoDuyet.tsx';
import { NhacDinhKy } from '../thuChi/DinhKy.tsx';
import { useSoXe } from '../xeTrongGara/chung.tsx';
import { BangDon, BangPhieu, type DonKy, type SoCuaNgay, TheTrangThai, type Tong, type TrangThaiSo, useNhacViec } from './chung.tsx';

const { Text } = Typography;
const KIEU = { ngay: 'Ngày', thang: 'Tháng', nam: 'Năm', khoang: 'Khoảng ngày' } as const;
type Kieu = keyof typeof KIEU;
type BoLoc = { nhom: LocNhom; khach: LocKhach; tra: LocTra };

/** Màn đầu tiên: số liệu theo ngày, tháng, năm hoặc khoảng ngày. Mọi lựa chọn nằm trên đường dẫn nên quay lại vẫn còn. */
export function TongQuan() {
  const { homNay } = usePhien();
  const di = useNavigate();
  const [q, datQ] = useSearchParams();
  const kieu = (q.get('xem') as Kieu | null) ?? 'ngay';
  const ngay = q.get('ngay') ?? homNay;
  const thang = q.get('thang') ?? thangCua(ngay);
  const nam = q.get('nam') ?? thang.slice(0, 4);
  const khoang: Ky = { tu: q.get('tu') ?? congNgay(homNay, -9), den: q.get('den') ?? homNay };
  const loc: BoLoc = { nhom: (q.get('nhom') as LocNhom | null) ?? 'tat_ca', khach: (q.get('khach') as LocKhach | null) ?? 'tat_ca', tra: (q.get('tra') as LocTra | null) ?? 'tat_ca' };
  const doi = (moi: Record<string, string | null>) => datQ((cu) => { const m = new URLSearchParams(cu); for (const [k, v] of Object.entries(moi)) if (v && v !== 'tat_ca') m.set(k, v); else m.delete(k); return m; });
  const dangLoc = [loc.nhom !== 'tat_ca' && thuongDau(LOC_NHOM[loc.nhom]), loc.khach !== 'tat_ca' && `khách ${thuongDau(LOC_KHACH[loc.khach]).replace('khách ', '')}`, loc.tra !== 'tat_ca' && thuongDau(LOC_TRA[loc.tra])].filter(Boolean) as string[];
  const ky: Ky = kieu === 'ngay' ? { tu: ngay, den: ngay } : kieu === 'thang' ? { tu: dauThang(thang), den: cuoiThang(thang) } : kieu === 'nam' ? { tu: `${nam}-01-01`, den: `${nam}-12-31` } : khoang;
  const buoc = (n: number) => {
    if (kieu === 'ngay') doi({ ngay: congNgay(ngay, n) });
    if (kieu === 'thang') doi({ thang: congThang(thang, n) });
    if (kieu === 'nam') doi({ nam: String(Number(nam) + n) });
  };
  const toi = kieu === 'ngay' ? ngay >= homNay : kieu === 'thang' ? thang >= thangCua(homNay) : nam >= homNay.slice(0, 4);
  const loi = { ngay: 'Hôm nay', thang: 'Tháng này', nam: 'Năm nay', khoang: '' }[kieu];
  const chon = kieu === 'ngay' ? <ChonNgaySo ngay={ngay} doi={(v) => doi({ ngay: v })} />
    : kieu === 'thang' ? <OThang allowClear={false} giaTri={thang} doi={(v) => v && doi({ thang: v })} style={{ width: 160 }} />
    : kieu === 'nam' ? <ChonNam nam={nam} doi={(v) => doi({ nam: v })} /> : <OKhoangNgay nhan="Khoảng ngày" ky={khoang} doi={(k) => doi({ tu: k.tu, den: k.den })} />;
  return (
    <Trang ten="Tổng quan" nut={<><Button onClick={() => void di('/bao-gia/lap')}>Lập báo giá</Button><Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => void di('/ban-hang')}>Bán hàng</Button></>}>
      <ChoDuyet />
      <Card size="small" styles={{ body: { padding: '12px 16px' } }}>
        <Flex vertical gap={12}>
          <Flex gap={12} align="center" wrap>
            <Segmented<Kieu> aria-label="Xem theo" value={kieu} options={Object.entries(KIEU).map(([value, label]) => ({ value: value as Kieu, label }))} onChange={(v) => doi({ xem: v === 'ngay' ? null : v })} />
            <Flex gap={4}>
              {kieu !== 'khoang' && <Button icon={<LeftOutlined aria-hidden />} aria-label="Trước" onClick={() => buoc(-1)} />}
              {chon}
              {kieu !== 'khoang' && <Button icon={<RightOutlined aria-hidden />} aria-label="Sau" disabled={toi} onClick={() => buoc(1)} />}
            </Flex>
            {loi && <Button onClick={() => doi({ ngay: null, thang: null, nam: null })}>{loi}</Button>}
            <div style={{ flex: 1 }} />
            {kieu === 'ngay' && <SoCuaNgayNay ngay={ngay} />}
            {kieu === 'thang' && <DaChot thang={thang} />}
          </Flex>
          <Flex gap={12} align="center" wrap>
            <FilterOutlined aria-hidden style={{ color: MAU.xam }} />
            <Select aria-label="Lọc loại doanh thu" value={loc.nhom} options={tuBang(LOC_NHOM)} onChange={(v) => doi({ nhom: v })} style={{ width: 190 }} />
            <Select aria-label="Lọc khách" value={loc.khach} options={tuBang(LOC_KHACH)} onChange={(v) => doi({ khach: v })} style={{ width: 150 }} />
            <Select aria-label="Lọc cách trả tiền" value={loc.tra} options={tuBang(LOC_TRA)} onChange={(v) => doi({ tra: v })} style={{ width: 180 }} />
            {dangLoc.length > 0 && <><Text type="secondary">Đang lọc: {dangLoc.join(', ')}</Text><Button type="link" style={{ padding: 0 }} onClick={() => doi({ nhom: null, khach: null, tra: null })}>Bỏ lọc</Button></>}
          </Flex>
        </Flex>
      </Card>
      {dangLoc.length || kieu === 'khoang' ? <TheoLoc ky={ky} loc={loc} /> : kieu === 'ngay' ? <TheoNgay ngay={ngay} mo={(v) => doi({ ngay: v })} /> : kieu === 'thang' ? <TheoThang thang={thang} mo={(v) => doi({ xem: null, ngay: v, thang: null })} /> : <TheoNam nam={nam} mo={(v) => doi({ xem: 'thang', thang: v, nam: null })} />}
    </Trang>
  );
}

/** Lịch chọn ngày, ngày đã chốt có hình khóa. */
function ChonNgaySo({ ngay, doi }: { ngay: string; doi: (v: string) => void }) {
  const [thang, datThang] = useState(thangCua(ngay));
  const { data } = useQuery({ queryKey: ['chot-so', 'lich', thang], queryFn: () => lay<{ ngay: string; trangThai: TrangThaiSo }[]>(hoi('/chot-so/lich', { thang })) });
  const da = new Set((data ?? []).filter((x) => x.trangThai === 'da_chot').map((x) => x.ngay));
  return (
    <ONgay aria-label="Chọn ngày xem" allowClear={false} giaTri={ngay} doi={(v) => v && !laNgaySai(v) && doi(v)} style={{ width: 150 }}
      onPanelChange={(d) => datThang(d.format('YYYY-MM'))} onOpenChange={(m) => m && datThang(thangCua(ngay))}
      cellRender={(d, { type, originNode }) => (type === 'date' ? <div className="ant-picker-cell-inner o-lich">{dayjs(d).date()}{da.has(dayjs(d).format('YYYY-MM-DD')) && <LockFilled className="khoa" aria-label="Đã chốt sổ" />}</div> : originNode)}
      renderExtraFooter={() => <Flex gap={16} style={{ padding: '6px 0', lineHeight: '20px' }}><span><LockFilled style={{ fontSize: 11, color: MAU.xanh }} aria-hidden /> <Text type="secondary">Đã chốt sổ</Text></span></Flex>} />
  );
}
function ChonNam({ nam, doi }: { nam: string; doi: (v: string) => void }) {
  const v = useMemo(() => dayjs(`${nam}-01-01`), [nam]);
  return <DatePicker aria-label="Chọn năm" picker="year" allowClear={false} value={v} format="[Năm] YYYY" onChange={(d) => d && doi(d.format('YYYY'))} style={{ width: 130 }} />;
}

function SoCuaNgayNay({ ngay }: { ngay: string }) {
  const { laChu, homNay } = usePhien();
  const { data } = useNgay(ngay);
  const di = useNavigate();
  if (!data || ngay > homNay) return null;
  return <Flex gap={12} align="center"><TheTrangThai so={data.so} />{data.so ? <Button onClick={() => void di(`/so-ngay/${ngay}`)}>Xem sổ ngày</Button> : !laChu && <Button icon={<LockOutlined aria-hidden />} onClick={() => void di(`/chot-so?ngay=${ngay}`)}>Chốt sổ ngày này</Button>}</Flex>;
}
const DaChot = ({ thang }: { thang: string }) => {
  const { data } = useThang(thang);
  return data ? <Text type="secondary">Đã chốt {data.daChot} trên {data.ngayLam} ngày làm việc</Text> : null;
};

// ---------- Theo ngày
type NgayDu = SoCuaNgay & { homTruoc: number; bieuDo: { ngay: string; doanhThu: number }[] };
const useNgay = (ngay: string) => useQuery({ queryKey: ['tong-quan', 'ngay', ngay], queryFn: () => lay<NgayDu>(hoi('/tong-quan/ngay', { ngay })), placeholderData: (cu) => cu });
function TheoNgay({ ngay, mo }: { ngay: string; mo: (ngay: string) => void }) {
  const { homNay } = usePhien();
  const { data: d } = useNgay(ngay);
  const nay = ngay === homNay;
  const so = (n: number | undefined) => dinhDangTien(n ?? 0);
  return (
    <>
      <Luoi cot={4}>
        <The ten="Doanh thu trong ngày" so={so(d?.doanhThu)} phu={`${d?.soDon ?? 0} đơn. ${nay ? 'Hôm qua' : 'Hôm trước'} ${so(d?.homTruoc)}`} />
        <The ten="Tiền thu vào" so={so(d?.thu)} phu={`${d?.soPhieuThu ?? 0} phiếu thu`} mau={MAU.xanh} />
        <The ten="Tiền chi ra" so={so(d?.chi)} phu={`${d?.soPhieuChi ?? 0} phiếu chi`} mau={MAU.do} />
        <The ten={nay ? 'Khách ghi nợ hôm nay' : 'Khách ghi nợ trong ngày'} so={so(d?.ghiNo)} phu={`${d?.soDonNo ?? 0} đơn chưa trả hết`} mau={MAU.cam} />
      </Luoi>
      <Card size="small" styles={{ body: { padding: '12px 0' } }}>
        <div className="dai-so">
          {([[nay ? 'Tổng quỹ hiện có' : 'Tổng quỹ cuối ngày', d?.cuoi.tongQuy], [nay ? 'Tiền mặt trong két' : 'Tiền mặt cuối ngày', d?.cuoi.ket], ['Khách còn nợ', d?.cuoi.khachNo, MAU.cam], ['Gara nợ nhà cung cấp', d?.cuoi.noNcc, MAU.do]] as [string, number | undefined, string?][]).map(([ten, v, mau]) => (
            <Flex vertical key={ten}><Text type="secondary">{ten}</Text><b style={{ fontSize: 18, color: mau }}>{so(v)}</b></Flex>
          ))}
        </div>
      </Card>
      {nay && <TheXeTrongGara />}
      <div className="hai-cot" style={{ '--rong': '400px', alignItems: 'stretch' } as React.CSSProperties}>
        <Card title="Doanh thu 14 ngày gần nhất" extra={<Text type="secondary">Bấm vào cột để xem ngày đó</Text>} style={{ minWidth: 0 }}>
          <BieuDoCot ten="Doanh thu 14 ngày gần nhất" dangXem={ngay} bam={mo} cot={(d?.bieuDo ?? []).map((x) => ({ ma: x.ngay, nhan: dinhDangNgayNgan(x.ngay), day: `${tenThu(x.ngay)}, ${dinhDangNgayNgan(x.ngay)}`, gia: x.doanhThu }))} />
        </Card>
        <NhacHomNay />
      </div>
      <Vung ten="Đơn bán trong ngày"><BangDon don={d?.don} traHang={d?.traHang} trong="Ngày này chưa có đơn bán nào" /></Vung>
      <Vung ten="Thu chi trong ngày" phai={<Link to="/quy-tien/thu-chi">Mở sổ thu chi</Link>}><BangPhieu phieu={d?.phieu} /></Vung>
    </>
  );
}
/** Bấm vào số nào thì mở đúng danh sách đó. */
function TheXeTrongGara() {
  const { data: d } = useSoXe();
  const o: [string, string, string, string, string?][] = [
    ['Còn trong gara', `${d?.con ?? 0} xe`, d?.raTam ? `${d.raTam} xe ra tạm` : '', '/xe-trong-gara'],
    ['Vào hôm nay', `${d?.vao ?? 0} xe`, '', '/xe-trong-gara?muc=vao-ra'],
    ['Ra hôm nay', `${d?.ra ?? 0} xe`, '', '/xe-trong-gara?muc=vao-ra'],
    ['Đã ra, chưa trả tiền', dinhDangTien(d?.chuaTra.tien ?? 0), d?.chuaTra.xe ? `${d.chuaTra.xe} xe` : '', '/xe-trong-gara?muc=chua-tra', MAU.cam],
  ];
  return (
    <Card size="small" title="Xe trong gara" styles={{ body: { padding: '12px 0' } }}>
      <div className="dai-so">
        {o.map(([ten, so, phu, duong, mau]) => <Link key={ten} to={duong} className="o-bam"><Text type="secondary">{ten}</Text><b style={{ fontSize: 18, color: mau }}>{so}{phu && <Text type="secondary" style={{ fontSize: 13, fontWeight: 400, marginLeft: 8 }}>{phu}</Text>}</b></Link>)}
      </div>
    </Card>
  );
}
function NhacHomNay() {
  const { data } = useNhacViec();
  const di = useNavigate();
  return (
    <Flex vertical gap={16} style={{ minWidth: 0 }}>
      <Card title="Nhắc việc hôm nay" style={{ flex: 1 }} styles={{ body: { paddingTop: 4, paddingBottom: 4 } }}>
        {data?.map((n, i) => (
          <Flex key={n.ma} align="center" gap={12} style={{ padding: '11px 0', borderTop: i ? '1px solid #f0f0f0' : 0 }}><span style={{ flex: 1 }}>{n.cau}</span><Button size="small" onClick={() => void di(n.duong)}>{n.nut}</Button></Flex>
        ))}
        {data && !data.length && <div style={{ padding: '14px 0' }}><Text type="secondary">Không có việc nào cần nhắc.</Text></div>}
      </Card>
      <NhacDinhKy ten="Khoản chi sắp đến hạn" />
    </Flex>
  );
}

// ---------- Theo tháng
type DongNgay = Tong & { ngay: string; so: { trangThai: TrangThaiSo; luc: number; soLanSua: number } | null };
type ThangDu = { thang: string; tong: Tong; ngay: DongNgay[]; daChot: number; ngayLam: number; laiRong: number; thangTruoc: number };
const useThang = (thang: string) => useQuery({ queryKey: ['tong-quan', 'thang', thang], queryFn: () => lay<ThangDu>(hoi('/tong-quan/thang', { thang })), placeholderData: (cu) => cu });
const LOC_SO = { tat_ca: 'Mọi trạng thái sổ', chua: 'Chưa chốt sổ', da_chot: 'Đã chốt sổ', dang_sua: 'Đang mở để sửa' } as const;
const soVoi = (nay: number, truoc: number, ten: string) => { const p = phanTramDoi(nay, truoc); return p === null ? `${ten.replace('t', 'T')} chưa có số` : p === '0%' ? `Bằng ${ten}` : `${p} so với ${ten}`; };
function TheoThang({ thang, mo }: { thang: string; mo: (ngay: string) => void }) {
  const { homNay, laChu } = usePhien();
  const { data: d } = useThang(thang);
  const di = useNavigate();
  const [loc, datLoc] = useState<keyof typeof LOC_SO>('tat_ca');
  const theo = new Map(d?.ngay.map((n) => [n.ngay, n.doanhThu]));
  const cacNgay = Array.from({ length: Number(cuoiThang(thang).slice(8)) }, (_, i) => congNgay(dauThang(thang), i));
  const ds = (d?.ngay ?? []).filter((n) => loc === 'tat_ca' || (loc === 'chua' ? !n.so : n.so?.trangThai === loc));
  const truoc = vietThang(congThang(thang, -1));
  return (
    <>
      <Luoi cot={4}>
        <The ten={`Doanh thu ${vietThang(thang)}`} so={dinhDangTien(d?.tong.doanhThu ?? 0)} phu={soVoi(d?.tong.doanhThu ?? 0, d?.thangTruoc ?? 0, truoc)} />
        <The ten="Tiền thu vào" so={dinhDangTien(d?.tong.thu ?? 0)} phu="Gồm cả khách trả nợ cũ" mau={MAU.xanh} />
        <The ten="Tiền chi ra" so={dinhDangTien(d?.tong.chi ?? 0)} phu={`Gồm cả trả lương ${truoc}`} mau={MAU.do} />
        <The ten="Lãi ròng" so={dinhDangTien(d?.laiRong ?? 0)} phu={<Link to={`/bao-cao?thang=${thang}`}>Xem chi tiết ở Báo cáo</Link>} />
      </Luoi>
      <Card title="Doanh thu từng ngày trong tháng" extra={<Text type="secondary">Trung bình {dinhDangTien(d?.ngayLam ? Math.round(d.tong.doanhThu / d.ngayLam / 1000) * 1000 : 0)} mỗi ngày làm việc</Text>}>
        <BieuDoCot ten="Doanh thu từng ngày trong tháng" cao={210} dangXem={thang === thangCua(homNay) ? homNay : undefined} bam={mo} cot={cacNgay.map((n) => ({ ma: n, nhan: String(Number(n.slice(8))), day: `${tenThu(n)}, ${dinhDangNgayNgan(n)}`, gia: theo.get(n) ?? 0 }))} />
      </Card>
      <Vung ten="Sổ từng ngày" phai={<Flex gap={8} wrap><Select aria-label="Lọc trạng thái sổ" value={loc} options={tuBang(LOC_SO)} onChange={datLoc} style={{ width: 180 }} /><Button href={`/api${hoi('/tong-quan/thang/excel', { thang })}`}>Xuất Excel</Button></Flex>}>
        <Bang<DongNgay> rowKey="ngay" loading={!d} dataSource={ds} locale={{ emptyText: 'Không có ngày nào' }}
          pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true, showTotal: (tong, [a, b]) => `${b - a + 1} trên ${tong} ngày làm việc` }}
          columns={[
            { title: 'Ngày', render: (_, n) => <Button type="link" style={{ padding: 0 }} onClick={() => mo(n.ngay)}>{dinhDangNgay(n.ngay)}</Button> },
            { title: 'Số đơn', align: 'right', dataIndex: 'soDon' },
            { title: 'Doanh thu', align: 'right', render: (_, n) => <b>{dinhDangTien(n.doanhThu)}</b> },
            cotTien('Tiền thu', (n) => n.thu),
            cotTien('Tiền chi', (n) => n.chi),
            { title: 'Sổ ngày', render: (_, n) => <Flex gap={8} align="center"><TheTrangThai so={n.so} />{n.so && <Text type="secondary">{gioCua(n.so.luc)}{n.so.soLanSua > 0 && ` sửa ${n.so.soLanSua} lần`}</Text>}</Flex> },
            { title: '', align: 'right', render: (_, n) => (n.so || laChu ? <Link to={`/so-ngay/${n.ngay}`}>Xem sổ</Link> : <Button size="small" onClick={() => void di(`/chot-so?ngay=${n.ngay}`)}>Chốt sổ</Button>) },
          ]} />
      </Vung>
    </>
  );
}

// ---------- Theo năm
type ThangTom = Tong & { thang: string };
function TheoNam({ nam, mo }: { nam: string; mo: (thang: string) => void }) {
  const { homNay } = usePhien();
  const { data: d } = useQuery({ queryKey: ['tong-quan', 'nam', nam], queryFn: () => lay<{ thang: ThangTom[]; tong: Tong; thang12Truoc: number | null }>(hoi('/tong-quan/nam', { nam })), placeholderData: (cu) => cu });
  const ds = d?.thang ?? [];
  const theo = new Map(ds.map((t) => [t.thang, t.doanhThu]));
  const xep = ds.toSorted((a, b) => b.doanhThu - a.doanhThu);
  const phan = (n: number) => (d?.tong.doanhThu ? `${Math.round((n / d.tong.doanhThu) * 100)}% doanh thu` : '');
  const so = (n: number | undefined) => dinhDangTien(n ?? 0);
  return (
    <>
      <Luoi cot={4}>
        <The ten={`Doanh thu năm ${nam}`} so={so(d?.tong.doanhThu)} phu={`${ds.length} tháng`} />
        <The ten="Dịch vụ, công thợ" so={so(d?.tong.dichVu)} phu={phan(d?.tong.dichVu ?? 0)} />
        <The ten="Phụ tùng, vật tư" so={so(d?.tong.phuTung)} phu={phan(d?.tong.phuTung ?? 0)} />
        <The ten="Trung bình một tháng" so={so(ds.length ? Math.round((d?.tong.doanhThu ?? 0) / ds.length) : 0)} phu={xep.length > 1 ? `Cao nhất ${vietThang(xep[0]?.thang ?? '')}, thấp nhất ${vietThang(xep.at(-1)?.thang ?? '')}` : ''} />
      </Luoi>
      <Card title="Doanh thu từng tháng" extra={<Text type="secondary">Bấm vào cột để xem tháng đó</Text>}>
        <BieuDoCot ten="Doanh thu từng tháng" cao={210} dangXem={nam === homNay.slice(0, 4) ? thangCua(homNay) : undefined} bam={mo} cot={Array.from({ length: 12 }, (_, i) => `${nam}-${String(i + 1).padStart(2, '0')}`).map((t) => ({ ma: t, nhan: `Th ${Number(t.slice(5))}`, day: `Tháng ${Number(t.slice(5))}`, gia: theo.get(t) ?? 0 }))} />
      </Card>
      <Vung ten="So sánh từng tháng" phai={<Button href={`/api${hoi('/tong-quan/nam/excel', { nam })}`}>Xuất Excel</Button>}>
        <Bang<ThangTom> rowKey="thang" size="small" loading={!d} dataSource={ds.toReversed()} locale={{ emptyText: 'Năm này chưa có số liệu' }}
          columns={[
            { title: 'Tháng', render: (_, t) => <Button type="link" style={{ padding: 0 }} onClick={() => mo(t.thang)}>Tháng {Number(t.thang.slice(5))}/{nam}</Button> },
            cotTien('Dịch vụ', (t) => t.dichVu),
            cotTien('Phụ tùng', (t) => t.phuTung),
            { title: 'Doanh thu', align: 'right', render: (_, t) => <b>{dinhDangTien(t.doanhThu)}</b> },
            { title: 'So với tháng trước', align: 'right', render: (_, t) => { const cu = theo.get(congThang(t.thang, -1)) ?? (t.thang.endsWith('-01') ? d?.thang12Truoc : null); const p = cu == null ? null : phanTramDoi(t.doanhThu, cu); return p === null ? <Text type="secondary">Chưa có số</Text> : <span style={{ color: p.startsWith('-') ? MAU.do : MAU.xanh }}>{p}</span>; } },
          ]} />
      </Vung>
    </>
  );
}

// ---------- Theo bộ lọc
type LocDu = { don: DonKy[]; soDon: number; doanhThu: number; daThu: number; soPhieu: number; conNo: number; soDonNo: number; trungBinh: number };
export const useLoc = (ky: Ky, loc: BoLoc) => useQuery({ queryKey: ['tong-quan', 'loc', ky, loc], queryFn: () => lay<LocDu>(hoi('/tong-quan/loc', { ...ky, ...loc })), placeholderData: (cu) => cu });
function TheoLoc({ ky, loc }: { ky: Ky; loc: BoLoc }) {
  const { data: d } = useLoc(ky, loc);
  const ten: ReactNode = ky.tu === ky.den ? dinhDangNgayDay(ky.tu) : `${dinhDangNgay(ky.tu)} đến ${dinhDangNgay(ky.den)}`;
  return (
    <>
      <Luoi cot={4}>
        <The ten="Doanh thu theo bộ lọc" so={dinhDangTien(d?.doanhThu ?? 0)} phu={`${d?.soDon ?? 0} đơn`} />
        <The ten="Đã thu" so={dinhDangTien(d?.daThu ?? 0)} phu={`${d?.soPhieu ?? 0} phiếu thu`} mau={MAU.xanh} />
        <The ten="Còn nợ" so={dinhDangTien(d?.conNo ?? 0)} phu={`${d?.soDonNo ?? 0} đơn`} mau={MAU.cam} />
        <The ten="Trung bình một đơn" so={dinhDangTien(d?.trungBinh ?? 0)} phu="Chỉ tính đơn đang lọc" />
      </Luoi>
      <Vung ten="Đơn khớp bộ lọc" phai={<Flex gap={8}><Button icon={<PrinterOutlined aria-hidden />} onClick={() => window.open(hoi('/in/don-loc', { ...ky, ...loc }), '_blank')}>In</Button><Button href={`/api${hoi('/tong-quan/loc/excel', { ...ky, ...loc })}`}>Xuất Excel</Button></Flex>}>
        <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>{ten}{loc.nhom !== 'tat_ca' && '. Doanh thu chỉ tính phần đang lọc, đã thu và còn nợ là của cả đơn'}</Text>
        <BangDon don={d?.don} caNgay trong="Không có đơn nào khớp bộ lọc" />
      </Vung>
    </>
  );
}
