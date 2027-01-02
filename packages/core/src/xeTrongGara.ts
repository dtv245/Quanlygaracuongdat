import { bienGanGiong } from './danhMuc.ts';
import { dinhDangNgayNgan } from './ngay.ts';
import { CAU_BAN } from './quyTac/banHang.ts';

/** Tình trạng một phiếu nhận xe, như người dùng thấy. */
export const TRANG_THAI_NHAN = { dang_o_xuong: 'Đang ở xưởng', da_giao: 'Đã giao xe', da_tra: 'Đã trả xe' } as const;

/** Xe đang ở đâu trong một lần sửa. Tính từ phiếu đã ghi, không ai phải chọn tay. */
export type TinhTrangXe = 'ra_tam' | 'chua_duyet' | 'da_xuat' | 'da_duyet' | 'cho_thu' | 'giao_duoc' | 'bao_hanh';

/** Câu giải thích khi nút bị khóa, đúng bảng 11 trang 14. */
export const KHOA_XE = {
  chuaCoDon: 'Chưa có đơn bán. Bấm Khách không sửa nữa nếu khách lấy xe về.',
  lapDon: 'Lập đơn bán trước. Khách đổi ý thì hủy báo giá.',
  thuTien: 'Thu tiền, hoặc ghi nợ có hạn trả rồi mới giao xe.',
  daCoDon: 'Đơn đã lập. Muốn bỏ thì hủy đơn trước.',
  dangRaTam: 'Xe đang ở ngoài. Bấm Xe đã về trước.',
  daRa: 'Xe đã ra rồi.',
  daXuat: 'Chỉ chọn được khi khách chưa duyệt báo giá và chưa xuất phụ tùng.',
  daKiem: 'Lần kiểm đã lưu. Kiểm lại thì tạo lần mới.',
} as const;
/** Chỗ lệch của xe được ghi là đã ra ngay lúc lưu lần kiểm. Chỉ chỗ lệch mang câu này mới mở lại phiếu được. */
export const XU_LY_DA_RA = 'đã ghi xe ra';
export const LY_DO_KIEM_XE = 'Kiểm xe không còn ngoài bãi';
/** Kiểm xe không thấy thì ghi là đã ra được không. Trả null là được, không thì trả câu nói còn vướng gì. Chưa tính tiền xong thì không được, như nút Cho xe ra. */
export const viSaoChuaRa = (k: KhoaXe): string | null => (k.tinhTrang === 'chua_duyet' || k.tinhTrang === 'giao_duoc' || k.tinhTrang === 'bao_hanh' ? null : k.giao);
export const CAU_XE = { chonXe: 'Chọn xe đang ở gara', nguoiLai: 'Nhập tên người lái', gioQua: CAU_BAN.gioQua, khongMoLai: 'Xe này đã có phiếu mới hoặc đã ghi giao xe, không mở lại phiếu cũ được.' } as const;

export type ViecCuaXe = {
  dangRaTam: boolean;
  /** Còn báo giá khách đã duyệt mà chưa lập đơn bán. */
  duyetChuaCoDon: boolean;
  /** Đơn của lần này chưa giao xe. */
  coDon: boolean;
  /** Có đơn chưa thu đủ mà cũng chưa ghi nợ có hạn trả. */
  donChuaThu: boolean;
  /** Đã xuất phụ tùng cho xe trong lần này, trừ phần thợ trả lại kho. */
  daXuat: boolean;
  /** Xe bảo hành mà gara hoặc nhà cung cấp chịu tiền. */
  baoHanh: boolean;
};
/** Nút khóa thì có câu giải thích, nút bấm được thì là null. */
export type KhoaXe = { tinhTrang: TinhTrangXe; giao: string | null; khongSua: string | null; raTam: string | null };

