import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/** AES-256-GCM. Phần gắn kèm không bí mật nhưng không đổi được, ví dụ ngày của bản chụp. */
export function maHoa(khoa: Buffer, nd: Buffer | string, gan: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', khoa, iv);
  c.setAAD(Buffer.from(gan));
  const ma = Buffer.concat([c.update(nd), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ma]).toString('base64');
}

/** Sai khóa, hoặc nội dung đã bị sửa, thì báo lỗi. */
export function giaiMa(khoa: Buffer, goi: string, gan: string): Buffer {
  const b = Buffer.from(goi, 'base64');
  const d = createDecipheriv('aes-256-gcm', khoa, b.subarray(0, 12));
  d.setAAD(Buffer.from(gan));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]);
}
