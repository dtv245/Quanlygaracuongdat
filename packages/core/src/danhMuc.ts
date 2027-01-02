import { boDau } from './chu.ts';
import { docSoLuong, docTien, HE_SO_SL } from './tien.ts';

export const TEN_KHO = { phu_tung: 'Kho Phụ Tùng', son_go: 'Kho Sơn Gò' } as const;
export type Kho = keyof typeof TEN_KHO;

export const LOAI_KHACH = { le: 'Khách lẻ', cong_ty: 'Công ty', bao_hiem: 'Bảo hiểm' } as const;
export type LoaiKhach = keyof typeof LOAI_KHACH;

export const NHOM_HANG = ['Phụ tùng', 'Sơn', 'Vật tư sơn', 'Dầu nhớt', 'Lốp, ắc quy', 'Đồ điện', 'Dụng cụ', 'Khác'];
export const NHOM_CONG = { go: 'Gò', son: 'Sơn', may: 'Máy', dien: 'Điện', khac: 'Khác' } as const;
export type NhomCong = keyof typeof NHOM_CONG;

export type DungChoDonVi = 'hang' | 'cong' | 'ca_hai';
export const DUNG_CHO_DON_VI: Record<DungChoDonVi, string> = {
  hang: 'Phụ tùng, vật tư',
  cong: 'Công thợ, dịch vụ',
  ca_hai: 'Cả hai',
};
export type MucDonVi = { ten: string; choSoLe: boolean; dungCho: DungChoDonVi };

/** Đơn vị nào cho nhập số lẻ. Cái, bộ, hộp phải là số tròn. */
export const DON_VI: Record<string, boolean> = {
  Cái: false, Bộ: false, Hộp: false, Đôi: false, Chai: false, Can: false, Thùng: false, Cuộn: false, Tờ: false, Quả: false, Lít: true, Kg: true, Mét: true,
};
export const DON_VI_MAC_DINH: MucDonVi[] = [
  { ten: 'Cái', choSoLe: false, dungCho: 'ca_hai' },
  { ten: 'Bộ', choSoLe: false, dungCho: 'ca_hai' },
  { ten: 'Hộp', choSoLe: false, dungCho: 'hang' },
  { ten: 'Đôi', choSoLe: false, dungCho: 'hang' },
  { ten: 'Chai', choSoLe: false, dungCho: 'hang' },
  { ten: 'Can', choSoLe: false, dungCho: 'hang' },
  { ten: 'Thùng', choSoLe: false, dungCho: 'hang' },
  { ten: 'Cuộn', choSoLe: false, dungCho: 'hang' },
  { ten: 'Tờ', choSoLe: false, dungCho: 'hang' },
  { ten: 'Quả', choSoLe: false, dungCho: 'ca_hai' },
  { ten: 'Lít', choSoLe: true, dungCho: 'ca_hai' },
  { ten: 'Kg', choSoLe: true, dungCho: 'hang' },
  { ten: 'Mét', choSoLe: true, dungCho: 'hang' },
  { ten: 'Lần', choSoLe: false, dungCho: 'cong' },
  { ten: 'Công', choSoLe: true, dungCho: 'cong' },
  { ten: 'Giờ', choSoLe: true, dungCho: 'cong' },
  { ten: 'Xe', choSoLe: false, dungCho: 'cong' },
];
export const timDonVi = (dvt: string, ds?: readonly MucDonVi[]): MucDonVi | undefined => {
  if (!ds) return undefined;
  return ds.find((x) => x.ten === dvt) ?? ds.find((x) => boDau(x.ten) === boDau(dvt));
};
export const donViHang = (ds: readonly MucDonVi[] = DON_VI_MAC_DINH): string[] => ds.filter((x) => x.dungCho !== 'cong').map((x) => x.ten);
export const donViCong = (ds: readonly MucDonVi[] = DON_VI_MAC_DINH): string[] => ds.filter((x) => x.dungCho !== 'hang').map((x) => x.ten);
export const choSoLe = (dvt: string, ds?: readonly MucDonVi[]): boolean => (ds ? (timDonVi(dvt, ds)?.choSoLe ?? true) : (DON_VI[dvt] ?? true));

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

/** Một ô đọc từ file Excel: số giữ nguyên là số, còn lại là chữ. */
export type OExcel = string | number | null;
type CotBang<K extends string> = Record<K, readonly string[]>;
const chuCua = (o: OExcel | undefined): string => String(o ?? '').trim();
/** Tên cột hay gặp trong file của gara, viết không dấu. Cột đứng trước trong danh sách được chọn trước. */
const COT_MA = ['ma hang', 'ma', 'ma sp', 'ma san pham', 'ma phu tung', 'ma vat tu', 'ma hang hoa', 'ma hh', 'ma vt', 'ma pt'];
const COT_KHO = ['kho', 'ten kho', 'loai kho', 'nhom kho'];
const COT_TON: CotBang<keyof DongTonDau> = {
  ma: COT_MA,
  ten: ['ten hang', 'ten', 'ten san pham', 'ten phu tung', 'ten vat tu', 'ten hang hoa', 'ten sp', 'mat hang'],
  kho: COT_KHO,
  dvt: ['don vi tinh', 'dvt', 'don vi'],
  soLuong: ['so luong', 'sl', 'so luong ton', 'ton kho', 'ton', 'sl ton', 'ton cuoi'],
  giaVon: ['gia von', 'gia nhap', 'don gia nhap', 'gia mua', 'don gia'],
};
const COT_DEM: CotBang<'ma' | 'kho' | 'dem' | 'lyDo'> = {
  ma: COT_MA,
  kho: COT_KHO,
  dem: ['so dem duoc', 'dem duoc', 'so dem', 'thuc te', 'so luong thuc te', 'so luong dem', 'kiem ke', 'so luong', 'sl', 'ton', 'ton kho'],
  lyDo: ['ly do lech', 'ly do', 'ghi chu'],
};

