import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CAU_DU_LIEU, dinhDangLucDu, ngayCua, PHAN_SAO_LUU } from '@garapro/core';
import type { HeThong } from '../app.ts';
import type { CauHinh } from '../cauHinh.ts';
import { nhatKy, phien } from '../db/bang.ts';
import { buocDaQua, moDuLieu, moSqlite, SO_BUOC } from '../db/mo.ts';
import { ghiKhoa } from '../khoa.ts';
import { LoiNghiepVu, LoiO } from '../khung/loi.ts';
import { giaiMa } from '../khung/maHoa.ts';
import { khoaTuMatKhau } from '../khung/matKhau.ts';
import type { Nguoi } from '../khung/nguCanh.ts';
import { docCaiDat, ghiCaiDat } from './caiDat.ts';
import { kiemTraSo } from './kiemTraSo.ts';
import { cacBamTep, cacNoi, type DauSaoLuu, docDau, duongTepBam, ganCua, saoLuuRaNoi } from './saoLuu.ts';
import { thuMucTep } from './tep.ts';

type Ban = { dau: DauSaoLuu; duLieu: string; tep?: Record<string, string> };
const hong = () => new LoiO({ nguon: CAU_DU_LIEU.hong });

export function docBan(duong: string): Ban {
  if (!docDau(duong)) {
    // Có đúng dấu của phần mềm mà không đọc được là file hỏng. Còn lại là chọn nhầm file.
    throw readFileSync(duong).subarray(0, 60).toString('utf8').includes('"phanMem":"GaraPro"') ? hong() : new LoiO({ nguon: CAU_DU_LIEU.khongPhaiSaoLuu });
  }
  try {
    return JSON.parse(readFileSync(duong, 'utf8')) as Ban;
  } catch {
    throw hong();
  }
}
/** Mở khóa bản sao lưu bằng mật khẩu chủ gara lúc sao lưu. Trả null khi sai mật khẩu. */
export function moKhoaBan(b: Ban, matKhau: string): Buffer | null {
  if (b.dau.dang === 2) {
    if (!b.dau.khoaDuLieu) return null;
    const khoa = Buffer.from(b.dau.khoaDuLieu, 'base64');
    return khoa.length === 32 ? khoa : null;
  }
  const khoaBoc = b.dau.khoaBoc;
  if (!b.dau.muoi || !khoaBoc) return null;
  try {
    return giaiMa(khoaTuMatKhau(matKhau, Buffer.from(b.dau.muoi, 'base64')), khoaBoc, ganCua(b.dau));
  } catch {
    return null;
  }
}

const thuMucCho = (thuMuc: string) => join(thuMuc, 'khoi-phuc-cho');
/** Các thư mục có ảnh sao lưu. Cắm USB sang máy khác thì chữ cái của ổ có thể đổi, nên trên Windows tìm cùng đường dẫn đó ở mọi ổ. */
export function noiCoAnh(noi: readonly (string | null | undefined)[], win = process.platform === 'win32'): string[] {
  const o = win ? Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ') : [];
  const ds = noi.flatMap((n) => (n ? [n, ...(/^[a-z]:/i.test(n) ? o.map((c) => c + n.slice(1)) : [])] : []));
  return [...new Set(ds)].filter((n) => existsSync(join(n, 'tep')));
}
type DauCho = { luc: number; khacKhoa: boolean };

/**
 * Chuẩn bị dữ liệu khôi phục ở một thư mục riêng, kiểm tra xong hết rồi mới đánh dấu. Dữ liệu đang dùng chưa bị đụng tới ở bước này.
 * Dấu ghi cuối cùng, nên mất điện giữa chừng thì phần mềm vẫn chạy với dữ liệu cũ.
 */
