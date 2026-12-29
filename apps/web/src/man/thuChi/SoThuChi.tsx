import { cuoiThang, dauThang, dinhDangNgay, dinhDangNgayNgan, dinhDangTien, khopTim, thangCua } from '@garapro/core';
import { SearchOutlined } from '@ant-design/icons';
import { Button, Card, Dropdown, Flex, Input, Select, Tabs, Tag, Typography } from 'antd';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { hoi } from '../../chung/api.ts';
import { chonQuy, useDanhMuc } from '../../chung/danhMuc.ts';
import { Bang, Luoi, MAU, The } from '../../chung/hienThi.tsx';
import { OKhoangNgay } from '../../chung/oNgay.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormChuyen } from '../quy/form.tsx';
import { TheQuy } from '../quy/QuyTien.tsx';
import { DUONG_CHI, lucPhieu, type PhieuTom, useSoThuChi, docDien } from './chung.tsx';
import { FormThu } from './FormThu.tsx';
import { NganPhieu } from './NganPhieu.tsx';

const LOC = {
  tat_ca: { ten: 'Tất cả', hop: () => true },
  thu: { ten: 'Phiếu thu', hop: (p: PhieuTom) => p.chieu === 'thu' },
  chi: { ten: 'Phiếu chi', hop: (p: PhieuTom) => p.chieu === 'chi' },
  thieu_anh: { ten: 'Chưa có ảnh chứng từ', hop: (p: PhieuTom) => p.thieuAnh },
  da_huy: { ten: 'Đã hủy', hop: (p: PhieuTom) => p.trangThai === 'da_huy' },
} as const;
const MOI_LAN = 20;

