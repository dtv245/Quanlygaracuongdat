/** Tiền là số nguyên, đơn vị đồng. Số lượng là số nguyên nhân 1.000. Phần trăm là số nguyên nhân 100. */

/** Số lượng 1 cái được lưu là 1000, 0,5 lít được lưu là 500. */
export const HE_SO_SL = 1000;
/** 5% được lưu là 500, 100% là 10000. */
export const HE_SO_PT = 100;
const TRAM_PHAN_TRAM = 100 * HE_SO_PT;

/** Chia rồi làm tròn đến đơn vị gần nhất, đúng một nửa thì làm tròn ra xa số 0. */
export function chiaLamTron(tu: bigint, mau: bigint): number {
  if (mau === 0n) throw new RangeError('Không chia cho 0');
  const am = tu < 0n !== mau < 0n;
  const a = tu < 0n ? -tu : tu;
  const b = mau < 0n ? -mau : mau;
  const kq = (a * 2n + b) / (b * 2n);
  const so = Number(am ? -kq : kq);
  if (!Number.isSafeInteger(so)) throw new RangeError('Số tiền quá lớn');
  return so === 0 ? 0 : so;
}

function nguyen(so: number, ten: string): bigint {
  if (!Number.isSafeInteger(so)) throw new RangeError(`${ten} phải là số nguyên`);
  return BigInt(so);
}

/** Thành tiền một dòng: số lượng × đơn giá × (100% − giảm), làm tròn đến đồng. */
export function thanhTien(soLuong: number, donGia: number, giamPt = 0): number {
  return chiaLamTron(
    nguyen(soLuong, 'Số lượng') * nguyen(donGia, 'Đơn giá') * nguyen(TRAM_PHAN_TRAM - giamPt, 'Phần trăm giảm'),
    BigInt(HE_SO_SL) * BigInt(TRAM_PHAN_TRAM),
  );
}

/** Phần trăm của một số tiền, làm tròn đến đồng. */
export function phanTram(soTien: number, pt: number): number {
  return chiaLamTron(nguyen(soTien, 'Số tiền') * nguyen(pt, 'Phần trăm'), BigInt(TRAM_PHAN_TRAM));
}

/** Nhân số tiền với một phân số, làm tròn đến đồng. Dùng cho lương theo công, chia tỉ lệ. */
export function nhanChia(soTien: number, tu: number, mau: number): number {
  return chiaLamTron(nguyen(soTien, 'Số tiền') * nguyen(tu, 'Tử số'), nguyen(mau, 'Mẫu số'));
}

export function cong<T>(ds: readonly T[], lay: (x: T) => number): number {
  return ds.reduce((tong, x) => tong + lay(x), 0);
}

function themDauCham(chuSo: string): string {
  return chuSo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 1539000 → "1.539.000" */
export function dinhDangSo(n: number): string {
  const s = themDauCham(String(Math.abs(Math.round(n))));
  return n < 0 && s !== '0' ? `-${s}` : s;
}

/** 1539000 → "1.539.000 đ" */
export function dinhDangTien(n: number): string {
  return `${dinhDangSo(n)} đ`;
}

/** "1.539.000", "1.539.000 đ" → 1539000. Chữ không phải số tiền thì trả null. */
export function docTien(chu: string): number | null {
  const s = chu.replace(/đ|\s/gi, '');
  if (!/^-?\d{1,3}(\.\d{3})+$|^-?\d+$/.test(s)) return null;
  const n = Number(s.replaceAll('.', ''));
  return Number.isSafeInteger(n) ? n : null;
}

/** 500 → "0,5"; 3000 → "3"; 1234500 → "1.234,5" */
export function dinhDangSoLuong(sl: number): string {
  const a = Math.abs(sl);
  const le = String(a % HE_SO_SL).padStart(3, '0').replace(/0+$/, '');
  return `${sl < 0 ? '-' : ''}${themDauCham(String(Math.trunc(a / HE_SO_SL)))}${le ? `,${le}` : ''}`;
}

/** "0,5" → 500. Nhận tối đa 3 chữ số lẻ, dấu phẩy hoặc dấu chấm thập phân. */
export function docSoLuong(chu: string): number | null {
  let s = chu.trim();
  if (s.includes(',')) s = s.replaceAll('.', '').replace(',', '.');
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replaceAll('.', '');
  const m = /^(-?)(\d+)(?:\.(\d{1,3}))?$/.exec(s);
  if (!m) return null;
  const n = Number(m[2]) * HE_SO_SL + Number((m[3] ?? '').padEnd(3, '0'));
  return Number.isSafeInteger(n) ? (m[1] && n ? -n : n) : null;
}

/** 500 → "5", 1250 → "12,5" */
export function dinhDangPhanTram(pt: number): string {
  return dinhDangSoLuong(pt * (HE_SO_SL / HE_SO_PT));
}
