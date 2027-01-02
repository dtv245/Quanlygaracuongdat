import { cong, congThang, cuoiThang, dauThang, dinhDangNgay, dinhDangThang, giaThat, gioCua, LOAI_KHACH, ngayCua, type PhanExcel, QtXuatExcel, TEN_KHO, TEN_LOAI_DONG, thangCua, tienDongBan } from '@garapro/core';
import { z } from 'zod';
import type { Db } from '../db/mo.ts';
import { taoExcel, type TrangExcel } from '../khung/excel.ts';
import { taiVe } from '../khung/viec.ts';
import { bangLuong } from './luongTinh.ts';
import { soThuChi } from './thuChiXem.ts';

type Ky = { tu: string; den: string; giaVon: boolean };
const all = <T>(db: Db, cau: string, ...ts: unknown[]) => db.$client.prepare(cau).all(...ts) as T[];
const TIEN = '#,##0';
const cotTien = (...ten: string[]) => ten.map((t) => ({ ten: t, rong: 16, kieu: TIEN }));
const SL = { ten: 'Số lượng', rong: 11, kieu: '#,##0.###' };
const n = dinhDangNgay;

const TRANG: Record<PhanExcel, (db: Db, k: Ky) => TrangExcel> = {
  quy: (db, k) => {
    const s = soThuChi(db, k);
    return {
      ten: 'Quỹ tiền',
      cot: [{ ten: 'Số phiếu', rong: 11 }, { ten: 'Ngày', rong: 12 }, { ten: 'Giờ', rong: 8 }, { ten: 'Quỹ', rong: 18 }, { ten: 'Nhóm', rong: 24 }, { ten: 'Nội dung', rong: 46 }, { ten: 'Người nộp, nhận', rong: 24 }, ...cotTien('Thu', 'Chi'), { ten: 'Trạng thái', rong: 12 }],
      dong: [...s.ds.toReversed().map((d) => [d.so, n(d.ngay), ngayCua(d.luc) === d.ngay ? gioCua(d.luc) : '', d.quy, d.nhom, d.dienGiai, d.doiTuong ?? '', d.trangThai === 'da_ghi' && d.chieu === 'thu' ? d.soTien : null, d.trangThai === 'da_ghi' && d.chieu === 'chi' ? d.soTien : null, d.trangThai === 'da_huy' ? 'Đã hủy' : '']), ['Tổng', '', '', '', '', `Đầu kỳ ${s.dauKy.toLocaleString('vi-VN')}, cuối kỳ ${s.cuoiKy.toLocaleString('vi-VN')}`, '', s.tongThu, s.tongChi, '']],
    };
  },
  mua: (db, k) => ({
    ten: 'Mua hàng',
    cot: [{ ten: 'Phiếu', rong: 10 }, { ten: 'Ngày đặt', rong: 12 }, { ten: 'Nhà cung cấp', rong: 30 }, { ten: 'Số hóa đơn', rong: 14 }, { ten: 'Mã hàng', rong: 12 }, { ten: 'Tên hàng', rong: 34 }, { ten: 'Đơn vị', rong: 9 }, SL, { ten: 'Đã nhận', rong: 11, kieu: '#,##0.###' }, ...cotTien('Đơn giá', 'Tiền đã nhận')],
    dong: all<{ so: string; ngay: string; ncc: string; hd: string | null; ma: string; ten: string; dvt: string; sl: number; nhan: number; gia: number; tien: number }>(db, `SELECT p.so, p.ngay_dat ngay, c.ten ncc, p.so_hoa_don hd, m.ma, m.ten, d.dvt, d.so_luong sl, d.don_gia gia,
        coalesce((SELECT sum(x.vao_kho) FROM nhan_hang_dong x WHERE x.phieu_mua_dong_id = d.id), 0) nhan, coalesce((SELECT sum(x.thanh_tien) FROM nhan_hang_dong x WHERE x.phieu_mua_dong_id = d.id), 0) tien
      FROM phieu_mua p JOIN nha_cung_cap c ON c.id = p.ncc_id JOIN phieu_mua_dong d ON d.phieu_mua_id = p.id JOIN mat_hang m ON m.id = d.mat_hang_id WHERE p.trang_thai <> 'da_huy' AND p.ngay_dat BETWEEN ? AND ? ORDER BY p.id, d.id`, k.tu, k.den).map((d) => [d.so, n(d.ngay), d.ncc, d.hd ?? '', d.ma, d.ten, d.dvt, d.sl / 1000, d.nhan / 1000, d.gia, d.tien]),
  }),
  ban: (db, k) => ({
    ten: 'Bán hàng',
    cot: [{ ten: 'Đơn', rong: 10 }, { ten: 'Ngày', rong: 12 }, { ten: 'Biển số', rong: 13 }, { ten: 'Khách', rong: 28 }, { ten: 'Loại khách', rong: 12 }, { ten: 'Loại dòng', rong: 11 }, { ten: 'Tên', rong: 36 }, { ten: 'Đơn vị', rong: 9 }, SL, ...cotTien('Đơn giá sau giảm', 'Thành tiền'), ...(k.giaVon ? cotTien('Giá vốn', 'Lãi trước lương') : [])],
    dong: all<{ so: string; ngay: string; bien: string | null; khach: string; loaiKhach: keyof typeof LOAI_KHACH; loai: keyof typeof TEN_LOAI_DONG; ten: string; dvt: string; soLuong: number; donGia: number; giam: number; giamTien: number; mienPhi: number; ck: number; von: number }>(db, `SELECT d.so, d.ngay, x.bien_so bien, h.ten khach, d.loai_khach loaiKhach, l.loai, l.ten, l.dvt, l.so_luong soLuong, l.don_gia donGia, l.giam, l.giam_tien giamTien, l.mien_phi mienPhi, l.chiet_khau ck, l.gia_von von
      FROM don_ban d JOIN don_ban_dong l ON l.don_ban_id = d.id JOIN khach h ON h.id = d.khach_id LEFT JOIN xe x ON x.id = d.xe_id WHERE d.trang_thai = 'da_ghi' AND d.ngay BETWEEN ? AND ? ORDER BY d.id, l.id`, k.tu, k.den).map((d) => {
      const thanh = Math.round((tienDongBan({ ...d, mienPhi: Boolean(d.mienPhi) }) * (10_000 - d.ck)) / 10_000) - d.giamTien;
      const von = Math.round((d.von * d.soLuong) / 1000);
      return [d.so, n(d.ngay), d.bien ?? '', d.khach, LOAI_KHACH[d.loaiKhach], TEN_LOAI_DONG[d.loai], d.ten, d.dvt, d.soLuong / 1000, d.mienPhi ? 0 : giaThat(d, d.ck), thanh, ...(k.giaVon ? [von, thanh - von] : [])];
    }),
  }),
  kho: (db, k) => ({
    ten: 'Kho',
    cot: [{ ten: 'Mã hàng', rong: 12 }, { ten: 'Tên hàng', rong: 34 }, { ten: 'Kho', rong: 14 }, { ten: 'Đơn vị', rong: 9 }, ...['Tồn đầu kỳ', 'Nhập', 'Xuất', 'Tồn cuối kỳ'].map((ten) => ({ ten, rong: 12, kieu: '#,##0.###' })), ...(k.giaVon ? cotTien('Giá vốn', 'Giá trị tồn') : [])],
    dong: all<{ ma: string; ten: string; kho: keyof typeof TEN_KHO; dvt: string; von: number; dau: number; nhap: number; xuat: number }>(db, `SELECT m.ma, m.ten, t.kho, m.dvt, m.gia_von von, sum(CASE WHEN t.ngay < @tu THEN t.so_luong ELSE 0 END) dau, sum(CASE WHEN t.ngay >= @tu AND t.so_luong > 0 THEN t.so_luong ELSE 0 END) nhap, -sum(CASE WHEN t.ngay >= @tu AND t.so_luong < 0 THEN t.so_luong ELSE 0 END) xuat
      FROM the_kho t JOIN mat_hang m ON m.id = t.mat_hang_id WHERE t.ngay <= @den GROUP BY m.id, t.kho ORDER BY m.ma`, { tu: k.tu, den: k.den }).map((d) => {
      const ton = d.dau + d.nhap - d.xuat;
      return [d.ma, d.ten, TEN_KHO[d.kho], d.dvt, d.dau / 1000, d.nhap / 1000, d.xuat / 1000, ton / 1000, ...(k.giaVon ? [d.von, Math.round((d.von * ton) / 1000)] : [])];
    }),
  }),
  no: (db, k) => ({
    ten: 'Công nợ',
    cot: [{ ten: 'Loại nợ', rong: 24 }, { ten: 'Tên', rong: 32 }, { ten: 'Chứng từ', rong: 14 }, { ten: 'Ngày', rong: 12 }, { ten: 'Hạn trả', rong: 12 }, ...cotTien(`Còn nợ đến ${n(k.den)}`)],
    dong: all<{ so: string; ten: string; goc: string; ngay: string; han: string | null; con: number }>(db, "SELECT k.so, coalesce(kh.ten, c.ten) ten, k.goc_so goc, k.ngay, k.han_tra han, sum(x.so_tien) con FROM khoan_no k JOIN cong_no x ON x.khoan_id = k.id LEFT JOIN khach kh ON kh.id = k.khach_id LEFT JOIN nha_cung_cap c ON c.id = k.ncc_id WHERE k.so IN ('phai_thu', 'phai_tra') AND x.ngay <= ? GROUP BY k.id HAVING con <> 0 ORDER BY k.so, ten, k.ngay", k.den).map((d) => [d.so === 'phai_thu' ? 'Khách nợ gara' : 'Gara nợ nhà cung cấp', d.ten, d.goc, n(d.ngay), d.han ? n(d.han) : '', d.con]),
  }),
  luong: (db, k) => {
    const dong: TrangExcel['dong'] = [];
    for (let t = thangCua(k.tu); t <= thangCua(k.den); t = congThang(t, 1)) for (const d of bangLuong(db, t).dong) dong.push([dinhDangThang(t), d.ten, d.viTri ?? '', d.soCong / 1000, d.luongThang, d.theoCong, cong(d.khoan, (x) => (x.dau === 'cong' ? x.soTien : 0)), -cong(d.khoan, (x) => (x.dau === 'tru' ? x.soTien : 0)), -d.daUng, d.conNhan, d.tra ? `Đã trả ${n(d.tra.ngay)}` : 'Chưa trả']);
    return { ten: 'Lương', cot: [{ ten: 'Tháng', rong: 14 }, { ten: 'Nhân viên', rong: 26 }, { ten: 'Vị trí', rong: 14 }, { ten: 'Ngày công', rong: 11, kieu: '0.0' }, ...cotTien('Lương tháng', 'Lương theo công', 'Khoản cộng', 'Khoản trừ', 'Đã ứng', 'Còn nhận'), { ten: 'Trả lương', rong: 20 }], dong };
  },
};

/** "GaraPro_12-2026.xlsx" khi xuất trọn một tháng. */
export const tenTepExcel = (tu: string, den: string): string => {
  const t = thangCua(tu);
  const viet = (s: string) => s.split('-').toReversed().join('-');
  return tu === dauThang(t) && den === cuoiThang(t) ? `GaraPro_${viet(t)}.xlsx` : `GaraPro_${viet(tu)}_${viet(den)}.xlsx`;
};
taiVe({
  duong: '/xuat-excel',
  quyen: 'ca_hai',
  hoi: z.preprocess((h) => ({ ...(h as object), phan: String((h as { phan?: string }).phan ?? '').split(',').filter(Boolean) }), QtXuatExcel),
  lam: ({ db }, h) => taoExcel(tenTepExcel(h.tu, h.den), h.phan.map((p) => TRANG[p](db, { tu: h.tu, den: h.den, giaVon: h.giaVon === 'co' }))),
});
