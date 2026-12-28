import { type ChildProcess, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as goc, type Page } from '@playwright/test';

export { expect } from '@playwright/test';

export type MayChu = { diaChi: string; thuMuc: string; datGio(ngay: string, gio: string): void };

const GOC = new URL('../..', import.meta.url);

/** Mỗi kiểm thử có một máy chủ riêng, thư mục dữ liệu riêng và đồng hồ riêng. */
export const test = goc.extend<{ mayChu: MayChu }>({
  mayChu: async ({}, dung) => {
    const thuMuc = mkdtempSync(join(tmpdir(), 'garapro-e2e-'));
    const tepGio = join(thuMuc, 'gio.txt');
    const datGio = (ngay: string, gio: string) => writeFileSync(tepGio, `${ngay}T${gio}:00+07:00`);
    datGio('2026-12-31', '17:15');
    const { tienTrinh, diaChi } = await batMayChu(thuMuc, tepGio);
    await dung({ diaChi, thuMuc, datGio });
    await tatMayChu(tienTrinh);
    rmSync(thuMuc, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  },
  baseURL: async ({ mayChu }, dung) => dung(mayChu.diaChi),
});

function batMayChu(thuMuc: string, tepGio: string): Promise<{ tienTrinh: ChildProcess; diaChi: string }> {
  const tienTrinh = spawn(process.execPath, ['apps/server/src/main.ts'], {
    cwd: GOC,
    env: { ...process.env, NODE_ENV: 'test', GARAPRO_DU_LIEU: thuMuc, GARAPRO_CONG: '0', GARAPRO_TEP_GIO: tepGio },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return new Promise((xong, loi) => {
    let ra = '';
    const doc = (d: Buffer) => {
      ra += d.toString();
      const m = /ở (http:\/\/\S+)/.exec(ra);
      if (m) xong({ tienTrinh, diaChi: m[1] as string });
    };
    tienTrinh.stdout?.on('data', doc);
    tienTrinh.stderr?.on('data', doc);
    tienTrinh.on('exit', (ma) => loi(new Error(`Máy chủ tắt sớm (${ma}): ${ra}`)));
  });
}

async function tatMayChu(tienTrinh: ChildProcess) {
  if (tienTrinh.exitCode !== null) return;
  const xong = new Promise((x) => tienTrinh.once('exit', x));
  tienTrinh.kill();
  await xong;
}

/** Chụp ảnh màn hình cho pull request. Chỉ chụp khi có biến CHUP_ANH, để CI không ghi file vào kho mã. */
export async function chup(page: Page, ten: string) {
  if (process.env.CHUP_ANH) await page.screenshot({ path: `docs/anh/${ten}.png`, fullPage: true, animations: 'disabled' });
}