export function chuanBi(ht: HeThong, b: Ban, khoa: Buffer, ten: string, ai: Nguoi | null, noiTep: readonly string[]): { luc: number; thieuTep: number; luuTruoc: string | null } {
  const cho = thuMucCho(ht.cauHinh.thuMuc);
  const nd = Buffer.from(b.duLieu, 'base64');
  if (createHash('sha256').update(nd).digest('hex') !== b.dau.bam) throw hong();
  rmSync(cho, { recursive: true, force: true });
  mkdirSync(cho, { recursive: true });
  const tepDb = join(cho, 'garapro.db');
  writeFileSync(tepDb, nd, { flush: true });
  try {
    kiemBan(tepDb, khoa, ten);
  } catch (e) {
    rmSync(cho, { recursive: true, force: true });
    throw e;
  }
  const { db, sqlite } = moDuLieu(tepDb, khoa);
  try {
    // Sổ trong bản sao lưu phải tự khớp với nhau. Bản hỏng thì không cho thay dữ liệu đang tốt.
    const lech = kiemTraSo(db, ngayCua(b.dau.luc)).filter((m) => m.chan && !m.khop);
    if (lech.length) throw new LoiNghiepVu('LECH', `Sổ trong bản sao lưu không khớp: ${lech.map((m) => m.ten).join(', ')}. Dữ liệu hiện tại chưa bị thay đổi.`, { tieuDe: 'File sao lưu không đúng' });
    db.delete(phien).run();
    const luc = ht.dongHo();
    db.insert(nhatKy).values({ luc, ngay: ngayCua(luc), nguoiId: ai?.id ?? 0, nguoi: ai?.ten ?? 'Chủ gara', viec: 'Khôi phục dữ liệu', truocSau: `Từ bản sao lưu ${dinhDangLucDu(b.dau.luc)}. Dữ liệu nhập sau lúc đó đã được thay` }).run();
    const noiAnh = noiCoAnh([...noiTep, ...Object.values(docCaiDat(db, 'sao_luu') ?? {}), ...Object.values(docCaiDat(db, 'sao_luu_tt') ?? {}).map((n) => n?.duong)]);
    // Nơi sao lưu là của máy đang dùng, không lấy theo máy cũ.
    ghiCaiDat(db, 'sao_luu', docCaiDat(ht.duLieu.db, 'sao_luu') ?? { noi1: null, noi2: null }, luc);
    ghiCaiDat(db, 'sao_luu_tt', docCaiDat(ht.duLieu.db, 'sao_luu_tt') ?? {}, luc);

    const khacKhoa = !khoa.equals(ht.khoa);
    const goc = thuMucTep(ht.cauHinh.thuMuc);
    let thieuTep = 0;
    for (const bam of cacBamTep(db)) {
      // Cùng khóa thì ảnh đang có trên máy vẫn dùng được. Khác khóa thì phải lấy ảnh đi kèm bản sao lưu.
      if (!khacKhoa && existsSync(duongTepBam(goc, bam))) continue;
      const den = duongTepBam(join(cho, 'tep'), bam);
      const kem = b.tep?.[bam];
      const tu = noiAnh.map((n) => duongTepBam(join(n, 'tep'), bam)).find((x) => existsSync(x));
      if (!kem && !tu) { thieuTep++; continue; }
      mkdirSync(join(den, '..'), { recursive: true });
      if (kem) writeFileSync(den, Buffer.from(kem, 'base64'), { flush: true });
      else if (tu) copyFileSync(tu, den);
    }
    sqlite.pragma('wal_checkpoint(TRUNCATE)');
    sqlite.close();
    ghiKhoa(join(cho, 'khoa.bin'), khoa);
    // Lưu bản hiện tại trước khi thay. Máy mới tinh chưa có gì thì không cần.
    let luuTruoc: string | null = null;
    if (docCaiDat(ht.duLieu.db, 'khoa_sao_luu')) {
      const kq = saoLuuRaNoi(ht, 'truoc_khoi_phuc');
      luuTruoc = kq.find((k) => k.ten)?.ten ?? null;
      if (!luuTruoc) throw new LoiNghiepVu('CHUA_LUU_TRUOC', `Chưa lưu được bản hiện tại nên chưa khôi phục. ${kq[0]?.loi ?? ''}`.trim(), { tieuDe: 'Chưa khôi phục được' });
    }
    writeFileSync(join(cho, 'xong.json'), JSON.stringify({ luc, khacKhoa } satisfies DauCho), { flush: true });
    return { luc, thieuTep, luuTruoc };
  } catch (e) {
    if (sqlite.open) sqlite.close();
    rmSync(cho, { recursive: true, force: true });
    throw e;
  }
}

