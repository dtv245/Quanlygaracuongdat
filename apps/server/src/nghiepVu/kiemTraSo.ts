import { cong, dinhDangNgayNgan, dinhDangTien as tien, type LoaiSo } from '@garapro/core';
import { eq, sql } from 'drizzle-orm';
import { phieuMua, soChungTu, soNgay } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { choBiSua } from './banChup.ts';
import { dongCuaPhieu } from './muaHang.ts';
import { tienKet } from './soLieu.ts';

export type MucKiem = {
  ma: string; ten: string; khop: boolean; ketQua: string; chiTiet: string;
  /** Sổ gốc không khớp nhau thì không cho chốt. Các mục khác chỉ nhắc nên làm xong trước khi chốt. */
  chan: boolean;
  nut?: { ten: string; duong: string };
};
const all = <T>(db: Db, cau: string, ...ts: unknown[]) => db.$client.prepare(cau).all(...ts) as T[];
const ke = (ds: readonly string[]) => `${ds.slice(0, 3).join(', ')}${ds.length > 3 ? ` và ${ds.length - 3} chỗ khác` : ''}`;

/** Bảng chứa số của từng loại chứng từ. */
const BANG_SO: Record<LoaiSo, string> = { TN: 'tiep_nhan', BG: 'bao_gia', BH: 'don_ban', TH: 'tra_hang', MH: 'phieu_mua', TM: 'tra_ncc', PT: 'phieu_thu_chi', PC: 'phieu_thu_chi', CQ: 'chuyen_quy', NK: 'tra_xuong', XK: 'xuat_kho', CK: 'chuyen_kho', KK: 'kiem_ke', TU: 'ung_luong' };

function ketKhop(db: Db, homNay: string): MucKiem {
  const chung = { ma: 'ket', ten: 'Tiền mặt trên sổ và tiền đếm được', chan: false };
  const cuoi = db.select().from(soNgay).where(sql`${soNgay.tienDem} IS NOT NULL`).orderBy(sql`${soNgay.ngay} DESC`).get();
  if (!cuoi || cuoi.tienDem === null) return { ...chung, khop: true, ketQua: 'Chưa đếm két', chiTiet: `Sổ ${tien(tienKet(db, homNay))}` };
  const so = tienKet(db, cuoi.ngay);
  // Lệch lúc chốt đã ghi vào thu khác, chi khác. Còn khác nghĩa là ngày đó được sửa sau khi đếm.
  const dem = cuoi.tienDem;
  return { ...chung, khop: dem === so, ketQua: dem === so ? 'Khớp' : `Lệch ${tien(Math.abs(so - dem))}`, chiTiet: `Ngày ${dinhDangNgayNgan(cuoi.ngay)}: sổ ${tien(so)}, đếm ${tien(dem)}`, ...(dem === so ? {} : { nut: { ten: 'Xem sổ ngày', duong: `/so-ngay/${cuoi.ngay}` } }) };
}

function hoaDonGoc(db: Db): MucKiem {
  const thieu = all<{ id: number; so: string }>(db, "SELECT p.id, p.so FROM phieu_mua p WHERE p.trang_thai IN ('da_nhap', 'nhan_mot_phan') AND NOT EXISTS (SELECT 1 FROM tep_dinh_kem t WHERE t.loai = 'phieu_mua' AND t.doi_tuong_id = p.id) ORDER BY p.id DESC");
  return { ma: 'hoa_don', ten: 'Phiếu mua và hóa đơn gốc', chan: false, khop: !thieu.length, ketQua: thieu.length ? `Thiếu ${thieu.length}` : 'Khớp', chiTiet: thieu.length ? `${ke(thieu.map((p) => p.so))} chưa có ảnh hoặc XML` : 'Phiếu nào cũng có ảnh hoặc XML', ...(thieu[0] ? { nut: { ten: 'Bổ sung hóa đơn', duong: `/mua-hang/${thieu[0].id}` } } : {}) };
}

