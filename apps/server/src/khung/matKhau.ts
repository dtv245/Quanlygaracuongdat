import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const N = 2 ** 15;
const TUY_CHON = { N, r: 8, p: 1, maxmem: 128 * N * 8 * 2 };

/** Đổi mật khẩu thành khóa 256 bit để mã hóa. */
export const khoaTuMatKhau = (matKhau: string, muoi: Buffer): Buffer => scryptSync(matKhau.normalize('NFC'), muoi, 32, TUY_CHON);

/** Lưu mật khẩu bằng scrypt có muối, không lưu mật khẩu gốc. */
export function bamMatKhau(matKhau: string): string {
  const muoi = randomBytes(16);
  return `scrypt$${muoi.toString('base64')}$${scryptSync(matKhau.normalize('NFC'), muoi, 32, TUY_CHON).toString('base64')}`;
}

const BAM_GIA = bamMatKhau(randomBytes(16).toString('hex'));

/** Không có tài khoản thì vẫn tính như thật, để không lộ tên đăng nhập nào có thật. */
export function dungMatKhau(matKhau: string, bam: string | undefined): boolean {
  const [, muoi, dung] = (bam ?? BAM_GIA).split('$');
  const thu = scryptSync(matKhau.normalize('NFC'), Buffer.from(muoi ?? '', 'base64'), 32, TUY_CHON);
  return timingSafeEqual(thu, Buffer.from(dung ?? '', 'base64')) && bam !== undefined;
}
