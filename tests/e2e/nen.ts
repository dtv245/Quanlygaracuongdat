import { type ChildProcess, spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as goc, type Page } from '@playwright/test';

export { expect } from '@playwright/test';

export type MayChu = { diaChi: string; thuMuc: string; datGio(ngay: string, gio: string): void; thuCuoi(): { den: string; noiDung: string } };

const GOC = new URL('../..', import.meta.url);

/** Mỗi kiểm thử có một máy chủ riêng, thư mục dữ liệu riêng và đồng hồ riêng. */
export const test = goc.extend<{ mayChu: MayChu }>({
  mayChu: async ({}, dung) => {
    const thuMuc = mkdtempSync(join(tmpdir(), 'garapro-e2e-'));
    const tepGio = join(thuMuc, 'gio.txt');
    const datGio = (ngay: string, gio: string) => writeFileSync(tepGio, `${ngay}T${gio}:00+07:00`);
    datGio('2026-12-31', '17:15');
    const { tienTrinh, diaChi } = await batMayChu(thuMuc, tepGio);
    const thuCuoi = () => {
      const hop = join(thuMuc, 'thu');
      return JSON.parse(readFileSync(join(hop, readdirSync(hop).toSorted().at(-1) as string), 'utf8'));
    };
    await dung({ diaChi, thuMuc, datGio, thuCuoi });
    await tatMayChu(tienTrinh);
    rmSync(thuMuc, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  },
  baseURL: async ({ mayChu }, dung) => dung(mayChu.diaChi),
});

function batMayChu(thuMuc: string, tepGio: string): Promise<{ tienTrinh: ChildProcess; diaChi: string }> {
  const tienTrinh = spawn(process.execPath, ['apps/server/src/main.ts'], {
    cwd: GOC,
    env: { ...process.env, NODE_ENV: 'test', GARAPRO_DU_LIEU: thuMuc, GARAPRO_CONG: '0', GARAPRO_TEP_GIO: tepGio, GARAPRO_THU_GIA: join(thuMuc, 'thu') },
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

export const MAT_KHAU = { chu: 'mat-khau-chu', keToan: 'mat-khau-ke-toan' };

/** Tạo sẵn hai tài khoản và thông tin gara qua API, để mỗi kịch bản vào thẳng việc của mình. */
export async function taoTaiKhoan(page: Page) {
  const r = page.request;
  await r.post('/api/cai-dat-lan-dau', { data: { ten: 'Chủ gara', tenDangNhap: 'chugara', gmail: 'chu@example.com', matKhau: MAT_KHAU.chu, nhapLai: MAT_KHAU.chu } });
  await lamApi(page, '/nguoi-dung/tao', { ten: 'Nguyễn Thị Hoa', vaiTro: 'ke_toan', tenDangNhap: 'hoakt', gmail: 'hoa.ke.toan@example.com', matKhau: MAT_KHAU.keToan, nhapLai: MAT_KHAU.keToan });
  await lamApi(page, '/cai-dat/gara', { ten: 'Gara Cường Đạt', diaChi: 'Thôn Thổ Hoàng, Xã Ân Thi, Hưng Yên', dienThoai: '0900000888', khoGiay: 'A5' });
}

export async function lamApi(page: Page, duong: string, dl: unknown) {
  const r = await page.request.post(`/api${duong}`, { data: { dl } });
  if (!r.ok()) throw new Error(`${duong}: ${r.status()} ${await r.text()}`);
  return r.json();
}

export async function vaiTro(page: Page, vai: 'chu' | 'keToan') {
  const r = await page.request.post('/api/dang-nhap', { data: { tenDangNhap: vai === 'chu' ? 'chugara' : 'hoakt', matKhau: MAT_KHAU[vai] } });
  if (!r.ok()) throw new Error(await r.text());
}

/** Chọn một mục trong ô chọn của form, tìm ô theo nhãn. */
export async function chon(page: Page, nhan: string, muc: string) {
  const o = page.getByRole('combobox', { name: nhan, exact: true });
  await o.click();
  // Danh sách của ô vừa chọn trước đó có thể đang khép lại, nên tìm đúng danh sách của ô này.
  const ds = page.locator('.ant-select-dropdown').filter({ has: page.locator(`[id="${await o.getAttribute('aria-controls')}"]`) });
  await ds.locator('.ant-select-item-option').filter({ hasText: muc }).first().click();
}

/** Gõ ngày kiểu 31/12/2026 vào ô ngày. */
export async function dienNgay(page: Page, nhan: string, ngay: string) {
  const o = page.getByRole('textbox', { name: nhan, exact: true });
  await o.fill(ngay);
  await o.press('Enter');
}

/** Mở nút Việc khác ở đầu màn Kho rồi chọn một việc. */
export async function viecKhac(page: Page, ten: string) {
  await page.getByRole('button', { name: 'Việc khác', exact: true }).click();
  await page.getByRole('menuitem', { name: ten, exact: true }).click();
}
