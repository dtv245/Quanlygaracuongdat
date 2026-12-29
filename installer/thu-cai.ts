/**
 * Thử bộ cài trên Windows thật: cài, nhập số, tắt ngang, cài đè bản mới, khôi phục, gỡ, cài lại. Chạy trong CI, cần quyền quản trị.
 * node installer/thu-cai.ts <bộ cài bản cũ> <bộ cài bản mới> <số bản cũ>
 */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { request } from 'node:https';
import { networkInterfaces } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { PHIEN_BAN } from '../apps/server/src/phienBan.ts';

const [cu = '', moi = '', banCu = ''] = process.argv.slice(2);
const banMoi = PHIEN_BAN;
const DIA_CHI = 'http://localhost:8088';
// Máy có ổ D thì dữ liệu nằm ở ổ D, không thì ở ổ Windows.
const GOC = `${existsSync('D:\\') ? 'D' : 'C'}:\\GaraPro`;
const RA = resolve('installer/ra/thu');
mkdirSync(RA, { recursive: true });
const MK = 'mat-khau-chu';
const cho = (ms: number) => new Promise((x) => setTimeout(x, ms));
const ps = (lenh: string) => execFileSync('powershell.exe', ['-NoProfile', '-Command', lenh], { encoding: 'utf8' }).trim();
let soBuoc = 0;
const buoc = (ten: string) => console.log(`\n[${++soBuoc}] ${ten}`);

