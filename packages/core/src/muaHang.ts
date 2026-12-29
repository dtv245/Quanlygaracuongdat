import { boDau } from './chu.ts';
import { chiaLamTron, cong, dinhDangSo, docSoLuong, HE_SO_PT, HE_SO_SL, thanhTien } from './tien.ts';

export type DongTien = { soLuong: number; donGia: number; giam?: number };

/** Tổng phiếu mua = tiền hàng trừ giảm giá, cộng vận chuyển. */
export function tongPhieuMua(dong: readonly DongTien[], vanChuyen = 0) {
  const tienHang = cong(dong, (d) => thanhTien(d.soLuong, d.donGia));
  const sauGiam = cong(dong, (d) => thanhTien(d.soLuong, d.donGia, d.giam ?? 0));
  return { tienHang, giamGia: tienHang - sauGiam, vanChuyen, tong: sauGiam + vanChuyen };
}

/** Giá vốn một đơn vị trong kho: giá mua sau giảm, chia số đơn vị kho trong một đơn vị mua. */
export const giaVonMua = (donGia: number, giam = 0, heSo = HE_SO_SL): number =>
  chiaLamTron(BigInt(donGia) * BigInt(100 * HE_SO_PT - giam) * BigInt(HE_SO_SL), BigInt(100 * HE_SO_PT) * BigInt(heSo));

/** Số lượng đổi sang đơn vị trong kho: 1 can bằng 4 lít thì 2 can là 8 lít. */
export const sangDonViKho = (soLuong: number, heSo: number): number => chiaLamTron(BigInt(soLuong) * BigInt(heSo), BigInt(HE_SO_SL));

/** So giá nhập với lần trước. Lệch quá ngưỡng trong Cài đặt thì trả câu cảnh báo, chưa quá thì trả null. */
export function lechGia(gia: number, lanTruoc: number, nguong: number): { cau: string; phanTram: number } | null {
  if (lanTruoc <= 0 || gia < 0 || Math.abs(gia - lanTruoc) * 10_000 <= lanTruoc * nguong) return null;
  const phanTram = Math.round(((gia - lanTruoc) * 100) / lanTruoc);
  const lan = gia > 0 ? lanTruoc / gia : 0;
  if (lan >= 5 && lan <= 20) return { phanTram, cau: `Lần trước ${dinhDangSo(lanTruoc)}. Thiếu số 0?` };
  if (lan > 0 && lan <= 0.2 && lan >= 0.05) return { phanTram, cau: `Lần trước ${dinhDangSo(lanTruoc)}. Thừa số 0?` };
  return { phanTram, cau: `${phanTram > 0 ? 'Cao' : 'Thấp'} hơn lần trước ${Math.abs(phanTram)}%` };
}

/** Mỗi mã chỉ một dòng. Trả về số dòng sau cùng cũng dùng mã này, hoặc null. */
export function trungDong(dong: readonly { matHangId?: number | null }[], i: number): number | null {
  const id = dong[i]?.matHangId;
  if (!id) return null;
  const j = dong.findIndex((d, k) => k > i && d.matHangId === id);
  return j < 0 ? null : j + 1;
}

/** Hai số hóa đơn là một khi chỉ khác số 0 đứng đầu, chữ hoa thường, khoảng trắng. */
export const chuanHoaDon = (s: string | null | undefined): string => (s ?? '').toUpperCase().replace(/\s/g, '').replace(/^0+(?=.)/, '');

/** Cần mua thêm bao nhiêu để đủ cho xe đang chờ và về lại mức tối thiểu, làm tròn lên theo can, thùng. */
export function canMua(con: number, toiThieu: number, dangCho: number, heSo = HE_SO_SL): number {
  const thieu = Math.max(0, toiThieu + dangCho - con);
  return Math.ceil(thieu / heSo) * heSo;
}

type HangTim = { id: number; ma: string; ten: string };
export type DongDoc = { chu: string; matHangId: number | null; soLuong: number | null; donGia: number | null };
const DON_VI_TIEN: Record<string, number> = { k: 1000, n: 1000, nghin: 1000, ngan: 1000, tr: 1_000_000, trieu: 1_000_000, d: 1, '': 1 };
const tuCua = (s: string) => boDau(s).split(/[^a-z0-9]+/).filter(Boolean);

