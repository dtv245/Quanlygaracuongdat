import { createHash, randomBytes } from 'node:crypto';
import { closeSync, copyFileSync, existsSync, fsyncSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import { cachNgay, CAU_DU_LIEU, dinhDangNgayNgan, gioCua, ngayCua, PHAN_SAO_LUU } from '@garapro/core';
import { and, eq } from 'drizzle-orm';
import type { HeThong } from '../app.ts';
import { nguoiDung, tepDinhKem } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { LoiNghiepVu } from '../khung/loi.ts';
import { maHoa } from '../khung/maHoa.ts';
import { dungMatKhau, khoaTuMatKhau } from '../khung/matKhau.ts';
import { PHIEN_BAN } from '../phienBan.ts';
import { docCaiDat, ghiCaiDat, type MucCaiDat } from './caiDat.ts';
import { thuMucTep } from './tep.ts';

export type Noi = 'noi1' | 'noi2';
export const GIO_SAO_LUU = 18;
/** Phần đầu của file sao lưu, đọc được mà không cần mật khẩu. Không chứa tên khách hay số tiền nào. */
export type DauSaoLuu = { phanMem: 'GaraPro'; loai: 'sao_luu'; dang: 1; phienBan: string; luc: number; phan: Record<string, number>; soTep: number; bam: string; muoi: string; khoaBoc: string };
/** Đầu file được gắn vào phần mã hóa, nên sửa ngày hay số dòng trên file thì không mở được nữa. */
export const ganCua = (d: Omit<DauSaoLuu, 'khoaBoc'>): string => JSON.stringify([d.dang, d.phienBan, d.luc, d.phan, d.soTep, d.bam, d.muoi]);

// ---------- Khóa của bản sao lưu
/**
 * 18:00 không có ai ở đó để gõ mật khẩu. Vì vậy mỗi lần chủ gara đăng nhập hoặc đổi mật khẩu, phần mềm làm sẵn một khóa từ mật khẩu đó
 * và cất trong file dữ liệu đã mã hóa. Mở bản sao lưu thì phải có mật khẩu của chủ gara lúc sao lưu.
 */
export function datKhoaSaoLuu(ht: HeThong, nguoiId: number, matKhau: string): void {
  const { db } = ht.duLieu;
  const n = db.select().from(nguoiDung).where(and(eq(nguoiDung.id, nguoiId), eq(nguoiDung.vaiTro, 'chu_gara'), eq(nguoiDung.hoatDong, true))).get();
  if (!n || docCaiDat(db, 'khoa_sao_luu')?.bamMatKhau === n.matKhau || !dungMatKhau(matKhau, n.matKhau)) return;
  const muoi = randomBytes(16);
  ghiCaiDat(db, 'khoa_sao_luu', { nguoiId, bamMatKhau: n.matKhau, muoi: muoi.toString('base64'), khoa: khoaTuMatKhau(matKhau, muoi).toString('base64') }, ht.dongHo());
}

// ---------- Tạo bản sao lưu
/** Chép cả file dữ liệu tại một thời điểm. Phần mềm chỉ có một tiến trình ghi, nên dồn nhật ký ghi vào file chính rồi đọc là đủ. */
function chupDuLieu(ht: HeThong): Buffer {
  const [kq] = ht.duLieu.sqlite.pragma('wal_checkpoint(TRUNCATE)') as { busy: number }[];
  if (kq?.busy) throw new LoiNghiepVu('DANG_BAN', 'Phần mềm đang ghi dữ liệu, thử lại sau ít giây');
  return readFileSync(ht.cauHinh.tepDuLieu);
}
export const demPhan = (db: Db): Record<string, number> =>
  Object.fromEntries(Object.entries(PHAN_SAO_LUU).map(([ten, bang]) => [ten, bang.reduce((t, b) => t + (db.$client.prepare(`SELECT count(*) n FROM ${b}`).get() as { n: number }).n, 0)]));
export const cacBamTep = (db: Db): string[] => db.selectDistinct({ bam: tepDinhKem.bam }).from(tepDinhKem).all().map((x) => x.bam);
export const duongTepBam = (goc: string, bam: string) => join(goc, bam.slice(0, 2), bam);

/** File .json: phần đầu để đọc nhanh, rồi đến cả file dữ liệu vốn đã mã hóa. Khóa mở dữ liệu được bọc bằng mật khẩu chủ gara. */
export function taoBanSaoLuu(ht: HeThong, kemTep = false): { nd: string; dau: DauSaoLuu } {
  const { db } = ht.duLieu;
  const k = docCaiDat(db, 'khoa_sao_luu');
  if (!k) throw new LoiNghiepVu('CHUA_CO_KHOA', 'Chủ gara đăng nhập một lần thì phần mềm mới sao lưu được');
  const duLieu = chupDuLieu(ht);
  const bam = cacBamTep(db);
  const d = { phanMem: 'GaraPro' as const, loai: 'sao_luu' as const, dang: 1 as const, phienBan: PHIEN_BAN, luc: ht.dongHo(), phan: demPhan(db), soTep: bam.length, bam: createHash('sha256').update(duLieu).digest('hex'), muoi: k.muoi };
  const dau: DauSaoLuu = { ...d, khoaBoc: maHoa(Buffer.from(k.khoa, 'base64'), ht.khoa, ganCua(d)) };
  const goc = thuMucTep(ht.cauHinh.thuMuc);
  const tep = kemTep ? `,"tep":${JSON.stringify(Object.fromEntries(bam.filter((b) => existsSync(duongTepBam(goc, b))).map((b) => [b, readFileSync(duongTepBam(goc, b)).toString('base64')])))}` : '';
  return { nd: `{"dau":${JSON.stringify(dau)},"duLieu":"${duLieu.toString('base64')}"${tep}}`, dau };
}
/** Tổng cỡ ảnh và file kèm theo, để biết tải kèm luôn trong một file có quá nặng không. */
export const coTep = (ht: HeThong): number => cacBamTep(ht.duLieu.db).reduce((t, b) => { const d = duongTepBam(thuMucTep(ht.cauHinh.thuMuc), b); return t + (existsSync(d) ? statSync(d).size : 0); }, 0);
export const KEM_TEP_TOI_DA = 150 * 1024 * 1024;

const hai = (n: number) => String(n).padStart(2, '0');
export const tenBan = (luc: number, loai: 'tu_dong' | 'tay' | 'truoc_khoi_phuc' = 'tu_dong'): string => {
  const gio = gioCua(luc).split(':').map((x) => hai(Number(x))).join('');
  return loai === 'tu_dong' ? `GaraPro_CuongDat_Backup_${ngayCua(luc)}.json` : loai === 'tay' ? `GaraPro_CuongDat_Backup_${ngayCua(luc)}_${gio}.json` : `GaraPro_CuongDat_TruocKhoiPhuc_${ngayCua(luc)}_${gio}.json`;
};

// ---------- Ghi ra hai nơi
export const cacNoi = (ht: HeThong): { noi: Noi; duong: string }[] => {
  const c = docCaiDat(ht.duLieu.db, 'sao_luu');
  return [{ noi: 'noi1' as const, duong: c?.noi1 || ht.cauHinh.thuMucSaoLuu }, ...(c?.noi2 ? [{ noi: 'noi2' as const, duong: c.noi2 }] : [])];
};
/** Ổ đĩa không có thì là chưa cắm USB. Có ổ mà không ghi được thì nói đúng là không ghi được. */
export function thuNoi(duong: string): string | null {
  const o = parse(duong).root;
  if (!o) return 'Ghi đủ đường dẫn, ví dụ E:\\GaraPro';
  if (!existsSync(o)) return CAU_DU_LIEU.chuaCamUsb;
  try {
    mkdirSync(duong, { recursive: true });
    const thu = join(duong, '.garapro-thu');
    writeFileSync(thu, 'x', { flush: true });
    unlinkSync(thu);
    return null;
  } catch (e) {
    const ma = (e as NodeJS.ErrnoException).code;
    return ma === 'ENOSPC' ? 'Ổ đĩa này đã đầy' : 'Không ghi được vào thư mục này';
  }
}
/** Ghi ra file tạm, đẩy hẳn xuống đĩa rồi mới đổi tên. Rút USB giữa chừng thì bản cũ vẫn nguyên. */
function ghiAnToan(duong: string, nd: string | Buffer): void {
  const tam = `${duong}.tam`;
  writeFileSync(tam, nd, { flush: true });
  renameSync(tam, duong);
}
function chepTep(ht: HeThong, dich: string): void {
  const goc = thuMucTep(ht.cauHinh.thuMuc);
  for (const b of cacBamTep(ht.duLieu.db)) {
    const [tu, den] = [duongTepBam(goc, b), duongTepBam(join(dich, 'tep'), b)];
    if (!existsSync(tu) || (existsSync(den) && statSync(den).size === statSync(tu).size)) continue;
    mkdirSync(join(den, '..'), { recursive: true });
    copyFileSync(tu, `${den}.tam`);
    const f = openSync(`${den}.tam`, 'r+');
    try { fsyncSync(f); } finally { closeSync(f); }
    renameSync(`${den}.tam`, den);
  }
}
/** Giữ 30 bản hằng ngày gần nhất và bản đầu mỗi tháng của 12 tháng. Chỉ đụng tới file do chính phần mềm đặt tên. */
export function banCuBo(cacTen: readonly string[], homNay: string): string[] {
  const cua = cacTen.flatMap((ten) => { const m = /^GaraPro_CuongDat_Backup_(\d{4}-\d{2}-\d{2})\.json$/.exec(ten); return m?.[1] ? [{ ten, ngay: m[1] }] : []; }).toSorted((a, b) => (a.ngay < b.ngay ? -1 : 1));
  const dauThang = new Set([...Map.groupBy(cua, (x) => x.ngay.slice(0, 7)).values()].map((g) => g[0]?.ten));
  return cua.filter((x) => { const tuoi = cachNgay(x.ngay, homNay); return tuoi > 30 && !(dauThang.has(x.ten) && tuoi <= 366); }).map((x) => x.ten);
}

type KetQuaNoi = { noi: Noi; duong: string; ten: string | null; loi: string | null };
/** Sao lưu ra các nơi đã khai. Nơi này hỏng thì nơi kia vẫn làm. */
export function saoLuuRaNoi(ht: HeThong, loai: 'tu_dong' | 'tay' | 'truoc_khoi_phuc' = 'tu_dong', chi?: readonly Noi[]): KetQuaNoi[] {
  const { db } = ht.duLieu;
  const noi = cacNoi(ht).filter((n) => !chi || chi.includes(n.noi)).map((n) => ({ ...n, loi: thuNoi(n.duong) }));
  const tt: MucCaiDat['sao_luu_tt'] = { ...docCaiDat(db, 'sao_luu_tt') };
  const ban = noi.some((n) => !n.loi) ? taoBanSaoLuu(ht) : null;
  const kq = noi.map((n): KetQuaNoi => {
    let loi = n.loi;
    let ten: string | null = null;
    if (!loi && ban) {
      ten = tenBan(ban.dau.luc, loai);
      try {
        ghiAnToan(join(n.duong, ten), ban.nd);
        chepTep(ht, n.duong);
        // Đọc lại từ ổ đĩa để chắc bản vừa ghi dùng được, USB hỏng hay báo ghi xong mà thật ra không ghi.
        if (createHash('sha256').update(readFileSync(join(n.duong, ten))).digest('hex') !== createHash('sha256').update(ban.nd).digest('hex')) loi = 'Đọc lại bản vừa ghi thì không khớp, ổ đĩa có thể bị hỏng';
        else for (const bo of banCuBo(readdirSync(n.duong), ngayCua(ban.dau.luc))) unlinkSync(join(n.duong, bo));
      } catch (e) {
        loi = (e as NodeJS.ErrnoException).code === 'ENOSPC' ? 'Ổ đĩa này đã đầy' : 'Đang ghi thì mất ổ đĩa';
      }
    }
    const cu = tt[n.noi]?.duong === n.duong ? tt[n.noi] : undefined;
    tt[n.noi] = loi ? { duong: n.duong, luc: cu?.luc ?? null, ten: cu?.ten ?? null, loi } : { duong: n.duong, luc: ban?.dau.luc ?? null, ten, loi: null };
    return { noi: n.noi, duong: n.duong, ten: loi ? null : ten, loi };
  });
  ghiCaiDat(db, 'sao_luu_tt', tt, ht.dongHo());
  return kq;
}

/** Mốc 18:00 gần nhất đã qua. */
export function mocGanNhat(luc: number): number {
  const moc = Date.parse(`${ngayCua(luc)}T${hai(GIO_SAO_LUU)}:00:00+07:00`);
  return moc <= luc ? moc : moc - 86_400_000;
}
/** Nơi nào chưa có bản nào từ mốc 18:00 gần nhất thì làm. Máy tắt lúc 18:00 thì bật lên là làm bù, USB cắm lại cũng vậy. */
export function neuDenGio(ht: HeThong): KetQuaNoi[] {
  const { db } = ht.duLieu;
  if (!docCaiDat(db, 'khoa_sao_luu')) return [];
  const moc = mocGanNhat(ht.dongHo());
  const batDau = Math.min(...db.select({ luc: nguoiDung.taoLuc }).from(nguoiDung).all().map((n) => n.luc));
  if (batDau > moc) return [];
  const tt = docCaiDat(db, 'sao_luu_tt') ?? {};
  const can = cacNoi(ht).filter((n) => tt[n.noi]?.duong !== n.duong || (tt[n.noi]?.luc ?? 0) < moc);
  // Chưa cắm USB và đã ghi nhận rồi thì thôi, khỏi tạo cả bản sao lưu mỗi phút.
  const lam = can.filter((n) => { const loi = thuNoi(n.duong); return !loi || tt[n.noi]?.loi !== loi || tt[n.noi]?.duong !== n.duong; });
  return lam.length ? saoLuuRaNoi(ht, 'tu_dong', lam.map((n) => n.noi)) : [];
}
export function batSaoLuu(ht: HeThong): () => void {
  const chay = () => { try { neuDenGio(ht); } catch (e) { console.error('Sao lưu', e); } };
  const hen = setInterval(chay, 60_000).unref();
  const dau = setTimeout(chay, 5000).unref();
  return () => { clearInterval(hen); clearTimeout(dau); };
}

/** Trạng thái để hiện ở Cài đặt, Báo cáo và chuông nhắc. */
export function trangThaiSaoLuu(ht: HeThong) {
  const { db } = ht.duLieu;
  const tt = docCaiDat(db, 'sao_luu_tt') ?? {};
  const noi = cacNoi(ht).map((n) => ({ ...n, ...(tt[n.noi]?.duong === n.duong ? { luc: tt[n.noi]?.luc ?? null, ten: tt[n.noi]?.ten ?? null, loi: tt[n.noi]?.loi ?? null } : { luc: null, ten: null, loi: null }) }));
  return { noi, macDinh: ht.cauHinh.thuMucSaoLuu, caiDat: docCaiDat(db, 'sao_luu'), coKhoa: docCaiDat(db, 'khoa_sao_luu') !== null, ganNhat: Math.max(0, ...noi.map((n) => n.luc ?? 0)) || null };
}
export function nhacSaoLuu(ht: HeThong): string | null {
  const t = trangThaiSaoLuu(ht);
  const hong = t.noi.find((n) => n.loi);
  if (!hong) return null;
  return `${hong.loi === CAU_DU_LIEU.chuaCamUsb ? 'USB sao lưu chưa được cắm' : hong.loi}. ${hong.luc ? `Bản gần nhất là ${dinhDangNgayNgan(ngayCua(hong.luc))}` : 'Chưa có bản nào ở đây'}.`;
}

/** Đọc phần đầu của một file sao lưu mà không phải đọc cả file. */
export function docDau(duong: string): DauSaoLuu | null {
  const f = openSync(duong, 'r');
  try {
    const b = Buffer.alloc(8192);
    const chu = b.subarray(0, readSync(f, b, 0, b.length, 0)).toString('utf8');
    const i = chu.indexOf(',"duLieu":"');
    if (!chu.startsWith('{"dau":') || i < 0) return null;
    const d = JSON.parse(chu.slice(7, i)) as DauSaoLuu;
    return d.phanMem === 'GaraPro' && d.loai === 'sao_luu' && d.dang === 1 ? d : null;
  } catch {
    return null;
  } finally {
    closeSync(f);
  }
}
export function dsBan(ht: HeThong): { noi: Noi; ten: string; luc: number; co: number; truocKhoiPhuc: boolean }[] {
  return cacNoi(ht).flatMap(({ noi, duong }) => {
    if (!existsSync(duong)) return [];
    return readdirSync(duong).filter((t) => /^[\w.-]+\.json$/.test(t)).flatMap((ten) => { const d = docDau(join(duong, ten)); return d ? [{ noi, ten, luc: d.luc, co: statSync(join(duong, ten)).size, truocKhoiPhuc: ten.includes('TruocKhoiPhuc') }] : []; });
  }).toSorted((a, b) => b.luc - a.luc).slice(0, 100);
}
