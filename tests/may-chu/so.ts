import { randomUUID } from 'node:crypto';
import { type Kho, type LoaiKho, SO_NO, type SoNo } from '@garapro/core';
import { sql } from 'drizzle-orm';
import * as b from '../../apps/server/src/db/bang.ts';
import { NguCanh } from '../../apps/server/src/khung/nguCanh.ts';
import { type ChungTu, ghiSo, moKhoan, soDuQuy, tonKho } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { dangGiu } from '../../apps/server/src/nghiepVu/giuHang.ts';
import { laiLoKy } from '../../apps/server/src/nghiepVu/laiLo.ts';
import type { MayThu } from './thu.ts';

/** Dữ liệu nền theo bản vẽ: hai quỹ, bốn mặt hàng, hai người trả tiền, hai nhà cung cấp. */
export function taoNen(t: MayThu) {
  const { db, sqlite } = t;
  const nc = () => new NguCanh({ ht: t.ht, nguoi: { id: 1, ten: 'Chủ gara', vaiTro: 'chu_gara' } });
  /** Chạy như một lần bấm lưu: cả khối là một giao dịch. */
  const luu = <T,>(lam: (nc: NguCanh) => T): T => sqlite.transaction(() => lam(nc())).immediate();
  let dem = 1000;
  const ct = (loai: string, so: string): ChungTu => ({ loai, id: ++dem, so });

  const them = <T,>(x: { get: () => T }): T => x.get();
  const quyMoi = (ten: string, loai: 'tien_mat' | 'ngan_hang') => them(db.insert(b.quy).values({ ten, loai }).returning()).id;
  const hang = (ma: string, ten: string, kho: Kho, dvt: string, giaVon: number, giaBan: number) =>
    them(db.insert(b.matHang).values({ ma, ten, kho, dvt, giaVon, giaVonDau: giaVon, giaBan, taoLuc: 0 }).returning()).id;
  const khachMoi = (ten: string, loai: 'le' | 'cong_ty_bh') => them(db.insert(b.khach).values({ ten, loai, taoLuc: 0 }).returning()).id;
  const nccMoi = (ten: string) => them(db.insert(b.nhaCungCap).values({ ten, dienThoai: '0900000201', nhomHang: [], soNgayNo: 30, taoLuc: 0 }).returning()).id;

  const q = { tienMat: quyMoi('Tiền mặt', 'tien_mat'), vcb: quyMoi('Vietcombank', 'ngan_hang') };
  const h = {
    can: hang('PT-01', 'Cản trước Toyota Vios', 'phu_tung', 'Cái', 1_250_000, 1_800_000),
    den: hang('PT-11', 'Đèn sương mù trái Vios', 'phu_tung', 'Cái', 620_000, 950_000),
    ba: hang('SN-02', 'Bả Matit trét Autowave', 'son_go', 'Cái', 150_000, 195_000),
    dau: hang('SN-04', 'Dầu bóng 2K', 'son_go', 'Lít', 340_000, 442_000),
  };
  const k = { dung: khachMoi('A. Dũng', 'le'), baoViet: khachMoi('Bảo Việt Hưng Yên', 'cong_ty_bh') };
  const n = { hungPhat: nccMoi('Phụ Tùng Hùng Phát'), ppg: nccMoi('NPP Sơn PPG Chính Hãng') };

  const NGAY_DAU = '2026-12-01';
  luu((c) => ghiSo(c, { ct: ct('dau_ky', 'Số dư đầu'), ngay: NGAY_DAU, dienGiai: 'Số dư ban đầu', quy: [{ quyId: q.tienMat, soTien: 25_811_000, nhom: null }, { quyId: q.vcb, soTien: 96_200_000, nhom: null }] }));
  const dauKho = (matHangId: number, kho: Kho, soLuong: number) => ({ matHangId, kho, soLuong, loai: 'dau_ky' as LoaiKho });
  luu((c) => ghiSo(c, { ct: ct('dau_ky', 'Tồn đầu'), ngay: NGAY_DAU, dienGiai: 'Tồn ban đầu', kho: [dauKho(h.can, 'phu_tung', 3000), dauKho(h.den, 'phu_tung', 2000), dauKho(h.ba, 'son_go', 8000), dauKho(h.dau, 'son_go', 2000)] }));

  /** Khoản nợ đã có sẵn trước khi kiểm thử. */
  const noCu = (so: SoNo, ai: { khachId?: number; nccId?: number; nhanVienId?: number; xeId?: number; hanTra?: string }, goc: string, soTien: number, ngay = NGAY_DAU) =>
    luu((c) => {
      const khoanId = moKhoan(c, { so, ...ai, gocLoai: 'dau_ky', gocId: ++dem, gocSo: goc, ngay });
      ghiSo(c, { ct: { loai: 'no_dau_ky', id: khoanId, so: goc }, ngay, dienGiai: 'Nợ cũ', no: [{ khoanId, soTien, loai: 'dau_ky' }] });
      return khoanId;
    });

  /** Chụp lại mọi con số người dùng nhìn thấy. */
  const chup = () => {
    const no = Object.fromEntries(
      Object.keys(SO_NO).map((so) => [so, (sqlite.prepare('SELECT coalesce(sum(c.so_tien), 0) s FROM cong_no c JOIN khoan_no k ON k.id = c.khoan_id WHERE k.so = ?').get(so) as { s: number }).s]),
    ) as Record<SoNo, number>;
    return {
      quy: { tienMat: soDuQuy(db, q.tienMat), vcb: soDuQuy(db, q.vcb) },
      kho: { can: tonKho(db, h.can), den: tonKho(db, h.den), ba: tonKho(db, h.ba), dau: tonKho(db, h.dau) },
      giaVon: Object.fromEntries(db.select().from(b.matHang).all().map((m) => [m.ma, m.giaVon])),
      giu: { can: dangGiu(db, h.can), den: dangGiu(db, h.den) },
      no,
      laiLo: laiLoKy(db, '2026-01-01', '2027-12-31'),
    };
  };
  /** Số dòng của mọi bảng ghi sổ, để chắc không có gì sót lại sau khi lỗi. */
  const demDong = () =>
    Object.fromEntries(['so_quy', 'the_kho', 'cong_no', 'khoan_no', 'phieu_thu_chi', 'so_chung_tu', 'nhat_ky'].map((x) => [x, sqlite.prepare(`SELECT count(*) n, coalesce(max(rowid), 0) m FROM ${x}`).get()]));
  const chot = (ngay: string, trangThai: 'da_chot' | 'dang_sua' = 'da_chot') => db.insert(b.soNgay).values({ ngay, trangThai, luc: 0 }).onConflictDoUpdate({ target: b.soNgay.ngay, set: { trangThai } }).run();
  const phieu = () => db.select().from(b.phieuThuChi).orderBy(sql`id`).all();
  return { nc, luu, ct, q, h, k, n, noCu, chup, demDong, chot, phieu, khoa: randomUUID };
}
export type Nen = ReturnType<typeof taoNen>;
