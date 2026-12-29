import { boDau } from './chu.ts';
import { docSoLuong, docTien } from './tien.ts';

export const TEN_KHO = { phu_tung: 'Kho Phụ Tùng', son_go: 'Kho Sơn Gò' } as const;
export type Kho = keyof typeof TEN_KHO;

export const LOAI_KHACH = { le: 'Khách lẻ', cong_ty: 'Công ty', bao_hiem: 'Bảo hiểm' } as const;
export type LoaiKhach = keyof typeof LOAI_KHACH;

export const NHOM_HANG = ['Phụ tùng', 'Sơn', 'Vật tư sơn', 'Dầu nhớt', 'Lốp, ắc quy', 'Đồ điện', 'Dụng cụ', 'Khác'];
export const NHOM_CONG = { go: 'Gò', son: 'Sơn', may: 'Máy', dien: 'Điện', khac: 'Khác' } as const;
export type NhomCong = keyof typeof NHOM_CONG;

/** Đơn vị nào cho nhập số lẻ. Cái, bộ, hộp phải là số tròn. */
export const DON_VI: Record<string, boolean> = {
  Cái: false, Bộ: false, Hộp: false, Đôi: false, Chai: false, Can: false, Thùng: false, Cuộn: false, Tờ: false, Quả: false, Lít: true, Kg: true, Mét: true,
};
export const choSoLe = (dvt: string): boolean => DON_VI[dvt] ?? true;

/** Ngân hàng và mã BIN để tạo mã QR nhận tiền theo chuẩn VietQR. */
export const NGAN_HANG: Record<string, string> = {
  Vietcombank: '970436', 'MB Bank': '970422', BIDV: '970418', Techcombank: '970407', Agribank: '970405', VietinBank: '970415', ACB: '970416', VPBank: '970432',
  TPBank: '970423', Sacombank: '970403', HDBank: '970437', VIB: '970441', SHB: '970443', LPBank: '970449', SeABank: '970440', MSB: '970426', OCB: '970448', Eximbank: '970431',
};

export const LOAI_QUY_TIEN = { tien_mat: 'Tiền mặt', ngan_hang: 'Tài khoản ngân hàng' } as const;

const DANG_BIEN = /^(\d{2}[A-Z]{1,2})(\d{4,5})$/;
/** "89c 11299" → "89C-112.99". Không đúng dạng biển thì trả null. */
export function chuanBienSo(s: string): string | null {
  const m = DANG_BIEN.exec(s.toUpperCase().replace(/[^A-Z0-9]/g, ''));
  if (!m) return null;
  const so = m[2] as string;
  return `${m[1]}-${so.length === 5 ? `${so.slice(0, 3)}.${so.slice(3)}` : so}`;
}

/** Biển đã có hồ sơ mà chỉ sai, thiếu hoặc thừa một ký tự, để không lập thêm hồ sơ khi đọc nhầm 8 thành 6 hay sót số bị bùn che. */
export function bienGanGiong<T extends { bienSo: string }>(bien: string, ds: readonly T[]): T | null {
  const gon = (s: string) => s.replace(/[^A-Z0-9]/g, '');
  const thieuMot = (dai: string, ngan: string) => dai.length === ngan.length + 1 && [...dai].some((_, i) => dai.slice(0, i) + dai.slice(i + 1) === ngan);
  const a = gon(bien);
  return ds.find(({ bienSo }) => {
    const b = gon(bienSo);
    return a.length === b.length ? [...a].filter((c, i) => c !== b[i]).length === 1 : thieuMot(a, b) || thieuMot(b, a);
  }) ?? null;
}

/** "Cản trước" → "cản trước", để đặt vào giữa câu. */
export const thuongDau = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

export const NHOM_CO_SAN = ['tra_ncc', 'luong', 'hoan_tien', 'khach_tra', 'thu_no', 'dat_coc', 'ncc_hoan'];

export const COT_TON_DAU = ['Mã hàng', 'Tên hàng', 'Kho', 'Đơn vị tính', 'Số lượng', 'Giá vốn'];
export type DongTonDau = { ma: string; ten: string; kho: Kho | null; dvt: string | null; soLuong: number | null; giaVon: number | null };

/** Đọc các dòng chép từ Excel, đúng thứ tự cột của file mẫu. Dòng tiêu đề và dòng trống thì bỏ qua. */
export function docDanTonDau(chuDan: string): DongTonDau[] {
  return chuDan
    .split(/\r?\n/)
    .map((d) => d.split('\t').map((o) => o.trim()))
    .filter((o) => o.some(Boolean) && boDau(o[0] ?? '') !== 'ma hang')
    .map(([ma = '', ten = '', kho = '', dvt = '', sl = '', gia = '']) => {
      const k = boDau(kho);
      return {
        ma: ma.toUpperCase(),
        ten,
        kho: k.includes('son') ? 'son_go' : k.includes('phu') ? 'phu_tung' : null,
        dvt: Object.keys(DON_VI).find((d) => boDau(d) === boDau(dvt)) ?? (dvt || null),
        soLuong: docSoLuong(sl),
        // Excel tiếng Anh ngăn hàng nghìn bằng dấu phẩy.
        giaVon: docTien(/^\d{1,3}(,\d{3})+$/.test(gia) ? gia.replaceAll(',', '') : gia),
      };
    });
}
