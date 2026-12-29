import { boDau } from './chu.ts';
import { timHang } from './muaHang.ts';
import { laNgay } from './ngay.ts';
import { cong, dinhDangSoLuong, dinhDangSo, HE_SO_SL, thanhTien } from './tien.ts';

/** Một ô đọc từ hóa đơn. chac = false là ô mờ, bị che, hoặc phải đoán: hiện màu cam để người dùng xem lại. */
export type ODoc<T> = { giaTri: T | null; chac: boolean };
export type DongDocHoaDon = { ten: string; dvt: string | null; soLuong: number | null; donGia: number | null; thanhTien: number | null; /** Phần trăm thuế của dòng, 8 là 8%. */ thueSuat: number | null; chac: boolean };
/** Dữ liệu đọc từ một hóa đơn, như nhau dù đến từ ảnh, PDF hay XML. Tiền là số đồng, số lượng là số thường, chưa nhân 1.000. */
export type HoaDonDoc = {
  laHoaDon: boolean;
  nhaCungCap: ODoc<string>; maSoThue: ODoc<string>; kyHieu: ODoc<string>; soHoaDon: ODoc<string>;
  /** "2026-12-31" */
  ngayHoaDon: ODoc<string>;
  dong: DongDocHoaDon[];
  /** Chiết khấu chung của cả hóa đơn, chưa trừ vào thành tiền từng dòng. */
  chietKhau: number | null;
  tienThue: number | null;
  tongThanhToan: ODoc<number>;
  /** Phần không thấy trên ảnh, để báo người chụp chụp lại. */
  thieu: ThieuHoaDon[];
};
export const THIEU_HOA_DON = {
  tong_thanh_toan: ['Thiếu phần cuối hóa đơn', 'Không thấy dòng tổng thanh toán. Lùi điện thoại ra để thấy đủ 4 góc.'],
  so_hoa_don: ['Thiếu phần đầu hóa đơn', 'Không thấy số hóa đơn. Lùi điện thoại ra để thấy đủ 4 góc.'],
  dong_hang: ['Thiếu dòng hàng', 'Không thấy hết các dòng hàng. Chụp lại, hoặc bấm Chụp thêm trang.'],
  mo: ['Ảnh bị mờ', 'Chữ không rõ. Giữ yên điện thoại, chụp nơi đủ sáng.'],
} as const;
export type ThieuHoaDon = keyof typeof THIEU_HOA_DON;

type Ncc = { id: number; ten: string; maSoThue: string | null; hoatDong: boolean };
type Hang = { id: number; ma: string; ten: string; dvt: string };
export type TenDaNho = { nccId: number; ten: string; matHangId: number; dvt: string | null };
export type DongDien = { tenHoaDon: string | null; tienHoaDon: number | null; dvtHoaDon: string | null; matHangId: number | null; dvt: string; soLuong: number | null; donGia: number | null; giam: number; baoGiaId: null; nho: boolean };
export type HoaDonDien = { nccId: number | null; tenNcc: string | null; maSoThue: string; kyHieu: string; soHoaDon: string; ngayHoaDon: string | null; tongHoaDon: number | null; dong: DongDien[]; /** Tên các ô cần xem lại, ví dụ "maSoThue", "dong.1". */ xemLai: string[]; /** Đơn giá trên giấy chưa gồm thuế hoặc chưa trừ chiết khấu, phần mềm đã tính vào. */ daCongThue: boolean };

/** Tên hàng để so và để nhớ: bỏ dấu, chữ thường, bỏ ký tự lạ. */
export const gonTenHang = (s: string): string => boDau(s).replace(/[^a-z0-9]+/g, ' ').trim();
/** Bỏ chữ chung chung trong tên công ty, để "CÔNG TY TNHH Phụ tùng Hùng Phát" khớp "Phụ Tùng Hùng Phát". */
const gonTenNcc = (s: string): string => gonTenHang(s).replace(/\b(cong ty|cty|tnhh|co phan|cp|mtv|mot thanh vien|thuong mai|tm|dich vu|dv|san xuat|sx|ho kinh doanh|cua hang|chi nhanh|dai ly|npp|nha phan phoi|va)\b/g, ' ').replace(/\s+/g, ' ').trim();

