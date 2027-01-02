import { congNgay, dinhDangDienThoai, dinhDangLuc, dinhDangNgay, dinhDangSo, dinhDangTien, gioCua, KHOA_XE, khopTim, tenThu } from '@garapro/core';
import { LeftOutlined, PlusOutlined, PrinterOutlined, RightOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Input, Segmented, Tabs, Tag, Typography } from 'antd';
import { type ReactNode, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Bang, BienSo, cotTien, Dong, KhoiKq, MAU } from '../../chung/hienThi.tsx';
import { laNgaySai, ONgay } from '../../chung/oNgay.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { HanTra } from '../congNo/CongNo.tsx';
import { NutKhoa } from '../muaHang/chung.tsx';
import { bayGioODau, cauConNo } from './cau.ts';
import { BonO, cauHen, type ChuaTra, type DongRa, type DongVao, OXe, useChuaTra, useLanKiem, useNgayXe, useSoXe, useTimXe, useXeTrong, type XeTrong } from './chung.tsx';
import { ChoXeRa, FormSuaHen, useXeDaVe } from './ChoXeRa.tsx';
import { CacLanKiem } from './LanKiem.tsx';

const { Text } = Typography;
type Muc = 'trong' | 'vao-ra' | 'chua-tra' | 'kiem';
const OTim = ({ cho, tim, doi, nhan, rong = 320 }: { cho: string; nhan: string; tim: string; doi: (v: string) => void; rong?: number }) => (
  <Input allowClear prefix={<SearchOutlined aria-hidden />} placeholder={cho} aria-label={nhan} value={tim} onChange={(e) => doi(e.target.value)} style={{ width: rong, maxWidth: '100%' }} />
);

/** Xe nào còn trong gara, xe nào vào, xe nào ra, xe nào đã ra mà chưa trả tiền. */
export function XeTrongGara() {
  const [q, datQ] = useSearchParams();
  const muc = (q.get('muc') as Muc | null) ?? 'trong';
  const di = useNavigate();
  const { homNay } = usePhien();
  const { data: so } = useSoXe();
  const { data: lan } = useLanKiem();
  const ngay = q.get('ngay') ?? homNay;
  const doi = (m: Muc) => datQ(m === 'trong' ? {} : { muc: m }, { replace: true });
  const kiemCuoi = lan?.[0];
  const inRa = muc === 'kiem' ? (kiemCuoi ? `/in/kiem-xe/${kiemCuoi.id}` : null) : `/in/xe-trong-gara?muc=${muc}${muc === 'vao-ra' ? `&ngay=${ngay}` : ''}`;
  return (
    <Trang ten="Xe trong gara" phu="Tự lấy từ phiếu nhận xe, đơn bán và lần giao xe, không phải nhập lại"
      nut={<><Button icon={<PrinterOutlined aria-hidden />} disabled={!inRa} {...(inRa ? { href: inRa, target: '_blank' } : {})}>In danh sách</Button><Button onClick={() => void di('/xe-trong-gara/kiem-xe')}>Kiểm xe</Button><Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => void di('/tiep-nhan/nhan')}>Nhận xe</Button></>}>
      <BonO d={so} />
      <Card styles={{ body: { paddingTop: 4 } }}>
        <Tabs activeKey={muc} onChange={(k) => doi(k as Muc)} items={[
          { key: 'trong', label: `Trong gara (${so?.con ?? 0})` }, { key: 'vao-ra', label: 'Xe vào, xe ra' },
          { key: 'chua-tra', label: `Đã ra, chưa trả tiền (${so?.chuaTra.soDong ?? 0})` }, { key: 'kiem', label: 'Các lần kiểm xe' },
        ]} />
        <Flex vertical gap={16}>
          {muc === 'trong' && <Trong />}
          {muc === 'vao-ra' && <VaoRaNgay ngay={ngay} mo={(v) => datQ(v >= homNay ? { muc } : { muc, ngay: v }, { replace: true })} />}
          {muc === 'chua-tra' && <DaRaChuaTra />}
          {muc === 'kiem' && <CacLanKiem />}
        </Flex>
      </Card>
    </Trang>
  );
}