/** File phải mở được bằng khóa vừa giải, không hỏng trang nào, và đủ tám phần. */
function kiemBan(tep: string, khoa: Buffer, ten: string): void {
  let sqlite: ReturnType<typeof moSqlite>;
  try {
    sqlite = moSqlite(tep, khoa);
  } catch {
    throw hong();
  }
  try {
    if (sqlite.pragma('integrity_check', { simple: true }) !== 'ok') throw hong();
    if (buocDaQua(sqlite) > SO_BUOC) throw new LoiNghiepVu('BAN_MOI_HON', CAU_DU_LIEU.banMoiHon, { tieuDe: 'File sao lưu không đúng' });
    const co = new Set((sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((x) => x.name));
    for (const [phan, bang] of Object.entries(PHAN_SAO_LUU)) if (bang.some((x) => !co.has(x))) throw new LoiNghiepVu('THIEU_PHAN', CAU_DU_LIEU.thieuPhan(ten, phan), { tieuDe: 'File sao lưu không đúng' });
  } finally {
    sqlite.close();
  }
}

const TEP_CHINH = ['garapro.db', 'khoa.bin'] as const;
/**
 * Thay dữ liệu khi phần mềm đang tắt, gọi trước khi mở file dữ liệu. Làm lại từ đầu bao nhiêu lần cũng ra một kết quả,
 * nên mất điện ở bất kỳ bước nào thì lần bật sau làm tiếp được. Dữ liệu cũ chuyển sang thư mục riêng, không xóa.
 */
export function apDungKhoiPhuc(c: Pick<CauHinh, 'thuMuc'>): boolean {
  const cho = thuMucCho(c.thuMuc);
  const dau = join(cho, 'xong.json');
  if (!existsSync(dau)) return false;
  const { luc, khacKhoa } = JSON.parse(readFileSync(dau, 'utf8')) as DauCho;
  const cu = join(c.thuMuc, `truoc-khoi-phuc-${luc}`);
  mkdirSync(cu, { recursive: true });
  const cat = (ten: string) => { if (existsSync(join(c.thuMuc, ten)) && !existsSync(join(cu, ten))) renameSync(join(c.thuMuc, ten), join(cu, ten)); };
  // Phần ghi dở của file cũ phải đi trước, để không bao giờ nằm cạnh file mới.
  if (existsSync(join(cho, 'garapro.db'))) for (const t of ['garapro.db-wal', 'garapro.db-shm']) cat(t);
  for (const t of TEP_CHINH) {
    if (!existsSync(join(cho, t))) continue;
    cat(t);
    renameSync(join(cho, t), join(c.thuMuc, t));
  }
  const tepCho = join(cho, 'tep');
  if (khacKhoa && !existsSync(join(cu, 'da-cat-tep'))) {
    cat('tep');
    writeFileSync(join(cu, 'da-cat-tep'), '');
  }
  if (existsSync(tepCho)) {
    for (const nhom of readdirSync(tepCho)) {
      mkdirSync(join(thuMucTep(c.thuMuc), nhom), { recursive: true });
      for (const t of readdirSync(join(tepCho, nhom))) renameSync(join(tepCho, nhom, t), join(thuMucTep(c.thuMuc), nhom, t));
    }
  }
  rmSync(dau);
  rmSync(cho, { recursive: true, force: true });
  return true;
}
export const noiCoTep = (ht: HeThong): string[] => cacNoi(ht).map((n) => n.duong);
