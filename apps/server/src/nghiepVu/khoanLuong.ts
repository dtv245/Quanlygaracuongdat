import { boDau, CAU, CAU_LUONG, congThang, dinhDangTien, type QtPhuCap, QtKhoanLuong, QtSuaOLuong, QtXoaKhoanLuong, dinhDangSoLuong, thangCua, THEO_KHOAN, vietThang } from '@garapro/core';
import { and, desc, eq, gte, inArray, isNull, or } from 'drizzle-orm';
import type { z } from 'zod';
import { khoanLuong, khoanLuongNguoi, luongSuaTay, nhanVien } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec } from '../khung/viec.ts';
import { bangLuong, lanTra, luongMotNguoi, thangChuaTra } from './luongTinh.ts';
import { datLuongMotThang, datLuongTu } from './mucLuong.ts';

type Muc = { theo: 'thang' | 'ngay'; soTien: number };

/** Bỏ mức của một người trong một khoản từ tháng này trở đi. Các tháng trước vẫn giữ. */
function catTu(db: Db, khoanId: number, nhanVienId: number, tuThang: string): void {
  const cua = and(eq(khoanLuongNguoi.khoanId, khoanId), eq(khoanLuongNguoi.nhanVienId, nhanVienId), or(isNull(khoanLuongNguoi.denThang), gte(khoanLuongNguoi.denThang, tuThang)));
  for (const d of db.select().from(khoanLuongNguoi).where(cua).all()) {
    if (d.tuThang >= tuThang) db.delete(khoanLuongNguoi).where(eq(khoanLuongNguoi.id, d.id)).run();
    else db.update(khoanLuongNguoi).set({ denThang: congThang(tuThang, -1) }).where(eq(khoanLuongNguoi.id, d.id)).run();
  }
}
const dat = (db: Db, khoanId: number, nhanVienId: number, m: Muc, tuThang: string, denThang: string | null) =>
  db.insert(khoanLuongNguoi).values({ khoanId, nhanVienId, theo: m.theo, soTien: m.soTien, tuThang, denThang }).run();
const boTay = (db: Db, khoanId: number, nhanVienId: number, thang: string) =>
  db.delete(luongSuaTay).where(and(eq(luongSuaTay.nhanVienId, nhanVienId), eq(luongSuaTay.thang, thang), eq(luongSuaTay.khoanId, khoanId))).run();

/** Khoản đang dùng từ một tháng trở đi, có tên trùng không kể dấu và chữ hoa. */
const khoanCung = (db: Db, ten: string, tuThang: string) =>
  db.selectDistinct({ id: khoanLuong.id, ten: khoanLuong.ten, dau: khoanLuong.dau }).from(khoanLuong).innerJoin(khoanLuongNguoi, eq(khoanLuongNguoi.khoanId, khoanLuong.id)).where(or(isNull(khoanLuongNguoi.denThang), gte(khoanLuongNguoi.denThang, tuThang))).all().find((k) => boDau(k.ten) === boDau(ten));

