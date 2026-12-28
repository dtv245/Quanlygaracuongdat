import { QtId, QtNhap } from '@garapro/core';
import { desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { banNhap } from '../db/bang.ts';
import { khongCo } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec, xem } from '../khung/viec.ts';

/** Lưu xong phiếu chính thức thì bỏ bản nháp của nó. */
export const xoaNhap = (nc: NguCanh, id: number): void => void nc.db.delete(banNhap).where(eq(banNhap.id, id)).run();

viec({
  duong: '/nhap/luu',
  ten: 'Lưu nháp',
  quyen: 'ca_hai',
  schema: QtNhap,
  lam: (nc, { id, ...dl }) => {
    const cot = { ...dl, ngay: nc.homNay, nguoiId: nc.nguoi.id, nguoi: nc.nguoi.ten, luc: nc.luc };
    const co = id ? nc.db.update(banNhap).set(cot).where(eq(banNhap.id, id)).returning().get() : undefined;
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
    const d = nc.db.select().from(banNhap).where(eq(banNhap.id, id)).get();
    if (!d) throw khongCo('bản nháp này');
    xoaNhap(nc, id);
    nc.ghi('Bỏ nháp', { loai: 'ban_nhap', id, truocSau: d.ten });
  },
});

xem({
  duong: '/nhap',
  quyen: 'ca_hai',
  hoi: z.object({ loai: z.string().optional() }),
  lam: ({ db }, { loai }) => db.select().from(banNhap).where(loai ? eq(banNhap.loai, loai) : undefined).orderBy(desc(banNhap.luc)).all(),
});
