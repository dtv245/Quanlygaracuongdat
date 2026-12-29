import type { KeyObject } from 'node:crypto';
import { cong, dinhDangTien as tien } from '@garapro/core';
import { eq } from 'drizzle-orm';
import { soNgay } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { giaiMa, maHoa } from '../khung/maHoa.ts';
import { docCaiDat } from './caiDat.ts';
import { dungChuKy, khoaBanChup, kyTen } from './khoaKySo.ts';

export type SoNgay = typeof soNgay.$inferSelect;
export const laySoNgay = (db: Db, ngay: string): SoNgay | undefined => db.select().from(soNgay).where(eq(soNgay.ngay, ngay)).get();

/**
 * Các cột được chụp lại của từng bảng. Chỉ gồm phát sinh trong ngày, không có tiền đầu ngày, nên sửa một ngày cũ thì các ngày sau vẫn đúng.
 * Không chụp cột nào đổi được sau khi chốt mà vẫn hợp lệ, ví dụ hạn trả, trạng thái giao xe.
 */
const COT = {
  so_quy: 'id, luc, nguoi_id, ct_loai, ct_id, ct_so, dien_giai, dao_cua, quy_id, so_tien, phieu_id, nhom_id, muc_bao_cao',
  the_kho: 'id, luc, nguoi_id, ct_loai, ct_id, ct_so, dien_giai, dao_cua, mat_hang_id, kho, so_luong, gia_von, gia_tri, loai',
  cong_no: 'id, luc, nguoi_id, ct_loai, ct_id, ct_so, dien_giai, dao_cua, khoan_id, so_tien, loai',
  phieu_thu_chi: 'id, luc, so, chieu, quy_id, so_tien, nhom_id, doi_tuong, dien_giai, ma_giao_dich, trang_thai',
  don_ban: 'id, luc, so, tien_hang, chiet_khau, tong, trang_thai',
} as const;
type Bang = keyof typeof COT;
type Dong = Record<string, string | number | null> & { id: number };
type Chot = Pick<SoNgay, 'luc' | 'nguoi' | 'tienDem' | 'tienSo' | 'nguoiDem' | 'lyDoLech' | 'soLanSua'>;
export type BanChup = { v: 1; ngay: string; chot: Chot; bang: Record<Bang, Dong[]> };

const docDong = (db: Db, ngay: string) =>
  Object.fromEntries((Object.keys(COT) as Bang[]).map((b) => [b, db.$client.prepare(`SELECT ${COT[b]} FROM ${b} WHERE ngay = ? ORDER BY id`).all(ngay)])) as Record<Bang, Dong[]>;
const cotChot = (d: Chot): Chot => ({ luc: d.luc, nguoi: d.nguoi, tienDem: d.tienDem, tienSo: d.tienSo, nguoiDem: d.nguoiDem, lyDoLech: d.lyDoLech, soLanSua: d.soLanSua });

/** Chụp lại một ngày, mã hóa rồi ký. */
export function chupNgay(db: Db, ngay: string, chot: Chot, ky: { ky: KeyObject; id: number }) {
  const nd = Buffer.from(JSON.stringify({ v: 1, ngay, chot: cotChot(chot), bang: docDong(db, ngay) } satisfies BanChup));
  return { banChup: maHoa(khoaBanChup(db, chot.luc), nd, ngay), chuKy: kyTen(ky.ky, nd), khoaId: ky.id };
}

export function moBanChup(db: Db, d: SoNgay): { nd: Buffer; chup: BanChup } | null {
  const khoa = docCaiDat(db, 'khoa_ban_chup');
  if (!khoa || !d.banChup) return null;
  try {
    const nd = giaiMa(Buffer.from(khoa, 'base64'), d.banChup, d.ngay);
    return { nd, chup: JSON.parse(nd.toString('utf8')) as BanChup };
  } catch {
    return null;
  }
}

/** Nội dung được ký khi kế toán mở khóa một ngày. */
export const ndMoKhoa = (d: Pick<SoNgay, 'ngay' | 'moLuc' | 'moNguoi' | 'moLyDo'>) => Buffer.from(JSON.stringify(['mo_khoa', d.ngay, d.moLuc, d.moNguoi, d.moLyDo]));

