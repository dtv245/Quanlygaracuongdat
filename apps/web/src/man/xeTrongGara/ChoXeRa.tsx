import { boDau, CAU_BAN, CAU_XE, dinhDangDienThoai, dinhDangNgay, dinhDangSo, dinhDangTien, KHOA_XE, lucTu, ngayGioCua, QtGiaoBaoHanh, QtRaTam, QtSuaHenVe } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { App, AutoComplete, Button, Flex, Modal, Radio, Typography } from 'antd';
import { type ReactNode, useState } from 'react';
import { useNavigate } from 'react-router';
import { lay } from '../../chung/api.ts';
import { O, useBieuMau } from '../../chung/bieuMau.tsx';
import { useDanhMuc } from '../../chung/danhMuc.ts';
import { useGui } from '../../chung/gui.tsx';
import { Cau, Dong, KhoiKq, Luoi, MAU } from '../../chung/hienThi.tsx';
import { HopForm } from '../../chung/hopForm.tsx';
import { bayGio } from '../../chung/phien.tsx';
import { GiaoXe } from '../banHang/GiaoXe.tsx';
import { useDon } from '../banHang/chung.tsx';
import { useBaoGia } from '../baoGia/chung.tsx';
import { type ChoRa, useXeTrong } from './chung.tsx';

const { Text } = Typography;
type LyDo = 'giao' | 'ra_tam' | 'khong_sua';

/** Xe ra tạm đã quay lại. */
export function useXeDaVe() {
  const gui = useGui();
  const { notification } = App.useApp();
  return async (x: { tiepNhanId: number; bienSo: string }) => {
    if (await gui('/xe-trong-gara/da-ve', { tiepNhanId: x.tiepNhanId })) notification.success({ title: `Xe ${x.bienSo} đã về gara` });
  };
}

/** Hỏi xe ra vì sao, rồi mở đúng form. Chưa tính tiền thì nói rõ đang vướng gì và cho làm luôn việc đó. */
export function ChoXeRa({ id, dong }: { id: number; dong: () => void }) {
  const { data: d } = useQuery({ queryKey: ['xe-trong-gara', 'cho-ra', id], queryFn: () => lay<ChoRa>(`/xe-trong-gara/cho-ra?id=${id}`) });
  const [buoc, datBuoc] = useState<LyDo | null>(null);
  if (!d) return null;
  if (buoc === 'ra_tam') return <FormRaTam tiepNhanId={id} dong={dong} />;
  if (buoc === 'giao') return d.don ? <GiaoTuDon donId={d.don.id} dong={dong} /> : <FormGiaoBaoHanh d={d} dong={dong} />;
  if (d.daRa || d.tinhTrang === 'ra_tam') return <Modal open title={`Cho xe ${d.bienSo} ra khỏi gara`} onCancel={dong} footer={<Button type="primary" onClick={dong}>Đóng</Button>}><Cau>{d.daRa ? KHOA_XE.daRa : KHOA_XE.dangRaTam}</Cau></Modal>;
  if (d.tinhTrang === 'da_duyet' || d.tinhTrang === 'da_xuat' || d.tinhTrang === 'cho_thu') return <ChuaChoRa d={d} raTam={() => datBuoc('ra_tam')} dong={dong} />;
  return <ChonLyDo d={d} tiep={datBuoc} dong={dong} />;
}