// ---------- 1. Trong gara
function Trong() {
  const { homNay } = usePhien();
  const { data } = useXeTrong();
  const [q, datQ] = useSearchParams();
  const [tim, datTim] = useState('');
  const [hen, datHen] = useState<XeTrong | null>(null);
  const daVe = useXeDaVe();
  const choRa = Number(q.get('cho-ra')) || null;
  const mo = (id: number | null) => datQ(id ? { 'cho-ra': String(id) } : {}, { replace: true });
  const ds = (data ?? []).filter((x) => khopTim(`${x.bienSo} ${x.khach} ${x.dienThoai ?? ''}`, tim));
  return (
    <>
      <OTim cho="Tìm biển số, tên chủ xe, số điện thoại" nhan="Tìm xe trong gara" tim={tim} doi={datTim} />
      <Bang<XeTrong> loading={!data} dataSource={ds} rowKey="tiepNhanId" locale={{ emptyText: tim ? 'Không tìm thấy' : 'Không có xe nào trong gara' }}
        columns={[
          { title: 'Biển số', render: (_, x) => <BienSo so={x.bienSo} /> },
          { title: 'Loại xe', render: (_, x) => x.dongXe },
          { title: 'Tên chủ xe', render: (_, x) => x.khach },
          { title: 'Số điện thoại', render: (_, x) => dinhDangDienThoai(x.dienThoai) },
          { title: 'Số km', align: 'right', render: (_, x) => (x.soKm === null ? 'Chưa ghi' : dinhDangSo(x.soKm)) },
          { title: 'Số khung', render: (_, x) => x.soKhung || <Text type="secondary">Không có</Text> },
          { title: 'Vào lúc', render: (_, x) => (
            <Flex vertical>
              <Link to={`/tiep-nhan?phieu=${x.tiepNhanId}`}>{dinhDangLuc(x.luc)}</Link>
              {x.raTam && <span style={{ fontSize: 13, color: MAU.cam }}>Đang ra tạm, {cauHen(x.raTam, homNay)}</span>}
              {x.noCu > 0 && <span style={{ fontSize: 13, color: MAU.cam }}>Còn nợ cũ {dinhDangTien(x.noCu)}</span>}
            </Flex>
          ) },
          { title: '', align: 'right', render: (_, x) => (x.raTam
            ? <Flex gap={8} justify="flex-end" wrap style={{ minWidth: 180, maxWidth: 190, marginLeft: 'auto' }}><Button size="small" type="primary" onClick={() => void daVe(x)}>Xe đã về</Button><Button size="small" onClick={() => datHen(x)}>Sửa giờ hẹn</Button><NutKhoa nho khoa={KHOA_XE.dangRaTam} onClick={() => undefined}>Cho xe ra</NutKhoa></Flex>
            : <Button size="small" onClick={() => mo(x.tiepNhanId)}>Cho xe ra</Button>) },
        ]} />
      {choRa && <ChoXeRa id={choRa} dong={() => mo(null)} />}
      {hen?.raTam && <FormSuaHen x={{ tiepNhanId: hen.tiepNhanId, bienSo: hen.bienSo, ...hen.raTam }} dong={() => datHen(null)} />}
    </>
  );
}

