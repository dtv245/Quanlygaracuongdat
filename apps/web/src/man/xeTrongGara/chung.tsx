import { chuanBienSo, dinhDangHen, dinhDangTien, gioCua, goiYRa, type KetQuaKiem, type KhoaXe, lucTu, type TinhTrangXe } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { Checkbox, Flex, Typography } from 'antd';
import { type ReactNode, useRef, useState } from 'react';
import { hoi, lay } from '../../chung/api.ts';
import { BienSo, The, Luoi, MAU } from '../../chung/hienThi.tsx';
import { bayGio } from '../../chung/phien.tsx';

export type RaTam = { nguoiLai: string; raLuc: number; henVe: string; tre: boolean };
export type XeTrong = { tiepNhanId: number; so: string; luc: number; soKm: number | null; xeId: number; bienSo: string; dongXe: string; soKhung: string | null; khachId: number; khach: string; dienThoai: string | null; raTam: RaTam | null; noCu: number; /** Còn vướng tiền gì mà chưa ghi là đã ra được. */ vuong: string | null };
export type SoXe = { con: number; raTam: number; ngoaiBai: number; vao: number; vaoLuc: string[]; ra: number; chuaTra: { tien: number; soDong: number; don: number; xe: number } };
export type ChuaTra = {
  khoanId: number; donId: number | null; so: string; ngay: string; raLuc: number | null; xeId: number; bienSo: string; dongXe: string; chuXe: string; khachId: number | null; aiNo: string; dienThoai: string | null;
  baoHiem: boolean; tong: number; daTra: number; con: number; hanTra: string | null; quaHan: boolean; dangOGara: boolean;
};
export type DsChuaTra = { ds: ChuaTra[]; tong: number; chuaGiao: number; khongXe: number; phaiThu: number };
export type DongRa = { khoa: string; luc: number; bienSo: string; khach: string; dongXe: string; tiepNhanId: number; lyDo: 'Giao xe' | 'Ra tạm' | 'Khách không sửa nữa' | 'Kiểm xe không còn ngoài bãi'; nguoiLay: string; don: { id: number; so: string } | null; daTra: number; conNo: number; veLuc: number | null; dangRaTam: boolean };
export type DongVao = { id: number; so: string; luc: number; raLuc: number | null; dangRaTam: boolean; bienSo: string; khach: string; dongXe: string };
export type VaoRa = { xeRa: DongRa[]; xeVao: DongVao[] };
export type NgayXe = VaoRa & { ngay: string; dau: number; vao: number; ra: number; con: number };
export type ChoRa = KhoaXe & {
  tinhTrang: TinhTrangXe; tiepNhanId: number; so: string; daRa: boolean; bienSo: string; dongXe: string; soKm: number | null; khach: string; dienThoai: string | null; soMon: number;
  don: { id: number; so: string; tong: number; daThu: number; no: { ten: string; con: number; hanTra: string | null }[] } | null; baoGia: { id: number; so: string; tong: number; daThu: number } | null;
};
export type ViecLech = { dongId: number; bienSo: string; tiepNhanId: number | null; khach: string | null; dongXe: string | null; loai: 'khong_thay' | 'xe_la' | 'tre_hen'; ke: string; raTam: { henVe: string; raLuc: number; nguoiLai: string } | null };
export type LanKiem = { id: number; luc: number; ngay: string; nguoi: string; trongSo: number; khop: number; raTam: number; khongThay: number; xeLa: number; lech: number; viec: ViecLech[]; xuLy: string[]; chuaXuLy: number; moLai: { dongId: number; bienSo: string }[] };
export type InKiem = LanKiem & { dong: { id: number; bienSo: string; ketQua: KetQuaKiem; xuLy: string | null; khach: string | null; dongXe: string | null }[] };

