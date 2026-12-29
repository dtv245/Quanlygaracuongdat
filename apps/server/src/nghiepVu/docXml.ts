import { type HoaDonDoc, laNgay, type ODoc } from '@garapro/core';
import { XMLParser } from 'fast-xml-parser';
import { LoiNghiepVu } from '../khung/loi.ts';

type Nut = { [ten: string]: Nut | Nut[] | string | undefined };
const KHONG_DOC = 'File XML này không phải hóa đơn điện tử. Chọn file khác, hoặc nhập tay.';
const loi = (cau: string) => new LoiNghiepVu('XML_SAI', cau, {}, 422);

const bo = new XMLParser({ ignoreAttributes: true, removeNSPrefix: true, parseTagValue: false, trimValues: true, htmlEntities: true, isArray: (ten) => ten === 'HHDVu' });
const chu = (n: Nut | undefined, ten: string): string | null => {
  const v = n?.[ten];
  return typeof v === 'string' && v.trim() ? v.trim() : null;
};
const con = (n: Nut | undefined, ten: string): Nut | undefined => {
  const v = n?.[ten];
  const x = Array.isArray(v) ? v[0] : v;
  return x && typeof x === 'object' ? x : undefined;
};
const so = (n: Nut | undefined, ten: string): number | null => {
  const v = chu(n, ten);
  return v !== null && Number.isFinite(Number(v)) ? Number(v) : null;
};
/** "8%", "10%", "KCT" (không chịu thuế), hoặc "0.08". */
const thueSuat = (v: string | null): number | null => {
  if (v === null) return null;
  const m = /^(\d+(?:\.\d+)?)\s*%$/.exec(v);
  if (m) return Number(m[1]);
  if (/^K/i.test(v)) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? (n < 1 ? n * 100 : n) : null;
};
function tim(n: Nut, ten: string): Nut | undefined {
  const thay = con(n, ten);
  if (thay) return thay;
  for (const v of Object.values(n)) for (const x of Array.isArray(v) ? v : [v]) if (x && typeof x === 'object') { const kq = tim(x, ten); if (kq) return kq; }
  return undefined;
}

/** Đọc hóa đơn điện tử theo định dạng của Tổng cục Thuế. Đọc thẳng từ file, không cần mạng và không cần AI. */
export function docXml(nd: Buffer): HoaDonDoc {
  const goc = nd.toString('utf8').replace(/^\uFEFF/, '');
  // Hóa đơn thật không có phần khai DOCTYPE. File có phần này có thể cố ý làm treo máy.
  if (/<!DOCTYPE/i.test(goc)) throw loi(KHONG_DOC);
  let cay: Nut;
  try {
    cay = bo.parse(goc, true) as Nut;
  } catch {
    throw loi(KHONG_DOC);
  }
  const hd = tim(cay, 'DLHDon');
  const chung = con(hd, 'TTChung');
  const nd2 = con(hd, 'NDHDon');
  if (!chung || !nd2) throw loi(KHONG_DOC);
  const tienTe = chu(chung, 'DVTTe');
  if (tienTe && tienTe !== 'VND') throw loi(`Hóa đơn ghi bằng ${tienTe}, không phải tiền Việt. Nhập tay theo số tiền đã quy đổi.`);
  if (chu(con(chung, 'TTHDLQuan'), 'TCHDon') === '2') throw loi('Đây là hóa đơn điều chỉnh cho một hóa đơn khác. Nhập tay phần chênh lệch.');
  const ban = con(nd2, 'NBan');
  const hang = con(nd2, 'DSHHDVu')?.HHDVu;
  const tong = con(nd2, 'TToan');
  const o = <T>(giaTri: T | null): ODoc<T> => ({ giaTri, chac: true });
  const ngay = chu(chung, 'NLap')?.slice(0, 10) ?? null;
  const cac = (Array.isArray(hang) ? hang : []).filter((d): d is Nut => typeof d === 'object');
  // Tính chất dòng: 1 hàng hóa, 2 khuyến mại, 3 chiết khấu thương mại, 4 ghi chú.
  const tinhChat = (d: Nut) => chu(d, 'TChat') ?? '1';
  const chietKhau = cac.filter((d) => tinhChat(d) === '3').reduce((t, d) => t + Math.abs(so(d, 'ThTien') ?? 0), 0) || (so(tong, 'TTCKTMai') ?? 0);
  return {
    laHoaDon: true,
    nhaCungCap: o(chu(ban, 'Ten')), maSoThue: o(chu(ban, 'MST')?.replace(/\D/g, '') ?? null),
    kyHieu: o(`${chu(chung, 'KHMSHDon') ?? ''}${chu(chung, 'KHHDon') ?? ''}` || null), soHoaDon: o(chu(chung, 'SHDon')), ngayHoaDon: o(ngay && laNgay(ngay) ? ngay : null),
    dong: cac.filter((d) => ['1', '2'].includes(tinhChat(d))).map((d) => {
      const [soLuong, donGia] = [so(d, 'SLuong'), so(d, 'DGia')];
      const thanhTien = so(d, 'ThTien') ?? (tinhChat(d) === '2' ? 0 : null);
      // Thành tiền trong XML đã trừ chiết khấu của dòng, nên đơn giá nhập kho cũng phải tính lại theo thành tiền.
      const daGiam = (so(d, 'STCKhau') ?? 0) > 0 || (so(d, 'TLCKhau') ?? 0) > 0 || tinhChat(d) === '2';
      return { ten: chu(d, 'THHDVu') ?? 'Hàng không ghi tên', dvt: chu(d, 'DVTinh'), soLuong, donGia: daGiam && soLuong && thanhTien !== null ? thanhTien / soLuong : donGia, thanhTien, thueSuat: thueSuat(chu(d, 'TSuat')), chac: true };
    }),
    chietKhau: chietKhau || null, tienThue: so(tong, 'TgTThue'), tongThanhToan: o(so(tong, 'TgTTTBSo')), thieu: [],
  };
}
