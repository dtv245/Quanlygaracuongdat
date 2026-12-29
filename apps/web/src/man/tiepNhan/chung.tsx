import { CAU_AI, CAU_BAN, chuanBienSo, dinhDangDienThoai, dinhDangNgay, dinhDangSo, type GocChup, thuongDau } from '@garapro/core';
import { CameraOutlined, RobotOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { App, Button, Checkbox, Flex, Typography } from 'antd';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { guiAnh, hoi, lay, LoiApi, type Tep } from '../../chung/api.ts';
import { type BieuMau, O } from '../../chung/bieuMau.tsx';
import type { DanhMuc, Khach, Xe } from '../../chung/danhMuc.ts';
import { useTinhTrangAi } from '../../chung/oAi.tsx';
import { thuNho } from '../chup/khoAnh.ts';
import { ODongXe, vietBien } from '../khachXe/form.tsx';

export type LichSuSua = { id: number; so: string; ngay: string; tong: number; giao: { luc: number; soKm: number | null } | null; dong: { id: number; ten: string; loai: 'dich_vu' | 'hang_hoa'; baoHanhThang: number; denNgay: string | null }[] };
type XeTra = { xe: Xe; khach: Khach | null; soLanVao: number; phieu: { id: number; so: string; ngay: string; soKm: number; henTra: string | null; yeuCau: string; tep: (Tep & { nhom: string | null })[] } | null; lichSu: LichSuSua[] };
export type TraBien = XeTra | { xe: null };
export type TiepNhanXem = {
  id: number; so: string; ngay: string; xeId: number; khachId: number; soKm: number; mucXang: string | null; henTra: string | null; yeuCau: string; doDeLai: string | null; kiemTra: string[]; trangThai: 'dang_o_xuong' | 'da_giao' | 'da_tra'; luc: number; dongLuc: number | null; lyDoTra: string | null;
  bienSo: string; dongXe: string; namSx: number | null; khach: string; dienThoai: string | null; baoHanh: { aiChiu: 'gara' | 'ncc' | 'khach'; donBanId: number; loiGi: string } | null; baoGia: { id: number; so: string; trangThai: string }[];
};
export type TiepNhanDayDu = TiepNhanXem & { tep: (Tep & { nhom: GocChup | 'hong' | null })[] };

type XeOXuong = { tiepNhanId: number; xeId: number; bienSo: string; dongXe: string; khach: string };
export const useXeOXuong = () => useQuery({ queryKey: ['tiep-nhan', 'xe-o-xuong'], queryFn: () => lay<XeOXuong[]>('/tiep-nhan/xe-o-xuong') });

/** Gõ đủ biển số thì tra hồ sơ xe. */
export function useTraBien(bienSo: string | null | undefined) {
  const b = bienSo ? chuanBienSo(bienSo) : null;
  const { data } = useQuery({ queryKey: ['tra-bien', b], queryFn: () => lay<TraBien>(hoi('/xe/tra-bien', { bienSo: b })), enabled: Boolean(b), staleTime: 5000 });
  return b ? data : undefined;
}
/** Lỗi số km so với lần trước, dùng cho phiếu nhận xe và báo giá. */
export const loiKm = (tra: TraBien | undefined, gt: { soKm: unknown; thayDongHo?: boolean | undefined }) =>
  tra?.xe && tra.xe.soKm !== null && typeof gt.soKm === 'number' && gt.soKm < tra.xe.soKm && !gt.thayDongHo ? CAU_BAN.lanTruocKm(dinhDangSo(tra.xe.soKm)) : undefined;

/** Xe đã có hồ sơ thì tự điền chủ xe, điện thoại, dòng xe. Đổi sang biển lạ thì bỏ những gì đã tự điền. */
export function useDienXe(f: BieuMau, tra: TraBien | undefined, them?: (x: XeTra) => object) {
  const daDien = useRef<string | null>(null);
  const giuLanDau = useRef(Boolean(f.gt.tenKhach));
  const xeId = tra ? (tra.xe?.id ?? 0) : null;
  const dien = useRef<() => void>(() => undefined);
  useEffect(() => {
    dien.current = () => {
      if (!tra) return;
      if (!tra.xe) {
        if (daDien.current !== null && f.gt.tenKhach === daDien.current) f.dat({ tenKhach: '', dienThoai: '', dongXe: '' });
        daDien.current = null;
        return;
      }
      daDien.current = tra.khach?.ten ?? '';
      if (giuLanDau.current) giuLanDau.current = false;
      else f.dat({ tenKhach: tra.khach?.ten ?? '', dienThoai: dinhDangDienThoai(tra.khach?.dienThoai), dongXe: tra.xe.dongXe, ...them?.(tra as XeTra) });
    };
  });
  useEffect(() => {
    if (xeId !== null) dien.current();
  }, [xeId]);
}

type BienDoc = { bienSo: string; gan: { bienSo: string; khach: string } | null };
type ChupBien = { nut: ReactNode; nhac: (tra: TraBien | undefined) => string | undefined };
/** Chụp biển số để AI đọc rồi điền vào ô. Người dùng so lại rồi mới lưu, AI không tự nhận xe. */
export function useChupBien(f: BieuMau, dien: (bien: string) => void): ChupBien {
  const { message } = App.useApp();
  const san = useTinhTrangAi() === 'san_sang';
  const [dang, datDang] = useState(false);
  const o = useRef<HTMLInputElement>(null);
  const [doc, datDoc] = useState<BienDoc | null>(null);
  // AI đọc mất một lúc. Trong lúc đó người dùng gõ biển khác thì giữ cái họ gõ.
  const dangCo = useRef('');
  useEffect(() => void (dangCo.current = f.gt.bienSo ?? ''));
  const docAnh = async (tep: File) => {
    const luc = dangCo.current;
    datDang(true);
    try {
      const kq = await guiAnh<BienDoc>('/ai/doc-bien-so', await thuNho(tep));
      if (dangCo.current !== luc) return;
      datDoc(kq);
      f.datO('bienSo', kq.bienSo);
      dien(kq.bienSo);
    } catch (e) {
      void message.error(e instanceof LoiApi ? e.message : CAU_AI.khongBien, 8);
    } finally {
      datDang(false);
    }
  };
  return {
    nut: san && (
      <>
        <Button type="link" size="small" icon={<CameraOutlined aria-hidden />} loading={dang} onClick={() => o.current?.click()} style={{ padding: 0, height: 22 }}>{dang ? 'Đang đọc biển số' : 'Chụp biển số'}</Button>
        <input ref={o} type="file" hidden accept="image/*" aria-label="Ảnh biển số" onChange={(e) => { const t = e.target.files?.[0]; e.target.value = ''; if (t) void docAnh(t); }} />
      </>
    ),
    nhac: (tra) => {
      if (!doc || f.gt.bienSo !== doc.bienSo) return undefined;
      return doc.gan ? CAU_AI.bienGan(doc.gan) : tra && !tra.xe ? CAU_AI.soLaiBien : undefined;
    },
  };
}

/** Biển số, chủ xe, điện thoại, dòng xe, số km. */
export function OXeKhach({ f, dm, tra, doiBien, thu, giua, khoaBien, chupBien }: { f: BieuMau; dm: DanhMuc; tra: TraBien | undefined; doiBien: (v: string) => void; thu: (soLan: number) => string; giua?: ReactNode; khoaBien?: boolean; chupBien?: ChupBien }) {
  const x = tra?.xe;
  const kmTruoc = x?.soKm ?? null;
  const nhoHon = kmTruoc !== null && typeof f.gt.soKm === 'number' && f.gt.soKm < kmTruoc;
  return (
    <>
      <O f={f} o="bienSo" nhan="Biển số" batBuoc chuan={vietBien} khiDoi={doiBien} khoa={khoaBien} phai={chupBien?.nut} canhBao={chupBien?.nhac(tra)} tot={x && thu((tra as XeTra).soLanVao)} goiY={tra && !x && 'Xe mới, phần mềm sẽ lập hồ sơ'} />
      <O f={f} o="tenKhach" nhan="Chủ xe" batBuoc />
      <O f={f} o="dienThoai" nhan="Điện thoại" batBuoc />
      {giua}
      {tra && !x && <ODongXe f={f} dm={dm} nhan="Dòng xe" />}
      <O f={f} o="soKm" nhan="Số km" batBuoc kieu="tien" hauTo="km" goiY={kmTruoc !== null && `Lần trước ${dinhDangSo(kmTruoc)} km`}
        phai={(nhoHon || f.gt.thayDongHo) && <Checkbox checked={Boolean(f.gt.thayDongHo)} onChange={(e) => f.dat({ thayDongHo: e.target.checked })}>Xe đã thay đồng hồ</Checkbox>} />
    </>
  );
}

export const LichSuXe = ({ tra }: { tra: TraBien | undefined }) =>
  tra?.xe ? (
    <Flex vertical gap={6}>
      {(tra as XeTra).lichSu.slice(0, 5).map((l) => <span key={l.id}>{dinhDangNgay(l.ngay)}: {l.dong.slice(0, 3).map((d) => thuongDau(d.ten)).join(', ')}{l.dong.length > 3 ? ` và ${l.dong.length - 3} việc khác` : ''}, {dinhDangSo(l.tong)} đ</span>)}
      {!(tra as XeTra).lichSu.length && <Typography.Text type="secondary">Xe chưa sửa lần nào ở gara</Typography.Text>}
      <Link to={`/khach-xe/xe/${tra.xe.id}`}>Mở hồ sơ xe</Link>
    </Flex>
  ) : <Typography.Text type="secondary">Gõ biển số để xem lịch sử</Typography.Text>;

/** Khối xanh nhắc việc. Nội dung tính từ sổ, không cần nối AI. */
export function TheNhac({ ten, children, nut }: { ten: string; children: ReactNode; nut?: ReactNode }) {
  return (
    <div style={{ background: '#f0f5ff', border: '1px solid #adc6ff', borderRadius: 8, padding: '14px 18px' }}>
      <Flex gap={8} align="center" style={{ marginBottom: 8, color: '#10239e', fontWeight: 600 }}><RobotOutlined aria-hidden />{ten}</Flex>
      {children}
      {nut && <Flex gap={8} wrap style={{ marginTop: 12 }}>{nut}</Flex>}
    </div>
  );
}
