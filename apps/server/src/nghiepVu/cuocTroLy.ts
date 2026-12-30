import { boDau, type CheDoTroLy, CUOC_TOI_DA, QtId, QtIdHoi, QtLuuCuoc, QtTenCuoc, QtTimCuoc } from '@garapro/core';
import { and, desc, eq, notInArray } from 'drizzle-orm';
import type { z } from 'zod';
import { banNhap } from '../db/bang.ts';
import { khongCo } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec, xem } from '../khung/viec.ts';
import { LOAI_CUOC } from './nhap.ts';

/**
 * Lịch sử trò chuyện với trợ lý. Dùng lại bảng nháp có sẵn, vì cũng là một khối JSON chưa đụng tới sổ nào:
 * nằm trong cơ sở dữ liệu đã mã hóa, đi cùng bản sao lưu, và không phải đổi cấu trúc dữ liệu.
 * Cuộc của ai thì chỉ người đó xem, sửa, xóa được, kể cả chủ gara cũng không xem của kế toán.
 */
type DuLieu = Pick<z.output<typeof QtLuuCuoc>, 'cheDo' | 'nguCanh' | 'tin'>;
const cuaToi = (nc: NguCanh) => and(eq(banNhap.loai, LOAI_CUOC), eq(banNhap.nguoiId, nc.nguoi.id));
const motCuoc = (nc: NguCanh, id: number) => and(eq(banNhap.id, id), cuaToi(nc));

viec({
  duong: '/tro-ly/cuoc/luu',
  ten: 'Lưu cuộc trò chuyện',
  quyen: 'ca_hai',
  schema: QtLuuCuoc,
  lam: (nc, { id, ten, ...duLieu }) => {
    // Không ghi nhật ký, vì mỗi câu hỏi lưu hai lần và không đụng tới sổ.
    nc.daGhi++;
    if (id) {
      // Tên có thể vừa được đổi ở danh sách bên trái, nên chỉ đặt tên lúc tạo.
      if (!nc.db.update(banNhap).set({ duLieu, luc: nc.luc, ngay: nc.homNay }).where(motCuoc(nc, id)).run().changes) throw khongCo('cuộc trò chuyện này');
      return { id };
    }
    const moi = nc.db.insert(banNhap).values({ loai: LOAI_CUOC, ten, ngay: nc.homNay, duLieu, nguoiId: nc.nguoi.id, nguoi: nc.nguoi.ten, luc: nc.luc }).returning().get();
    const giu = nc.db.select({ id: banNhap.id }).from(banNhap).where(cuaToi(nc)).orderBy(desc(banNhap.luc), desc(banNhap.id)).limit(CUOC_TOI_DA).all().map((x) => x.id);
    nc.db.delete(banNhap).where(and(cuaToi(nc), notInArray(banNhap.id, giu))).run();
    return { id: moi.id };
  },
});
viec({
  duong: '/tro-ly/cuoc/doi-ten',
  ten: 'Đổi tên cuộc trò chuyện',
  quyen: 'ca_hai',
  schema: QtTenCuoc,
  lam: (nc, { id, ten }) => {
    nc.daGhi++;
    if (!nc.db.update(banNhap).set({ ten }).where(motCuoc(nc, id)).run().changes) throw khongCo('cuộc trò chuyện này');
    return { id };
  },
});
viec({
  duong: '/tro-ly/cuoc/xoa',
  ten: 'Xóa cuộc trò chuyện',
  quyen: 'ca_hai',
  schema: QtId,
  lam: (nc, { id }) => {
    if (!nc.db.delete(banNhap).where(motCuoc(nc, id)).run().changes) throw khongCo('cuộc trò chuyện này');
    // Chỉ ghi là có xóa, không ghi tên cuộc vì tên lấy từ câu hỏi.
    nc.ghi('Xóa cuộc trò chuyện', { loai: 'ban_nhap', id });
    return { id };
  },
});

const gon = (s: string) => boDau(s).replace(/\s+/g, ' ').trim();
export type CuocTom = { id: number; ten: string; luc: number; ngay: string; cheDo: CheDoTroLy; soTin: number };
xem({
  duong: '/tro-ly/cuoc',
  quyen: 'ca_hai',
  hoi: QtTimCuoc,
  lam: (nc, { tim }): CuocTom[] => {
    const t = gon(tim ?? '');
    return nc.db.select().from(banNhap).where(cuaToi(nc)).orderBy(desc(banNhap.luc), desc(banNhap.id)).all()
      .map((c) => ({ c, d: c.duLieu as DuLieu }))
      .filter(({ c, d }) => !t || gon(c.ten).includes(t) || d.tin.some((x) => gon(x.chu).includes(t)))
      .map(({ c, d }) => ({ id: c.id, ten: c.ten, luc: c.luc, ngay: c.ngay, cheDo: d.cheDo, soTin: d.tin.length }));
  },
});
xem({
  duong: '/tro-ly/cuoc/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: (nc, { id }) => {
    const c = nc.db.select().from(banNhap).where(motCuoc(nc, id)).get();
    if (!c) throw khongCo('cuộc trò chuyện này');
    return { id: c.id, ten: c.ten, ...(c.duLieu as DuLieu) };
  },
});
