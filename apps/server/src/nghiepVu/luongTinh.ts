import { chiaLuongTheoNgay, congThang, cong, cuoiThang, dauThang, type LuongMotNguoi, ngayTrongThang, thangCua, tienKhoan, tinhLuong, ungCuaThang } from '@garapro/core';
import { and, asc, between, eq, gte, isNull, lte, or, sql } from 'drizzle-orm';
import { chamCong, congNo, khoanLuong, khoanLuongNguoi, luongSuaTay, mucLuong, nhanVien, phieuThuChi, quy, traLuong, ungLuong } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { quyTac } from './caiDat.ts';
import { luongThang } from './mucLuong.ts';

type NhanVien = typeof nhanVien.$inferSelect;
/** Lương của một người trong một tháng, chưa trừ tiền ứng. */
type ChuaTruUng = Omit<LuongMotNguoi, 'ung' | 'daUng' | 'ungTru' | 'conNhan' | 'ungConLai'>;

export const lanTra = (db: Db, nhanVienId: number, thang: string) =>
  db.select().from(traLuong).where(and(eq(traLuong.nhanVienId, nhanVienId), eq(traLuong.thang, thang), eq(traLuong.trangThai, 'da_tra'))).get();

/** Tháng đầu tiên chưa trả lương cho người này, tính từ một tháng trở đi. */
export function thangChuaTra(db: Db, nhanVienId: number, tuThang: string): string {
  let t = tuThang;
  while (lanTra(db, nhanVienId, t)) t = congThang(t, 1);
  return t;
}

const trongThang = (thang: string) => between(chamCong.ngay, dauThang(thang), cuoiThang(thang));

/** Đọc một lần mọi thứ của một tháng rồi tính cho từng người. */
export function thangLuong(db: Db, thang: string) {
  const congDu = quyTac(db).congDuThang;
  const tongCong = db.select({ id: chamCong.nhanVienId, s: sql<number>`sum(${chamCong.soCong})`, them: sql<number>`sum(${chamCong.congThem})` }).from(chamCong).where(trongThang(thang)).groupBy(chamCong.nhanVienId).all();
  const cham = new Map(tongCong.map((x) => [x.id, x.s]));
  const congThem = new Map(tongCong.map((x) => [x.id, x.them]));
  const muc = db.select({ khoanId: khoanLuong.id, ten: khoanLuong.ten, dau: khoanLuong.dau, nv: khoanLuongNguoi.nhanVienId, theo: khoanLuongNguoi.theo, muc: khoanLuongNguoi.soTien, den: khoanLuongNguoi.denThang })
    .from(khoanLuongNguoi).innerJoin(khoanLuong, eq(khoanLuong.id, khoanLuongNguoi.khoanId)).where(and(lte(khoanLuongNguoi.tuThang, thang), or(isNull(khoanLuongNguoi.denThang), gte(khoanLuongNguoi.denThang, thang)))).orderBy(asc(khoanLuong.id)).all();
  const tay = db.select({ nv: luongSuaTay.nhanVienId, khoanId: luongSuaTay.khoanId, giaTri: luongSuaTay.giaTri, ten: khoanLuong.ten, dau: khoanLuong.dau }).from(luongSuaTay).leftJoin(khoanLuong, eq(khoanLuong.id, luongSuaTay.khoanId)).where(eq(luongSuaTay.thang, thang)).all();
  const tra = new Map(db.select().from(traLuong).where(and(eq(traLuong.thang, thang), eq(traLuong.trangThai, 'da_tra'))).all().map((x) => [x.nhanVienId, x]));

  const tinh = (nv: number): ChuaTruUng => {
    const congCham = cham.get(nv) ?? 0;
    const cuaTay = new Map(tay.filter((x) => x.nv === nv).map((x) => [x.khoanId, x]));
    const soCong = cuaTay.get(0)?.giaTri ?? congCham;
    // Chủ nhật tính 1,5 công nhưng vẫn là một ngày đi làm, nên ăn trưa và khoản theo ngày không nhân 1,5.
    const soNgay = Math.max(soCong - (congThem.get(nv) ?? 0), 0);
    const khoan: LuongMotNguoi['khoan'] = [];
    for (const k of muc.filter((x) => x.nv === nv)) {
      // Phụ cấp cả tháng của mọi tháng chỉ tính khi có đi làm, để người chưa đi làm ngày nào không tự có lương.
      const tien = soCong === 0 && k.theo === 'thang' && k.den === null ? 0 : tienKhoan({ theo: k.theo, soTien: k.muc }, soNgay);
      const cu = khoan.find((x) => x.khoanId === k.khoanId);
      if (cu) cu.soTien += tien;
      else khoan.push({ khoanId: k.khoanId, ten: k.ten, dau: k.dau, theo: k.theo, muc: k.muc, soTien: tien, moiThang: k.den === null, tay: false });
    }
    for (const [khoanId, x] of cuaTay) {
      if (!khoanId || !x.ten || !x.dau) continue;
      const cu = khoan.find((k) => k.khoanId === khoanId);
      if (cu) Object.assign(cu, { soTien: x.giaTri, tay: true });
      else khoan.push({ khoanId, ten: x.ten, dau: x.dau, theo: 'thang', muc: null, soTien: x.giaTri, moiThang: false, tay: true });
    }
    const luong = luongThang(db, nv, thang);
    const { theoCong, tongCong, tongTru, chiPhi } = tinhLuong({ luongThang: luong, soCong, congDuThang: congDu, cong: khoan.filter((k) => k.dau === 'cong').map((k) => k.soTien), tru: khoan.filter((k) => k.dau === 'tru').map((k) => k.soTien) });
    return { soCong, congCham, soNgay, luongThang: luong, congDuThang: congDu, khoan, theoCong, tongCong, tongTru, chiPhi };
  };
  return { cham, muc, tay, tra, tinh };
}
export type ThangLuong = ReturnType<typeof thangLuong>;

