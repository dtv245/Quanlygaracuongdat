import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Browser, chromium, type Page } from '@playwright/test';
import type { canhTrong } from '../canhCamera.ts';

/** Vẽ một cảnh thành đoạn phim MJPEG cho camera giả của Chromium. Mỗi khung có nhiễu riêng như camera thật, hết phim thì chiếu lại từ đầu. */
export type Phim = (hat: number) => ReturnType<typeof canhTrong>;
const lamPhim = (ve: Phim) => Buffer.concat(Array.from({ length: 6 }, (_, i) => ve(i + 1).toBuffer('image/jpeg', 92)));

/** Đi qua nhiều xe: mỗi cảnh đứng yên vài giây, giữa hai cảnh là lúc đang đi. Phim chạy 30 khung một giây. */
export const phimDiQua = (canh: Phim[], diGiua: Phim, giay = 2.5) => {
  const doan = (ve: Phim, s: number) => { const k = Array.from({ length: 6 }, (_, i) => ve(i + 1).toBuffer('image/jpeg', 92)); return Buffer.concat(Array.from({ length: Math.round(s * 30) }, (_, i) => k[i % 6] as Buffer)); };
  return Buffer.concat(canh.flatMap((ve) => [doan(ve, giay), doan(diGiua, 1)]));
};

/**
 * Trình duyệt riêng có camera giả đang chiếu đoạn phim. Không có phim thì camera có nhưng người dùng bấm Không cho phép.
 * Trình duyệt chung của các kiểm thử khác thì được đặt là máy không có camera, xem playwright.config.ts.
 */
export async function voiCamera(ve: Phim | Buffer | null, lam: (b: Browser) => Promise<void>, them: string[] = []) {
  const thuMuc = mkdtempSync(join(tmpdir(), 'garapro-phim-'));
  const tep = join(thuMuc, 'phim.mjpeg');
  if (ve) writeFileSync(tep, Buffer.isBuffer(ve) ? ve : lamPhim(ve));
  const b = await chromium.launch({
    channel: process.env.PW_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : 'chrome'),
    args: [...them, '--use-fake-device-for-media-stream', ...(ve ? ['--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${tep}`] : ['--deny-permission-prompts'])],
  });
  try {
    await lam(b);
  } finally {
    await b.close();
    rmSync(thuMuc, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

/** Biểu tượng của trang do trình duyệt tự tải, máy chậm thì tải trễ, sau khi đã bắt đầu ghi. */
const BIEU_TUONG = 'GET /bieu-tuong.svg';
/** Ghi mọi yêu cầu trang gửi đi từ lúc gọi, để biết lúc đang dò có gửi gì không. */
export function theoDoi(page: Page): string[] {
  const ds: string[] = [];
  page.on('request', (r) => {
    const goi = `${r.method()} ${new URL(r.url()).pathname}`;
    if (/^https?:/.test(r.url()) && goi !== BIEU_TUONG) ds.push(goi);
  });
  return ds;
}

/** Ghi mọi câu từng hiện trên khung camera. Câu Giữ yên chỉ hiện một giây, máy chậm mà chờ nhìn thấy thì hay bỏ lỡ. */
export async function ghiCau(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate(() => {
    const ds: string[] = [];
    Object.assign(window, { cauDaHien: ds });
    new MutationObserver(() => {
      const c = document.querySelector('.may-anh [role=status]')?.textContent;
      if (c && ds.at(-1) !== c) ds.push(c);
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  return () => page.evaluate(() => (window as unknown as { cauDaHien: string[] }).cauDaHien);
}
