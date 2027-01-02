import { CAU_EXCEL, CAU_MUA, choSoLe, cong, dinhDangNgay, dinhDangSo, dinhDangSoLuong, dinhDangTien, docBangDem, type Kho, laSoTron, QtDem, TEN_KHO, thanhTien, thuongDau } from '@garapro/core';
import { PlusOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Card, Flex, Modal, Result, Tag, Typography } from 'antd';
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { guiTho, lay, LoiApi } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { type BangExcel, NutExcel } from '../../chung/chonExcel.tsx';
import { KhungLoi, O, useBieuMau } from '../../chung/bieuMau.tsx';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Bang, cotTien, Luoi, MAU, The, Vung } from '../../chung/hienThi.tsx';
import { usePhien } from '../../chung/phien.tsx';
import { Trang } from '../../khung/Trang.tsx';
import { FormKiemKe } from './formKho.tsx';

type TrangThaiKK = 'dang_dem' | 'cho_duyet' | 'da_chinh' | 'da_huy';
type Dot = { id: number; so: string; kho: Kho | 'ca_hai'; ngay: string; trangThai: TrangThaiKK; anSo: boolean; nguoiDuyet: string | null };
type DotTom = Dot & { nguoiDem: string; soMon: number; daDem: number; soLech: number; giaTri: number };
export type DongKK = { id: number; matHangId: number; ma: string; ten: string; dvt: string; viTri: string | null; kho: Kho; trenSo: number | null; demDuoc: number | null; lyDo: string | null; giaVon: number; lech: number | null; giaTriLech: number | null };
export type ChiTietKK = { dot: Dot; nguoiDem: string; dong: DongKK[]; /** Phiếu có thể đã quên ghi, giải thích vì sao lệch. */ quenGhi: string[] };

const TT: Record<TrangThaiKK, [string, string]> = { dang_dem: ['Đang đếm', 'blue'], cho_duyet: ['Chờ chủ gara duyệt', 'gold'], da_chinh: ['Đã chỉnh kho', 'green'], da_huy: ['Đã hủy', 'default'] };
const TheTT = ({ t }: { t: TrangThaiKK }) => <Tag color={TT[t][1]} style={{ margin: 0 }}>{TT[t][0]}</Tag>;
const coDau = (n: number, viet: (n: number) => string) => (n > 0 ? `+${viet(n)}` : viet(n));

export function KiemKe() {
  const { data } = useQuery({ queryKey: ['kiem-ke'], queryFn: () => lay<DotTom[]>('/kiem-ke') });
  const { data: dm } = useDanhMuc();
  const [tao, datTao] = useState(false);
  const dangMo = data?.find((k) => k.trangThai === 'dang_dem' || k.trangThai === 'cho_duyet');
  return (
    <Trang duong={[<Link key="k" to="/kho">Kho</Link>]} ten="Kiểm kê kho" phu="Một người đếm, chủ gara duyệt. Nên làm vào cuối tháng" nut={<Button type="primary" icon={<PlusOutlined aria-hidden />} disabled={Boolean(dangMo)} title={dangMo && `${dangMo.so} chưa xong`} onClick={() => datTao(true)}>Tạo đợt kiểm kê</Button>}>
      <Card>
        <Bang<DotTom> loading={!data} dataSource={data ?? []} locale={{ emptyText: 'Chưa kiểm kê lần nào' }}
          columns={[
            { title: 'Mã đợt', render: (_, k) => <Link to={`/kho/kiem-ke/${k.id}`}>{k.so}</Link> },
            { title: 'Ngày đếm', render: (_, k) => dinhDangNgay(k.ngay) },
            { title: 'Kho', render: (_, k) => (k.kho === 'ca_hai' ? 'Cả hai kho' : TEN_KHO[k.kho]) },
            { title: 'Người đếm', dataIndex: 'nguoiDem' },
            { title: 'Đã đếm', align: 'right', render: (_, k) => `${k.daDem} / ${k.soMon} món` },
            { title: 'Bị lệch', align: 'right', render: (_, k) => `${k.soLech} món` },
            cotTien('Giá trị lệch', (k) => k.giaTri, (k) => (k.giaTri < 0 ? MAU.do : undefined)),
            { title: 'Tình trạng', render: (_, k) => <TheTT t={k.trangThai} /> },
            { title: '', align: 'right', render: (_, k) => <Link to={`/kho/kiem-ke/${k.id}`}>{k.trangThai === 'dang_dem' ? 'Đếm tiếp' : 'Xem'}</Link> },
          ]} />
      </Card>
      {dm && tao && <FormKiemKe dm={dm} ngayGanNhat={data?.find((k) => k.trangThai === 'da_chinh')?.ngay ?? null} dong={() => datTao(false)} />}
    </Trang>
  );
}

