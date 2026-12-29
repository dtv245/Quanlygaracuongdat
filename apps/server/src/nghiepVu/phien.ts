import { createHash, randomBytes } from 'node:crypto';
import { gioCua } from '@garapro/core';
import { and, eq, lt, ne } from 'drizzle-orm';
import type { FastifyRequest } from 'fastify';
import type { HeThong } from '../app.ts';
import { nguoiDung, nhapSai, phien } from '../db/bang.ts';
import { LoiNghiepVu, LoiO } from '../khung/loi.ts';
import { bamMatKhau, dungMatKhau } from '../khung/matKhau.ts';
import { type Nguoi, NguCanh } from '../khung/nguCanh.ts';
import { datKhoaSaoLuu } from './saoLuu.ts';

export const TEN_COOKIE = 'garapro_phien';
/** Bảy ngày không dùng thì phải đăng nhập lại. */
export const HAN_PHIEN = 7 * 86_400_000;
export const SAI_TOI_DA = 5;
export const KHOA_TRONG = 5 * 60_000;

const bam = (ma: string) => createHash('sha256').update(ma).digest('hex');

export function taoPhien(ht: HeThong, nguoiId: number, may: string): string {
  const ma = randomBytes(32).toString('base64url');
  const luc = ht.dongHo();
  const { db } = ht.duLieu;
  db.delete(phien).where(lt(phien.dungLuc, luc - HAN_PHIEN)).run();
  db.insert(phien).values({ bam: bam(ma), nguoiId, may: may.slice(0, 200), taoLuc: luc, dungLuc: luc }).run();
  return ma;
}

export function nguoiTuYeuCau(ht: HeThong, req: FastifyRequest): { nguoi: Nguoi; bam: string } {
  const ma = req.cookies[TEN_COOKIE];
  const chuaDangNhap = new LoiNghiepVu('CHUA_DANG_NHAP', 'Đăng nhập để dùng phần mềm', {}, 401);
  if (!ma) throw chuaDangNhap;
  const { db } = ht.duLieu;
  const b = bam(ma);
  const luc = ht.dongHo();
  const d = db
    .select({ id: nguoiDung.id, ten: nguoiDung.ten, vaiTro: nguoiDung.vaiTro, hoatDong: nguoiDung.hoatDong, dungLuc: phien.dungLuc })
    .from(phien)
    .innerJoin(nguoiDung, eq(nguoiDung.id, phien.nguoiId))
    .where(eq(phien.bam, b))
    .get();
  if (!d || !d.hoatDong || d.dungLuc < luc - HAN_PHIEN) throw chuaDangNhap;
  if (luc - d.dungLuc > 60_000) db.update(phien).set({ dungLuc: luc }).where(eq(phien.bam, b)).run();
  return { nguoi: { id: d.id, ten: d.ten, vaiTro: d.vaiTro }, bam: b };
}

export function xoaPhien(ht: HeThong, bamPhien: string): void {
  ht.duLieu.db.delete(phien).where(eq(phien.bam, bamPhien)).run();
}

/** Đăng xuất mọi máy của một người, trừ máy đang dùng nếu có. */
export function dangXuatCacMay(ht: HeThong, nguoiId: number, tru?: string): void {
  const dk = eq(phien.nguoiId, nguoiId);
  ht.duLieu.db.delete(phien).where(tru ? and(dk, ne(phien.bam, tru)) : dk).run();
}

/** Thử mật khẩu có đếm số lần sai. Sai 5 lần thì khóa 5 phút. Trả về số lần còn lại, hoặc null khi đúng. */
export function thuMatKhau(ht: HeThong, khoa: string, dung: () => boolean): number | null {
  const { db } = ht.duLieu;
  const luc = ht.dongHo();
  const cu = db.select().from(nhapSai).where(eq(nhapSai.khoa, khoa)).get();
  if (cu && cu.khoaDen > luc) throw new LoiNghiepVu('DANG_KHOA', `Sai 5 lần thì khóa 5 phút. Thử lại sau ${gioCua(cu.khoaDen + 59_999)}.`, {}, 429);
  if (dung()) {
    db.delete(nhapSai).where(eq(nhapSai.khoa, khoa)).run();
    return null;
  }
  const soLan = (cu && !cu.khoaDen ? cu.soLan : 0) + 1;
  const gt = { soLan, khoaDen: soLan >= SAI_TOI_DA ? luc + KHOA_TRONG : 0 };
  db.insert(nhapSai).values({ khoa, ...gt }).onConflictDoUpdate({ target: nhapSai.khoa, set: gt }).run();
  return SAI_TOI_DA - soLan;
}

const layNguoi = (ht: HeThong, tenDangNhap: string) =>
  ht.duLieu.db.select().from(nguoiDung).where(and(eq(nguoiDung.tenDangNhap, tenDangNhap), eq(nguoiDung.hoatDong, true))).get();

export function dangNhap(ht: HeThong, tenDangNhap: string, matKhau: string, may: string): { ma: string; nguoi: Nguoi } {
  const n = layNguoi(ht, tenDangNhap);
  const con = thuMatKhau(ht, `dang_nhap:${tenDangNhap}`, () => dungMatKhau(matKhau, n?.matKhau));
  const nc = n && new NguCanh({ ht, nguoi: { id: n.id, ten: n.ten, vaiTro: n.vaiTro } });
  if (con !== null || !n || !nc) {
    nc?.ghi(`Đăng nhập sai ${SAI_TOI_DA - (con ?? 0)} lần`, { loai: 'nguoi_dung', id: n?.id, truocSau: may });
    throw new LoiO({ matKhau: con ? `Sai tên hoặc mật khẩu. Còn ${con} lần thử.` : 'Sai tên hoặc mật khẩu. Đã khóa 5 phút.' });
  }
  datKhoaSaoLuu(ht, n.id, matKhau);
  const ma = taoPhien(ht, n.id, may);
  nc.ghi('Đăng nhập', { loai: 'nguoi_dung', id: n.id, truocSau: may });
  return { ma, nguoi: nc.nguoi };
}

/** Chủ gara nhập mật khẩu ngay trong popup để duyệt việc của kế toán. */
export function matKhauChuGara(ht: HeThong, matKhau: string): Nguoi {
  const ds = ht.duLieu.db.select().from(nguoiDung).where(and(eq(nguoiDung.vaiTro, 'chu_gara'), eq(nguoiDung.hoatDong, true))).all();
  let trung: (typeof ds)[number] | undefined;
  const con = thuMatKhau(ht, 'duyet:chu_gara', () => {
    trung = ds.find((n) => dungMatKhau(matKhau, n.matKhau));
    return trung !== undefined;
  });
  if (con !== null || !trung) throw new LoiO({ matKhauChuGara: 'Mật khẩu không đúng' });
  return { id: trung.id, ten: trung.ten, vaiTro: trung.vaiTro };
}

export function datMatKhau(ht: HeThong, nguoiId: number, matKhau: string): void {
  ht.duLieu.db.update(nguoiDung).set({ matKhau: bamMatKhau(matKhau) }).where(eq(nguoiDung.id, nguoiId)).run();
  datKhoaSaoLuu(ht, nguoiId, matKhau);
}