const taoKhoan = (nc: NguCanh, ten: string, dau: 'cong' | 'tru') => nc.db.insert(khoanLuong).values({ ten, dau, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();

function chanSauNay(nc: NguCanh, thang: string): void {
  if (thang > thangCua(nc.homNay)) {
    nc.loi('thang', CAU.chuaToi);
    nc.dungNeuLoi();
  }
}

/** Tháng đã trả lương thì khóa ngày công và phụ cấp của người ấy. */
function chanDaTra(nc: NguCanh, n: { id: number; ten: string }, thang: string): void {
  if (lanTra(nc.db, n.id, thang)) throw new LoiNghiepVu('DA_TRA_LUONG', CAU_LUONG.khoaThang(n.ten, thang, thangChuaTra(nc.db, n.id, thangCua(nc.homNay))), { tieuDe: CAU_LUONG.daNhan(n.ten, thang) });
}

viec({
  duong: '/bang-luong/khoan',
  ten: 'Lưu khoản lương',
  quyen: 'ca_hai',
  schema: QtKhoanLuong,
  lam: (nc, dl) => {
    const { db } = nc;
    chanSauNay(nc, dl.thang);
    const cu = dl.id ? db.select().from(khoanLuong).where(eq(khoanLuong.id, dl.id)).get() : undefined;
    if (dl.id && !cu) throw khongCo('khoản này');
    const trung = khoanCung(db, dl.ten, dl.thang);
    if (trung && trung.id !== cu?.id) nc.loi('ten', CAU_LUONG.trungKhoan(trung.ten));
    const truoc = bangLuong(db, dl.thang);
    const ten = new Map(db.select({ id: nhanVien.id, ten: nhanVien.ten }).from(nhanVien).where(inArray(nhanVien.id, dl.nhanVienIds)).all().map((n) => [n.id, n.ten]));
    const dangCo = new Set(cu ? truoc.dong.filter((d) => d.khoan.some((k) => k.khoanId === cu.id)).map((d) => d.id) : []);
    const chi = dl.dungCho === 'thang_nay';
    for (const id of dl.nhanVienIds) {
      const t = ten.get(id);
      if (!t) throw khongCo('nhân viên này');
      // Khoản chỉ dùng tháng này mà người đó đã nhận lương tháng này thì không còn chỗ để tính.
      if (chi && !dangCo.has(id) && lanTra(db, id, dl.thang)) nc.loi('nhanVienIds', CAU_LUONG.daNhan(t, dl.thang));
    }
    nc.dungNeuLoi();

    // Đổi cộng thành trừ thì mở khoản mới, để các tháng trước không bị đổi dấu theo.
    const doiDau = cu && cu.dau !== dl.dau;
    if (cu) for (const n of db.select({ id: nhanVien.id }).from(nhanVien).all()) {
      const tu = thangChuaTra(db, n.id, dl.thang);
      catTu(db, cu.id, n.id, tu);
      if (tu === dl.thang) boTay(db, cu.id, n.id, dl.thang);
    }
    const k = cu && !doiDau ? cu : taoKhoan(nc, dl.ten, dl.dau);
    if (cu && !doiDau && cu.ten !== dl.ten) db.update(khoanLuong).set({ ten: dl.ten }).where(eq(khoanLuong.id, cu.id)).run();
    for (const id of new Set(dl.nhanVienIds)) {
      const tu = chi ? dl.thang : thangChuaTra(db, id, dl.thang);
      if (chi && lanTra(db, id, dl.thang)) continue;
      dat(db, k.id, id, dl, tu, chi ? dl.thang : null);
    }
    const sau = bangLuong(db, dl.thang);
    nc.ghi(cu ? 'Sửa khoản lương' : 'Thêm khoản lương', { loai: 'khoan_luong', id: k.id, truocSau: `${cu && cu.ten !== dl.ten ? `${cu.ten} thành ` : ''}${dl.ten}, ${dl.dau === 'cong' ? 'cộng' : 'trừ'} ${dinhDangTien(dl.soTien)}, ${THEO_KHOAN[dl.theo].toLowerCase()}, ${dl.nhanVienIds.length} người, ${chi ? `chỉ ${vietThang(dl.thang)}` : `từ ${vietThang(dl.thang)}`}` });
    return { id: k.id, tang: sau.tong.chiPhi - truoc.tong.chiPhi };
  },
});

viec({
  duong: '/bang-luong/xoa-khoan',
  ten: 'Xóa khoản lương',
  quyen: 'ca_hai',
  schema: QtXoaKhoanLuong,
  lam: (nc, { id, thang }) => {
    const { db } = nc;
    const k = db.select().from(khoanLuong).where(eq(khoanLuong.id, id)).get();
    if (!k) throw khongCo('khoản này');
    const truoc = bangLuong(db, thang).tong.chiPhi;
    for (const n of db.select({ id: nhanVien.id }).from(nhanVien).all()) {
      const tu = thangChuaTra(db, n.id, thang);
      catTu(db, id, n.id, tu);
      if (tu === thang) boTay(db, id, n.id, thang);
    }
    nc.ghi('Xóa khoản lương', { loai: 'khoan_luong', id, truocSau: `${k.ten}, từ ${vietThang(thang)}` });
    return { ten: k.ten, tang: bangLuong(db, thang).tong.chiPhi - truoc };
  },
});

/** Phụ cấp mỗi tháng trong hồ sơ của một người. Trả câu ghi nhật ký, chuỗi trống là không đổi gì. */
export function luuPhuCap(nc: NguCanh, nhanVienId: number, ds: z.output<typeof QtPhuCap>[], tuThang: string): string {
  const { db } = nc;
  const cu = phuCapCua(db, nhanVienId);
  const doi: string[] = [];
  for (const c of cu.filter((x) => !ds.some((m) => boDau(m.ten) === boDau(x.ten)))) {
    catTu(db, c.khoanId, nhanVienId, tuThang);
    doi.push(`bỏ ${c.ten}`);
  }
  ds.forEach((m, i) => {
    const c = cu.find((x) => boDau(x.ten) === boDau(m.ten));
    if (c && c.theo === m.theo && c.soTien === m.soTien) return;
    const co = khoanCung(db, m.ten, tuThang);
    if (co?.dau === 'tru') return nc.loi(`phuCap.${i}.ten`, CAU_LUONG.trungKhoan(co.ten));
    const khoanId = c?.khoanId ?? co?.id ?? taoKhoan(nc, m.ten, 'cong').id;
    if (c) catTu(db, khoanId, nhanVienId, tuThang);
    dat(db, khoanId, nhanVienId, m, tuThang, null);
    doi.push(`${m.ten} ${c ? `${dinhDangTien(c.soTien)} thành ` : ''}${dinhDangTien(m.soTien)} ${THEO_KHOAN[m.theo].toLowerCase()}`);
  });
  return doi.join(', ');
}
export const phuCapCua = (db: Db, nhanVienId: number) =>
  db.select({ khoanId: khoanLuong.id, ten: khoanLuong.ten, theo: khoanLuongNguoi.theo, soTien: khoanLuongNguoi.soTien }).from(khoanLuongNguoi).innerJoin(khoanLuong, eq(khoanLuong.id, khoanLuongNguoi.khoanId))
    .where(and(eq(khoanLuongNguoi.nhanVienId, nhanVienId), isNull(khoanLuongNguoi.denThang), eq(khoanLuong.dau, 'cong'))).orderBy(khoanLuong.id, desc(khoanLuongNguoi.tuThang)).all();

/** Sửa thẳng một ô trên bảng lương. */
viec({
  duong: '/bang-luong/sua-o',
  ten: 'Sửa bảng lương',
  quyen: 'ca_hai',
  schema: QtSuaOLuong,
  lam: (nc, dl) => {
    const { db } = nc;
    const n = db.select().from(nhanVien).where(eq(nhanVien.id, dl.nhanVienId)).get();
    if (!n) throw khongCo('nhân viên này');
    chanSauNay(nc, dl.thang);
    chanDaTra(nc, n, dl.thang);
    const truoc = luongMotNguoi(db, n.id, dl.thang);
    let cau = '';
    if (dl.o === 'luong') {
      const moi = dl.giaTri as number;
      if (dl.thang === thangCua(nc.homNay)) datLuongTu(db, n.id, dl.thang, moi);
      else datLuongMotThang(db, n.id, dl.thang, moi);
      cau = `lương tháng ${dinhDangTien(truoc.luongThang)} thành ${dinhDangTien(moi)}`;
    } else {
      const khoanId = dl.o === 'khoan' ? (dl.khoanId as number) : 0;
      const k = khoanId ? db.select().from(khoanLuong).where(eq(khoanLuong.id, khoanId)).get() : undefined;
      if (khoanId && !k) throw khongCo('khoản này');
      boTay(db, khoanId, n.id, dl.thang);
      const tuTinh = luongMotNguoi(db, n.id, dl.thang);
      const goc = khoanId ? (tuTinh.khoan.find((x) => x.khoanId === khoanId)?.soTien ?? 0) : tuTinh.congCham;
      if (dl.giaTri !== null && dl.giaTri !== goc) db.insert(luongSuaTay).values({ nhanVienId: n.id, thang: dl.thang, khoanId, giaTri: dl.giaTri, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
      const cu = khoanId ? (truoc.khoan.find((x) => x.khoanId === khoanId)?.soTien ?? 0) : truoc.soCong;
      const moi = dl.giaTri ?? goc;
      cau = khoanId ? `${k?.ten} ${dinhDangTien(cu)} thành ${dinhDangTien(moi)}` : `ngày công ${dinhDangSoLuong(cu)} thành ${dinhDangSoLuong(moi)}`;
    }
    const sau = luongMotNguoi(db, n.id, dl.thang);
    nc.ghi('Sửa bảng lương', { loai: 'bang_luong', id: n.id, truocSau: `${n.ten}, ${vietThang(dl.thang)}: ${cau}` });
    return { conNhan: sau.conNhan };
  },
});