/** Đọc cả đoạn gõ tay thành từng dòng: "10 lọc dầu vios 85k, 2 lít dầu bóng 340k". Không cần AI. */
export function docDoanHang(doan: string, hang: readonly HangTim[]): DongDoc[] {
  return doan
    .split(/[;\n]+|,\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((chu) => {
      const m = /^(?:(\d+(?:[.,]\d+)?)\s+)?(.*?)(?:\s+(?:giá\s+)?(\d[\d.]*(?:,\d+)?)\s*(k|n|nghìn|ngàn|tr|triệu|đ)?)?$/i.exec(chu);
      const ten = m?.[2] ?? chu;
      const tien = m?.[3];
      const donVi = boDau(m?.[4] ?? '');
      // "1,5tr" có phần lẻ, "85.000" có dấu chấm ngăn hàng nghìn.
      const so = tien === undefined ? null : tien.includes(',') ? Number(tien.replaceAll('.', '').replace(',', '.')) : Number(tien.replaceAll('.', ''));
      return { chu, matHangId: timHang(ten, hang), soLuong: docSoLuong(m?.[1] ?? '1'), donGia: so === null || !Number.isFinite(so) ? null : Math.round(so * (DON_VI_TIEN[donVi] ?? 1)) };
    });
}

const CHU_DEM = new Set(['cai', 'bo', 'hop', 'doi', 'chai', 'can', 'thung', 'cuon', 'to', 'lit', 'kg', 'met']);
/** Mặt hàng khớp nhất với tên gõ tay. Hai món khớp như nhau thì không đoán. */
export function timHang(ten: string, hang: readonly HangTim[]): number | null {
  const gon = boDau(ten).replace(/[\s-]/g, '');
  const dungMa = hang.find((h) => boDau(h.ma).replace(/[\s-]/g, '') === gon);
  if (dungMa) return dungMa.id;
  let tu = tuCua(ten);
  if (tu.length > 1 && CHU_DEM.has(tu[0] as string)) tu = tu.slice(1);
  if (!tu.length) return null;
  const diem = hang
    .map((h) => {
      const cua = tuCua(h.ten);
      return { id: h.id, d: tu.filter((t) => cua.includes(t)).length / tu.length, dai: cua.length };
    })
    .filter((x) => x.d >= 0.6)
    .toSorted((a, b) => b.d - a.d || a.dai - b.dai);
  const [nhat, nhi] = diem;
  return nhat && !(nhi && nhi.d === nhat.d && nhi.dai === nhat.dai) ? nhat.id : null;
}

/** Hàng dùng trong bao nhiêu ngày gần nhất để đoán tốc độ bán. */
export const NGAY_DU_BAO = 30;
/** Còn dưới số ngày này thì coi là sắp hết. */
export const SAP_HET = 14;
export type HangDuBao = { con: number; /** Bán và xuất cho xưởng trong 30 ngày qua, đã trừ hàng trả lại. */ dung: number; toiThieu: number; /** Xe đang chờ món này. */ cho: number; /** Đã đặt mua, chưa về. */ dangVe: number };
/**
 * Đoán bao giờ hết hàng và nên nhập bao nhiêu. Số nên nhập đủ cho xe đang chờ, và đủ dùng 30 ngày tới hoặc đủ mức tối thiểu, lấy số lớn hơn.
 * Chỉ là phép chia, không cần AI: 30 ngày dùng 10 lít, còn 2 lít thì đủ khoảng 6 ngày.
 */
export function duBaoHang(h: HangDuBao): { ngayCon: number | null; sapHet: boolean; nenNhap: number } {
  const sanSang = Math.max(0, h.con - h.cho);
  const ngayCon = h.dung > 0 ? Math.floor((sanSang * NGAY_DU_BAO) / h.dung) : null;
  const sapHet = h.con < h.cho || h.con < h.toiThieu || (ngayCon !== null && ngayCon < SAP_HET);
  const thieu = Math.max(0, h.cho + Math.max(h.dung, h.toiThieu) - h.con - h.dangVe);
  return { ngayCon, sapHet, nenNhap: sapHet ? Math.ceil(thieu / HE_SO_SL) * HE_SO_SL : 0 };
}
