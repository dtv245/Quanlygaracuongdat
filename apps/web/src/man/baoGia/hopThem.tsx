import { CAU_LUONG, cong, dinhDangDienThoai, dinhDangNgayGioNgan, dinhDangSoLuong, dinhDangTien, boDau, khopTim, lucTu, NHOM_CONG, QtChiaBaoHiem, QtThemCong, thanhTien, thuongDau } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { AutoComplete, Button, Checkbox, Flex, Input, Modal, Select, Typography } from 'antd';
import { useState } from 'react';
import { hoi, lay, type Tep } from '../../chung/api.ts';
import { O, useBieuMau, useChuSo } from '../../chung/bieuMau.tsx';
import { CHON_KHO, chonNhanVien, type DanhMuc, type GoiMau, type MatHang, tuBang } from '../../chung/danhMuc.ts';
import { Bang, Cau, Dong, KhoiKq, Luoi } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { bayGio, usePhien } from '../../chung/phien.tsx';
import { TaiTep } from '../../chung/TaiTep.tsx';
import { FormMatHang } from '../kho/form.tsx';
import { cauLech, type DongForm, dongCong, dongGoi, dongHang, giaTruoc, useGiaTruoc, type ViecXem } from './chung.tsx';

const sl = dinhDangSoLuong;

function OSo({ giaTri, doi, nhan }: { giaTri: number | null; doi: (v: number | null) => void; nhan: string }) {
  const so = useChuSo({ giaTri, doi, kieu: 'sl' });
  return <Input {...so} aria-label={nhan} placeholder="0" style={{ width: 80 }} styles={{ input: { textAlign: 'right' } }} />;
}

/** Hàng có tên dòng xe đang mở thì hợp với xe đó. Hàng không ghi tên xe nào thì dùng chung được. */
function hopXe(m: MatHang, dongXe: string, dsDongXe: string[]): boolean {
  const ten = boDau(m.ten);
  // Tên đời xe là chữ cuối, bỏ năm sản xuất: "Toyota Vios 2020" thì lấy "vios".
  const cuaXe = (d: string) => boDau(d).split(/\s+/).filter((c) => !/^(19|20)\d\d$/.test(c)).at(-1) ?? '';
  if (dongXe && ten.includes(cuaXe(dongXe))) return true;
  return !dsDongXe.some((d) => cuaXe(d).length > 2 && ten.includes(cuaXe(d)));
}

