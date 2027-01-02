import { cong, LOAI_NO, type LocKhach, type LocNhom, type LocTra, type LoaiKhach, type LoaiDong, tongBan } from '@garapro/core';
import type { Db } from '../db/mo.ts';

const ds = (cac: readonly string[]) => cac.map((x) => `'${x}'`).join(',');
const DOANH_THU = ds(Object.entries(LOAI_NO).filter(([, [muc]]) => muc === 'doanh_thu').map(([loai]) => loai));
const all = <T>(db: Db, sql: string, ...ts: unknown[]) => db.$client.prepare(sql).all(...ts) as T[];
const mot = (db: Db, sql: string, ...ts: unknown[]) => (db.$client.prepare(sql).get(...ts) as { s: number | null }).s ?? 0;

export type SoMotNgay = { ngay: string; soDon: number; doanhThu: number; dichVu: number; phuTung: number; thu: number; soPhieuThu: number; chi: number; soPhieuChi: number };
type DongTien = { id: number; ngay: string; loai: LoaiDong; soLuong: number; donGia: number; giam: number; giamTien: number; chietKhau: number; mienPhi: number };

/** Tiền phụ tùng trong một đơn, sau mọi khoản giảm. Phần còn lại của đơn là dịch vụ, nên hai phần cộng lại luôn bằng đơn. */
function phuTungCua(dong: readonly DongTien[]): number {
  return cong([...Map.groupBy(dong.filter((d) => d.loai === 'hang_hoa'), (d) => d.chietKhau)], ([ck, g]) => tongBan(g.map((d) => ({ ...d, mienPhi: Boolean(d.mienPhi) })), ck).tong);
}

/** Số liệu từng ngày, chỉ những ngày có phát sinh. Mọi tổng của tháng, năm đều cộng từ đây nên các màn luôn khớp nhau. */
export function tungNgay(db: Db, tu: string, den: string): SoMotNgay[] {
  const kq = new Map<string, SoMotNgay>();
  const o = (ngay: string) => {
    const co = kq.get(ngay) ?? { ngay, soDon: 0, doanhThu: 0, dichVu: 0, phuTung: 0, thu: 0, soPhieuThu: 0, chi: 0, soPhieuChi: 0 };
    kq.set(ngay, co);
    return co;
  };
  for (const x of all<{ ngay: string; s: number }>(db, `SELECT ngay, sum(so_tien) s FROM cong_no WHERE loai IN (${DOANH_THU}) AND ngay BETWEEN ? AND ? GROUP BY ngay`, tu, den)) o(x.ngay).doanhThu = x.s;
  for (const x of all<{ ngay: string; chieu: 'thu' | 'chi'; n: number; s: number }>(db, "SELECT ngay, chieu, count(*) n, sum(so_tien) s FROM phieu_thu_chi WHERE trang_thai = 'da_ghi' AND ngay BETWEEN ? AND ? GROUP BY ngay, chieu", tu, den)) Object.assign(o(x.ngay), x.chieu === 'thu' ? { thu: x.s, soPhieuThu: x.n } : { chi: x.s, soPhieuChi: x.n });
  const don = all<{ id: number; ngay: string; tong: number }>(db, "SELECT id, ngay, tong FROM don_ban WHERE trang_thai = 'da_ghi' AND ngay BETWEEN ? AND ?", tu, den);
  const dong = Map.groupBy(dongCuaCacDon(db, tu, den), (x) => x.id);
  for (const d of don) {
    const n = o(d.ngay);
    n.soDon += 1;
    n.dichVu += d.tong - phuTungCua(dong.get(d.id) ?? []);
  }
  // Khách trả hàng chỉ trả phụ tùng, nên phần giảm doanh thu nằm trọn ở phụ tùng.
  for (const n of kq.values()) n.phuTung = n.doanhThu - n.dichVu;
  return [...kq.values()].toSorted((a, b) => (a.ngay < b.ngay ? -1 : 1));
}
const dongCuaCacDon = (db: Db, tu: string, den: string) =>
  all<DongTien>(db, "SELECT d.id, d.ngay, l.loai, l.so_luong soLuong, l.don_gia donGia, l.giam, l.giam_tien giamTien, l.chiet_khau chietKhau, l.mien_phi mienPhi FROM don_ban d JOIN don_ban_dong l ON l.don_ban_id = d.id WHERE d.trang_thai = 'da_ghi' AND d.ngay BETWEEN ? AND ?", tu, den);