const Chon = ({ gia, ten, ke, khoa }: { gia: LyDo; ten: string; ke: string; khoa: string | null }) => (
  <Radio value={gia} disabled={khoa !== null} className="o-ly-do"><Flex vertical><Text strong disabled={khoa !== null}>{ten}</Text><Text type="secondary">{khoa ?? ke}</Text></Flex></Radio>
);
function ChonLyDo({ d, tiep, dong }: { d: ChoRa; tiep: (l: LyDo) => void; dong: () => void }) {
  const [chon, datChon] = useState<LyDo | null>(d.giao === null ? 'giao' : null);
  const [dang, datDang] = useState(false);
  const gui = useGui();
  const { notification } = App.useApp();
  const khongSua = async () => {
    datDang(true);
    const kq = await gui<{ so: string }>('/xe-trong-gara/khong-sua', { tiepNhanId: d.tiepNhanId });
    datDang(false);
    if (!kq) return;
    notification.success({ title: `Xe ${d.bienSo} đã ra khỏi gara`, description: `Phiếu ${kq.so} đóng lại.` });
    dong();
  };
  const no = d.don?.no ?? [];
  return (
    <Modal open width={640} title={`Cho xe ${d.bienSo} ra khỏi gara`} onCancel={dong}
      footer={<><Button onClick={dong}>Hủy</Button><Button type="primary" loading={dang} disabled={!chon} onClick={() => (chon === 'khong_sua' ? void khongSua() : chon && tiep(chon))}>{chon === 'giao' ? 'Tiếp, ghi giao xe' : chon === 'ra_tam' ? 'Tiếp, ghi xe ra tạm' : 'Cho xe ra'}</Button></>}>
      <Flex vertical gap={16} style={{ paddingTop: 8 }}>
        <Text>Xe này ra vì sao?</Text>
        <Radio.Group aria-label="Xe này ra vì sao" value={chon} onChange={(e) => datChon(e.target.value as LyDo)} style={{ display: 'grid', gap: 8 }}>
          <Chon gia="giao" ten="Giao xe cho khách" ke="Đã sửa xong. Mở form Giao xe để ghi người nhận, số km." khoa={d.giao} />
          <Chon gia="ra_tam" ten="Ra tạm, còn quay lại" ke="Chạy thử, đưa sang xưởng khác, đi đăng kiểm, khách mượn xe." khoa={d.raTam} />
          <Chon gia="khong_sua" ten="Khách không sửa nữa" ke="Chỉ chọn được khi khách chưa duyệt báo giá và chưa xuất phụ tùng." khoa={d.khongSua} />
        </Radio.Group>
        {d.don && (
          <div className="khoi-vang">
            <Dong a={`Đơn ${d.don.so}`} tien={d.don.tong} />
            <Dong a="Đã thu" tien={d.don.daThu} />
            {no.map((n) => <Dong key={n.ten} dam a={`${n.ten} còn nợ${n.hanTra ? `, hạn ${dinhDangNgay(n.hanTra)}` : ''}`} tien={n.con} mau={MAU.cam} />)}
          </div>
        )}
        {d.tinhTrang === 'bao_hanh' && <Text type="secondary">Xe làm bảo hành, khách không phải trả tiền nên không cần đơn bán.</Text>}
        {no.length > 0 && <Text type="secondary">Phần còn lại đã ghi nợ có hạn trả, nên xe được ra. Xe tự vào danh sách Đã ra, chưa trả tiền.</Text>}
      </Flex>
    </Modal>
  );
}

/** Chưa tính tiền thì xe chưa được ra. */
function ChuaChoRa({ d, raTam, dong }: { d: ChoRa; raTam: () => void; dong: () => void }) {
  const di = useNavigate();
  const { cau, dongSo, ke, nut } = ((): { cau: string; dongSo: [string, ReactNode][]; ke: string; nut: { ten: string; duong: string } } => {
    if (d.tinhTrang === 'cho_thu') {
      return {
        cau: `Đơn ${d.don?.so} chưa thu tiền, cũng chưa ghi nợ.`,
        dongSo: [[`Đơn ${d.don?.so}`, dinhDangTien(d.don?.tong ?? 0)], ['Đã thu', dinhDangTien(d.don?.daThu ?? 0)]],
        ke: KHOA_XE.thuTien, nut: { ten: 'Thu tiền', duong: `/ban-hang/${d.don?.id}?thu=1` },
      };
    }
    const chung: [string, ReactNode][] = [['Phụ tùng đã xuất kho', `${d.soMon} món`], ['Đơn bán', 'Chưa lập'], ['Đã thu', dinhDangTien(d.baoGia?.daThu ?? 0)]];
    if (d.baoGia) {
      return {
        cau: 'Khách đã duyệt báo giá nhưng chưa lập đơn bán, nên chưa có số tiền phải thu.',
        dongSo: [[`Báo giá ${d.baoGia.so}, khách đã duyệt`, dinhDangTien(d.baoGia.tong)], ...chung],
        ke: 'Lập đơn bán rồi thu tiền, hoặc ghi nợ có hạn trả. Sau đó mới giao xe.', nut: { ten: 'Lập đơn bán', duong: `/ban-hang/tu-bao-gia/${d.baoGia.id}` },
      };
    }
    return {
      cau: 'Đã xuất phụ tùng cho xe nhưng chưa có báo giá khách duyệt, nên chưa có số tiền phải thu.', dongSo: chung,
      ke: 'Lập báo giá, khách đồng ý thì lập đơn bán rồi thu tiền. Phụ tùng không dùng thì trả lại kho.', nut: { ten: 'Lập báo giá', duong: `/bao-gia/lap?bien=${d.bienSo}` },
    };
  })();
  return (
    <Modal open width={600} title={`Xe ${d.bienSo} chưa cho ra hẳn được`} onCancel={dong}
      footer={<><Button onClick={dong}>Đóng</Button><Button onClick={raTam}>Cho ra tạm</Button><Button type="primary" onClick={() => void di(nut.duong)}>{nut.ten}</Button></>}>
      <Flex vertical gap={16} style={{ paddingTop: 8 }}>
        <Cau>{cau}</Cau>
        <KhoiKq sai>{dongSo.map(([a, b]) => <Dong key={a} a={a} b={b} />)}</KhoiKq>
        <Text>{ke}</Text>
      </Flex>
    </Modal>
  );
}

