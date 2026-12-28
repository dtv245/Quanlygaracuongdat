import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import type { HeThong } from '../app.ts';
import { tepDinhKem } from '../db/bang.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { Nguoi, NguCanh } from '../khung/nguCanh.ts';

export const TEP_TOI_DA = 10 * 1024 * 1024;

/** Nhận loại file theo mấy byte đầu, không tin đuôi file hay kiểu trình duyệt gửi lên. */
export function nhanKieu(nd: Buffer): string | null {
  const dau = nd.subarray(0, 12).toString('latin1');
  if (dau.startsWith('\xFF\xD8\xFF')) return 'image/jpeg';
  if (dau.startsWith('\x89PNG\r\n\x1A\n')) return 'image/png';
  if (dau.startsWith('%PDF-')) return 'application/pdf';
  if (dau.startsWith('RIFF') && dau.slice(8) === 'WEBP') return 'image/webp';
  if (/^ftyp(heic|heix|hevc|mif1|msf1|heim|heis)/.test(dau.slice(4))) return 'image/heic';
  const chu = nd.subarray(0, 200).toString('utf8').replace(/^\uFEFF/, '').trimStart();
  if (chu.startsWith('<?xml') || /^<(HDon|TDiep|Invoice)\b/.test(chu)) return 'application/xml';
  return null;
}

const khoaTep = (ht: HeThong) => Buffer.from(hkdfSync('sha256', ht.khoa, 'garapro', 'tep-dinh-kem', 32));
export const thuMucTep = (thuMuc: string) => join(thuMuc, 'tep');
const duongTep = (ht: HeThong, bam: string) => join(thuMucTep(ht.cauHinh.thuMuc), bam.slice(0, 2), bam);

/** Lưu file đã mã hóa. Tên file trên đĩa là mã băm nội dung, trùng nội dung thì chỉ lưu một lần. */
export function luuTep(ht: HeThong, nguoi: Nguoi, ten: string, nd: Buffer): { id: number; ten: string; kieu: string } {
  if (nd.length > TEP_TOI_DA) throw new LoiNghiepVu('TEP_LON', 'File lớn hơn 10 MB. Chọn file nhỏ hơn.', {}, 422);
  const kieu = nhanKieu(nd);
  if (!kieu) {
    throw new LoiNghiepVu('TEP_SAI', /\.docx?$/i.test(ten) ? 'Không nhận file Word. Dùng ảnh hoặc PDF.' : 'Chỉ nhận ảnh JPG, PNG, HEIC, file PDF hoặc XML', {}, 422);
  }
  const bam = createHash('sha256').update(nd).digest('hex');
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', khoaTep(ht), iv);
  const maHoa = Buffer.concat([c.update(nd), c.final()]);
  const duong = duongTep(ht, bam);
  mkdirSync(join(duong, '..'), { recursive: true });
  writeFileSync(duong, Buffer.concat([iv, c.getAuthTag(), maHoa]), { flush: true });
  const d = ht.duLieu.db.insert(tepDinhKem).values({ ten: ten.slice(0, 200), kieu, kichThuoc: nd.length, bam, nguoiId: nguoi.id, luc: ht.dongHo() }).returning().get();
  return { id: d.id, ten: d.ten, kieu };
}

export function docTep(ht: HeThong, id: number): { ten: string; kieu: string; nd: Buffer } {
  const d = ht.duLieu.db.select().from(tepDinhKem).where(eq(tepDinhKem.id, id)).get();
  if (!d) throw khongCo('file');
  const kho = readFileSync(duongTep(ht, d.bam));
  const g = createDecipheriv('aes-256-gcm', khoaTep(ht), kho.subarray(0, 12));
  g.setAuthTag(kho.subarray(12, 28));
  return { ten: d.ten, kieu: d.kieu, nd: Buffer.concat([g.update(kho.subarray(28)), g.final()]) };
}

/** Gắn các file đã tải lên vào một chứng từ. Chỉ nhận file chưa gắn vào đâu. */
export function ganTep(nc: NguCanh, ids: readonly number[], loai: string, doiTuongId: number, nhom: string | null = null): void {
  if (!ids.length) return;
  const r = nc.db.update(tepDinhKem).set({ loai, doiTuongId, nhom }).where(and(inArray(tepDinhKem.id, [...ids]), isNull(tepDinhKem.loai))).run();
  if (r.changes !== new Set(ids).size) throw new LoiNghiepVu('TEP_SAI', 'Có file chưa tải lên xong. Chọn lại file.');
}

export function tepCua(nc: NguCanh, loai: string, doiTuongId: number) {
  return nc.db
    .select({ id: tepDinhKem.id, ten: tepDinhKem.ten, kieu: tepDinhKem.kieu, nhom: tepDinhKem.nhom, luc: tepDinhKem.luc })
    .from(tepDinhKem)
    .where(and(eq(tepDinhKem.loai, loai), eq(tepDinhKem.doiTuongId, doiTuongId)))
    .all();
}