/** Mã số thuế khớp là chắc nhất. Không có thì so tên, chỉ nhận khi một bên chứa trọn bên kia. */
export function timNcc(ten: string | null, maSoThue: string | null, ds: readonly Ncc[]): number | null {
  const mst = (maSoThue ?? '').replace(/\D/g, '');
  const theoMa = mst ? ds.find((n) => n.maSoThue === mst) : undefined;
  if (theoMa) return theoMa.id;
  const g = gonTenNcc(ten ?? '');
  if (g.length < 3) return null;
  const khop = ds.filter((n) => { const x = gonTenNcc(n.ten); return x.length >= 3 && (x === g || ` ${x} `.includes(` ${g} `) || ` ${g} `.includes(` ${x} `)); });
  return khop.length === 1 ? (khop[0]?.id ?? null) : (khop.find((n) => gonTenNcc(n.ten) === g)?.id ?? null);
}

const nguyen = (n: number | null): number | null => (n === null || !Number.isFinite(n) ? null : Math.round(n));

/**
 * Giá nhập kho phải gồm thuế và đã trừ chiết khấu. Chỉ chia thuế, chiết khấu vào từng dòng khi tiền hàng cộng thuế trừ chiết khấu
 * đúng bằng tổng thanh toán, tức là chắc chắn thành tiền trên giấy chưa gồm hai khoản đó. Phần lẻ dồn vào dòng cuối để tổng vẫn đúng.
 */
function chiaThue(doc: HoaDonDoc, lechToiDa: number): { dong: DongDocHoaDon[]; da: boolean } {
  const { dong } = doc;
  const [thue, bot, tong] = [doc.tienThue ?? 0, doc.chietKhau ?? 0, doc.tongThanhToan.giaTri];
  const tienHang = cong(dong, (d) => d.thanhTien ?? 0);
  if ((!thue && !bot) || tong === null || tienHang <= 0 || dong.some((d) => d.thanhTien === null) || Math.abs(tienHang + thue - bot - tong) > lechToiDa) return { dong, da: false };
  // Dòng nào cũng ghi thuế suất và cộng lại đúng tiền thuế thì tính theo từng dòng, vì 8% và 10% có thể nằm chung một hóa đơn.
  const theoDong = !bot && dong.every((d) => d.thueSuat !== null) && Math.abs(cong(dong, (d) => Math.round(((d.thanhTien ?? 0) * (d.thueSuat ?? 0)) / 100)) - thue) <= Math.max(lechToiDa, dong.length);
  let con = Math.round(tong);
  return {
    da: true,
    dong: dong.map((d, i) => {
      const tien = i === dong.length - 1 ? con : Math.round((d.thanhTien ?? 0) * (theoDong ? 1 + (d.thueSuat ?? 0) / 100 : tong / tienHang));
      con -= tien;
      return { ...d, thanhTien: tien, donGia: d.soLuong ? tien / d.soLuong : d.donGia };
    }),
  };
}

/**
 * Tiền của một dòng. Đơn giá trong kho làm tròn đến đồng nên số lượng nhân đơn giá có thể lệch vài đồng so với hóa đơn.
 * Lệch đúng bằng phần làm tròn thì lấy số trên hóa đơn, để công nợ bằng đúng tờ giấy.
 */
export function tienDongHoaDon(d: { soLuong?: number | null; donGia?: number | null; giam?: number | null; tienHoaDon?: number | null }): { tien: number; lech: boolean } {
  const tien = (d.soLuong ?? 0) > 0 && (d.donGia ?? -1) >= 0 ? thanhTien(d.soLuong ?? 0, d.donGia ?? 0, d.giam ?? 0) : 0;
  if (d.tienHoaDon == null || d.tienHoaDon === tien) return { tien, lech: false };
  return Math.abs(tien - d.tienHoaDon) <= Math.max(1, Math.ceil((d.soLuong ?? 0) / 2000)) ? { tien: d.tienHoaDon, lech: false } : { tien, lech: true };
}