export function SoThuChi() {
  const { homNay } = usePhien();
  const { data: dm } = useDanhMuc();
  const [q, datQ] = useSearchParams();
  const di = useNavigate();
  const thangNay = { tu: dauThang(thangCua(homNay)), den: cuoiThang(thangCua(homNay)) };
  // Mở từ Báo cáo thu chi thì lọc sẵn đúng nhóm và tháng.
  const [ky, datKy] = useState({ tu: q.get('tu') ?? thangNay.tu, den: q.get('den') ?? thangNay.den });
  const [quyId, datQuyId] = useState<number | null>(Number(q.get('quy')) || null);
  const [nhom, datNhom] = useState<string | null>(q.get('nhom'));
  const [tim, datTim] = useState(q.get('tim') ?? '');
  const [loc, datLoc] = useState<keyof typeof LOC>('tat_ca');
  const [hien, datHien] = useState(MOI_LAN);
  const [chuyen, datChuyen] = useState(false);
  const { data } = useSoThuChi({ ...ky, quyId });
  if (!dm) return null;
  const mo = q.get('phieu');
  const doiQ = (ten: string, v: string | null) => datQ((cu) => { const m = new URLSearchParams(cu); if (v) m.set(ten, v); else m.delete(ten); return m; }, { replace: true });
  const ds = (data?.ds ?? []).filter((p) => LOC[loc].hop(p) && (!nhom || p.nhom.split(', ').includes(nhom) || p.nhom === nhom) && khopTim(`${p.so} ${p.dienGiai} ${p.doiTuong ?? ''} ${p.maGiaoDich ?? ''}`, tim));
  const caThang = ky.tu === dauThang(thangCua(ky.tu)) && ky.den === cuoiThang(thangCua(ky.tu));
  const tenKy = caThang ? `Tháng ${ky.tu.slice(5, 7)}/${ky.tu.slice(0, 4)}` : `${dinhDangNgay(ky.tu)} đến ${dinhDangNgay(ky.den)}`;
  const trongKy = caThang ? `Trong tháng ${Number(ky.tu.slice(5, 7))}` : tenKy;
  const tenQuy = dm.quy.find((x) => x.id === quyId)?.ten;
  const dangLoc = Boolean(quyId || nhom || tim || loc !== 'tat_ca' || ky.tu !== thangNay.tu || ky.den !== thangNay.den);
  return (
    <Trang duong={[<Link key="q" to="/quy-tien">Quỹ tiền</Link>]} ten="Sổ thu chi" phu={`${tenKy}, ${tenQuy ? `quỹ ${tenQuy}` : 'mọi quỹ'}`}
      nut={
        <>
          <Dropdown menu={{ items: dm.quy.filter((x) => x.hoatDong).map((x) => ({ key: x.id, label: <a href={hoi(`/in/so-thu-chi/${x.id}`, ky)} target="_blank" rel="noreferrer">Quỹ {x.ten}</a> })) }}><Button>In sổ</Button></Dropdown>
          <Button href={`/api${hoi('/thu-chi/excel', { ...ky, quyId })}`}>Xuất Excel</Button>
          <Button disabled={dm.quy.length < 2} onClick={() => datChuyen(true)}>Chuyển quỹ</Button>
          <Button onClick={() => doiQ('thu', '1')}>Phiếu thu</Button>
          <Button type="primary" onClick={() => void di(DUONG_CHI)}>Phiếu chi</Button>
        </>
      }>
      <Luoi cot={4}>
        <The ten={caThang ? 'Đầu tháng' : 'Đầu kỳ'} so={dinhDangTien(data?.dauKy ?? 0)} phu={`${tenQuy ?? 'Mọi quỹ'}, ${dinhDangNgayNgan(ky.tu)}`} />
        <The ten="Tổng thu" so={dinhDangTien(data?.tongThu ?? 0)} mau={MAU.xanh} phu={trongKy} />
        <The ten="Tổng chi" so={dinhDangTien(data?.tongChi ?? 0)} mau={MAU.do} phu={trongKy} />
        <The ten={ky.den >= homNay ? 'Hiện còn' : 'Cuối kỳ'} so={dinhDangTien(data?.cuoiKy ?? 0)} phu={data?.tienMat != null ? `Tiền mặt ${dinhDangTien(data.tienMat)}` : (tenQuy ?? '')} />
      </Luoi>
      <Card styles={{ body: { paddingTop: 4 } }}>
        <Tabs activeKey={loc} onChange={(k) => { datLoc(k as keyof typeof LOC); datHien(MOI_LAN); }} items={Object.entries(LOC).map(([key, l]) => ({ key, label: l.ten }))} />
        <Flex gap={8} wrap style={{ marginBottom: 12 }}>
          <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm số phiếu, nội dung" aria-label="Tìm phiếu" value={tim} onChange={(e) => datTim(e.target.value)} style={{ width: 230 }} />
          <Select allowClear placeholder="Mọi quỹ" aria-label="Lọc quỹ" options={chonQuy(dm.quy)} value={quyId ?? undefined} onChange={(v) => datQuyId(v ?? null)} style={{ width: 160 }} />
          <Select allowClear showSearch={{ optionFilterProp: 'label' }} placeholder="Mọi nhóm" aria-label="Lọc nhóm" options={dm.nhom.map((n) => ({ value: n.ten, label: n.ten }))} value={nhom ?? undefined} onChange={(v) => datNhom(v ?? null)} style={{ width: 190 }} />
          <OKhoangNgay nhan="Khoảng ngày" ky={ky} doi={datKy} />
          {dangLoc && <Button type="link" onClick={() => { datKy(thangNay); datQuyId(null); datNhom(null); datTim(''); datLoc('tat_ca'); }}>Xóa bộ lọc</Button>}
        </Flex>
        <Bang<PhieuTom> loading={!data} dataSource={ds.slice(0, hien)} rowClassName={(p) => (p.trangThai === 'da_huy' ? 'da-huy' : '')} locale={{ emptyText: dangLoc ? 'Không có phiếu nào khớp bộ lọc' : 'Tháng này chưa có phiếu nào' }}
          columns={[
            { title: 'Số phiếu', render: (_, p) => <Button type="link" style={{ padding: 0 }} onClick={() => doiQ('phieu', String(p.id))}>{p.so}</Button> },
            { title: 'Thời gian', render: (_, p) => <span style={{ whiteSpace: 'nowrap' }}>{lucPhieu(p)}</span> },
            { title: 'Nhóm', render: (_, p) => <div style={{ maxWidth: 190, whiteSpace: 'normal' }}>{p.nhom}</div> },
            { title: 'Nội dung', render: (_, p) => <div style={{ maxWidth: 340, whiteSpace: 'normal' }}>{p.dienGiai}{p.doiTuong && !p.dienGiai.includes(p.doiTuong) && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>{p.doiTuong}</Typography.Text>}</div> },
            { title: 'Quỹ', render: (_, p) => <TheQuy ten={p.quy} loai={p.loaiQuy} /> },
            { title: 'Chứng từ', render: (_, p) => (p.trangThai === 'da_huy' ? <Tag style={{ margin: 0 }}>Đã hủy</Tag> : p.thieuAnh ? <span style={{ color: MAU.cam }}>Chưa có ảnh</span> : <Button type="link" style={{ padding: 0 }} onClick={() => doiQ('phieu', String(p.id))}>Xem</Button>) },
            { title: 'Số tiền', align: 'right', render: (_, p) => <b style={{ whiteSpace: 'nowrap', color: p.trangThai === 'da_huy' ? MAU.xam : p.chieu === 'thu' ? MAU.xanh : MAU.do }}>{p.trangThai === 'da_huy' ? '' : p.chieu === 'thu' ? '+' : '-'}{dinhDangTien(p.soTien)}</b> },
          ]} />
        <Flex justify="space-between" align="center" gap={12} wrap style={{ marginTop: 12 }}>
          <Typography.Text type="secondary">Đang hiện {Math.min(hien, ds.length)} trên {data?.ds.length ?? 0} phiếu. Phiếu đã hủy không cộng vào tổng.{data?.khac ? ` Chuyển quỹ và số dư ban đầu ${data.khac > 0 ? 'thêm' : 'bớt'} ${dinhDangTien(Math.abs(data.khac))}, không tính là thu hay chi.` : ''}</Typography.Text>
          {ds.length > hien && <Button onClick={() => datHien(hien + MOI_LAN)}>Xem thêm</Button>}
        </Flex>
      </Card>
      {mo && <NganPhieu id={Number(mo)} dong={() => doiQ('phieu', null)} />}
      {q.get('thu') && <FormThu dm={dm} {...(q.get('thu') === 'khac' ? { dau: 'khac' as const, dien: docDien(q) } : {})} dong={() => datQ({}, { replace: true })} />}
      {chuyen && <FormChuyen dm={dm} dong={() => datChuyen(false)} />}
    </Trang>
  );
}