export const congNgayLai = (cacNgay: readonly SoMotNgay[]) => {
  const s = (lay: (x: SoMotNgay) => number) => cong(cacNgay, lay);
  return { soDon: s((x) => x.soDon), doanhThu: s((x) => x.doanhThu), dichVu: s((x) => x.dichVu), phuTung: s((x) => x.phuTung), thu: s((x) => x.thu), soPhieuThu: s((x) => x.soPhieuThu), chi: s((x) => x.chi), soPhieuChi: s((x) => x.soPhieuChi) };
};
export const tongKy = (db: Db, tu: string, den: string) => congNgayLai(tungNgay(db, tu, den));

/** Tiền và nợ đến hết một ngày. Két là các quỹ tiền mặt. */
export const cuoiNgay = (db: Db, ngay: string) => ({
  tongQuy: mot(db, 'SELECT sum(so_tien) s FROM so_quy WHERE ngay <= ?', ngay),
  ket: tienKet(db, ngay),
  khachNo: mot(db, "SELECT sum(c.so_tien) s FROM cong_no c JOIN khoan_no k ON k.id = c.khoan_id WHERE k.so = 'phai_thu' AND c.ngay <= ?", ngay),
  noNcc: mot(db, "SELECT sum(c.so_tien) s FROM cong_no c JOIN khoan_no k ON k.id = c.khoan_id WHERE k.so = 'phai_tra' AND c.ngay <= ?", ngay),
});
export const tienKet = (db: Db, ngay: string): number => mot(db, "SELECT sum(s.so_tien) s FROM so_quy s JOIN quy q ON q.id = s.quy_id WHERE q.loai = 'tien_mat' AND s.ngay <= ?", ngay);

/** Thu chi tiền mặt trong một ngày, để ra số phải có trong két. */
export function ketTrongNgay(db: Db, ngay: string) {
  const phieu = all<{ id: number; so: string; chieu: 'thu' | 'chi'; luc: number; dienGiai: string; soTien: number }>(db, "SELECT p.id, p.so, p.chieu, p.luc, p.dien_giai dienGiai, p.so_tien soTien FROM phieu_thu_chi p JOIN quy q ON q.id = p.quy_id WHERE q.loai = 'tien_mat' AND p.trang_thai = 'da_ghi' AND p.ngay = ? ORDER BY p.id DESC", ngay);
  const cua = (chieu: string) => phieu.filter((p) => p.chieu === chieu);
  const [thu, chi] = [cua('thu'), cua('chi')].map((x) => ({ so: x.length, tien: cong(x, (p) => p.soTien) })) as [{ so: number; tien: number }, { so: number; tien: number }];
  const cuoi = tienKet(db, ngay);
  // Chuyển quỹ và số dư ban đầu không phải thu chi, nhưng vẫn làm tiền trong két đổi.
  const khac = mot(db, "SELECT sum(s.so_tien) s FROM so_quy s JOIN quy q ON q.id = s.quy_id WHERE q.loai = 'tien_mat' AND s.ngay = ? AND s.phieu_id IS NULL", ngay);
  return { dau: cuoi - khac - thu.tien + chi.tien, thu, chi, khac, cuoi, phieu };
}

export type DonKy = { id: number; so: string; ngay: string; luc: number; bienSo: string | null; khach: string; congTy: string | null; loaiKhach: LoaiKhach; tong: number; daThu: number; conNo: number; coTienMat: boolean; coChuyenKhoan: boolean };
/** Đơn bán của một kỳ, số đã thu và còn nợ tính đến hết ngày cuối kỳ. */
export const donTrongKy = (db: Db, tu: string, den: string): DonKy[] =>
  all<Omit<DonKy, 'coTienMat' | 'coChuyenKhoan'> & { coTienMat: number; coChuyenKhoan: number }>(
    db,
    `WITH thu AS (
       SELECT k.goc_id don, sum(c.so_tien) con, -sum(CASE WHEN c.loai IN ('thu', 'tru_coc', 'hoan_tien') THEN c.so_tien ELSE 0 END) da
       FROM khoan_no k JOIN cong_no c ON c.khoan_id = k.id WHERE k.so = 'phai_thu' AND k.goc_loai = 'don_ban' AND c.ngay <= @den GROUP BY k.goc_id),
     tra AS (
       SELECT k.goc_id don, max(q.loai = 'tien_mat') tm, max(q.loai = 'ngan_hang') ck
       FROM khoan_no k JOIN cong_no c ON c.khoan_id = k.id JOIN so_quy s ON s.ct_loai = c.ct_loai AND s.ct_id = c.ct_id AND s.so_tien > 0 JOIN phieu_thu_chi p ON p.id = s.phieu_id AND p.trang_thai = 'da_ghi' JOIN quy q ON q.id = s.quy_id
       WHERE k.so = 'phai_thu' AND k.goc_loai = 'don_ban' AND c.loai = 'thu' AND c.ngay <= @den GROUP BY k.goc_id)
     SELECT d.id, d.so, d.ngay, d.luc, x.bien_so bienSo, k.ten khach, bh.ten congTy, d.loai_khach loaiKhach, d.tong, coalesce(thu.da, 0) daThu, coalesce(thu.con, 0) conNo, coalesce(tra.tm, 0) coTienMat, coalesce(tra.ck, 0) coChuyenKhoan
     FROM don_ban d JOIN khach k ON k.id = d.khach_id LEFT JOIN khach bh ON bh.id = d.cong_ty_bh_id LEFT JOIN xe x ON x.id = d.xe_id LEFT JOIN thu ON thu.don = d.id LEFT JOIN tra ON tra.don = d.id
     WHERE d.trang_thai = 'da_ghi' AND d.ngay BETWEEN @tu AND @den ORDER BY d.ngay DESC, d.id DESC`,
    { tu, den },
  ).map((d) => ({ ...d, coTienMat: Boolean(d.coTienMat), coChuyenKhoan: Boolean(d.coChuyenKhoan) }));