export const useKiemKe = (id: string | undefined) => useQuery({ queryKey: ['kiem-ke', id], queryFn: () => lay<ChiTietKK>(`/kiem-ke/chi-tiet?id=${id}`), refetchOnWindowFocus: false });

export function DotKiemKe() {
  const { id } = useParams();
  const { data, error } = useKiemKe(id);
  if (error) return <Result status="404" title={error.message} extra={<Link to="/kho/kiem-ke"><Button type="primary">Về danh sách kiểm kê</Button></Link>} />;
  return data ? <Form key={`${data.dot.id}-${data.dot.trangThai}`} d={data} /> : null;
}

function Form({ d }: { d: ChiTietKK }) {
  const { dot: k, dong } = d;
  const { data: dm } = useDanhMuc();
  const { laChu } = usePhien();
  const { refetch } = useKiemKe(String(k.id));
  const { notification } = App.useApp();
  const gui = useGui();
  const di = useNavigate();
  const [hoi, datHoi] = useState<'duyet' | 'huy' | null>(null);
  const [dang, datDang] = useState(false);
  const moSua = k.trangThai === 'dang_dem';
  const f = useBieuMau({
    schema: QtDem,
    dau: { id: k.id, dong: dong.map((x) => ({ id: x.id, demDuoc: x.demDuoc, lyDo: x.lyDo ?? '' })) },
    duong: '/kiem-ke/dem',
    kiemThem: (gt) => Object.fromEntries(gt.dong.flatMap((x, i) => {
      const g = dong[i];
      if (!g) return [];
      const n = x.demDuoc ?? null;
      const so = g.trenSo;
      return [
        [`dong.${i}.demDuoc`, n === null ? CAU_MUA.chuaDem : n < 0 ? undefined : !choSoLe(g.dvt, dm?.donVi) && !laSoTron(n) ? CAU_MUA.soTron(g.dvt) : undefined],
        [`dong.${i}.lyDo`, n !== null && n >= 0 && so !== null && n !== so && !x.lyDo?.trim() ? CAU_MUA.lechPhaiCoLyDo : undefined],
      ];
    })),
    canhBaoThem: (gt) => Object.fromEntries(gt.dong.map((x, i) => [`dong.${i}.demDuoc`, (dong[i]?.trenSo ?? 0) > 0 && (x.demDuoc ?? 0) >= 10 * (dong[i]?.trenSo ?? 0) ? CAU_MUA.gap10 : undefined])),
    xong: () => {
      if (laChu) datHoi('duyet');
      else void gui('/kiem-ke/gui', { id: k.id }).then((kq) => kq && notification.success({ title: `Đã gửi ${k.so} cho chủ gara duyệt`, description: 'Kho chưa thay đổi. Chủ gara duyệt xong thì mới chỉnh.' }));
    },
  });
  const ds = f.gt.dong;
  // Rời ô thì lưu ngay dòng đó. Lưu lần lượt để số gõ sau không bị số gõ trước ghi đè.
  const daLuu = useRef(new Map(dong.map((x) => [x.id, JSON.stringify([x.demDuoc, x.lyDo ?? ''])])));
  const hang = useRef(Promise.resolve());
  const luuDong = (i: number) => {
    const x = ds[i];
    if (!moSua || !x || (x.demDuoc ?? 0) < 0) return;
    const moi = JSON.stringify([x.demDuoc, x.lyDo ?? '']);
    if (daLuu.current.get(x.id) === moi) return;
    hang.current = hang.current.then(async () => {
      try {
        await guiTho('/kiem-ke/dem', { dl: { id: k.id, dong: [x] } });
        daLuu.current.set(x.id, moi);
        await refetch();
      } catch (e) {
        if (!(e instanceof LoiApi)) throw e;
        // Sai số lượng thì ô đã báo đỏ. Mất mạng thì lần rời ô sau lưu lại.
      }
    });
  };
  const luuTam = async () => {
    const kq = await gui('/kiem-ke/dem', { id: k.id, dong: ds.filter((x) => (x.demDuoc ?? 0) >= 0) });
    if (kq) notification.success({ title: 'Đã lưu tạm', description: 'Kho chưa thay đổi.' });
  };
  /** Điền số đếm trong file vào đúng món của đợt, rồi lưu tạm. Món nào không khớp thì kể ra, không tự thêm vào đợt. */
  const tuExcel = async ({ bang }: BangExcel, ten: string) => {
    const doc = docBangDem(bang);
    const coSo = doc.filter((x) => x.demDuoc !== null);
    if (!coSo.length) return void notification.error({ title: `Chưa đọc được ${ten}`, description: CAU_EXCEL.khongCoDem });
    const moi = ds.map((x) => ({ ...x }));
    const sai = doc.filter((x) => x.saiSo).map((x) => `${x.ma} số lượng không đúng`);
    let dien = 0;
    for (const x of coSo) {
      const hop = dong.flatMap((g, i) => (g.ma.toUpperCase() === x.ma && (x.kho === null || g.kho === x.kho) ? [i] : []));
      const i = hop[0];
      const g = i === undefined ? undefined : dong[i];
      if (i === undefined || !g) sai.push(`${x.ma} không có trong đợt này`);
      else if (hop.length > 1) sai.push(`${x.ma} nằm ở cả hai kho, file cần có cột Kho`);
      else if (!choSoLe(g.dvt, dm?.donVi) && !laSoTron(x.demDuoc ?? 0)) sai.push(`${x.ma}: ${CAU_MUA.soTron(g.dvt).toLowerCase()}`);
      else {
        moi[i] = { ...(moi[i] as (typeof moi)[number]), demDuoc: x.demDuoc, lyDo: x.lyDo ?? moi[i]?.lyDo ?? '' };
        dien++;
      }
    }
    if (dien) {
      f.dat({ dong: moi });
      if (!(await gui('/kiem-ke/dem', { id: k.id, dong: moi.filter((x) => (x.demDuoc ?? 0) >= 0) }))) return;
      await refetch();
    }
    const ke = sai.length ? `${sai.length} dòng chưa điền được: ${sai.slice(0, 8).join('; ')}${sai.length > 8 ? '...' : ''}` : undefined;
    notification[sai.length ? 'warning' : 'success']({ duration: sai.length ? 0 : 6, title: `Đã điền số đếm của ${dien} món từ ${ten}`, description: ke ?? 'Kho chưa thay đổi. Món nào lệch thì ghi lý do rồi gửi duyệt.' });
  };
  const xem = dong.map((g, i) => {
    const n = ds[i]?.demDuoc ?? null;
    const lech = moSua ? (n === null || n < 0 || g.trenSo === null ? null : n - g.trenSo) : g.lech;
    return { g, n, lech, tien: lech === null ? null : thanhTien(lech, g.giaVon) };
  });
  const lech = xem.filter((x) => x.lech);
  const giaTri = cong(lech, (x) => x.tien ?? 0);
  const daDem = xem.filter((x) => x.n !== null && x.n >= 0).length;
  const lamViec = async (duong: string, xong: () => void) => {
    datDang(true);
    const kq = await gui(duong, { id: k.id }).catch((e) => { if (!(e instanceof LoiApi)) throw e; notification.error({ title: e.message }); return undefined; }).finally(() => datDang(false));
    datHoi(null);
    if (kq) xong();
  };
  const duyet = () => lamViec('/kiem-ke/duyet', () => notification.success({ title: lech.length ? `Đã chỉnh kho theo ${k.so}` : `${k.so} khớp sổ, kho không đổi` }));
  const o = (i: number, cot: string, ten: string) => ({ f, o: `dong.${i}.${cot}`, nhan: `${dong[i]?.ma}, ${ten}`, anNhan: true });
  return (
    <Trang duong={[<Link key="k" to="/kho">Kho</Link>, <Link key="kk" to="/kho/kiem-ke">Kiểm kê</Link>]} ten={`Kiểm kê kho ${k.so}`} phu={`${dinhDangNgay(k.ngay)}, người đếm: ${d.nguoiDem}`}
      nut={
        <>
          <TheTT t={k.trangThai} />
          {moSua && <Button onClick={() => datHoi('huy')}>Hủy đợt</Button>}
          <Button href={`/in/phieu-dem/${k.id}`} target="_blank">In phiếu đếm</Button>
          {moSua && <Button href={`/api/kiem-ke/mau-dem?id=${k.id}`}>Tải file đếm Excel</Button>}
          {moSua && <NutExcel nhan="Nhập số đếm từ Excel" xong={(b, ten) => void tuExcel(b, ten)} />}
          {moSua && <Button onClick={() => void luuTam()}>Lưu tạm</Button>}
          {moSua && <Button type="primary" loading={f.dangGui} onClick={() => void f.gui()}>{laChu ? 'Duyệt và chỉnh kho' : 'Gửi chủ gara duyệt'}</Button>}
          {k.trangThai === 'cho_duyet' && laChu && <Button onClick={() => void lamViec('/kiem-ke/tra-lai', () => notification.success({ title: 'Đã trả lại để đếm lại' }))}>Trả lại để đếm lại</Button>}
          {k.trangThai === 'cho_duyet' && <Button type="primary" disabled={!laChu} title={laChu ? undefined : 'Đang chờ chủ gara.'} onClick={() => datHoi('duyet')}>Duyệt và chỉnh kho</Button>}
        </>
      }>
      <Luoi cot={3}>
        <The ten="Đã đếm" so={`${daDem} / ${dong.length} mặt hàng`} phu={daDem === dong.length ? 'Đếm xong danh sách đã chọn' : `Còn ${dong.length - daDem} món chưa đếm`} />
        <The ten="Bị lệch" so={`${lech.length} mặt hàng`} phu={lech.length ? lech.slice(0, 3).map((x, i) => (i ? thuongDau(x.g.ten) : x.g.ten)).join(', ') : 'Chưa thấy món nào lệch'} />
        <The ten="Giá trị lệch" so={dinhDangTien(giaTri)} mau={giaTri < 0 ? MAU.do : undefined} phu="Tính theo giá vốn" />
      </Luoi>
      <KhungLoi f={f} lam={laChu ? 'duyệt' : 'gửi'} />
      {k.trangThai === 'da_chinh' && <Typography.Text type="secondary">Kho đã đổi. Sai thì lập đợt mới.</Typography.Text>}
      <Vung ten="Số trên sổ và số đếm được" phai={<Typography.Text type="secondary">Đã đếm {daDem} trên {dong.length} mặt hàng</Typography.Text>}>
        <BangNhap f={f}
          cot={[
            { ten: 'Hàng', rong: 230, o: (i) => <div style={{ lineHeight: '20px', paddingTop: 6 }}><b>{dong[i]?.ma}, {thuongDau(dong[i]?.ten ?? '')}</b>{dong[i]?.viTri && <Typography.Text type="secondary" style={{ display: 'block', fontSize: 13 }}>{dong[i]?.viTri}</Typography.Text>}</div> },
            { ten: 'Kho', rong: 90, o: (i) => TEN_KHO[dong[i]?.kho ?? 'phu_tung'].replace('Kho ', '') },
            { ten: 'Trên sổ', rong: 80, phai: true, o: (i) => { const so = dong[i]?.trenSo ?? null; return so === null ? <Typography.Text type="secondary">Ẩn</Typography.Text> : dinhDangSoLuong(so); } },
            { ten: 'Đếm được', rong: 140, phai: true, o: (i) => !moSua ? <b>{dinhDangSoLuong(dong[i]?.demDuoc ?? 0)}</b> : <div onBlur={() => setTimeout(() => luuDong(i))}><O {...o(i, 'demDuoc', 'số đếm')} kieu="sl" cho="Chưa nhập" hauTo={dong[i]?.dvt.toLowerCase()} /></div> },
            { ten: 'Lệch', rong: 70, phai: true, o: (i) => { const l = xem[i]?.lech; return l == null ? '' : <b style={{ color: l ? MAU.do : undefined }}>{coDau(l, dinhDangSoLuong)}</b>; } },
            { ten: 'Giá trị lệch', rong: 110, phai: true, o: (i) => { const t = xem[i]?.tien; return t == null ? '' : coDau(t, dinhDangSo); } },
            { ten: 'Lý do', rong: 240, o: (i) => !moSua ? dong[i]?.lyDo : <div onBlur={() => setTimeout(() => luuDong(i))}><O {...o(i, 'lyDo', 'lý do lệch')} cho="Chưa nhập" /></div> },
          ]} />
      </Vung>
      {d.quenGhi.length > 0 && <Vung ten="Có thể vì sao lệch"><Flex vertical gap={6}>{d.quenGhi.map((c) => <span key={c}>{c}</span>)}</Flex></Vung>}
      {hoi === 'duyet' && (
        <Modal open width={520} title={`Chỉnh kho theo phiếu kiểm kê ${k.so}?`} onCancel={() => datHoi(null)} mask={{ closable: false }} cancelText="Xem lại" okText="Chỉnh kho" confirmLoading={dang} onOk={() => void duyet()}>
          <Typography.Text>
            {lech.length
              ? `${lech.map((x, i) => `${i ? thuongDau(x.g.ten) : x.g.ten} ${(x.lech ?? 0) < 0 ? 'giảm' : 'tăng'} ${dinhDangSoLuong(Math.abs(x.lech ?? 0))} ${x.g.dvt.toLowerCase()}`).join(', ')}. Ghi ${dinhDangTien(Math.abs(giaTri))} ${giaTri <= 0 ? 'vào chi phí hao hụt' : 'là hàng thừa, giảm chi phí hao hụt'}.`
              : 'Mọi món đều khớp sổ. Kho không đổi.'}
          </Typography.Text>
        </Modal>
      )}
      {hoi === 'huy' && (
        <Modal open width={480} title={`Hủy đợt kiểm kê ${k.so}?`} onCancel={() => datHoi(null)} mask={{ closable: false }} cancelText="Quay lại" okText="Hủy đợt" okButtonProps={{ danger: true }} confirmLoading={dang} onOk={() => void lamViec('/kiem-ke/huy', () => void di('/kho/kiem-ke'))}>
          <Typography.Text>Bỏ {daDem} số đã đếm. Kho không thay đổi.</Typography.Text>
        </Modal>
      )}
    </Trang>
  );
}
