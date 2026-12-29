import { congNgay, dinhDangSoLuong, duBaoHang, NGAY_DU_BAO, thanhTien, thuongDau } from '@garapro/core';
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { baoGia, donViQuyDoi, giuHang, matHang, phieuMua, theKho } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { KHONG_CO_DL, xem } from '../khung/viec.ts';
import { moiTon } from './danhMuc.ts';
import { dongCuaPhieu } from './muaHang.ts';
import { nccGanNhat } from './muaHangXem.ts';

/** Số đã bán và xuất cho xưởng trong 30 ngày qua của từng món, đã trừ phần trả lại. */
export const daDung = (db: Db, homNay: string): Map<number, number> =>
  new Map(db.select({ id: theKho.matHangId, s: sql<number>`-sum(${theKho.soLuong})` }).from(theKho).where(and(inArray(theKho.loai, ['ban', 'khach_tra', 'xuat_xuong', 'tra_xuong', 'bao_hanh']), sql`${theKho.ngay} > ${congNgay(homNay, -NGAY_DU_BAO)}`)).groupBy(theKho.matHangId).all().map((x) => [x.id, Math.max(0, x.s)]));
const dangVe = (db: Db): Map<number, number> => {
  const kq = new Map<number, number>();
  for (const p of db.select().from(phieuMua).where(inArray(phieuMua.trangThai, ['cho_giao', 'nhan_mot_phan'])).all()) for (const d of dongCuaPhieu(db, p.id)) kq.set(d.matHangId, (kq.get(d.matHangId) ?? 0) + thanhTien(d.choGiao, d.heSo));
  return kq;
};

/** Hàng sắp hết và số nên nhập. Tính bằng phép chia từ thẻ kho, chạy được khi không có mạng. */
xem({
  duong: '/kho/du-bao',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db, homNay }) => {
    const [ton, dung, ve, ncc] = [moiTon(db), daDung(db, homNay), dangVe(db), nccGanNhat(db)];
    const cho = new Map(db.select({ id: giuHang.matHangId, s: sql<number>`sum(${giuHang.soLuong})`, n: sql<number>`count(*)` }).from(giuHang).groupBy(giuHang.matHangId).all().map((x) => [x.id, x]));
    const doi = db.select().from(donViQuyDoi).all();
    return db.select().from(matHang).where(eq(matHang.hoatDong, true)).orderBy(asc(matHang.ma)).all().flatMap((m) => {
      const h = { con: ton.get(m.id)?.tong ?? 0, dung: dung.get(m.id) ?? 0, toiThieu: m.tonToiThieu ?? 0, cho: cho.get(m.id)?.s ?? 0, dangVe: ve.get(m.id) ?? 0 };
      const d = duBaoHang(h);
      const q = doi.find((x) => x.matHangId === m.id);
      return d.sapHet ? [{ matHangId: m.id, ma: m.ma, ten: m.ten, dvt: m.dvt, ...h, ...d, soBaoGiaCho: cho.get(m.id)?.n ?? 0, nccId: ncc.get(m.id)?.nccId ?? null, dvtMua: q?.dvtMua ?? m.dvt, soLuongMua: q ? Math.ceil(d.nenNhap / q.heSo) * 1000 : d.nenNhap }] : [];
    }).toSorted((a, b) => (a.ngayCon ?? 999) - (b.ngayCon ?? 999));
  },
});

/** Phiếu có thể đã quên ghi, để giải thích vì sao đếm được khác trên sổ. */
export function timQuenGhi(db: Db, lech: readonly { matHangId: number; ten: string; dvt: string; lech: number }[]): string[] {
  const sl = dinhDangSoLuong;
  return lech.flatMap((x) => {
    const ten = `${sl(Math.abs(x.lech))} ${x.dvt.toLowerCase()} ${thuongDau(x.ten)}`;
    if (x.lech < 0) {
      return db.select({ so: baoGia.so, soLuong: giuHang.soLuong }).from(giuHang).innerJoin(baoGia, eq(baoGia.id, giuHang.baoGiaId)).where(eq(giuHang.matHangId, x.matHangId)).orderBy(asc(baoGia.id)).all().slice(0, 2)
        .map((b) => `${b.so} đang giữ ${sl(b.soLuong)} ${x.dvt.toLowerCase()} ${thuongDau(x.ten)} nhưng chưa có đơn bán. Có thể thợ đã lắp mà chưa ghi. Kiểm tra trước khi trừ ${ten}.`);
    }
    return db.select().from(phieuMua).where(inArray(phieuMua.trangThai, ['cho_giao', 'nhan_mot_phan'])).orderBy(asc(phieuMua.id)).all()
      .flatMap((p) => dongCuaPhieu(db, p.id).filter((d) => d.matHangId === x.matHangId && d.choGiao > 0).map((d) => `${p.so} còn chờ giao ${sl(d.choGiao)} ${d.dvt.toLowerCase()} ${thuongDau(x.ten)}. Có thể hàng đã về mà chưa bấm Nhận hàng. Kiểm tra trước khi cộng ${ten}.`)).slice(0, 2);
  });
}