/** Các phiếu ứng còn hiệu lực của một người, kèm phần chưa trừ vào lương. */
const phieuUng = (db: Db, nhanVienId: number) =>
  db.select({ khoanId: ungLuong.khoanId, so: ungLuong.so, ngay: ungLuong.ngay, thang: ungLuong.thang, con: sql<number>`coalesce(sum(${congNo.soTien}), 0)` })
    .from(ungLuong).leftJoin(congNo, eq(congNo.khoanId, ungLuong.khoanId)).where(and(eq(ungLuong.nhanVienId, nhanVienId), eq(ungLuong.trangThai, 'da_chi'))).groupBy(ungLuong.id).orderBy(asc(ungLuong.ngay), asc(ungLuong.id)).all().filter((p) => p.con > 0);

/** Đủ một dòng bảng lương. Đã trả rồi thì lấy đúng bản chép lúc trả. */
export function luongMotNguoi(db: Db, nhanVienId: number, thang: string, t: ThangLuong = thangLuong(db, thang)): LuongMotNguoi {
  const da = t.tra.get(nhanVienId);
  if (da) return da.bang;
  const v = t.tinh(nhanVienId);
  const ung = ungCuaThang(phieuUng(db, nhanVienId), thang, (cu) => {
    const c = thangLuong(db, cu);
    return c.tra.has(nhanVienId) ? 0 : c.tinh(nhanVienId).chiPhi;
  }).map((p) => ({ khoanId: p.khoanId, so: p.so, ngay: p.ngay, soTien: p.con }));
  const daUng = cong(ung, (p) => p.soTien);
  return { ...v, ...tinhLuong({ luongThang: v.luongThang, soCong: v.soCong, congDuThang: v.congDuThang, cong: v.khoan.filter((k) => k.dau === 'cong').map((k) => k.soTien), tru: v.khoan.filter((k) => k.dau === 'tru').map((k) => k.soTien), daUng }), ung, daUng };
}