/** Từ dữ liệu đọc được thành phiếu điền sẵn: tìm nhà cung cấp, ghép tên hàng với mã trong kho, đánh dấu ô cần xem lại. */
export function dienTuHoaDon(doc: HoaDonDoc, kho: { ncc: readonly Ncc[]; hang: readonly Hang[]; daNho: readonly TenDaNho[]; dvtMua: (matHangId: number) => readonly string[]; lechToiDa: number }): HoaDonDien {
  const nccId = timNcc(doc.nhaCungCap.giaTri, doc.maSoThue.giaTri, kho.ncc.filter((n) => n.hoatDong));
  const xemLai: string[] = [];
  const o = <T>(ten: string, x: ODoc<T>): T | null => {
    if (!x.chac && x.giaTri !== null) xemLai.push(ten);
    return x.giaTri;
  };
  const { dong, da } = chiaThue(doc, kho.lechToiDa);
  const ngay = o('ngayHoaDon', doc.ngayHoaDon);
  const ket: HoaDonDien = {
    nccId, tenNcc: o('nccId', doc.nhaCungCap), maSoThue: (o('maSoThue', doc.maSoThue) ?? '').replace(/[^\d]/g, ''), kyHieu: (o('kyHieu', doc.kyHieu) ?? '').toUpperCase().replace(/\s/g, ''), soHoaDon: (o('soHoaDon', doc.soHoaDon) ?? '').trim(),
    ngayHoaDon: ngay && laNgay(ngay) ? ngay : null, tongHoaDon: nguyen(o('tongHoaDon', doc.tongThanhToan)), daCongThue: da, xemLai,
    dong: dong.map((d, i) => {
      if (!d.chac) xemLai.push(`dong.${i}`);
      const nho = kho.daNho.find((t) => t.nccId === nccId && gonTenHang(t.ten) === gonTenHang(d.ten));
      const h = kho.hang.find((x) => x.id === (nho?.matHangId ?? khopHan(d.ten, kho.hang)));
      const dvtCo = h ? [h.dvt, ...kho.dvtMua(h.id)] : [];
      const dvt = dvtCo.find((x) => boDau(x) === boDau(d.dvt ?? '')) ?? (nho?.dvt && dvtCo.includes(nho.dvt) ? nho.dvt : (h?.dvt ?? ''));
      return { tenHoaDon: d.ten, tienHoaDon: nguyen(d.thanhTien), dvtHoaDon: d.dvt, matHangId: h?.id ?? null, dvt, soLuong: d.soLuong === null ? null : Math.round(d.soLuong * HE_SO_SL), donGia: nguyen(d.donGia), giam: 0, baoGiaId: null, nho: true };
    }),
  };
  return ket;
}

/** Chỉ tự ghép khi tên giống hệt một mặt hàng. Gần giống thì để người dùng chọn, vì ghép nhầm là sai kho. */
const khopHan = (ten: string, hang: readonly Hang[]): number | null => {
  const g = gonTenHang(ten);
  const khop = hang.filter((h) => gonTenHang(h.ten) === g);
  return khop.length === 1 ? (khop[0]?.id ?? null) : null;
};

/** Mặt hàng gần giống nhất để gợi ý, kèm chữ khác nhau: "Giấy ráp P400" khác "Giấy ráp P240" ở độ nhám. */
export function hangGanGiong(ten: string, hang: readonly Hang[]): { id: number; ma: string; ten: string; khac: string[] } | null {
  const id = timHang(ten, hang) ?? gan(ten, hang);
  const h = hang.find((x) => x.id === id);
  if (!h) return null;
  const co = new Set(gonTenHang(h.ten).split(' '));
  return { id: h.id, ma: h.ma, ten: h.ten, khac: ten.split(/[\s,;]+/).filter((t) => t && !gonTenHang(t).split(' ').every((x) => co.has(x))) };
}
function gan(ten: string, hang: readonly Hang[]): number | null {
  const tu = gonTenHang(ten).split(' ');
  const diem = hang.map((h) => ({ id: h.id, d: gonTenHang(h.ten).split(' ').filter((t) => tu.includes(t)).length })).toSorted((a, b) => b.d - a.d)[0];
  return diem && diem.d >= 2 ? diem.id : null;
}