/** Xe được ra vì lý do nào. Máy chủ và màn hình cùng dùng, nên gọi thẳng API cũng không cho xe ra khi chưa tính tiền. */
export function xetChoRa(v: ViecCuaXe): KhoaXe {
  if (v.dangRaTam) return { tinhTrang: 'ra_tam', giao: KHOA_XE.dangRaTam, khongSua: KHOA_XE.dangRaTam, raTam: KHOA_XE.dangRaTam };
  if (v.duyetChuaCoDon) return { tinhTrang: 'da_duyet', giao: KHOA_XE.lapDon, khongSua: KHOA_XE.lapDon, raTam: null };
  if (v.donChuaThu) return { tinhTrang: 'cho_thu', giao: KHOA_XE.thuTien, khongSua: KHOA_XE.daCoDon, raTam: null };
  if (v.coDon) return { tinhTrang: 'giao_duoc', giao: null, khongSua: KHOA_XE.daCoDon, raTam: null };
  if (v.baoHanh) return { tinhTrang: 'bao_hanh', giao: null, khongSua: v.daXuat ? KHOA_XE.daXuat : null, raTam: null };
  if (v.daXuat) return { tinhTrang: 'da_xuat', giao: KHOA_XE.lapDon, khongSua: KHOA_XE.daXuat, raTam: null };
  return { tinhTrang: 'chua_duyet', giao: KHOA_XE.chuaCoDon, khongSua: null, raTam: null };
}

/** Giờ hẹn về: hôm nay thì chỉ ghi giờ, ngày khác thì ghi cả ngày. "17:00" hoặc "30/12, 17:00" */
export const dinhDangHen = (henVe: string, homNay: string): string => (henVe.startsWith(homNay) ? henVe.slice(11, 16) : `${dinhDangNgayNgan(henVe.slice(0, 10))}, ${henVe.slice(11, 16)}`);

/** Một lần xe vào gara. raLuc trống là xe còn trong gara, kể cả khi đang ra tạm. */
export type LanVao = { vaoLuc: number; raLuc: number | null };
/** Còn từ hôm trước + vào trong ngày - ra trong ngày = còn. */
export function demXe(ds: LanVao[], tu: number, den: number): { dau: number; vao: number; ra: number; con: number } {
  const trong = (luc: number | null) => luc !== null && luc >= tu && luc < den;
  const dau = ds.filter((x) => x.vaoLuc < tu && (x.raLuc === null || x.raLuc >= tu)).length;
  const vao = ds.filter((x) => trong(x.vaoLuc)).length;
  const ra = ds.filter((x) => trong(x.raLuc)).length;
  return { dau, vao, ra, con: dau + vao - ra };
}

// ---------- Kiểm xe
export type KetQuaKiem = 'co_xe' | 'khong_thay' | 'ra_tam' | 'xe_la';
export const LECH: Record<KetQuaKiem, boolean> = { co_xe: false, khong_thay: true, ra_tam: false, xe_la: true };
/**
 * Xe không thấy thì có chọn sẵn là đã ra không, và câu phải đọc trước khi chọn. Người kiểm luôn đổi được, trừ xe còn vướng tiền.
 * Không chọn sẵn khi có khả năng là kiểm sót: chưa thấy xe nào, xe vừa vào lúc đang kiểm, hoặc có xe lạ mang biển gần giống nên có thể đọc nhầm một số.
 */
export function goiYRa(x: { bienSo: string; luc: number; vuong: string | null }, lan: { batDau: number; daThay: number; xeLa: readonly string[] }): { duoc: boolean; chon: boolean; cau: string | null } {
  if (x.vuong) return { duoc: false, chon: false, cau: `Chưa tính tiền xong. ${x.vuong}` };
  const gan = bienGanGiong(x.bienSo, lan.xeLa.map((bienSo) => ({ bienSo })));
  if (gan) return { duoc: true, chon: false, cau: `Ngoài bãi có xe ${gan.bienSo}, biển gần giống. Xem lại có đọc nhầm không.` };
  if (x.luc > lan.batDau) return { duoc: true, chon: false, cau: 'Xe vừa nhận lúc đang kiểm. Xem lại ngoài bãi.' };
  return { duoc: true, chon: lan.daThay > 0, cau: null };
}
/** "3 xe khớp, 1 xe ra tạm, 2 chỗ lệch" */
export function tomTatKiem(ketQua: KetQuaKiem[]) {
  const dem = (k: KetQuaKiem) => ketQua.filter((x) => x === k).length;
  return { trongSo: ketQua.length - dem('xe_la'), khop: dem('co_xe'), raTam: dem('ra_tam'), khongThay: dem('khong_thay'), xeLa: dem('xe_la'), lech: ketQua.filter((k) => LECH[k]).length };
}