/** Chọn nhiều phụ tùng một lần. Chưa trừ kho ở bước này. */
export function HopChonPhuTung({ dm, dongXe, noi = 'báo giá', dong, them }: { dm: DanhMuc; dongXe: string; noi?: string; dong: () => void; them: (ds: DongForm[]) => void }) {
  const [tim, datTim] = useState('');
  const [chiXe, datChiXe] = useState(Boolean(dongXe));
  const [kho, datKho] = useState<string>('moi');
  const [chon, datChon] = useState<Record<number, number>>({});
  const [tao, datTao] = useState(false);
  const loc = dm.matHang.filter((m) => m.hoatDong && (kho === 'moi' || m.kho === kho) && (tim ? khopTim(`${m.ma} ${m.ten}`, tim) : !chiXe || hopXe(m, dongXe, dm.dongXe)));
  const da = Object.entries(chon).filter(([, n]) => n > 0).flatMap(([id, n]) => dm.matHang.filter((m) => m.id === Number(id)).map((m) => ({ m, n })));
  const datSl = (id: number, n: number | null) => datChon((cu) => ({ ...cu, [id]: n ?? 0 }));
  return (
    <Modal open width={920} title="Chọn phụ tùng" onCancel={dong}
      footer={
        <Flex justify="space-between" align="center" gap={8} wrap>
          <Typography.Text>Đã chọn {da.length} món, {dinhDangTien(cong(da, (x) => thanhTien(x.n, x.m.giaBan)))}</Typography.Text>
          <Flex gap={8} wrap>
            <Button onClick={dong}>Hủy</Button>
            <Button onClick={() => datTao(true)}>Tạo hàng mới</Button>
            <Button type="primary" disabled={!da.length} onClick={() => { them(da.map((x) => dongHang(x.m, { soLuong: x.n }))); dong(); }}>Thêm {da.length} món vào {noi}</Button>
          </Flex>
        </Flex>
      }>
      <Flex vertical gap={12} style={{ paddingTop: 8 }}>
        <Flex gap={8} wrap>
          <Input autoFocus allowClear placeholder="Gõ mã, tên hoặc quét mã vạch" aria-label="Tìm phụ tùng" value={tim} onChange={(e) => datTim(e.target.value)} style={{ flex: '1 1 260px' }}
            onPressEnter={() => { const m = dm.matHang.find((x) => x.hoatDong && boDau(x.ma) === boDau(tim.trim())); if (m) { datSl(m.id, (chon[m.id] ?? 0) + 1000); datTim(''); } }} />
          {dongXe && <Select aria-label="Lọc theo xe" value={chiXe} onChange={datChiXe} style={{ width: 210 }} options={[{ value: true, label: `Hợp ${dongXe}` }, { value: false, label: 'Mọi loại xe' }]} />}
          <Select aria-label="Kho" value={kho} onChange={datKho} style={{ width: 170 }} options={[{ value: 'moi', label: 'Mọi kho' }, ...CHON_KHO]} />
        </Flex>
        <Bang<MatHang> dataSource={loc.slice(0, 60)} scroll={{ x: 'max-content', y: 380 }} locale={{ emptyText: 'Không tìm thấy' }}
          columns={[
            { title: '', width: 40, render: (_, m) => <Checkbox aria-label={`Chọn ${m.ma}`} checked={(chon[m.id] ?? 0) > 0} onChange={(e) => datSl(m.id, e.target.checked ? 1000 : 0)} /> },
            { title: 'Mã', dataIndex: 'ma' },
            { title: 'Tên hàng', render: (_, m) => <div>{m.ten}{(chon[m.id] ?? 0) > m.ton - m.giu && <Cau k="canhBao">{m.ton - m.giu <= 0 ? 'Hết hàng, sẽ nhắc tạo phiếu mua' : `Thiếu ${sl((chon[m.id] ?? 0) - (m.ton - m.giu))}, sẽ nhắc tạo phiếu mua`}</Cau>}</div> },
            { title: 'Trong kho', align: 'right', render: (_, m) => sl(m.ton) },
            { title: 'Giữ cho xe khác', align: 'right', render: (_, m) => sl(m.giu) },
            { title: 'Còn bán được', align: 'right', render: (_, m) => <b style={{ color: m.ton - m.giu <= 0 ? '#cf1322' : undefined }}>{sl(Math.max(0, m.ton - m.giu))}</b> },
            { title: 'Giá bán', align: 'right', render: (_, m) => (m.giaBan ? dinhDangTien(m.giaBan) : 'Chưa có giá') },
            { title: 'Số lượng', render: (_, m) => <OSo nhan={`Số lượng ${m.ma}`} giaTri={chon[m.id] || null} doi={(v) => datSl(m.id, v)} /> },
          ]} />
        {loc.length > 60 && <Typography.Text type="secondary">Đang hiện 60 trên {loc.length} món. Gõ mã hoặc tên để tìm nhanh.</Typography.Text>}
      </Flex>
      {tao && <FormMatHang dm={dm} dau={tim ? { ten: tim } : {}} dong={() => datTao(false)} xong={(kq) => { datSl(kq.id, 1000); datTim(''); datChiXe(false); }} />}
    </Modal>
  );
}