/** Tìm dòng tiêu đề trong 20 dòng đầu, vì file hay có tên gara và ngày ở trên. Không thấy thì trả null. */
function timTieuDe<K extends string>(bang: readonly (readonly OExcel[])[], ten: CotBang<K>, can: readonly NoInfer<K>[]): { dau: number; cot: Partial<Record<K, number>> } | null {
  for (const [dau, dong] of bang.slice(0, 20).entries()) {
    const o = dong.map((x) => boDau(chuCua(x)).replace(/[^a-z0-9]+/g, ' ').trim());
    const cot: Partial<Record<K, number>> = {};
    for (const k of Object.keys(ten) as K[]) {
      const viTri = ten[k].map((t) => o.indexOf(t)).find((v) => v >= 0);
      if (viTri !== undefined) cot[k] = viTri;
    }
    if (can.every((k) => cot[k] !== undefined)) return { dau, cot };
  }
  return null;
}
const khoCua = (o: OExcel | undefined): Kho | null => {
  const k = boDau(chuCua(o));
  return k.includes('son') ? 'son_go' : k.includes('phu') ? 'phu_tung' : null;
};
const soLuongCua = (o: OExcel | undefined): number | null => (typeof o === 'number' ? Math.round(o * HE_SO_SL) : docSoLuong(chuCua(o)));
function tienCua(o: OExcel | undefined): number | null {
  if (typeof o === 'number') return Math.round(o);
  const gia = chuCua(o);
  // Excel tiếng Anh ngăn hàng nghìn bằng dấu phẩy.
  return docTien(/^\d{1,3}(,\d{3})+$/.test(gia) ? gia.replaceAll(',', '') : gia);
}
const laDongTong = (dong: readonly OExcel[]): boolean => /^(tong|cong)\b/.test(boDau(chuCua(dong.find((o) => chuCua(o)))));

/** Bảng tồn kho đọc từ file Excel. Có dòng tiêu đề thì nhận cột theo tên, không có thì theo thứ tự cột của file mẫu. */
export function docBangTonDau(bang: readonly (readonly OExcel[])[], dsDonVi?: readonly MucDonVi[]): DongTonDau[] {
  const ds = donViHang(dsDonVi);
  const td = timTieuDe(bang, COT_TON, ['ma', 'ten']);
  const cot: Partial<Record<keyof DongTonDau, number>> = td?.cot ?? { ma: 0, ten: 1, kho: 2, dvt: 3, soLuong: 4, giaVon: 5 };
  return bang
    .slice(td ? td.dau + 1 : 0)
    .filter((d) => d.some((o) => chuCua(o)) && !laDongTong(d))
    .map((d) => {
      const o = (k: keyof DongTonDau): OExcel | undefined => d[cot[k] ?? -1];
      const dvt = chuCua(o('dvt'));
      return {
        ma: chuCua(o('ma')).toUpperCase(), ten: chuCua(o('ten')), kho: khoCua(o('kho')),
        dvt: ds.find((x) => boDau(x) === boDau(dvt)) ?? (dvt || null),
        soLuong: soLuongCua(o('soLuong')), giaVon: tienCua(o('giaVon')),
      };
    })
    // Dòng kẻ trống hoặc dòng ghi chú cuối file: không mã, không tên.
    .filter((d) => d.ma || d.ten);
}

/** Đọc các dòng chép từ Excel. Dòng tiêu đề và dòng trống thì bỏ qua. */
export const docDanTonDau = (chuDan: string, dsDonVi?: readonly MucDonVi[]): DongTonDau[] => docBangTonDau(chuDan.split(/\r?\n/).map((d) => d.split('\t')), dsDonVi);

export const COT_PHIEU_DEM = ['Mã hàng', 'Tên hàng', 'Kho', 'Đơn vị tính', 'Số đếm được', 'Lý do lệch'];
export type DongDem = { ma: string; kho: Kho | null; demDuoc: number | null; lyDo: string | null; /** Ô số lượng có chữ nhưng không phải số, hoặc là số âm. */ saiSo: boolean };
/** Số đếm kiểm kê đọc từ file Excel. Cần cột mã hàng và cột số lượng, thiếu một trong hai thì không đọc được dòng nào. */
export function docBangDem(bang: readonly (readonly OExcel[])[]): DongDem[] {
  const td = timTieuDe(bang, COT_DEM, ['ma', 'dem']);
  if (!td) return [];
  const { ma, kho, dem, lyDo } = td.cot;
  return bang.slice(td.dau + 1).flatMap((d) => {
    const maHang = chuCua(d[ma as number]).toUpperCase();
    if (!maHang || laDongTong(d)) return [];
    const so = soLuongCua(d[dem as number]);
    const dung = so !== null && so >= 0;
    return [{ ma: maHang, kho: kho === undefined ? null : khoCua(d[kho]), demDuoc: dung ? so : null, lyDo: (lyDo === undefined ? '' : chuCua(d[lyDo])).slice(0, 200) || null, saiSo: !dung && chuCua(d[dem as number]) !== '' }];
  });
}
