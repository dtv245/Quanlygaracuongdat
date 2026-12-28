/** Các loại chứng từ có số tăng liên tục. */
export const LOAI_SO = {
  TN: 'Tiếp nhận xe',
  BG: 'Báo giá',
  BH: 'Đơn bán',
  TH: 'Phiếu trả hàng',
  MH: 'Phiếu mua',
  TM: 'Trả hàng nhà cung cấp',
  PT: 'Phiếu thu',
  PC: 'Phiếu chi',
  CQ: 'Chuyển quỹ',
  NK: 'Phiếu nhập kho nội bộ',
  XK: 'Phiếu xuất kho',
  CK: 'Phiếu chuyển kho',
  KK: 'Phiếu kiểm kê',
  TU: 'Phiếu ứng lương',
} as const;
export type LoaiSo = keyof typeof LOAI_SO;

/** 142 → "BH-142", 2 → "BH-002" */
export const vietSo = (loai: LoaiSo, so: number) => `${loai}-${String(so).padStart(3, '0')}`;