/** Bảng lương một tháng: người đang làm, và người đã nghỉ mà tháng đó còn ngày công hoặc còn tiền. */
export function bangLuong(db: Db, thang: string) {
  const t = thangLuong(db, thang);
  const tuThang = new Map(db.select({ id: mucLuong.nhanVienId, tu: sql<string>`min(${mucLuong.tuThang})` }).from(mucLuong).groupBy(mucLuong.nhanVienId).all().map((x) => [x.id, x.tu]));
  const dangLam = (n: NhanVien) => n.hoatDong && (tuThang.get(n.id) ?? '') <= thang && (!n.ngayVao || thangCua(n.ngayVao) <= thang);
  const phieu = new Map(db.select({ id: phieuThuChi.id, so: phieuThuChi.so, nguonId: phieuThuChi.nguonId }).from(phieuThuChi).where(and(eq(phieuThuChi.nguonLoai, 'tra_luong'), eq(phieuThuChi.trangThai, 'da_ghi'))).all().map((p) => [p.nguonId, { id: p.id, so: p.so }]));
  const tenQuy = new Map(db.select().from(quy).all().map((q) => [q.id, q.ten]));
  const dong = db.select().from(nhanVien).orderBy(asc(nhanVien.id)).all().flatMap((n) => {
    const l = luongMotNguoi(db, n.id, thang, t);
    const da = t.tra.get(n.id);
    if (!dangLam(n) && !da && !t.cham.has(n.id) && !l.daUng && !t.tay.some((x) => x.nv === n.id) && !l.chiPhi) return [];
    return [{ id: n.id, ten: n.ten, viTri: n.viTri, nhanQua: n.nhanQua, hoatDong: n.hoatDong, ...l, tra: da ? { id: da.id, ngay: da.ngay, quy: tenQuy.get(da.quyId ?? 0) ?? null, phieu: phieu.get(da.id) ?? null } : null }];
  });
  const cot = new Map<number, { id: number; ten: string; dau: 'cong' | 'tru'; theo: 'thang' | 'ngay'; muc: number | null; moiThang: boolean; tong: number }>();
  for (const k of dong.flatMap((d) => d.khoan).toSorted((a, b) => a.khoanId - b.khoanId)) {
    const c = cot.get(k.khoanId);
    if (!c) cot.set(k.khoanId, { id: k.khoanId, ten: k.ten, dau: k.dau, theo: k.theo, muc: k.muc, moiThang: k.moiThang, tong: k.soTien });
    else {
      c.tong += k.soTien;
      c.moiThang ||= k.moiThang;
      // Mỗi người một mức thì đầu cột không ghi số tiền.
      if (k.muc !== null && c.muc !== null && k.muc !== c.muc) c.muc = null;
      if (k.muc !== null) c.theo = k.theo;
    }
  }
  const chua = dong.filter((d) => !d.tra && (d.conNhan > 0 || d.ungTru > 0));
  return {
    thang, congDuThang: quyTac(db).congDuThang, khoan: [...cot.values()], dong,
    tong: { soNguoi: dong.length, soCong: cong(dong, (d) => d.soCong), theoCong: cong(dong, (d) => d.theoCong), daUng: cong(dong, (d) => d.daUng), conNhan: cong(dong, (d) => d.conNhan), chiPhi: cong(dong, (d) => d.chiPhi) },
    chuaTra: { soNguoi: chua.length, soTien: cong(chua, (d) => d.conNhan) }, daTra: dong.filter((d) => d.tra).length,
  };
}
export type BangLuong = ReturnType<typeof bangLuong>;

/** Các tháng có thể phát sinh chi phí lương. */
function cacThangCoLuong(db: Db, tu: string, den: string): string[] {
  const ds = [
    ...db.selectDistinct({ t: sql<string>`substr(${chamCong.ngay}, 1, 7)` }).from(chamCong).all(),
    ...db.selectDistinct({ t: luongSuaTay.thang }).from(luongSuaTay).all(),
    ...db.selectDistinct({ t: traLuong.thang }).from(traLuong).where(eq(traLuong.trangThai, 'da_tra')).all(),
    ...db.selectDistinct({ t: khoanLuongNguoi.tuThang }).from(khoanLuongNguoi).where(sql`${khoanLuongNguoi.denThang} IS NOT NULL`).all(),
  ].map((x) => x.t);
  return [...new Set(ds)].filter((t) => t >= tu && t <= den).toSorted();
}

/**
 * Lương và phụ cấp của một khoảng ngày, lấy từ bảng lương nên trả lương, ứng lương không trừ thêm lần nữa.
 * Từng ngày cộng lại luôn đúng bằng cả tháng.
 */
export function chiPhiLuong(db: Db, tu: string, den: string): number {
  return cong(cacThangCoLuong(db, thangCua(tu), thangCua(den)), (thang) => {
    const t = thangLuong(db, thang);
    const [dau, cuoi, soNgay] = [dauThang(thang), cuoiThang(thang), ngayTrongThang(thang)];
    const [a, b] = [tu > dau ? tu : dau, den < cuoi ? den : cuoi];
    const cacNguoi = db.select({ id: nhanVien.id }).from(nhanVien).all().map((n) => ({ id: n.id, l: t.tra.get(n.id)?.bang ?? t.tinh(n.id) })).filter((n) => n.l.chiPhi !== 0);
    if (a === dau && b === cuoi) return cong(cacNguoi, (n) => n.l.chiPhi);
    const congDen = (ngay: string) => new Map(db.select({ id: chamCong.nhanVienId, s: sql<number>`sum(${chamCong.soCong})` }).from(chamCong).where(and(gte(chamCong.ngay, dau), lte(chamCong.ngay, ngay))).groupBy(chamCong.nhanVienId).all().map((x) => [x.id, x.s]));
    const donDen = (thu: number) => {
      if (thu === 0) return 0;
      const c = congDen(`${thang}-${String(thu).padStart(2, '0')}`);
      return cong(cacNguoi, ({ id, l }) => {
        const ngay = l.theoCong + cong(l.khoan.filter((k) => k.theo === 'ngay'), (k) => (k.dau === 'cong' ? k.soTien : -k.soTien));
        return chiaLuongTheoNgay({ theoNgay: ngay, caThang: l.chiPhi - ngay, congCaThang: t.cham.get(id) ?? 0 }, c.get(id) ?? 0, thu, soNgay);
      });
    };
    return donDen(Number(b.slice(8))) - donDen(Number(a.slice(8)) - 1);
  });
}