const KHOA = 'xe-trong-gara';
export const useSoXe = (bat = true) => useQuery({ queryKey: [KHOA, 'so'], queryFn: () => lay<SoXe>('/xe-trong-gara/so'), enabled: bat, refetchInterval: 60_000 });
export const useXeTrong = () => useQuery({ queryKey: [KHOA, 'trong'], queryFn: () => lay<XeTrong[]>('/xe-trong-gara'), refetchInterval: 60_000 });
export const useChuaTra = () => useQuery({ queryKey: [KHOA, 'chua-tra'], queryFn: () => lay<DsChuaTra>('/xe-trong-gara/chua-tra') });
export const useNgayXe = (ngay: string) => useQuery({ queryKey: [KHOA, 'ngay', ngay], queryFn: () => lay<NgayXe>(hoi('/xe-trong-gara/ngay', { ngay })), placeholderData: (cu) => cu });
export const useTimXe = (tim: string) => useQuery({ queryKey: [KHOA, 'tim', tim], queryFn: () => lay<VaoRa>(hoi('/xe-trong-gara/tim', { tim })), enabled: tim.length > 1, placeholderData: (cu) => cu });
export const useLanKiem = (bat = true, nhip = 30_000) => useQuery({ queryKey: [KHOA, 'lan-kiem'], queryFn: () => lay<LanKiem[]>('/xe-trong-gara/lan-kiem'), enabled: bat, refetchInterval: bat ? nhip : false });
export const useInKiem = (id: string | undefined) => useQuery({ queryKey: [KHOA, 'in', id], queryFn: () => lay<InKiem>(`/in/kiem-xe?id=${id}`) });

/** Biển số, dưới là khách và loại xe. */
export const OXe = ({ x }: { x: { bienSo: string; khach?: string | null; dongXe?: string | null } }) => (
  <Flex vertical gap={4} align="flex-start"><BienSo so={x.bienSo} /><Typography.Text type="secondary" style={{ fontSize: 13 }}>{[x.khach, x.dongXe].filter(Boolean).join(', ') || 'Chưa có phiếu nhận xe'}</Typography.Text></Flex>
);
/** "hẹn về 17:00, đã trễ" */
export const cauHen = (r: { henVe: string }, homNay: string) => `hẹn về ${dinhDangHen(r.henVe, homNay)}${lucTu(r.henVe) <= bayGio() ? ', đã trễ' : ''}`;

const cauLuc = (ds: string[]) => (ds.length === 0 ? 'Chưa có xe nào vào' : ds.length > 4 ? `Từ ${ds[0]} đến ${ds.at(-1)}` : `Lúc ${ds.length === 1 ? ds[0] : `${ds.slice(0, -1).join(', ')} và ${ds.at(-1)}`}`);
export function BonO({ d }: { d: SoXe | undefined }) {
  return (
    <Luoi cot={4}>
      <The ten="Còn trong gara" so={`${d?.con ?? 0} xe`} phu={`${d?.ngoaiBai ?? 0} xe ngoài bãi${d?.raTam ? `, ${d.raTam} xe ra tạm` : ''}`} />
      <The ten="Vào hôm nay" so={`${d?.vao ?? 0} xe`} phu={cauLuc(d?.vaoLuc ?? [])} />
      <The ten="Ra hôm nay" so={`${d?.ra ?? 0} xe`} phu="Không tính xe ra tạm" />
      <The ten="Đã ra, chưa trả tiền" so={dinhDangTien(d?.chuaTra.tien ?? 0)} phu={`${d?.chuaTra.don ?? 0} đơn của ${d?.chuaTra.xe ?? 0} xe`} mau={MAU.cam} />
    </Luoi>
  );
}