/** Thêm một việc của thợ. Tên có trong danh mục thì tự lấy giá, bảo hành. */
export function HopThemCong({ dm, noi = 'báo giá', dong, them }: { dm: DanhMuc; noi?: string; dong: () => void; them: (d: DongForm) => void }) {
  const gia = useGiaTruoc();
  const { data: viec } = useQuery({ queryKey: ['phan-cong'], queryFn: () => lay<ViecXem[]>('/phan-cong') });
  const { homNay } = usePhien();
  const { data: nghi } = useQuery({ queryKey: ['cham-cong', 'nghi', homNay], queryFn: () => lay<{ nhanVienId: number; loai: string }[]>(hoi('/cham-cong/nghi', { ngay: homNay })) });
  const cong1 = (ten: unknown) => dm.congTho.find((c) => c.hoatDong && typeof ten === 'string' && boDau(c.ten) === boDau(ten.trim()));
  const f = useBieuMau({
    schema: QtThemCong,
    dau: { nhomCong: null as never, ten: '', donGia: null as never, thoId: null, baoHanhThang: 0, ghiChuTho: '' },
    canhBaoThem: (gt) => {
      const c = cong1(gt.ten);
      return { donGia: gt.donGia ? cauLech(dm, gt.donGia, giaTruoc(dm, gia, { congThoId: c?.id ?? null, matHangId: null })) : undefined };
    },
    khiGui: async () => ({}),
    xong: (_, dl) => {
      const c = cong1(dl.ten);
      them(dongCong(c ?? { ten: dl.ten }, { donGia: dl.donGia, thoId: dl.thoId, baoHanhThang: dl.baoHanhThang, ghiChuTho: dl.ghiChuTho }));
      dong();
    },
  });
  const c = cong1(f.gt.ten);
  const dangLam = (viec ?? []).filter((v) => v.thoId === f.gt.thoId && v.trangThai !== 'da_xong');
  const tho = dm.nhanVien.find((n) => n.id === f.gt.thoId);
  // Mọi việc đang làm đều có hẹn xong thì biết lúc nào thợ rảnh. Có việc trễ hẹn hoặc chưa hẹn thì không đoán.
  const cuoi = dangLam.every((v) => v.henXong && lucTu(v.henXong) > bayGio()) ? dangLam.map((v) => v.henXong as string).toSorted().at(-1) : undefined;
  const ranhTu = cuoi && `Rảnh từ ${cuoi.startsWith(homNay) ? cuoi.slice(11, 16) : dinhDangNgayGioNgan(cuoi)}`;
  return (
    <HopForm f={f} ten="Thêm công thợ" nut={`Thêm vào ${noi}`} dong={dong}>
      <Luoi>
        <O f={f} o="nhomCong" nhan="Nhóm việc" batBuoc kieu="chon" luaChon={tuBang(NHOM_CONG)} />
        <O f={f} o="ten" nhan="Tên việc" batBuoc tot={c && 'Có trong danh mục'}
          con={(p) => (
            <AutoComplete id={p.id} style={{ width: '100%' }} status={p.status} value={p.value ?? ''} placeholder="Chưa nhập" onBlur={p.onBlur}
              options={dm.congTho.filter((x) => x.hoatDong && (!f.gt.nhomCong || x.nhom === f.gt.nhomCong)).map((x) => ({ value: x.ten }))} showSearch={{ filterOption: (t, d) => t.trim().length >= 2 && khopTim(String(d?.value), t) }}
              onChange={(v) => { p.onChange(v); const x = cong1(v); if (x) f.dat({ nhomCong: x.nhom, donGia: x.donGia, baoHanhThang: x.baoHanhThang }); }} />
          )} />
        <O f={f} o="donGia" nhan="Đơn giá" batBuoc kieu="tien" tot={c && f.gt.donGia === c.donGia && 'Bằng giá trong danh mục'} />
        <O f={f} o="thoId" nhan="Thợ dự kiến" kieu="chon" luaChon={chonNhanVien(dm.nhanVien)} chon={{ allowClear: true }} canhBao={tho && (nghi?.some((n) => n.nhanVienId === tho.id && n.loai === 'nghi') ? CAU_LUONG.nghiPhep(tho.ten, homNay) : dangLam.length > 0 && !ranhTu && `${tho.ten} đang có ${dangLam.length} việc chưa xong`)} tot={tho && viec && (dangLam.length ? ranhTu : 'Đang rảnh')} />
        <O f={f} o="baoHanhThang" nhan="Bảo hành" kieu="so" hauTo="tháng" />
        <O f={f} o="ghiChuTho" nhan="Ghi chú cho thợ" kieu="dai" rong={2} />
      </Luoi>
      <KhoiKq><Dong a={`Cộng vào ${noi}`} tien={Math.max(0, f.gt.donGia ?? 0)} /></KhoiKq>
    </HopForm>
  );
}