const cai = (tep: string, ten: string) => spawnSync(resolve(tep), ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', `/LOG=${join(RA, `${ten}.log`)}`], { stdio: 'inherit' }).status;
type HeThong = { phienBan: string; chuaCaiDat: boolean; homNay: string };
const heThong = async (): Promise<HeThong | null> => { try { const r = await fetch(`${DIA_CHI}/api/he-thong`); return r.ok ? ((await r.json()) as HeThong) : null; } catch { return null; } };
async function choLen(giay: number): Promise<HeThong> {
  for (let i = 0; i < giay * 2; i++) { const h = await heThong(); if (h) return h; await cho(500); }
  throw new Error(`Sau ${giay} giây phần mềm vẫn chưa chạy`);
}

let cookie = '';
// oxlint-disable-next-line typescript/no-explicit-any -- chỉ để thử, không cần kiểu của từng đường
async function goi(cach: 'GET' | 'POST', duong: string, than?: unknown): Promise<any> {
  const r = await (cach === 'GET' ? fetch(`${DIA_CHI}/api${duong}`, { headers: { cookie } }) : fetch(`${DIA_CHI}/api${duong}`, { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(than) }));
  const ck = r.headers.get('set-cookie');
  if (ck) cookie = ck.split(';')[0] ?? '';
  const nd = await r.json();
  assert.ok(r.ok, `${duong}: ${r.status} ${JSON.stringify(nd)}`);
  return nd;
}
const lam = (duong: string, dl: unknown) => goi('POST', duong, { dl });
const dangNhap = () => goi('POST', '/dang-nhap', { tenDangNhap: 'chugara', matKhau: MK });
const so = async () => {
  const dm = await goi('GET', '/danh-muc');
  return { quy: dm.quy.map((q: { ten: string; soDu: number }) => [q.ten, q.soDu]), kho: dm.matHang.map((m: { ma: string; ton: number }) => [m.ma, m.ton]), no: (await goi('GET', '/cong-no')).map((k: { ten: string; con: number }) => [k.ten, k.con]) };
};
/** Số của tiến trình node đang chạy phần mềm. */
const tienTrinh = () => ps(`(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*garapro.mjs*' }).ProcessId`);

buoc(`Cài bản ${banCu} lên máy chưa có gì`);
assert.equal(cai(cu, 'cai-lan-dau'), 0);
const dau = await choLen(60);
assert.deepEqual([dau.phienBan, dau.chuaCaiDat], [banCu, true]);
assert.deepEqual(JSON.parse(readFileSync('C:\\ProgramData\\GaraPro\\cau-hinh.json', 'utf8')), { duLieu: `${GOC}\\DuLieu`, saoLuu: `${GOC}\\SaoLuu`, cong: 8088, diaChi: '0.0.0.0' });
const chu = ps(`(Get-CimInstance Win32_Process -Filter "ProcessId=${tienTrinh()}" | Invoke-CimMethod -MethodName GetOwner).User`);
assert.equal(chu, 'LOCAL SERVICE');
console.log('Chạy ngầm bằng tài khoản LOCAL SERVICE, không cần ai đăng nhập Windows');
const luat = ps(`$r = Get-NetFirewallRule -DisplayName GaraPro; "$($r.Enabled) $($r.Direction) $($r.Action) $($r.Profile) $(($r | Get-NetFirewallPortFilter).LocalPort) $(($r | Get-NetFirewallAddressFilter).RemoteAddress)"`);
console.log('Tường lửa:', luat);
assert.match(luat, /^True Inbound Allow (Domain, Private|Private, Domain) 8088 8443 LocalSubnet/);
const quyen = execFileSync('icacls', [`${GOC}\\DuLieu`], { encoding: 'utf8' });
assert.doesNotMatch(quyen, /Users|Everyone/);
const lan = Object.values(networkInterfaces()).flat().find((n) => n?.family === 'IPv4' && !n.internal)?.address;
assert.equal((await fetch(`http://${lan}:8088/api/he-thong`)).status, 200);
console.log(`Mở được bằng địa chỉ trong mạng ${lan}, điện thoại dùng địa chỉ này`);

/** Vào cổng HTTPS như điện thoại đã cài chứng chỉ của gara: chỉ tin đúng chứng chỉ đó. */
const layChungChi = async () => Buffer.from(await (await fetch(`${DIA_CHI}/chung-chi/garapro.crt`)).arrayBuffer());
const vaoHttps = (goc: Buffer) => new Promise<number | undefined>((xong, hong) => {
  request({ host: lan, port: 8443, path: '/api/he-thong', ca: [new X509Certificate(goc).toString()], agent: false }, (r) => { r.resume(); xong(r.statusCode); }).on('error', hong).end();
});
buoc('Cổng HTTPS cho điện thoại, chứng chỉ riêng của gara');
const chungChi = await layChungChi();
assert.equal(await vaoHttps(chungChi), 200);
assert.equal(JSON.parse(readFileSync(`${GOC}\\DuLieu\\chung-chi\\khoa.bin`, 'utf8')).kieu, 'dpapi');
console.log(`https://${lan}:8443 mở được khi đã tin chứng chỉ ${new X509Certificate(chungChi).subject.replaceAll('\n', ', ')}`);

buoc('Tạo tài khoản, nhập quỹ, hàng, phiếu mua ghi nợ');
await goi('POST', '/cai-dat-lan-dau', { ten: 'Chủ gara', tenDangNhap: 'chugara', gmail: 'chu@example.com', matKhau: MK, nhapLai: MK });
const nay = dau.homNay;
const quyId = (await lam('/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 25_811_000, tuNgay: nay })).id;
const nccId = (await lam('/ncc/luu', { ten: 'Phụ Tùng Hùng Phát', dienThoai: '0900000321', nhomHang: ['Phụ tùng'], soNgayNo: 30 })).id;
const hangId = (await lam('/mat-hang/luu', { ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', giaVon: 1_250_000, giaBan: 1_800_000 })).id;
const mua = (cachTra: number | 'ghi_no', soLuong: number) => lam('/mua-hang/nhap-nhanh', { nccId, ngayDat: nay, cachTra, hanTra: cachTra === 'ghi_no' ? '2099-01-01' : null, maGiaoDich: '', dong: [{ matHangId: hangId, dvt: 'Cái', soLuong, donGia: 1_250_000, giam: 0 }], tepIds: [] });
await mua('ghi_no', 2000);
const so1 = await so();
assert.deepEqual(so1, { quy: [['Tiền mặt', 25_811_000]], kho: [['PT-01', 2000]], no: [['Phụ Tùng Hùng Phát', 2_500_000]] });

buoc('Mở bằng trình duyệt Edge');
const trinhDuyet = await chromium.launch({ channel: 'msedge' });
const trang = await trinhDuyet.newPage({ viewport: { width: 1440, height: 900 }, locale: 'vi-VN' });
await trang.goto(DIA_CHI);
await trang.getByLabel('Tên đăng nhập', { exact: true }).fill('chugara');
await trang.getByLabel('Mật khẩu', { exact: true }).fill(MK);
await trang.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
await trang.getByText('25.811.000 đ').first().waitFor();
await trang.screenshot({ path: join(RA, 'mo-phan-mem.png') });
await trinhDuyet.close();

buoc('Sao lưu ra thư mục SaoLuu');
const sl = await goi('POST', '/sao-luu/ngay', {});
assert.equal(sl.kq[0].loi, null, JSON.stringify(sl));
assert.equal(sl.kq[0].duong, `${GOC}\\SaoLuu`);
const tepSaoLuu = sl.kq[0].ten as string;
assert.ok(existsSync(join(GOC, 'SaoLuu', tepSaoLuu)));
assert.deepEqual(readdirSync(join(GOC, 'SaoLuu'), { recursive: true }).map(String).filter((x) => /chung-chi|khoa\.bin|\.crt/.test(x)), []);
const usb = await fetch(`${DIA_CHI}/api/sao-luu/noi`, { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ dl: { noi1: null, noi2: 'Q:\\GaraPro' } }) });
assert.equal(((await usb.json()) as { loi: Record<string, string> }).loi.noi2, 'Chưa cắm USB');

buoc('Tắt ngang tiến trình. Windows phải tự bật lại');
const truoc = tienTrinh();
ps(`Stop-Process -Id ${truoc} -Force`);
await cho(1000);
assert.equal(await heThong(), null);
const t0 = Date.now();
await choLen(130);
console.log(`Tự chạy lại sau ${Math.round((Date.now() - t0) / 1000)} giây`);
assert.notEqual(tienTrinh(), truoc);
assert.deepEqual(await so(), so1);

buoc(`Cài đè bản ${banMoi} lúc phần mềm đang chạy`);
await mua(quyId, 1000);
const so2 = await so();
assert.deepEqual(so2.quy, [['Tiền mặt', 24_561_000]]);
assert.equal(cai(moi, 'cai-de'), 0);
assert.deepEqual([(await choLen(60)).phienBan, (await heThong())?.chuaCaiDat], [banMoi, false]);
assert.deepEqual(await so(), so2);
console.log('Cài đè xong, vẫn đăng nhập sẵn, số không đổi:', JSON.stringify(so2));
assert.ok((await layChungChi()).equals(chungChi));
assert.equal(await vaoHttps(chungChi), 200);
console.log('Vẫn là chứng chỉ cũ, điện thoại không phải cài lại');

buoc(`Cài bản ${banCu} đè lên bản ${banMoi} thì bộ cài từ chối`);
assert.notEqual(cai(cu, 'cai-ban-cu'), 0);
assert.equal((await choLen(60)).phienBan, banMoi);

buoc('Khôi phục bản sao lưu, máy chủ tự bật lại');
const kp = await goi('POST', '/khoi-phuc/lam', { nguon: { noi: 'noi1', ten: tepSaoLuu }, matKhau: MK, xacNhan: 'KHOI PHUC' });
assert.match(kp.luuTruoc, /^GaraPro_CuongDat_TruocKhoiPhuc_/);
await cho(1500);
await choLen(60);
await dangNhap();
assert.deepEqual(await so(), so1);
assert.equal(existsSync(join(GOC, 'DuLieu', 'khoi-phuc-cho')), false);

buoc('Gỡ phần mềm thì dữ liệu còn nguyên, cài lại là dùng tiếp');
spawnSync('C:\\Program Files\\GaraPro\\unins000.exe', ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART'], { stdio: 'inherit' });
for (let i = 0; i < 60 && existsSync('C:\\Program Files\\GaraPro\\node.exe'); i++) await cho(500);
assert.equal(existsSync('C:\\Program Files\\GaraPro\\node.exe'), false);
assert.equal(await heThong(), null);
assert.notEqual(spawnSync('schtasks', ['/Query', '/TN', 'GaraPro']).status, 0);
assert.ok(readdirSync(join(GOC, 'DuLieu')).includes('garapro.db'));
assert.equal(cai(moi, 'cai-lai'), 0);
assert.equal((await choLen(60)).chuaCaiDat, false);
assert.deepEqual(await so(), so1);

console.log('\nBộ cài đạt cả các bước trên.');
process.exit(0);