// ---------- Đang kiểm dở
/** Các dấu đã đánh giữ trong máy đang kiểm, đóng trang mở lại vẫn còn. Sang ngày khác hoặc lưu xong thì bỏ. */
export type DauKiem = { thay: number[]; khongThay: number[]; xeLa: string[]; /** Lúc bắt đầu đi kiểm, để biết xe nào vừa vào sau đó. */ batDau: number | null };
const TRONG: DauKiem = { thay: [], khongThay: [], xeLa: [], batDau: null };
export const O_NHO_KIEM = 'garapro-kiem-xe';
function docDau(ngay: string): DauKiem {
  try {
    const d = JSON.parse(localStorage.getItem(O_NHO_KIEM) ?? 'null') as (DauKiem & { ngay: string }) | null;
    return d?.ngay === ngay && Array.isArray(d.thay) && Array.isArray(d.khongThay) && Array.isArray(d.xeLa) ? { thay: d.thay, khongThay: d.khongThay, xeLa: d.xeLa, batDau: d.batDau ?? null } : TRONG;
  } catch {
    return TRONG;
  }
}
export function useDauKiem(ngay: string, moLuc: number) {
  const [d, datD] = useState(() => docDau(ngay));
  // Kết quả đọc biển về trễ, lúc đó phải cộng vào dấu mới nhất chứ không phải dấu lúc bấm chụp.
  const nay = useRef(d);
  const luu = (sua: (d: DauKiem) => Partial<DauKiem>) => {
    const moi = { ...nay.current, batDau: nay.current.batDau ?? moLuc, ...sua(nay.current) };
    nay.current = moi;
    datD(moi);
    // Trình duyệt ở chế độ riêng tư có thể không cho cất, khi đó dấu vẫn còn trong trang đang mở.
    try { localStorage.setItem(O_NHO_KIEM, JSON.stringify({ ngay, ...moi })); } catch { /* như trên */ }
  };
  const danh = (id: number, thay: boolean) => luu((d) => ({ thay: thay ? [...new Set([...d.thay, id])] : d.thay.filter((x) => x !== id), khongThay: thay ? d.khongThay.filter((x) => x !== id) : [...new Set([...d.khongThay, id])] }));
  const themLa = (bien: string) => luu((d) => ({ xeLa: [...new Set([...d.xeLa, bien])] }));
  const boLa = (bien: string) => luu((d) => ({ xeLa: d.xeLa.filter((x) => x !== bien) }));
  const nhanXong = (id: number, bien: string) => luu((d) => ({ thay: [...new Set([...d.thay, id])], khongThay: d.khongThay.filter((x) => x !== id), xeLa: d.xeLa.filter((x) => x !== bien) }));
  const xoa = () => { nay.current = TRONG; datD(TRONG); try { localStorage.removeItem(O_NHO_KIEM); } catch { /* như trên */ } };
  return { ...d, danh, themLa, boLa, nhanXong, xoa };
}
type XeKhongThay = { tiepNhanId: number; bienSo: string; luc: number; vuong: string | null };
/** Xe nào không thấy thì chọn sẵn là đã ra, xe nào phải xem lại. Người kiểm đổi được trước khi lưu. */
export function useChonRa<T extends XeKhongThay>(khongThay: T[], lan: Parameters<typeof goiYRa>[1], chonSan: (x: T) => boolean = () => true) {
  const [doi, datDoi] = useState<Record<number, boolean>>({});
  const ds = khongThay.map((x) => { const g = goiYRa(x, lan); return { x, ...g, chon: g.duoc && (doi[x.tiepNhanId] ?? (g.chon && chonSan(x))) }; });
  return { ds, ra: ds.filter((d) => d.chon).map((d) => d.x.tiepNhanId), doi: (id: number, chon: boolean) => datDoi((cu) => ({ ...cu, [id]: chon })), xoa: () => datDoi({}) };
}
/** Một xe trong sổ còn mà ngoài bãi không thấy: đánh dấu Xe đã ra, hoặc báo còn vướng gì. */
export const OChonRa = ({ d, doi, xe }: { d: { x: XeKhongThay; duoc: boolean; chon: boolean; cau: string | null }; doi: (chon: boolean) => void; xe?: ReactNode }) => (
  <div style={{ background: d.duoc ? '#fffbe6' : '#fff2f0', border: `1px solid ${d.duoc ? '#ffe58f' : '#ffccc7'}`, borderRadius: 8, padding: 12 }}>
    {xe ?? <BienSo so={d.x.bienSo} />}
    <div style={{ marginTop: 6 }}>Trong sổ còn, ngoài bãi không thấy.</div>
    {d.cau && <div style={{ color: MAU.do }}>{d.cau}</div>}
    {d.duoc && <Checkbox checked={d.chon} onChange={(e) => doi(e.target.checked)} style={{ marginTop: 8 }} aria-label={`Xe ${d.x.bienSo} đã ra`}><b>Xe đã ra</b></Checkbox>}
  </div>
);
/** Sau khi tiếp nhận một xe chưa có trong sổ từ màn Kiểm xe, tự đánh dấu Có xe và bỏ khỏi danh sách xe lạ. */
export function ghiNhanXeVaoKiem(ngay: string, tiepNhanId: number, bienSo: string): void {
  const cu = docDau(ngay);
  const moi: DauKiem = { thay: [...new Set([...cu.thay, tiepNhanId])], khongThay: cu.khongThay.filter((x) => x !== tiepNhanId), xeLa: cu.xeLa.filter((x) => x !== bienSo), batDau: cu.batDau };
  try { localStorage.setItem(O_NHO_KIEM, JSON.stringify({ ngay, ...moi })); } catch { /* chế độ riêng tư */ }
}
export const bienDung = (s: string) => chuanBienSo(s);
export const cauRaLuc = (r: { raLuc: number; henVe: string }, homNay: string) => `Ra tạm lúc ${gioCua(r.raLuc)}, ${cauHen(r, homNay)}`;