function GiaoTuDon({ donId, dong }: { donId: number; dong: () => void }) {
  const { data: don } = useDon(donId);
  const { data: bg } = useBaoGia(don?.baoGiaId);
  if (!don || (don.baoGiaId && !bg)) return null;
  return <GiaoXe d={don} kiem={[]} nhacKm={bg?.baoGia.nhacKm ?? null} dong={dong} />;
}

/** Xe bảo hành mà khách không phải trả tiền: không có đơn bán, chỉ ghi ai nhận xe, lúc nào, bao nhiêu km. */
function FormGiaoBaoHanh({ d, dong }: { d: ChoRa; dong: () => void }) {
  const { notification } = App.useApp();
  const [luc] = useState(() => ngayGioCua(bayGio()));
  const dungChu = (ten: unknown) => typeof ten === 'string' && ten.trim() !== '' && boDau(ten.trim()) === boDau(d.khach);
  const f = useBieuMau<typeof QtGiaoBaoHanh, { bienSo: string; so: string }>({
    schema: QtGiaoBaoHanh,
    dau: { tiepNhanId: d.tiepNhanId, nguoiNhan: '', dienThoaiNhan: '', soKm: null, luc },
    duong: '/xe-trong-gara/giao-bao-hanh',
    kiemThem: (gt) => ({
      dienThoaiNhan: Boolean(gt.nguoiNhan?.trim()) && !dungChu(gt.nguoiNhan) && !gt.dienThoaiNhan?.trim() && CAU_BAN.khachKhac,
      soKm: gt.soKm === null || gt.soKm === undefined ? 'Nhập số km trên đồng hồ' : d.soKm !== null && gt.soKm < d.soKm && CAU_BAN.kmGiao(dinhDangSo(d.soKm)),
      luc: Boolean(gt.luc) && lucTu(gt.luc) > bayGio() + 60_000 && CAU_BAN.chuaToiGio,
    }),
    xong: (kq) => { notification.success({ title: `Đã giao xe ${kq.bienSo}`, description: `Phiếu ${kq.so} đóng lại. Khách không phải trả tiền.` }); dong(); },
  });
  const chuXe = dungChu(f.gt.nguoiNhan);
  return (
    <HopForm f={f} ten={`Giao xe bảo hành ${d.bienSo}`} nut="Xác nhận đã giao xe" lam="giao" dong={dong}>
      <Luoi>
        <O f={f} o="nguoiNhan" nhan="Người nhận xe" batBuoc tot={chuXe && 'Đúng chủ xe'} goiY={`Chủ xe: ${d.khach}`}
          con={(p) => <AutoComplete id={p.id} style={{ width: '100%' }} status={p.status} value={p.value} options={[{ value: d.khach, label: `${d.khach}, chủ xe` }]} onChange={p.onChange} onBlur={p.onBlur} placeholder="Chưa nhập" />} />
        <O f={f} o="dienThoaiNhan" nhan="Điện thoại người nhận" batBuoc={Boolean(f.gt.nguoiNhan) && !chuXe} goiY={chuXe && dinhDangDienThoai(d.dienThoai)} />
        <O f={f} o="soKm" nhan="Số km lúc giao" batBuoc kieu="tien" hauTo="km" goiY={d.soKm !== null && `Lúc nhận ${dinhDangSo(d.soKm)} km`} />
        <O f={f} o="luc" nhan="Thời điểm giao" batBuoc kieu="ngayGio" />
      </Luoi>
      <KhoiKq><Dong a="Khách phải trả" b="0 đ" /><Dong a="Kho, quỹ, công nợ" b="Không đổi" /></KhoiKq>
    </HopForm>
  );
}