/** Một món nằm ở hai dòng của hóa đơn, ví dụ mua 10 tặng 1: gộp thành một dòng, giữ đúng tổng số lượng và tổng tiền. */
export function gopDong<T extends DongDien>(dong: readonly T[], i: number, j: number): T[] {
  const [a, b] = [dong[i], dong[j]];
  if (!a || !b || i === j) return [...dong];
  const soLuong = (a.soLuong ?? 0) + (b.soLuong ?? 0);
  const tien = tienDongHoaDon(a).tien + tienDongHoaDon(b).tien;
  const gop = { ...a, soLuong, giam: 0, tienHoaDon: tien, donGia: soLuong > 0 ? Math.round((tien * HE_SO_SL) / soLuong) : a.donGia };
  return dong.flatMap((d, k) => (k === i ? [gop] : k === j ? [] : [d]));
}

type DongSo = { tenHoaDon?: string | null | undefined; matHangId?: number | null; dvt?: string | null; soLuong?: number | null; donGia?: number | null };
type DauPhieu = { maSoThue?: string | null; kyHieu?: string | null; soHoaDon?: string | null; ngayHoaDon?: string | null; tongHoaDon?: number | null; dong: readonly DongSo[] };
/** Những số người dùng đã sửa so với số AI đọc, để ghi nhật ký: "Bả Matit: 6 thành 8 cái". */
export function soDaSua(doc: DauPhieu, cuoi: DauPhieu): string[] {
  const kq: string[] = [];
  const o = (ten: string, cu: string | null | undefined, moi: string | null | undefined) => { if ((cu ?? '') !== (moi ?? '')) kq.push(`${ten}: ${cu || 'trống'} thành ${moi || 'trống'}`); };
  o('Mã số thuế', doc.maSoThue, cuoi.maSoThue);
  o('Ký hiệu', doc.kyHieu, cuoi.kyHieu);
  o('Số hóa đơn', doc.soHoaDon, cuoi.soHoaDon);
  o('Ngày hóa đơn', doc.ngayHoaDon?.split('-').toReversed().join('/'), cuoi.ngayHoaDon?.split('-').toReversed().join('/'));
  if ((doc.tongHoaDon ?? 0) !== (cuoi.tongHoaDon ?? 0)) kq.push(`Tổng tiền: ${dinhDangSo(doc.tongHoaDon ?? 0)} thành ${dinhDangSo(cuoi.tongHoaDon ?? 0)} đ`);
  const con = [...doc.dong];
  for (const d of cuoi.dong) {
    const i = con.findIndex((x) => x.tenHoaDon && x.tenHoaDon === d.tenHoaDon);
    const cu = i < 0 ? undefined : con.splice(i, 1)[0];
    if (!cu) { kq.push(`Thêm dòng ${d.tenHoaDon ?? 'nhập tay'}`); continue; }
    if (cu.soLuong !== d.soLuong) kq.push(`${d.tenHoaDon}: ${cu.soLuong == null ? 'trống' : dinhDangSoLuong(cu.soLuong)} thành ${dinhDangSoLuong(d.soLuong ?? 0)} ${(d.dvt ?? '').toLowerCase()}`.trim());
    if (cu.donGia !== d.donGia) kq.push(`${d.tenHoaDon}: đơn giá ${cu.donGia == null ? 'trống' : dinhDangSo(cu.donGia)} thành ${dinhDangSo(d.donGia ?? 0)} đ`);
  }
  for (const x of con) kq.push(`Bỏ dòng ${x.tenHoaDon}`);
  return kq;
}

/** Mã tiếp theo cùng đầu: có SN-05, SN-06 thì gợi ý SN-07. */
export function maTiepTheo(dau: string, cacMa: readonly string[]): string {
  const so = cacMa.flatMap((m) => { const x = new RegExp(`^${dau}-(\\d+)$`, 'i').exec(m); return x ? [Number(x[1])] : []; });
  return `${dau}-${String(Math.max(0, ...so) + 1).padStart(2, '0')}`;
}

