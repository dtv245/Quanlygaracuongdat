import { createPrivateKey, createPublicKey, generateKeyPairSync, type KeyObject, randomBytes, sign, verify } from 'node:crypto';
import { CAU_CHOT } from '@garapro/core';
import { desc, eq, isNotNull } from 'drizzle-orm';
import type { HeThong } from '../app.ts';
import { khoaKy } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { LoiNghiepVu } from '../khung/loi.ts';
import { giaiMa, maHoa } from '../khung/maHoa.ts';
import { khoaTuMatKhau } from '../khung/matKhau.ts';
import { docCaiDat, ghiCaiDat } from './caiDat.ts';
import { thuMatKhau } from './phien.ts';

/** Khóa ký đang dùng: khóa mới nhất còn phần bí mật. */
export const khoaDangDung = (db: Db) => db.select().from(khoaKy).where(isNotNull(khoaKy.biMat)).orderBy(desc(khoaKy.id)).get();

/**
 * Tạo khóa ký mới, phần bí mật mã hóa bằng mật khẩu chốt sổ nên không có mật khẩu thì không ký được.
 * Khóa cũ thôi ký, nhưng khóa công khai giữ lại để kiểm tra các ngày đã chốt trước đó.
 */
export function taoKhoaKy(db: Db, nguoiId: number, matKhau: string, luc: number): void {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const muoi = randomBytes(16);
  const biMat = `${muoi.toString('base64')}$${maHoa(khoaTuMatKhau(matKhau, muoi), privateKey.export({ type: 'pkcs8', format: 'der' }), 'khoa_ky')}`;
  db.update(khoaKy).set({ biMat: null }).run();
  db.insert(khoaKy).values({ congKhai: publicKey.export({ type: 'spki', format: 'der' }).toString('base64'), biMat, nguoiId, luc }).run();
}

/** Khóa đã mở bằng mật khẩu, hoặc câu báo để hiện ở ô mật khẩu. */
export type MoKhoaKy = { ky: KeyObject; id: number } | { loi: string };

/** Chạy trước giao dịch, để sai 5 lần thì khóa 5 phút dù việc chốt sổ bị trả lại. */
export function moKhoaKy(ht: HeThong, dl: unknown): MoKhoaKy {
  const matKhau = (dl as { matKhau?: unknown } | null)?.matKhau;
  const k = khoaDangDung(ht.duLieu.db);
  if (!k?.biMat) return { loi: CAU_CHOT.chuaDat };
  if (typeof matKhau !== 'string' || !matKhau) return { loi: CAU_CHOT.saiMatKhau };
  const [muoi = '', goi = ''] = k.biMat.split('$');
  let ky: KeyObject | undefined;
  try {
    thuMatKhau(ht, 'chot_so', () => {
      try {
        ky = createPrivateKey({ key: giaiMa(khoaTuMatKhau(matKhau, Buffer.from(muoi, 'base64')), goi, 'khoa_ky'), format: 'der', type: 'pkcs8' });
        return true;
      } catch {
        return false;
      }
    });
  } catch (e) {
    if (e instanceof LoiNghiepVu) return { loi: e.message };
    throw e;
  }
  return ky ? { ky, id: k.id } : { loi: CAU_CHOT.saiMatKhau };
}

export const kyTen = (ky: KeyObject, nd: Buffer): string => sign(null, nd, ky).toString('base64');

export function dungChuKy(db: Db, khoaId: number | null, nd: Buffer, chuKy: string | null): boolean {
  const k = khoaId === null ? undefined : db.select().from(khoaKy).where(eq(khoaKy.id, khoaId)).get();
  if (!k || !chuKy) return false;
  return verify(null, nd, createPublicKey({ key: Buffer.from(k.congKhai, 'base64'), format: 'der', type: 'spki' }), Buffer.from(chuKy, 'base64'));
}

/** Khóa mã hóa bản chụp. Tạo một lần, nằm trong file dữ liệu đã mã hóa. */
export function khoaBanChup(db: Db, luc: number): Buffer {
  const cu = docCaiDat(db, 'khoa_ban_chup');
  if (cu) return Buffer.from(cu, 'base64');
  const moi = randomBytes(32);
  ghiCaiDat(db, 'khoa_ban_chup', moi.toString('base64'), luc);
  return moi;
}
