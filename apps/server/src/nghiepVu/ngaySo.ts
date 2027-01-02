import { CAU, dinhDangNgayNgan, dinhDangTien, lucCua } from '@garapro/core';
import { eq } from 'drizzle-orm';
import { soNgay } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import type { NguCanh } from '../khung/nguCanh.ts';

const trangThaiNgay = (db: Db, ngay: string) => db.select({ t: soNgay.trangThai }).from(soNgay).where(eq(soNgay.ngay, ngay)).get()?.t;
export const daChot = (db: Db, ngay: string) => trangThaiNgay(db, ngay) === 'da_chot';

/** Ngày nghiệp vụ không được sau hôm nay và không thuộc ngày đã chốt. Báo lỗi ở ô ngày. */
export function kiemNgay(nc: NguCanh, ngay: string, o = 'ngay'): void {
  if (ngay > nc.homNay) nc.loi(o, CAU.chuaToi);
  else if (daChot(nc.db, ngay)) nc.loi(o, `Ngày ${dinhDangNgayNgan(ngay)} đã chốt sổ`);
}

/** Giờ thu của đơn. Ghi lùi ngày thì không biết giờ nào, lấy đầu ngày đó để ghi giao xe trong cùng ngày được. */
export const lucThu = (nc: NguCanh, ngay: string): number => (ngay === nc.homNay ? nc.luc : lucCua(ngay));

/** Số ngày trong nhật ký: 30/12/2026 là 20261230. */
export const maNgay = (ngay: string) => Number(ngay.replaceAll('-', ''));

const soNhanh = (db: Db, ngay: string) =>
  db.$client.prepare(`SELECT
    coalesce((SELECT sum(so_tien) FROM phieu_thu_chi WHERE trang_thai = 'da_ghi' AND chieu = 'thu' AND ngay = @n), 0) thu,
    coalesce((SELECT sum(so_tien) FROM phieu_thu_chi WHERE trang_thai = 'da_ghi' AND chieu = 'chi' AND ngay = @n), 0) chi,
    coalesce((SELECT sum(so_tien) FROM cong_no WHERE loai IN ('ban', 'khach_tra_hang') AND ngay = @n), 0) ban`).get({ n: ngay }) as { thu: number; chi: number; ban: number };

/**
 * Sổ của một ngày đang mở để sửa thì mỗi thay đổi được ghi vào lịch sử của ngày đó, kèm số trước và sau.
 * Gọi trước khi ghi, rồi gọi hàm trả về sau khi ghi xong.
 */
export function theoDoiSua(nc: NguCanh, cacNgay: Iterable<string>): (viec: string) => void {
  const { db } = nc;
  const mo = [...new Set(cacNgay)].filter((n) => trangThaiNgay(db, n) === 'dang_sua').map((ngay) => ({ ngay, cu: soNhanh(db, ngay) }));
  return (viec) => {
    for (const { ngay, cu } of mo) {
      const moi = soNhanh(db, ngay);
      const doi = ([['Tiền thu', cu.thu, moi.thu], ['Tiền chi', cu.chi, moi.chi], ['Doanh thu', cu.ban, moi.ban]] as const).filter(([, a, b]) => a !== b).map(([ten, a, b]) => `${ten} ${dinhDangTien(a).replace(/ đ$/, '')} thành ${dinhDangTien(b)}`);
      nc.ghi(viec, { loai: 'so_ngay', id: maNgay(ngay), truocSau: doi.join(', ') || 'Kho, công nợ của ngày này thay đổi' });
    }
  };
}