/** Hàng khách trả lại trong kỳ, làm giảm doanh thu của ngày trả. */
export const traHangTrongKy = (db: Db, tu: string, den: string) =>
  all<{ id: number; so: string; ngay: string; luc: number; donId: number; don: string; bienSo: string | null; khach: string; soTien: number }>(
    db,
    `SELECT t.id, t.so, t.ngay, t.luc, d.id donId, d.so don, x.bien_so bienSo, k.ten khach, -sum(c.so_tien) soTien
     FROM tra_hang t JOIN don_ban d ON d.id = t.don_ban_id JOIN khach k ON k.id = d.khach_id LEFT JOIN xe x ON x.id = d.xe_id JOIN cong_no c ON c.ct_loai = 'tra_hang' AND c.ct_id = t.id AND c.loai = 'khach_tra_hang'
     WHERE t.trang_thai = 'da_ghi' AND t.ngay BETWEEN ? AND ? GROUP BY t.id HAVING soTien <> 0 ORDER BY t.id DESC`,
    tu, den,
  );

/** Số liệu theo bộ lọc. Chọn chỉ dịch vụ hoặc chỉ phụ tùng thì doanh thu là phần đó, còn đã thu và còn nợ vẫn là của cả đơn. */
export function locDon(db: Db, h: { tu: string; den: string; nhom: LocNhom; khach: LocKhach; tra: LocTra }) {
  const dong = Map.groupBy(dongCuaCacDon(db, h.tu, h.den), (x) => x.id);
  const don = donTrongKy(db, h.tu, h.den).flatMap((d) => {
    if (h.khach !== 'tat_ca' && d.loaiKhach !== h.khach) return [];
    if (h.tra === 'con_no' && d.conNo <= 0) return [];
    if ((h.tra === 'tien_mat' && !d.coTienMat) || (h.tra === 'chuyen_khoan' && !d.coChuyenKhoan)) return [];
    const phuTung = phuTungCua(dong.get(d.id) ?? []);
    const doanhThu = h.nhom === 'dich_vu' ? d.tong - phuTung : h.nhom === 'phu_tung' ? phuTung : d.tong;
    return h.nhom !== 'tat_ca' && doanhThu === 0 ? [] : [{ ...d, doanhThu }];
  });
  const ids = don.map((d) => d.id);
  const soPhieu = ids.length ? mot(db, `SELECT count(DISTINCT p.id) s FROM khoan_no k JOIN cong_no c ON c.khoan_id = k.id AND c.loai = 'thu' JOIN so_quy s ON s.ct_loai = c.ct_loai AND s.ct_id = c.ct_id JOIN phieu_thu_chi p ON p.id = s.phieu_id AND p.trang_thai = 'da_ghi' AND p.chieu = 'thu' WHERE k.so = 'phai_thu' AND k.goc_loai = 'don_ban' AND c.ngay <= ? AND k.goc_id IN (${ids.join(',')})`, h.den) : 0;
  const doanhThu = cong(don, (d) => d.doanhThu);
  return { don, soDon: don.length, doanhThu, daThu: cong(don, (d) => d.daThu), soPhieu, conNo: cong(don, (d) => d.conNo), soDonNo: don.filter((d) => d.conNo > 0).length, trungBinh: don.length ? Math.round(doanhThu / don.length) : 0 };
}