const quaGio = (v: string | null | undefined) => Boolean(v) && lucTu(v as string) <= bayGio() && CAU_XE.gioQua;
export function FormRaTam({ tiepNhanId, dong }: { tiepNhanId: number; dong: () => void }) {
  const { notification } = App.useApp();
  const { data } = useXeTrong();
  const { data: dm } = useDanhMuc();
  const ds = (data ?? []).filter((x) => !x.raTam);
  const f = useBieuMau<typeof QtRaTam, { bienSo: string }>({
    schema: QtRaTam,
    dau: { tiepNhanId, nguoiLai: '', henVe: null as never },
    duong: '/xe-trong-gara/ra-tam',
    kiemThem: (gt) => ({ henVe: quaGio(gt.henVe) }),
    xong: (kq) => { notification.success({ title: `Xe ${kq.bienSo} ra tạm`, description: 'Xe vẫn tính là còn trong gara. Xe về thì bấm Xe đã về.' }); dong(); },
  });
  const x = ds.find((y) => y.tiepNhanId === f.gt.tiepNhanId);
  const nguoi = [...(dm?.nhanVien ?? []).filter((n) => n.hoatDong).map((n) => ({ value: n.ten, label: n.ten })), ...(x ? [{ value: x.khach, label: `${x.khach}, chủ xe` }] : [])];
  return (
    <HopForm f={f} ten="Cho xe ra tạm" nut="Ghi xe ra tạm" dong={dong} rong={560}>
      <O f={f} o="tiepNhanId" nhan="Biển số" batBuoc kieu="chon" luaChon={ds.map((y) => ({ value: y.tiepNhanId, label: `${y.bienSo}, ${y.khach}` }))} />
      <O f={f} o="nguoiLai" nhan="Người lái" batBuoc goiY="Nhân viên hoặc khách"
        con={(p) => <AutoComplete id={p.id} style={{ width: '100%' }} status={p.status} value={p.value} options={nguoi} showSearch={{ filterOption: (go, o) => boDau(String(o?.value ?? '')).includes(boDau(go)) }} onChange={p.onChange} onBlur={p.onBlur} placeholder="Chưa nhập" />} />
      <O f={f} o="henVe" nhan="Hẹn về" batBuoc kieu="ngayGio" goiY="Quá giờ thì nhắc ở Tổng quan" />
      <KhoiKq><Dong a="Xe vẫn tính là còn trong gara" b="Có" /><Dong a="Kho, quỹ, công nợ" b="Không đổi" /></KhoiKq>
    </HopForm>
  );
}
export function FormSuaHen({ x, dong }: { x: { tiepNhanId: number; bienSo: string; nguoiLai: string; henVe: string }; dong: () => void }) {
  const { notification } = App.useApp();
  const f = useBieuMau<typeof QtSuaHenVe, { bienSo: string }>({
    schema: QtSuaHenVe,
    dau: { tiepNhanId: x.tiepNhanId, henVe: x.henVe },
    duong: '/xe-trong-gara/sua-hen',
    kiemThem: (gt) => ({ henVe: quaGio(gt.henVe) }),
    xong: (kq) => { notification.success({ title: `Đã sửa giờ hẹn về của xe ${kq.bienSo}` }); dong(); },
  });
  return (
    <HopForm f={f} ten={`Sửa giờ hẹn về, xe ${x.bienSo}`} nut="Lưu giờ hẹn" dong={dong} rong={480}>
      <Text>Người lái: {x.nguoiLai}</Text>
      <O f={f} o="henVe" nhan="Hẹn về" batBuoc kieu="ngayGio" goiY="Quá giờ thì nhắc ở Tổng quan" />
    </HopForm>
  );
}