function tonKhoKhop(db: Db): MucKiem {
  const am = all<{ ma: string }>(db, 'SELECT DISTINCT m.ma FROM (SELECT mat_hang_id, kho, sum(sum(so_luong)) OVER (PARTITION BY mat_hang_id, kho ORDER BY ngay) du FROM the_kho GROUP BY mat_hang_id, kho, ngay) t JOIN mat_hang m ON m.id = t.mat_hang_id WHERE du < 0');
  // Hàng ghi trên từng đơn bán phải bằng hàng đã trừ ở thẻ kho.
  const lech = all<{ so: string }>(db, "SELECT d.so FROM don_ban d WHERE coalesce((SELECT sum(l.so_luong) FROM don_ban_dong l WHERE l.don_ban_id = d.id AND l.loai = 'hang_hoa'), 0) * (d.trang_thai = 'da_ghi') <> -coalesce((SELECT sum(t.so_luong) FROM the_kho t WHERE t.ct_loai = 'don_ban' AND t.ct_id = d.id AND t.loai = 'ban'), 0)");
  const n = all<{ n: number }>(db, 'SELECT count(DISTINCT mat_hang_id) n FROM the_kho')[0]?.n ?? 0;
  const sai = [...am.map((x) => `${x.ma} âm kho`), ...lech.map((x) => `${x.so} trừ kho không đủ`)];
  return { ma: 'kho', ten: 'Tồn kho và thẻ kho', chan: true, khop: !sai.length, ketQua: sai.length ? `Lệch ${sai.length}` : 'Khớp', chiTiet: sai.length ? ke(sai) : `${n} mặt hàng` };
}

function phaiThuKhop(db: Db): MucKiem {
  const no = "(SELECT coalesce(sum(c.so_tien), 0) FROM khoan_no k JOIN cong_no c ON c.khoan_id = k.id WHERE k.so = 'phai_thu' AND k.goc_loai = 'don_ban' AND k.goc_id = d.id";
  const lech = all<{ so: string }>(db, `SELECT d.so FROM don_ban d WHERE ${no} AND c.loai = 'ban') <> d.tong * (d.trang_thai = 'da_ghi') OR (d.trang_thai = 'da_huy' AND ${no}) <> 0)`);
  const am = all<{ so: string }>(db, "SELECT k.goc_so so FROM khoan_no k JOIN cong_no c ON c.khoan_id = k.id WHERE k.so = 'phai_thu' GROUP BY k.id HAVING sum(c.so_tien) < 0");
  const con = all<{ n: number }>(db, "SELECT k.goc_id n FROM khoan_no k JOIN cong_no c ON c.khoan_id = k.id WHERE k.so = 'phai_thu' GROUP BY k.id HAVING sum(c.so_tien) > 0").length;
  const sai = [...lech, ...am].map((x) => x.so);
  return { ma: 'phai_thu', ten: 'Phải thu và đơn ghi nợ', chan: true, khop: !sai.length, ketQua: sai.length ? `Lệch ${sai.length}` : 'Khớp', chiTiet: sai.length ? ke(sai) : con ? `${con} khoản khách còn nợ` : 'Không khách nào nợ' };
}

