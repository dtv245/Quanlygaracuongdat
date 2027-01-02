import { deflateSync } from 'node:zlib';
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Browser, expect, test as goc, type Page } from '@playwright/test';
import { type AiGia, batAiGia } from '../aiGia.ts';

export { expect } from '@playwright/test';

export type MayChu = { diaChi: string; thuMuc: string; /** Máy AI giả của riêng kiểm thử này. */ ai: AiGia; datGio(ngay: string, gio: string): void; thuCuoi(): { den: string; noiDung: string } };

const GOC = new URL('../..', import.meta.url);

/** Mỗi kiểm thử có một máy chủ riêng, thư mục dữ liệu riêng và đồng hồ riêng. */
export const test = goc.extend<{ mayChu: MayChu; /** Một máy thứ hai, chưa cài gì. */ mayKhac: MayChu }>({
  mayChu: async ({}, dung) => motMay(dung),
  mayKhac: async ({}, dung) => motMay(dung),
  baseURL: async ({ mayChu }, dung) => dung(mayChu.diaChi),
});

async function motMay(dung: (m: MayChu) => Promise<void>) {
  const thuMuc = mkdtempSync(join(tmpdir(), 'garapro-e2e-'));
  const tepGio = join(thuMuc, 'gio.txt');
  const datGio = (ngay: string, gio: string) => writeFileSync(tepGio, `${ngay}T${gio}:00+07:00`);
  datGio('2026-12-31', '17:15');
  const ai = await batAiGia();
  const { tienTrinh, diaChi } = await batMayChu(thuMuc, tepGio, ai.diaChi);
  const thuCuoi = () => {
    const hop = join(thuMuc, 'thu');
    return JSON.parse(readFileSync(join(hop, readdirSync(hop).toSorted().at(-1) as string), 'utf8'));
  };
  await dung({ diaChi, thuMuc, ai, datGio, thuCuoi });
  await tatMayChu(tienTrinh);
  await ai.tat();
  rmSync(thuMuc, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

function batMayChu(thuMuc: string, tepGio: string, aiDiaChi: string): Promise<{ tienTrinh: ChildProcess; diaChi: string }> {
  const tienTrinh = spawn(process.execPath, ['apps/server/src/main.ts'], {
    cwd: GOC,
    env: { ...process.env, NODE_ENV: 'test', GARAPRO_DU_LIEU: thuMuc, GARAPRO_CONG: '0', GARAPRO_TEP_GIO: tepGio, GARAPRO_THU_GIA: join(thuMuc, 'thu'), GARAPRO_AI_DIA_CHI: aiDiaChi },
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
export async function chup(page: Page, ten: string, caTrang = true) {
  if (process.env.CHUP_ANH) await page.screenshot({ path: `docs/anh/${ten}.png`, fullPage: caTrang, animations: 'disabled' });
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

/** Mật khẩu 6 số dùng trong các kịch bản. */
export const PIN = '246810';
/** Nhập thẳng vào kho phải có mật khẩu 6 số, nên đặt mật khẩu trước. Gọi lúc đang đăng nhập chủ gara. */
export async function nhapTon(page: Page, dong: unknown[]) {
  await lamApi(page, '/cai-dat/mat-khau-so-du', { matKhauMoi: PIN, nhapLai: PIN });
  await lamApi(page, '/kho/ton-dau', { dong, matKhau: PIN });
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
  // Chờ danh sách trượt ra xong. Bấm lúc nó còn chạy thì Playwright tự cuộn trang để thử lại, danh sách trôi theo và cú bấm trượt.
  await expect(ds).not.toHaveClass(/ant-slide-/);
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

/** Ảnh PNG một màu, để có file thật mà không phải để ảnh khách trong kho mã. */
export function anhMau(ten: string, [r, g, b]: [number, number, number]) {
  const [rong, cao] = [48, 36];
  const crc = (d: Buffer) => { let c = ~0; for (const x of d) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
  const khoi = (loai: string, d: Buffer) => { const t = Buffer.concat([Buffer.from(loai), d]); const dau = Buffer.alloc(4); dau.writeUInt32BE(d.length); const cuoi = Buffer.alloc(4); cuoi.writeUInt32BE(crc(t)); return Buffer.concat([dau, t, cuoi]); };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(rong, 0);
  ihdr.writeUInt32BE(cao, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const dong = Buffer.concat([Buffer.from([0]), ...Array.from({ length: rong }, () => Buffer.from([r, g, b]))]);
  return { name: ten, mimeType: 'image/png', buffer: Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), khoi('IHDR', ihdr), khoi('IDAT', deflateSync(Buffer.concat(Array.from({ length: cao }, () => dong)))), khoi('IEND', Buffer.alloc(0))]) };
}

/** Tải một ảnh lên, trả về mã file để gắn vào phiếu. */
export async function taiAnh(page: Page, tep = anhMau('anh.png', [120, 140, 160])): Promise<number> {
  const r = await page.request.post('/api/tep', { data: tep.buffer, headers: { 'Content-Type': 'application/octet-stream', 'X-Ten-Tep': tep.name } });
  if (!r.ok()) throw new Error(await r.text());
  return (await r.json()).id;
}

/** Xe 89C-112.99 của A. Dũng vào xưởng. */
export const nhanXe = (page: Page) => lamApi(page, '/tiep-nhan/nhan', { bienSo: '89C-112.99', dongXe: 'Toyota Vios', tenKhach: 'A. Dũng', dienThoai: '0900000112', soKm: 42_850 });

/** Hiện mã QR trên máy tính rồi mở đúng đường dẫn đó trên một điện thoại riêng, không đăng nhập. */
export async function moDienThoai(page: Page, browser: Browser, hienMa: () => Promise<void>) {
  // Máy chủ trả về địa chỉ mạng thật của máy đang chạy. Màn hình hiện địa chỉ mẫu, để ảnh chụp không lộ mạng của ai.
  let diaChi: string[] = [];
  await page.route('**/api/chup/tao-ma', async (r) => {
    const tra = await r.fetch();
    const nd = await tra.json();
    diaChi = nd.diaChi;
    await r.fulfill({ response: tra, json: { ...nd, chiMayNay: false, diaChi: [(diaChi.at(-1) as string).replace(/\/\/[^/]+/, '//192.168.1.10:8088')] } });
  });
  await hienMa();
  await expect(page.getByRole('dialog').getByText('192.168.1.10:8088')).toBeVisible();
  const nc = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', reducedMotion: 'reduce', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)' });
  const dt = await nc.newPage();
  const duong = diaChi.at(-1) as string;
  await dt.goto(duong);
  return { dt, nc, duong };
}