/** Lấy sẵn các việc và phụ tùng của một gói bảo dưỡng. */
export function HopGoiMau({ dm, dongXe, dong, them }: { dm: DanhMuc; dongXe: string; dong: () => void; them: (ds: DongForm[], g: GoiMau) => void }) {
  const [id, datId] = useState<number | null>(null);
  const ds = dm.goiMau.filter((g) => g.hoatDong).toSorted((a, b) => Number(boDau(b.dongXe ?? '') === boDau(dongXe)) - Number(boDau(a.dongXe ?? '') === boDau(dongXe)));
  const g = ds.find((x) => x.id === id);
  const dongG = g?.dong.map((d) => dongGoi(dm, d)).filter((d): d is DongForm => d !== null) ?? [];
  return (
    <Modal open width={640} title="Lấy từ gói mẫu" onCancel={dong}
      footer={<Flex gap={8} justify="flex-end"><Button onClick={dong}>Hủy</Button><Button type="primary" disabled={!g} onClick={() => { if (g) them(dongG, g); dong(); }}>Thêm {dongG.length} dòng vào báo giá</Button></Flex>}>
      <Flex vertical gap={12} style={{ paddingTop: 8 }}>
        <Select aria-label="Gói mẫu" value={id} onChange={datId} placeholder="Chọn gói" options={ds.map((x) => ({ value: x.id, label: [x.ten, x.dongXe].filter(Boolean).join(', ') }))} notFoundContent="Chưa có gói mẫu nào. Thêm ở Cài đặt, mục Gói mẫu." />
        {/* oxlint-disable-next-line react/no-array-index-key -- chỉ để xem trước */}
        {dongG.map((d, i) => <Dong key={i} a={`${d.ten}, ${sl(d.soLuong ?? 0)} ${thuongDau(d.dvt ?? '')}`} tien={thanhTien(d.soLuong ?? 0, d.donGia ?? 0)} />)}
      </Flex>
    </Modal>
  );
}

export type ChiaForm = { mucTuTra: number; giamDinh: string | null; dienThoaiGiamDinh: string | null; tepIds: number[] };
/** Chia tiền giữa bảo hiểm và khách. Tổng và phần khách trả lấy từ bảng hạng mục. */
export function HopChiaTien({ tong, khongTra, tenKhongTra, cu, tepCu, daCo = 0, dong, xong }: { daCo?: number; tong: number; khongTra: number; tenKhongTra: string; cu: ChiaForm; tepCu: Tep[]; dong: () => void; xong: (c: ChiaForm, tep: Tep[]) => void }) {
  const [tep, datTep] = useState<Tep[]>(tepCu);
  const f = useBieuMau({
    schema: QtChiaBaoHiem,
    dau: { tong, khongTra, mucTuTra: cu.mucTuTra, giamDinh: cu.giamDinh ?? '', dienThoaiGiamDinh: dinhDangDienThoai(cu.dienThoaiGiamDinh), tepIds: [] },
    khiGui: async () => ({}),
    xong: (_, dl) => {
      xong({ mucTuTra: dl.mucTuTra, giamDinh: dl.giamDinh, dienThoaiGiamDinh: dl.dienThoaiGiamDinh, tepIds: tep.map((t) => t.id) }, tep);
      dong();
    },
  });
  const tuTra = Math.max(0, f.gt.mucTuTra ?? 0);
  const baoHiem = tong - khongTra - tuTra;
  return (
    <HopForm f={f} ten="Chia tiền bảo hiểm và khách" nut="Lưu cách chia" dong={dong}>
      <Luoi>
        <O f={f} o="tong" nhan="Tổng báo giá" batBuoc kieu="tien" khoa goiY="Muốn đổi tổng thì sửa hạng mục" />
        <O f={f} o="khongTra" nhan="Phần bảo hiểm không trả" batBuoc kieu="tien" khoa goiY={khongTra ? tenKhongTra : 'Tự cộng các dòng ghi Khách trả'} />
        <O f={f} o="mucTuTra" nhan="Mức khách tự trả theo hợp đồng" batBuoc kieu="tien" />
        <O f={f} o="baoHiem" nhan="Bảo hiểm trả" batBuoc tot={baoHiem >= 0 && 'Khớp với tổng báo giá'} con={(p) => <Input id={p.id} disabled value={dinhDangTien(Math.max(0, baoHiem))} />} />
        <O f={f} o="giamDinh" nhan="Giám định viên" batBuoc />
        <O f={f} o="dienThoaiGiamDinh" nhan="Điện thoại giám định viên" batBuoc />
      </Luoi>
      <O f={f} o="tepIds" nhan="Giấy bảo lãnh" canhBao={!tep.length && !daCo && 'Chưa có giấy bảo lãnh, khách có thể phải trả trước'} goiY={daCo > 0 && `Đã có ${daCo} file`} con={(p) => <TaiTep id={p.id} ds={tep} doi={datTep} nhan="Thêm ảnh hoặc PDF" />} />
      <KhoiKq sai={baoHiem < 0}>
        <Dong a="Bảo hiểm trả" tien={baoHiem} />
        <Dong a="Khách trả" tien={khongTra + tuTra} />
        <Dong a="Cộng lại" tien={tong} />
      </KhoiKq>
    </HopForm>
  );
}
