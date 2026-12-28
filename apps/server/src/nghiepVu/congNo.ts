import { asc, eq, sql } from 'drizzle-orm';
import { congNo, khach, khoanNo, nhaCungCap, xe } from '../db/bang.ts';
import { KHONG_CO_DL, xem } from '../khung/viec.ts';

/** Mọi khoản còn nợ, cả khách nợ gara và gara nợ nhà cung cấp. Khoản cũ nhất đứng trước. */
xem({
  duong: '/cong-no',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db }) =>
    db
      .select({
        id: khoanNo.id, so: khoanNo.so, khachId: khoanNo.khachId, nccId: khoanNo.nccId, ten: sql<string>`coalesce(${khach.ten}, ${nhaCungCap.ten}, '')`, loaiKhach: khach.loai, bienSo: xe.bienSo,
        gocLoai: khoanNo.gocLoai, gocId: khoanNo.gocId, gocSo: khoanNo.gocSo, ngay: khoanNo.ngay, hanTra: khoanNo.hanTra, dienGiai: khoanNo.dienGiai, con: sql<number>`coalesce(sum(${congNo.soTien}), 0)`,
      })
      .from(khoanNo)
      .innerJoin(congNo, eq(congNo.khoanId, khoanNo.id))
      .leftJoin(khach, eq(khach.id, khoanNo.khachId))
      .leftJoin(nhaCungCap, eq(nhaCungCap.id, khoanNo.nccId))
      .leftJoin(xe, eq(xe.id, khoanNo.xeId))
      .where(sql`${khoanNo.so} IN ('phai_thu', 'phai_tra')`)
      .groupBy(khoanNo.id)
      .having(sql`coalesce(sum(${congNo.soTien}), 0) > 0`)
      .orderBy(asc(khoanNo.ngay), asc(khoanNo.id))
      .all(),
});
