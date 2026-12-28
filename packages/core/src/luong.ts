import { cong, HE_SO_SL, nhanChia } from './tien.ts';

/** Lương theo công: lương tháng ÷ số công đủ tháng × số công. Số công nhân 1.000, 26,5 công là 26500. */
export const luongTheoCong = (luongThang: number, soCong: number, congDuThang = 26 * HE_SO_SL): number => nhanChia(luongThang, soCong, congDuThang);

export type LuongVao = { luongThang: number; soCong: number; congDuThang?: number; cong?: number[]; tru?: number[]; daUng?: number };
export type LuongRa = { theoCong: number; tongCong: number; tongTru: number; chiPhi: number; ungTru: number; conNhan: number; ungConLai: number };

/** Còn nhận = lương theo công + các khoản cộng − các khoản trừ − đã ứng. Ứng quá thì phần thừa sang tháng sau. */
export function tinhLuong(v: LuongVao): LuongRa {
  const theoCong = luongTheoCong(v.luongThang, v.soCong, v.congDuThang);
  const tongCong = cong(v.cong ?? [], (x) => x);
  const tongTru = cong(v.tru ?? [], (x) => x);
  const chiPhi = theoCong + tongCong - tongTru;
  const daUng = v.daUng ?? 0;
  const ungTru = Math.min(daUng, Math.max(chiPhi, 0));
  return { theoCong, tongCong, tongTru, chiPhi, ungTru, conNhan: chiPhi - ungTru, ungConLai: daUng - ungTru };
}
