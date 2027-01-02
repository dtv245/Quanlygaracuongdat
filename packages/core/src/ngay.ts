/** Giờ theo Asia/Ho_Chi_Minh. Ngày nghiệp vụ là chuỗi YYYY-MM-DD, giờ bấm lưu là mili giây. */
export const MUI_GIO = 'Asia/Ho_Chi_Minh';

const MOT_NGAY = 86_400_000;
const dinhDang = new Intl.DateTimeFormat('en-CA', {
  timeZone: MUI_GIO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

function phan(luc: number): Record<string, string> {
  return Object.fromEntries(dinhDang.formatToParts(luc).map((p) => [p.type, p.value]));
}

/** Ngày ở Việt Nam của một thời điểm: "2026-12-31" */
export function ngayCua(luc: number): string {
  const p = phan(luc);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Giờ ở Việt Nam: "17:12" */
export function gioCua(luc: number): string {
  const p = phan(luc);
  return `${p.hour}:${p.minute}`;
}

/** Thời điểm của một ngày giờ Việt Nam. Việt Nam luôn là UTC+7, không đổi giờ mùa hè. */
export function lucCua(ngay: string, gio = '00:00'): number {
  return Date.parse(`${ngay}T${gio.length === 5 ? `${gio}:00` : gio}+07:00`);
}

/** Đúng dạng YYYY-MM-DD và là ngày có thật. */
export function laNgay(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}

export function congNgay(ngay: string, soNgay: number): string {
  return new Date(Date.parse(`${ngay}T00:00:00Z`) + soNgay * MOT_NGAY).toISOString().slice(0, 10);
}

/** Số ngày từ a đến b. */
export function cachNgay(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / MOT_NGAY);
}

/** "2026-12" */
export function thangCua(ngay: string): string {
  return ngay.slice(0, 7);
}

export function ngayTrongThang(thang: string): number {
  const [n, t] = thang.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(n, t, 0)).getUTCDate();
}

export function congThang(thang: string, so: number): string {
  const [n, t] = thang.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(n, t - 1 + so, 1)).toISOString().slice(0, 7);
}

export function dauThang(thang: string): string {
  return `${thang}-01`;
}

export function cuoiThang(thang: string): string {
  return `${thang}-${String(ngayTrongThang(thang)).padStart(2, '0')}`;
}

/** 0 là chủ nhật, 6 là thứ bảy. */
export function thuCua(ngay: string): number {
  return new Date(`${ngay}T00:00:00Z`).getUTCDay();
}

const TEN_THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export function tenThu(ngay: string): string {
  return TEN_THU[thuCua(ngay)] as string;
}

/** "31/12/2026" */
export function dinhDangNgay(ngay: string): string {
  return ngay.split('-').toReversed().join('/');
}

/** "31/12" */
export function dinhDangNgayNgan(ngay: string): string {
  return dinhDangNgay(ngay).slice(0, 5);
}

/** "Thứ Năm, 31/12/2026" */
export function dinhDangNgayDay(ngay: string): string {
  return `${tenThu(ngay)}, ${dinhDangNgay(ngay)}`;
}

/** "Tháng 12/2026" */
export function dinhDangThang(thang: string): string {
  return `Tháng ${thang.slice(5)}/${thang.slice(0, 4)}`;
}

/** Lúc đầy đủ cả năm: 30/12/2026, 18:00. Dùng cho bản sao lưu, vì có bản của năm trước. */
export const dinhDangLucDu = (luc: number): string => `${dinhDangNgay(ngayCua(luc))}, ${gioCua(luc)}`;
/** "31/12, 17:12" */
export function dinhDangLuc(luc: number): string {
  return `${dinhDangNgayNgan(ngayCua(luc))}, ${gioCua(luc)}`;
}

/** Giờ thu tiền trong câu báo ở form giao xe: cùng ngày thì chỉ ghi giờ, khác ngày thì ghi cả ngày. */
export const gioThu = (thuLuc: number, giao: string): string => (ngayCua(thuLuc) === giao.slice(0, 10) ? gioCua(thuLuc) : dinhDangLuc(thuLuc));

/** "31/12/2026" → "2026-12-31". Không phải ngày có thật thì trả null. */
export function docNgay(chu: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(chu.trim());
  if (!m) return null;
  const s = `${m[3]}-${m[2]?.padStart(2, '0')}-${m[1]?.padStart(2, '0')}`;
  return laNgay(s) ? s : null;
}

/** "2026-12-31T17:00" theo giờ Việt Nam thành mili giây. */
export const lucTu = (ngayGio: string): number => lucCua(ngayGio.slice(0, 10), ngayGio.slice(11, 16));
/** Mili giây thành "2026-12-31T17:00", bỏ phần giây. */
export const ngayGioCua = (luc: number): string => `${ngayCua(luc)}T${gioCua(luc)}`;
/** "2026-12-31T17:00" → "31/12/2026, 17:00" */
export const dinhDangNgayGio = (s: string): string => `${dinhDangNgay(s.slice(0, 10))}, ${s.slice(11, 16)}`;
/** "2026-12-31T17:00" → "31/12, 17:00" */
export const dinhDangNgayGioNgan = (s: string): string => `${dinhDangNgayNgan(s.slice(0, 10))}, ${s.slice(11, 16)}`;