function phaiTraKhop(db: Db): MucKiem {
  const no = new Map(all<{ id: number; s: number }>(db, "SELECT k.goc_id id, sum(c.so_tien) s FROM khoan_no k JOIN cong_no c ON c.khoan_id = k.id WHERE k.so = 'phai_tra' AND k.goc_loai = 'phieu_mua' AND c.loai IN ('mua', 'van_chuyen') GROUP BY k.goc_id").map((x) => [x.id, x.s]));
  const daNhan = new Set(all<{ id: number }>(db, 'SELECT DISTINCT phieu_mua_id id FROM nhan_hang').map((x) => x.id));
  const lech = db.select().from(phieuMua).all().filter((p) => {
    const nhan = p.trangThai === 'da_huy' || !daNhan.has(p.id) ? 0 : cong(dongCuaPhieu(db, p.id), (d) => d.tienDaNhan) + p.vanChuyen;
    return (no.get(p.id) ?? 0) !== nhan;
  });
  const con = all<{ n: number }>(db, "SELECT k.id n FROM khoan_no k JOIN cong_no c ON c.khoan_id = k.id WHERE k.so = 'phai_tra' GROUP BY k.id HAVING sum(c.so_tien) > 0").length;
  return { ma: 'phai_tra', ten: 'Phải trả và phiếu mua ghi nợ', chan: true, khop: !lech.length, ketQua: lech.length ? `Lệch ${lech.length}` : 'Khớp', chiTiet: lech.length ? ke(lech.map((p) => p.so)) : con ? `${con} phiếu còn nợ` : 'Không nợ nhà cung cấp nào' };
}

function phieuThuKhop(db: Db): MucKiem {
  // Tiền trên từng phiếu phải bằng dòng sổ quỹ của phiếu, phiếu đã hủy thì về 0.
  const phieu = all<{ so: string }>(db, "SELECT p.so FROM phieu_thu_chi p WHERE coalesce((SELECT sum(s.so_tien) FROM so_quy s WHERE s.phieu_id = p.id), 0) <> CASE WHEN p.trang_thai = 'da_huy' THEN 0 WHEN p.chieu = 'thu' THEN p.so_tien ELSE -p.so_tien END");
  // Tiền khách trả ghi ở công nợ phải có đủ phiếu thu của đúng chứng từ đó.
  const don = all<{ so: string }>(
    db,
    `SELECT so FROM (
       SELECT s.ct_loai l, s.ct_id i, s.ct_so so, sum(s.so_tien) t FROM so_quy s JOIN nhom_thu_chi n ON n.id = s.nhom_id WHERE n.ma IN ('khach_tra', 'thu_no', 'dat_coc', 'hoan_tien') GROUP BY s.ct_loai, s.ct_id
       UNION ALL
       SELECT c.ct_loai, c.ct_id, c.ct_so, sum(CASE WHEN k.so = 'coc' THEN -c.so_tien ELSE c.so_tien END) FROM cong_no c JOIN khoan_no k ON k.id = c.khoan_id WHERE c.loai IN ('thu', 'hoan_tien', 'nhan_coc', 'hoan_coc') AND k.so IN ('phai_thu', 'coc') GROUP BY c.ct_loai, c.ct_id
     ) GROUP BY l, i HAVING sum(t) <> 0`,
  );
  const sai = [...new Set([...phieu, ...don].map((x) => x.so))];
  return { ma: 'don_phieu', ten: 'Đơn bán và phiếu thu', chan: true, khop: !sai.length, ketQua: sai.length ? `Lệch ${sai.length}` : 'Khớp', chiTiet: sai.length ? ke(sai) : 'Không có đơn thiếu phiếu' };
}

function ungLuongKhop(db: Db): MucKiem {
  const u = all<{ so: string; soTien: number; phieu: number }>(db, "SELECT u.so, u.so_tien soTien, coalesce((SELECT sum(p.so_tien) FROM phieu_thu_chi p WHERE p.nguon_loai = 'ung_luong' AND p.nguon_id = u.id AND p.trang_thai = 'da_ghi'), 0) phieu FROM ung_luong u WHERE u.trang_thai = 'da_chi'");
  const sai = u.filter((x) => x.soTien !== x.phieu);
  return { ma: 'ung_luong', ten: 'Ứng lương và phiếu chi', chan: true, khop: !sai.length, ketQua: sai.length ? `Lệch ${sai.length}` : 'Khớp', chiTiet: sai.length ? ke(sai.map((x) => x.so)) : `${u.length} phiếu, ${tien(cong(u, (x) => x.soTien))}` };
}

