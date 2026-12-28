import { dinhDangTien, NHAN_LUONG_QUA, QtNhanVien, thangCua } from '@garapro/core';
import { and, asc, desc, eq, lte } from 'drizzle-orm';
import { mucLuong, nhanVien } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo } from '../khung/loi.ts';
import { KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { doiThanh } from './chung.ts';

/** Lương tháng đang áp dụng trong một tháng. Đổi lương tháng này không làm đổi bảng lương các tháng trước. */
export const luongThang = (db: Db, nhanVienId: number, thang: string): number => {
  const cua = eq(mucLuong.nhanVienId, nhanVienId);
  const d = db.select().from(mucLuong).where(and(cua, lte(mucLuong.tuThang, thang))).orderBy(desc(mucLuong.tuThang)).limit(1).get() ?? db.select().from(mucLuong).where(cua).orderBy(asc(mucLuong.tuThang)).limit(1).get();
  return d?.soTien ?? 0;
};

viec({
  duong: '/nhan-vien/luu',
  ten: 'Lưu nhân viên',
  quyen: 'ca_hai',
  schema: QtNhanVien,
  lam: (nc, { id, luongThang: luong, ...dl }) => {
    const { db } = nc;
    const cu = id ? db.select().from(nhanVien).where(eq(nhanVien.id, id)).get() : undefined;
    if (id && !cu) throw khongCo('nhân viên này');
    const thang = thangCua(nc.homNay);
    const luongCu = cu ? luongThang(db, cu.id, thang) : null;
    if (luong > 0 && luong < 100_000) nc.canhBao({ ma: 'LUONG_THAP', o: 'luongThang', tieuDe: 'Lương tháng thấp bất thường', ngan: `Có phải ${dinhDangTien(luong * 1000)}?`, noiDung: `Lương tháng của ${dl.ten} là ${dinhDangTien(luong)}. Có phải ${dinhDangTien(luong * 1000)}?`, nutTiep: 'Đúng, lưu tiếp', nutLui: 'Sửa lại' });
    const nv = cu ? db.update(nhanVien).set(dl).where(eq(nhanVien.id, cu.id)).returning().get() : db.insert(nhanVien).values({ ...dl, taoLuc: nc.luc }).returning().get();
    if (luong !== luongCu) {
      // Người mới thì mức lương tính từ tháng vào làm, để tháng cũ nhập sau vẫn có lương.
      const tuThang = cu ? thang : dl.ngayVao && thangCua(dl.ngayVao) < thang ? thangCua(dl.ngayVao) : thang;
      db.insert(mucLuong).values({ nhanVienId: nv.id, tuThang, soTien: luong }).onConflictDoUpdate({ target: [mucLuong.nhanVienId, mucLuong.tuThang], set: { soTien: luong } }).run();
    }
    const doi = cu
      ? [doiThanh(cu, dl, { ten: 'tên', dienThoai: 'điện thoại', viTri: 'vị trí', ngayVao: 'ngày vào làm', nhanQua: ['nhận lương qua', (v: keyof typeof NHAN_LUONG_QUA) => NHAN_LUONG_QUA[v]] }), luong !== luongCu ? `lương tháng ${dinhDangTien(luongCu ?? 0)} thành ${dinhDangTien(luong)}` : ''].filter(Boolean).join(', ') || 'không đổi gì'
      : `lương tháng ${dinhDangTien(luong)}`;
    nc.ghi(cu ? 'Sửa nhân viên' : 'Thêm nhân viên', { loai: 'nhan_vien', id: nv.id, truocSau: `${cu?.ten ?? nv.ten}: ${doi}` });
    return { id: nv.id };
  },
});

xem({
  duong: '/nhan-vien',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db, homNay }) => db.select().from(nhanVien).orderBy(asc(nhanVien.id)).all().map((n) => ({ ...n, luongThang: luongThang(db, n.id, thangCua(homNay)) })),
});