const TEN_BANG: Record<Bang, string> = { so_quy: 'sổ quỹ', the_kho: 'thẻ kho', cong_no: 'công nợ', phieu_thu_chi: 'phiếu thu chi', don_ban: 'đơn bán' };
const TEN_COT: Record<string, string> = { so_tien: 'số tiền', quy_id: 'quỹ', so_luong: 'số lượng', gia_von: 'giá vốn', gia_tri: 'giá trị', dien_giai: 'nội dung', nhom_id: 'nhóm', tong: 'tổng tiền', trang_thai: 'trạng thái', doi_tuong: 'người nộp, nhận', khoan_id: 'khoản nợ', mat_hang_id: 'mặt hàng' };
const LA_TIEN = new Set(['so_tien', 'gia_von', 'gia_tri', 'tong', 'tien_hang']);
const tenDong = (b: Bang, d: Dong) => `${d.ct_so ?? d.so ?? `dòng ${d.id}`}, ${TEN_BANG[b]}`;
const giaTri = (cot: string, v: unknown) => (v === null || v === undefined ? 'trống' : LA_TIEN.has(cot) ? tien(Number(v)) : String(v));

/** So một ngày với bản chụp lúc chốt. Trả về từng chỗ khác, danh sách trống là chưa ai sửa trộm. */
export function choBiSua(db: Db, d: SoNgay): string[] {
  if (d.trangThai === 'dang_sua') return dungChuKy(db, d.moKhoaId, ndMoKhoa(d), d.moChuKy) ? [] : ['Sổ bị mở khóa mà không có mật khẩu chốt sổ của kế toán'];
  if (!d.banChup || !d.chuKy) return ['Sổ bị khóa mà không có chữ ký của kế toán'];
  const mo = moBanChup(db, d);
  if (!mo) return ['Bản chụp lúc chốt sổ bị sửa, không đọc được'];
  if (!dungChuKy(db, d.khoaId, mo.nd, d.chuKy)) return ['Chữ ký của kế toán không khớp với bản chụp lúc chốt sổ'];
  const khac: string[] = [];
  if (JSON.stringify(mo.chup.chot) !== JSON.stringify(cotChot(d))) khac.push(mo.chup.chot.tienDem !== d.tienDem ? `Tiền đếm trong két: ${giaTri('so_tien', mo.chup.chot.tienDem)} thành ${giaTri('so_tien', d.tienDem)}` : 'Thông tin lần chốt sổ: người chốt, giờ chốt hoặc lý do lệch');
  const nay = docDong(db, d.ngay);
  for (const b of Object.keys(COT) as Bang[]) {
    const cu = new Map((mo.chup.bang[b] ?? []).map((x) => [x.id, x]));
    for (const x of nay[b]) {
      const c = cu.get(x.id);
      cu.delete(x.id);
      if (!c) khac.push(`${tenDong(b, x)}: dòng thêm vào sau khi chốt${x.so_tien ? `, ${tien(Number(x.so_tien))}` : ''}`);
      else {
        const doi = Object.keys(c).filter((k) => c[k] !== x[k]);
        if (doi.length) khac.push(`${tenDong(b, c)}: ${doi.map((k) => `${TEN_COT[k] ?? k} ${giaTri(k, c[k])} thành ${giaTri(k, x[k])}`).join(', ')}`);
      }
    }
    for (const c of cu.values()) khac.push(`${tenDong(b, c)}: bị xóa hoặc chuyển sang ngày khác${c.so_tien ? `, ${tien(Number(c.so_tien))}` : ''}`);
  }
  return khac;
}

/** Tiền thu, chi, doanh thu của ngày theo bản chụp, để so trước và sau khi sửa. */
export function soTrongBanChup(chup: BanChup) {
  const phieu = chup.bang.phieu_thu_chi.filter((p) => p.trang_thai === 'da_ghi');
  const cua = (chieu: string) => cong(phieu.filter((p) => p.chieu === chieu), (p) => Number(p.so_tien));
  return { thu: cua('thu'), chi: cua('chi'), doanhThu: cong(chup.bang.cong_no.filter((n) => n.loai === 'ban' || n.loai === 'khach_tra_hang'), (n) => Number(n.so_tien)) };
}
