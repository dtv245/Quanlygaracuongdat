/** Khung camera dùng chung cho hóa đơn, biển số và ảnh xe. File này chỉ quyết lúc nào máy tự chụp, không đụng tới camera. */
export type LoaiChup = 'hoa_don' | 'bien_so' | 'anh_xe';
export const CACH_CHUP = { tu_dong: 'Tự động', thu_cong: 'Thủ công' } as const;
export type CachChup = keyof typeof CACH_CHUP;
/** Cách chụp khi điện thoại chưa chọn lần nào. */
export const CACH_DAU: Record<LoaiChup, CachChup> = { hoa_don: 'tu_dong', bien_so: 'tu_dong', anh_xe: 'thu_cong' };

export const GIU_YEN = 1000;
export const NHAC_SAU = 10_000;
/** Hai khung hình cách nhau lâu hơn mức này thì máy vừa bị treo, không biết ở giữa tay có rung không. */
const KHUNG_XA = 700;

export const CAU_CHUP = {
  hoa_don: { tim: 'Đưa đủ 4 góc tờ giấy vào khung', dat: 'Đủ 4 góc, giữ yên' },
  bien_so: { tim: 'Đưa biển số vào khung', dat: 'Thấy biển số, giữ yên' },
  anh_xe: { tim: 'Giữ yên máy là chụp', dat: 'Giữ yên' },
  mo: 'Ảnh còn mờ, giữ yên máy',
  tay: 'Bấm nút tròn để chụp',
  nhac: 'Quá 10 giây chưa chụp được. Đổi sang Thủ công rồi bấm nút tròn.',
  khongMo: 'Không mở được camera trong trang. Mở máy ảnh của điện thoại để chụp.',
  keTiep: 'Đã chụp. Đi sang xe kế tiếp',
  daChup: (n: number) => `Đã chụp ${n} ảnh`,
} as const;

/** Những gì dò được trên một khung hình. Ảnh xe không phải tìm gì nên thay luôn là có. */
export type KhungHinh = { thay: boolean; ro: boolean; yen: boolean; /** Cảnh đã khác hẳn tấm vừa tự chụp, chỉ cần khi chụp nhiều tấm liền. */ doiCanh?: boolean };
export type TrangThaiChup = { batDau: number; yenTu: number | null; truoc: number | null; daChup: boolean };
export const batDauChup = (luc: number): TrangThaiChup => ({ batDau: luc, yenTu: null, truoc: null, daChup: false });

/** Xét một khung hình. Chụp một lần rồi thôi. Ảnh xe, và biển số khi quét liên tục cả bãi, thì chờ chuyển máy sang chỗ khác mới chụp tấm nữa. */
export function buocChup(t: TrangThaiChup, k: KhungHinh, luc: number, loai: LoaiChup, cach: CachChup, nhieuTam = loai === 'anh_xe'): { t: TrangThaiChup; dat: boolean; chup: boolean; nhac: boolean } {
  const dat = k.thay && k.ro;
  if (cach === 'thu_cong') return { t: batDauChup(luc), dat, chup: false, nhac: false };
  if (t.daChup && !(nhieuTam && k.doiCanh)) return { t: { ...t, truoc: luc }, dat, chup: false, nhac: false };
  const batDau = t.daChup ? luc : t.batDau;
  const lienTuc = t.truoc !== null && luc - t.truoc <= KHUNG_XA;
  const yenTu = dat && k.yen ? (lienTuc && !t.daChup ? (t.yenTu ?? luc) : luc) : null;
  const chup = yenTu !== null && luc - yenTu >= GIU_YEN;
  return { t: { batDau, yenTu, truoc: luc, daChup: chup }, dat, chup, nhac: !chup && luc - batDau >= NHAC_SAU };
}
