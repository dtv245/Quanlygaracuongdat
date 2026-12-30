import { QtId, QtNhap } from '@garapro/core';
import { and, desc, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { banNhap } from '../db/bang.ts';
import { khongCo } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec, xem } from '../khung/viec.ts';

/** Cuộc trò chuyện với trợ lý cũng nằm ở bảng nháp, nhưng của riêng từng người, nên các đường nháp chung không đụng tới. Xem cuocTroLy.ts. */
export const LOAI_CUOC = 'tro_ly';
const laNhap = ne(banNhap.loai, LOAI_CUOC);

/** Lưu xong phiếu chính thức thì bỏ bản nháp của nó. */
export const xoaNhap = (nc: NguCanh, id: number): void => void nc.db.delete(banNhap).where(and(eq(banNhap.id, id), laNhap)).run();

viec({
  duong: '/nhap/luu',
  ten: 'Lưu nháp',
  quyen: 'ca_hai',
  schema: QtNhap,
  lam: (nc, { id, ...dl }) => {
    if (dl.loai === LOAI_CUOC) throw khongCo('loại nháp này');
    const cot = { ...dl, ngay: nc.homNay, nguoiId: nc.nguoi.id, nguoi: nc.nguoi.ten, luc: nc.luc };
    const co = id ? nc.db.update(banNhap).set(cot).where(and(eq(banNhap.id, id), laNhap)).returning().get() : undefined;
    const d = co ?? nc.db.insert(banNhap).values(cot).returning().get();
    // Màn nhập nhanh tự lưu mỗi 10 giây, nên chỉ ghi nhật ký lần đầu.
    if (co) nc.daGhi++;
    else nc.ghi('Lưu nháp', { loai: 'ban_nhap', id: d.id, truocSau: dl.ten });
    return { id: d.id };
  },
});

viec({
  duong: '/nhap/xoa',
  ten: 'Bỏ nháp',
  quyen: 'ca_hai',
  schema: QtId,
  lam: (nc, { id }) => {
    const d = nc.db.select().from(banNhap).where(and(eq(banNhap.id, id), laNhap)).get();
    if (!d) throw khongCo('bản nháp này');
    xoaNhap(nc, id);
    nc.ghi('Bỏ nháp', { loai: 'ban_nhap', id, truocSau: d.ten });
  },
});

xem({
  duong: '/nhap',
  quyen: 'ca_hai',
  hoi: z.object({ loai: z.string().optional() }),
  lam: ({ db }, { loai }) => db.select().from(banNhap).where(and(laNhap, loai ? eq(banNhap.loai, loai) : undefined)).orderBy(desc(banNhap.luc)).all(),
});