// ---------- 2. Xe vào, xe ra
function VaoRaNgay({ ngay, mo }: { ngay: string; mo: (v: string) => void }) {
  const { homNay } = usePhien();
  const { data: d } = useNgayXe(ngay);
  const [tim, datTim] = useState('');
  const { data: moiLan } = useTimXe(tim.trim());
  const nay = ngay === homNay;
  const khi = nay ? 'hôm nay' : 'trong ngày';
  const dangTim = tim.trim().length > 1;
  const x = dangTim ? moiLan : d;
  const gio = (luc: number) => (dangTim ? dinhDangLuc(luc) : gioCua(luc));
  const ra = x?.xeRa.filter((r) => r.lyDo !== 'Ra tạm').length ?? 0;
  const tam = (x?.xeRa.length ?? 0) - ra;
  const phep: [string, string, number | undefined][] = [['', nay ? 'Còn từ hôm qua' : 'Còn từ hôm trước', d?.dau], ['+', `Vào ${khi}`, d?.vao], ['-', `Ra ${khi}`, d?.ra], ['=', nay ? 'Còn trong gara' : 'Còn cuối ngày', d?.con]];
  return (
    <>
      <Flex gap={12} align="center" wrap>
        <Flex gap={4} align="center">
          <Button icon={<LeftOutlined aria-hidden />} aria-label="Hôm trước" onClick={() => mo(congNgay(ngay, -1))} />
          <ONgay aria-label="Chọn ngày xem xe" allowClear={false} giaTri={ngay} doi={(v) => v && !laNgaySai(v) && mo(v)} style={{ width: 150 }} />
          <Button icon={<RightOutlined aria-hidden />} aria-label="Hôm sau" disabled={nay} onClick={() => mo(congNgay(ngay, 1))} />
        </Flex>
        <Text>{tenThu(ngay)}</Text>
        <Button onClick={() => mo(homNay)}>Hôm nay</Button>
        <OTim cho="Tìm một xe, xem mọi lần vào ra" nhan="Tìm một xe" tim={tim} doi={datTim} rong={300} />
      </Flex>
      {!dangTim && (
        <div className="phep-xe">
          {phep.map(([dau, ten, n]) => <Flex key={ten} align="center" gap={16}>{dau && <span className="dau-tinh">{dau}</span>}<Flex vertical><Text type="secondary">{ten}</Text><b style={{ fontSize: 20 }}>{n ?? 0} xe</b></Flex></Flex>)}
        </div>
      )}
      <Text strong style={{ fontSize: 16 }}>{dangTim ? 'Mọi lần ra' : `Xe ra, ${ra} xe${tam ? ` và ${tam} lần ra tạm` : ''}`}</Text>
      <Bang<DongRa> loading={!x} dataSource={x?.xeRa ?? []} rowKey="khoa" locale={{ emptyText: dangTim ? 'Không tìm thấy' : 'Không có xe nào ra' }}
        columns={[
          { title: 'Giờ ra', render: (_, r) => <span style={{ whiteSpace: 'nowrap' }}>{gio(r.luc)}</span> },
          { title: 'Xe', render: (_, r) => <OXe x={r} /> },
          { title: 'Lý do ra', render: (_, r) => <Tag color={r.lyDo === 'Ra tạm' ? 'magenta' : r.lyDo === 'Giao xe' ? 'green' : 'default'} style={{ margin: 0 }}>{r.lyDo}</Tag> },
          { title: 'Người lấy xe', render: (_, r) => r.nguoiLay },
          { title: 'Đơn bán', render: (_, r) => (r.don ? <Link to={`/ban-hang/${r.don.id}`}>{r.don.so}</Link> : <Text type="secondary">{r.lyDo === 'Ra tạm' ? 'Chưa có đơn' : 'Không có đơn'}</Text>) },
          cotTien<DongRa>('Đã trả', (r) => r.daTra),
          { title: 'Còn nợ', align: 'right', render: (_, r) => <OConNo r={r} /> },
        ]} />
      <Text strong style={{ fontSize: 16 }}>{dangTim ? 'Mọi lần vào' : `Xe vào, ${x?.xeVao.length ?? 0} xe`}</Text>
      <Bang<DongVao> loading={!x} dataSource={x?.xeVao ?? []} locale={{ emptyText: dangTim ? 'Không tìm thấy' : 'Không có xe nào vào' }}
        columns={[
          { title: 'Giờ vào', render: (_, r) => <span style={{ whiteSpace: 'nowrap' }}>{gio(r.luc)}</span> },
          { title: 'Xe', render: (_, r) => <OXe x={r} /> },
          { title: 'Phiếu nhận xe', render: (_, r) => <Link to={`/tiep-nhan?phieu=${r.id}`}>{r.so}</Link> },
          { title: 'Bây giờ', render: (_, r) => bayGioODau(r, ngay) },
        ]} />
    </>
  );
}
function OConNo({ r }: { r: DongRa }): ReactNode {
  const cau = cauConNo(r);
  return r.conNo > 0 ? <Text strong style={{ color: MAU.cam, whiteSpace: 'nowrap' }}>{cau}</Text> : r.don ? <span style={{ color: MAU.xanh }}>{cau}</span> : <Text type="secondary">{cau}</Text>;
}
// ---------- 3. Đã ra, chưa trả tiền
const LOC = { tat_ca: 'Tất cả', khach: 'Khách tự trả', bao_hiem: 'Bảo hiểm', qua_han: 'Quá hạn' } as const;
type Loc = keyof typeof LOC;
const hop = (k: ChuaTra, l: Loc) => l === 'tat_ca' || (l === 'qua_han' ? k.quaHan : k.baoHiem === (l === 'bao_hiem'));
function DaRaChuaTra() {
  const { homNay } = usePhien();
  const di = useNavigate();
  const { data: d } = useChuaTra();
  const [loc, datLoc] = useState<Loc>('tat_ca');
  const [tim, datTim] = useState('');
  const ds = (d?.ds ?? []).filter((k) => hop(k, loc) && khopTim(`${k.bienSo} ${k.chuXe} ${k.aiNo} ${k.so}`, tim));
  return (
    <>
      <Flex gap={12} align="center" wrap>
        <div style={{ maxWidth: '100%', overflowX: 'auto' }}><Segmented<Loc> aria-label="Lọc khoản nợ" value={loc} onChange={datLoc} options={(Object.keys(LOC) as Loc[]).map((value) => ({ value, label: `${LOC[value]} (${(d?.ds ?? []).filter((k) => hop(k, value)).length})` }))} /></div>
        <OTim cho="Tìm biển số, khách, mã đơn" nhan="Tìm khoản nợ" tim={tim} doi={datTim} rong={280} />
        <div style={{ flex: 1 }} />
        <Text>Còn phải thu <Text strong style={{ fontSize: 18, color: MAU.cam }}>{dinhDangTien(ds.reduce((t, k) => t + k.con, 0))}</Text></Text>
      </Flex>
      <Bang<ChuaTra> loading={!d} dataSource={ds} rowKey="khoanId" locale={{ emptyText: d?.ds.length ? 'Không tìm thấy' : 'Không có xe nào đã ra mà còn nợ' }}
        columns={[
          { title: 'Ra lúc', render: (_, k) => <span style={{ whiteSpace: 'nowrap' }}>{k.raLuc ? dinhDangLuc(k.raLuc) : dinhDangNgay(k.ngay)}</span> },
          { title: 'Xe', render: (_, k) => <OXe x={{ bienSo: k.bienSo, khach: k.chuXe, dongXe: k.dongXe }} /> },
          { title: 'Đơn bán', render: (_, k) => (k.donId ? <Link to={`/ban-hang/${k.donId}`}>{k.so}</Link> : k.so) },
          { title: 'Ai còn nợ', render: (_, k) => <Flex vertical><span>{k.aiNo}</span><Text type="secondary" style={{ fontSize: 13 }}>{k.baoHiem ? 'Bảo hiểm' : 'Khách tự trả'}</Text></Flex> },
          cotTien<ChuaTra>('Tổng đơn', (k) => k.tong), cotTien<ChuaTra>('Đã trả', (k) => k.daTra),
          { title: 'Còn nợ', align: 'right', render: (_, k) => <Text strong style={{ color: MAU.cam, whiteSpace: 'nowrap' }}>{dinhDangTien(k.con)}</Text> },
          { title: 'Hạn trả', render: (_, k) => <Flex vertical gap={4} align="flex-start"><HanTra han={k.hanTra} homNay={homNay} />{k.dangOGara && <Tag color="blue" style={{ margin: 0 }}>Xe đang ở gara</Tag>}</Flex> },
          { title: '', align: 'right', render: (_, k) => <Flex gap={8} justify="flex-end"><Button size="small" type="primary" onClick={() => void di(k.donId && !k.hanTra ? `/ban-hang/${k.donId}?thu=1` : `/cong-no/khach/${k.khachId}?mo=thu`)}>Thu tiền</Button><Button size="small" onClick={() => void di(`/cong-no/khach/${k.khachId}?mo=nhac`)}>Nhắc nợ</Button></Flex> },
        ]} />
      {d && (
        <KhoiKq>
          {(d.chuaGiao > 0 || d.khongXe > 0) && <Dong a="Đã ra, chưa trả tiền" tien={d.tong} />}
          {d.chuaGiao > 0 && <Dong a="Đơn đã ghi nợ, xe chưa giao" tien={d.chuaGiao} />}
          {d.khongXe > 0 && <Dong a="Nợ không gắn với xe nào" tien={d.khongXe} />}
          <Dong dam a={d.chuaGiao > 0 || d.khongXe > 0 ? 'Cộng lại bằng ô Phải thu ở màn Công nợ' : 'Tổng này bằng ô Phải thu ở màn Công nợ'} tien={d.phaiThu} mau={MAU.xanh} />
        </KhoiKq>
      )}
      <Text type="secondary">Khoản nợ không gắn với xe nào thì chỉ xem ở màn Công nợ.</Text>
    </>
  );
}
