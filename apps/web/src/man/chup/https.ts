import { ngayCua } from '@garapro/core';
import { lay } from '../../chung/api.ts';
import { O_NHO_KIEM } from '../xeTrongGara/chung.tsx';
import { layAnh } from './khoAnh.ts';

export type CongHttps = { cong: number | null; tenChungChi: string | null };
export const layCongHttps = () => lay<CongHttps>('/chup/https').catch((): CongHttps => ({ cong: null, tenChungChi: null }));

/** Còn ảnh chưa gửi hoặc dấu kiểm xe cất ở cổng thường. Chuyển cổng thì trình duyệt coi là trang khác và không thấy những thứ đó nữa. */
async function conDoDang(): Promise<boolean> {
  try {
    if ((JSON.parse(localStorage.getItem(O_NHO_KIEM) ?? 'null') as { ngay: string } | null)?.ngay === ngayCua(Date.now())) return true;
  } catch { /* Không đọc được thì cũng không có gì cất ở đó. */ }
  return Boolean((await layAnh())?.trang.length);
}

/**
 * Trình duyệt chỉ cho dùng camera ở trang HTTPS. Điện thoại đã cài chứng chỉ của gara thì chuyển sang cổng HTTPS, chưa cài thì ở lại cổng thường.
 * Trả true khi đang chuyển trang.
 */
export async function sangHttps(): Promise<boolean> {
  const { protocol, hostname, pathname, search, hash } = window.location;
  if (protocol !== 'http:' || window.isSecureContext || (await conDoDang())) return false;
  const { cong } = await layCongHttps();
  if (!cong) return false;
  const goc = `https://${hostname}:${cong}`;
  try {
    await fetch(`${goc}/chung-chi/thu`, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(2500) });
  } catch {
    return false;
  }
  window.location.replace(goc + pathname + search + hash);
  return true;
}
