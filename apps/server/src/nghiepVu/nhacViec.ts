import { cachNgay, congThang, cuoiThang, dinhDangHen, dinhDangNgayNgan, dinhDangSoLuong, dinhDangTien as tien, gioCua, quaHaiNgay, thangCua, vietThang } from '@garapro/core';
import { sql } from 'drizzle-orm';
import { baoGia, soNgay } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { KHONG_CO_DL, xem } from '../khung/viec.ts';
import { ngayChuaChot } from './chotSo.ts';
import { kiemXeTrongNgay } from './kiemXe.ts';
import { bangLuong } from './luongTinh.ts';
import { daChot } from './ngaySo.ts';
import { nhacSaoLuu } from './saoLuu.ts';
import { xeTrongGara } from './xeChung.ts';

/** Giờ nhắc chốt sổ cuối ngày. */
export const GIO_NHAC_CHOT = '17:30';
/** Giờ nhắc kiểm xe, khi trong ngày chưa kiểm lần nào. */
export const GIO_NHAC_KIEM = '17:30';
export type Nhac = { ma: string; cau: string; nut: string; duong: string };
const all = <T>(db: Db, cau: string, ...ts: unknown[]) => db.$client.prepare(cau).all(...ts) as T[];

/** Các việc cần làm hôm nay, tính bằng quy tắc nên mất mạng vẫn có. */
export function nhacViec(db: Db, homNay: string, gio: string): Nhac[] {
  const ds: Nhac[] = [];
  const cat = (ma: string, cac: { cau: string; nut: string; duong: string }[], con: (n: number) => Omit<Nhac, 'ma'>) => {
    for (const [i, n] of cac.slice(0, 2).entries()) ds.push({ ma: `${ma}_${i}`, ...n });
    if (cac.length > 2) ds.push({ ma: `${ma}_con`, ...con(cac.length - 2) });
  };

  if (gio >= GIO_NHAC_CHOT && !daChot(db, homNay)) ds.push({ ma: 'chot_so', cau: 'Đến giờ chốt sổ hôm nay', nut: 'Chốt sổ', duong: `/chot-so?ngay=${homNay}` });
  const chua = ngayChuaChot(db, homNay);
  if (chua[0]) ds.push({ ma: 'chua_chot', cau: chua.length === 1 ? `Ngày ${dinhDangNgayNgan(chua[0])} chưa chốt sổ` : `${chua.length} ngày chưa chốt sổ, cũ nhất ${dinhDangNgayNgan(chua[0])}`, nut: 'Chốt sổ', duong: `/chot-so?ngay=${chua[0]}` });
  for (const d of db.select({ ngay: soNgay.ngay }).from(soNgay).where(sql`${soNgay.trangThai} = 'dang_sua'`).all()) ds.push({ ma: `dang_sua_${d.ngay}`, cau: `Sổ ngày ${dinhDangNgayNgan(d.ngay)} đang mở để sửa`, nut: 'Xem sổ ngày', duong: `/so-ngay/${d.ngay}` });

  const trong = xeTrongGara(db);
  cat('ra_tam', trong.filter((x) => x.raTam && x.raTam.henVe <= `${homNay}T${gio}`).map((x) => ({ cau: `Xe ${x.bienSo} ra tạm, hẹn về ${dinhDangHen(x.raTam?.henVe ?? '', homNay)}, đã trễ`, nut: 'Mở Xe trong gara', duong: '/xe-trong-gara' })), (n) => ({ cau: `${n} xe khác ra tạm quá giờ hẹn về`, nut: 'Mở Xe trong gara', duong: '/xe-trong-gara' }));
  if (gio >= GIO_NHAC_KIEM && trong.length && !kiemXeTrongNgay(db, homNay)) ds.push({ ma: 'kiem_xe', cau: 'Hôm nay chưa kiểm xe', nut: 'Kiểm xe', duong: '/xe-trong-gara/kiem-xe' });

  const no = all<{ id: number; ten: string; con: number; ngay: string }>(db, `SELECT kh.id, kh.ten, sum(t.con) con, min(t.ngay) ngay FROM (SELECT k.khach_id, k.ngay, sum(c.so_tien) con FROM khoan_no k JOIN cong_no c ON c.khoan_id = k.id WHERE k.so = 'phai_thu' AND k.han_tra < ? GROUP BY k.id HAVING con > 0) t JOIN khach kh ON kh.id = t.khach_id GROUP BY kh.id ORDER BY ngay`, homNay);
  cat('no', no.map((k) => ({ cau: `${k.ten} nợ ${tien(k.con)} đã ${cachNgay(k.ngay, homNay)} ngày`, nut: 'Soạn tin nhắc', duong: `/cong-no/khach/${k.id}?mo=nhac` })), (n) => ({ cau: `${n} khách khác nợ quá hạn`, nut: 'Xem công nợ', duong: '/cong-no' }));

  const kho = all<{ id: number; ten: string; dvt: string; ton: number }>(db, 'SELECT m.id, m.ten, m.dvt, coalesce(sum(t.so_luong), 0) ton FROM mat_hang m LEFT JOIN the_kho t ON t.mat_hang_id = m.id WHERE m.hoat_dong = 1 AND m.ton_toi_thieu > 0 GROUP BY m.id HAVING ton < m.ton_toi_thieu ORDER BY ton * 1.0 / m.ton_toi_thieu');
  cat('kho', kho.map((m) => ({ cau: m.ton > 0 ? `${m.ten} chỉ còn ${dinhDangSoLuong(m.ton)} ${m.dvt.toLowerCase()}` : `${m.ten} đã hết`, nut: 'Tạo phiếu mua', duong: `/mua-hang/tao?hang=${m.id}` })), (n) => ({ cau: `${n} món khác dưới mức tối thiểu`, nut: 'Xem kho', duong: '/kho' }));

  // Tháng này chỉ nhắc từ ngày cuối tháng. Tháng trước mà chưa trả thì nhắc luôn.
  const nay = thangCua(homNay);
  for (const t of [congThang(nay, -1), ...(homNay === cuoiThang(nay) ? [nay] : [])]) {
    const n = bangLuong(db, t).chuaTra.soNguoi;
    if (n) ds.push({ ma: `luong_${t}`, cau: `Còn ${n} người chưa trả lương ${vietThang(t)}`, nut: 'Mở bảng lương', duong: `/bang-luong?thang=${t}` });
  }

  const cho = db.select({ ngay: baoGia.ngay, gui: sql<string | null>`(SELECT max(date(b.gui_luc / 1000, 'unixepoch', '+7 hours')) FROM bao_gia_ban b WHERE b.bao_gia_id = ${baoGia.id})` }).from(baoGia).where(sql`${baoGia.trangThai} = 'cho_duyet'`).all().filter((b) => quaHaiNgay(b.gui ?? b.ngay, homNay)).length;
  if (cho) ds.push({ ma: 'bao_gia', cau: `${cho} báo giá chờ khách trên 2 ngày`, nut: 'Xem báo giá', duong: '/bao-gia?loc=cho-duyet' });

  for (const v of all<{ id: number; khachId: number; ten: string; noiDung: string }>(db, 'SELECT v.id, v.khach_id khachId, k.ten, v.noi_dung noiDung FROM viec_nho v JOIN khach k ON k.id = v.khach_id WHERE v.xong_luc IS NULL AND v.ngay <= ? ORDER BY v.ngay LIMIT 5', homNay)) ds.push({ ma: `nho_${v.id}`, cau: `${v.ten}: ${v.noiDung}`, nut: 'Mở công nợ', duong: `/cong-no/khach/${v.khachId}` });
  return ds;
}
xem({ duong: '/nhac-viec', quyen: 'ca_hai', hoi: KHONG_CO_DL, lam: ({ ht, db, homNay, luc }) => {
  const saoLuu = nhacSaoLuu(ht);
  return [...(saoLuu ? [{ ma: 'sao_luu', cau: `Sao lưu tự động bị lỗi. ${saoLuu}`, nut: 'Chọn nơi lưu khác', duong: '/cai-dat/sao-luu' }] : []), ...nhacViec(db, homNay, gioCua(luc))];
} });