function soLienTuc(db: Db): MucKiem {
  const thieu = db.select().from(soChungTu).all().flatMap(({ loai, tiepTheo }) => {
    const co = new Set(all<{ so: string }>(db, `SELECT so FROM ${BANG_SO[loai as LoaiSo]} WHERE so LIKE ?`, `${loai}-%`).map((x) => Number(x.so.slice(3))));
    return Array.from({ length: tiepTheo - 1 }, (_, i) => i + 1).filter((n) => !co.has(n)).map((n) => `${loai}-${String(n).padStart(3, '0')}`);
  });
  // Báo giá mới đánh số theo ngày, mỗi ngày phải liền từ 01.
  const theoNgay = Map.groupBy(all<{ so: string }>(db, "SELECT so FROM bao_gia WHERE so LIKE 'BG-______-%'"), (x) => x.so.slice(0, 10));
  for (const [dau, ds] of theoNgay) {
    const co = new Set(ds.map((x) => Number(x.so.slice(10))));
    for (let n = 1; n < Math.max(...co); n++) if (!co.has(n)) thieu.push(`${dau}${String(n).padStart(2, '0')}`);
  }
  return { ma: 'so', ten: 'Số chứng từ liên tục', chan: false, khop: !thieu.length, ketQua: thieu.length ? `Thiếu ${thieu.length}` : 'Khớp', chiTiet: thieu.length ? `Không thấy ${ke(thieu)}` : 'Không thiếu số nào' };
}

/** Ngày đã chốt mà dữ liệu khác với bản chụp lúc chốt. */
export function ngayBiSua(db: Db): { ngay: string; cho: string[] }[] {
  const co = db.select().from(soNgay).orderBy(soNgay.ngay).all();
  // Xóa hẳn dấu đã chốt cũng bị lộ, vì nhật ký vẫn ghi lần chốt sổ.
  const mat = all<{ id: number }>(db, "SELECT DISTINCT doi_tuong_id id FROM nhat_ky WHERE loai = 'so_ngay' AND viec = 'Chốt sổ' AND CAST(doi_tuong_id AS TEXT) NOT IN (SELECT replace(ngay, '-', '') FROM so_ngay)").map((x) => String(x.id).replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3'));
  return [...co.map((d) => ({ ngay: d.ngay, cho: choBiSua(db, d) })).filter((d) => d.cho.length), ...mat.map((ngay) => ({ ngay, cho: ['Dấu đã chốt sổ của ngày này bị xóa'] }))];
}
function chotKhop(db: Db): MucKiem {
  const sai = ngayBiSua(db);
  const n = db.select({ n: sql<number>`count(*)` }).from(soNgay).where(eq(soNgay.trangThai, 'da_chot')).get()?.n ?? 0;
  const dau = sai[0];
  return { ma: 'da_chot', ten: 'Sổ các ngày đã chốt', chan: false, khop: !sai.length, ketQua: sai.length ? `${sai.length} ngày bị thay đổi` : 'Khớp', chiTiet: dau ? `Ngày ${sai.map((s) => dinhDangNgayNgan(s.ngay)).slice(0, 5).join(', ')}. ${dau.cho[0]}` : `${n} ngày, đúng như lúc chốt`, ...(dau ? { nut: { ten: 'Xem sổ ngày', duong: `/so-ngay/${dau.ngay}` } } : {}) };
}

/** So các sổ với nhau. Mỗi mục đọc lại từ dữ liệu gốc, không dùng số đã tính sẵn. */
export const kiemTraSo = (db: Db, homNay: string): MucKiem[] => [ketKhop(db, homNay), hoaDonGoc(db), tonKhoKhop(db), phaiThuKhop(db), phaiTraKhop(db), phieuThuKhop(db), ungLuongKhop(db), soLienTuc(db), chotKhop(db)];