// ---------- Đọc số và ngày in trên giấy
/**
 * "1.512.000", "1,512,000", "2,5", "650.000 đ" thành số. AI chỉ chép nguyên văn, vì mô hình nhỏ hay viết 650.000 thành 650 khi phải tự đổi ra số.
 * Một dấu đứng trước đúng ba chữ số là dấu ngăn hàng nghìn, như cách in ở Việt Nam. Không đọc được thì trả null.
 */
export function docSoIn(chu: string | null): number | null {
  const s = (chu ?? '').replace(/[^\d.,-]/g, '').replace(/^[.,]+|[.,]+$/g, '');
  if (!/^-?\d[\d.,]*$/.test(s)) return null;
  const dau = [...s.matchAll(/[.,]/g)];
  const cuoi = dau.at(-1);
  if (!cuoi) return Number(s);
  const motLoai = dau.every((d) => d[0] === cuoi[0]);
  const sau = s.length - cuoi.index - 1;
  const ngan = motLoai ? dau.length > 1 || (sau === 3 && !/^-?0[.,]/.test(s)) : dau.filter((d) => d[0] === cuoi[0]).length > 1;
  const so = (x: string) => x.replace(/[.,]/g, '');
  return Number(ngan ? so(s) : `${so(s.slice(0, cuoi.index))}.${s.slice(cuoi.index + 1)}`);
}
/** "28/12/2026", "Ngày 28 tháng 12 năm 2026", "2026-12-28" thành "2026-12-28". Ngày không có thật thì trả null. */
export function docNgayIn(chu: string | null): string | null {
  const s = chu ?? '';
  const n = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  const v = /(\d{1,2})\D+(\d{1,2})\D+(\d{4})/.exec(s);
  const [nam, th, ng] = n ? [n[1], n[2], n[3]] : v ? [v[3], v[2], v[1]] : [];
  if (!nam || !th || !ng) return null;
  const kq = `${nam}-${th.padStart(2, '0')}-${ng.padStart(2, '0')}`;
  return laNgay(kq) ? kq : null;
}

// ---------- Số token mỗi lần dùng AI
export type DungAi = { vao: number; ra: number; ghiNho: number; docNho: number };

// ---------- So số tiền AI đọc với câu người dùng viết
const LUY_THUA: Record<string, number> = { k: 1e3, n: 1e3, nghin: 1e3, ngan: 1e3, ng: 1e3, tr: 1e6, trieu: 1e6, cu: 1e6, ty: 1e9 };
/** Mọi số tiền có thể hiểu được từ một câu: "350k", "1tr2", "2,5 triệu", "450 nghìn", "1.200.000 đ". */
export function soTienTrongCau(cau: string): number[] {
  const kq = new Set<number>();
  for (const m of boDau(cau).matchAll(/(\d+)\s*(?:trieu|tr|cu)\s*(\d{1,3})(?!\d)|(\d[\d.]*)(?:,(\d+))?\s*(k|nghin|ngan|ng|n|trieu|tr|cu|ty)?(?![a-z])\s*(ruoi)?/g)) {
    if (m[1]) {
      // "1tr2" là 1.200.000, "1tr250" là 1.250.000.
      kq.add(Number(m[1]) * 1e6 + Number((m[2] ?? '').padEnd(3, '0')) * 1e3);
      continue;
    }
    const heSo = LUY_THUA[m[5] ?? ''] ?? 1;
    const nguyen = (m[3] ?? '').replace(/\.$/, '');
    const so = heSo > 1 && /^\d+\.\d{1,2}$/.test(nguyen) ? Number(nguyen) : Number(nguyen.replaceAll('.', '')) + (m[4] ? Number(`0.${m[4]}`) : 0);
    const n = Math.round(so * heSo) + (m[6] ? heSo / 2 : 0);
    if (n >= 1000) kq.add(n);
  }
  return [...kq];
}
