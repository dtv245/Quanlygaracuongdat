/**
 * Gói phần mềm thành một thư mục chạy được mà không cần cài Node, rồi tạo GaraPro-Setup.exe khi đang ở trên Windows có Inno Setup.
 * Chạy: npm run bo-cai. Biến GARAPRO_PHIEN_BAN đổi số phiên bản, dùng khi thử cài đè.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
import { PHIEN_BAN } from '../apps/server/src/phienBan.ts';

const GOC = fileURLToPath(new URL('..', import.meta.url));
const RA = join(GOC, 'installer', 'ra');
const GOI = join(RA, 'goi');
const win = process.platform === 'win32';
const phienBan = process.env.GARAPRO_PHIEN_BAN ?? PHIEN_BAN;
if (!/^\d+\.\d+\.\d+$/.test(phienBan)) throw new Error(`Số phiên bản không đúng: ${phienBan}`);
const npm = (tham: string[], cwd: string) => execFileSync(win ? 'npm.cmd' : 'npm', tham, { cwd, stdio: 'inherit', shell: win });

rmSync(GOI, { recursive: true, force: true });
mkdirSync(GOI, { recursive: true });

// 1. Giao diện.
npm(['run', 'build'], GOC);
cpSync(join(GOC, 'apps/web/dist'), join(GOI, 'apps/web/dist'), { recursive: true });

// 2. Máy chủ: chuyển sang JavaScript, giữ nguyên cây thư mục để các đường dẫn tương đối vẫn đúng. Thư viện ngoài để riêng.
const goi = await rolldown({ input: join(GOC, 'apps/server/src/main.ts'), platform: 'node', external: (id) => !id.startsWith('.') && !isAbsolute(id) && !id.startsWith('@garapro/') });
await goi.write({ dir: GOI, format: 'esm', preserveModules: true, preserveModulesRoot: GOC, entryFileNames: '[name].js' });
await goi.close();
const tepPhienBan = join(GOI, 'apps/server/src/phienBan.js');
const cu = readFileSync(tepPhienBan, 'utf8');
if (!cu.includes(PHIEN_BAN)) throw new Error('Không thấy số phiên bản trong mã đã gói');
writeFileSync(tepPhienBan, cu.replaceAll(PHIEN_BAN, phienBan));
cpSync(join(GOC, 'apps/server/migrations'), join(GOI, 'apps/server/migrations'), { recursive: true });
writeFileSync(join(GOI, 'package.json'), JSON.stringify({ name: 'garapro', version: phienBan, private: true, type: 'module' }));

// 3. Thư viện: cài đúng phiên bản trong package-lock.json, chỉ phần máy chủ cần.
const TAM = join(RA, 'thu-vien');
rmSync(TAM, { recursive: true, force: true });
for (const t of ['package.json', 'package-lock.json', 'apps/server/package.json', 'apps/web/package.json', 'packages/core/package.json']) {
  mkdirSync(dirname(join(TAM, t)), { recursive: true });
  copyFileSync(join(GOC, t), join(TAM, t));
}
npm(['ci', '--omit=dev', '--ignore-scripts', '--workspace=@garapro/server', '--no-audit', '--no-fund'], TAM);
const thuVien = join(TAM, 'node_modules');
rmSync(join(thuVien, '@garapro'), { recursive: true, force: true });
rmSync(join(thuVien, '.bin'), { recursive: true, force: true });
const sqlite = join(thuVien, 'better-sqlite3');
for (const t of ['deps', 'src']) rmSync(join(sqlite, t), { recursive: true, force: true });
const ban = `${process.platform}-${process.arch}.node`;
for (const t of readdirSync(join(sqlite, 'prebuilds'))) if (t !== ban) rmSync(join(sqlite, 'prebuilds', t));
if (!existsSync(join(sqlite, 'prebuilds', ban))) throw new Error(`Thư viện SQLite không có bản cho ${ban}`);
// pdf.js chỉ cần bản chạy trên Node cùng phông chữ, bảng mã, bộ giải nén ảnh. Bỏ phần cho trình duyệt.
const pdf = join(thuVien, 'pdfjs-dist');
for (const t of ['build', 'web', 'types', 'image_decoders', 'legacy/web', 'legacy/image_decoders']) rmSync(join(pdf, t), { recursive: true, force: true });
for (const t of readdirSync(join(pdf, 'legacy/build'))) if (!/^pdf(\.worker)?\.mjs$/.test(t)) rmSync(join(pdf, 'legacy/build', t));
cpSync(thuVien, join(GOI, 'node_modules'), { recursive: true });
rmSync(TAM, { recursive: true, force: true });

// 4. Node và file khởi động.
copyFileSync(process.execPath, join(GOI, win ? 'node.exe' : 'node'));
const giayPhep = join(dirname(process.execPath), win ? 'LICENSE' : '../LICENSE');
if (existsSync(giayPhep)) copyFileSync(giayPhep, join(GOI, 'node-LICENSE.txt'));
for (const t of ['garapro.mjs', 'garapro.ico']) copyFileSync(join(GOC, 'installer', t), join(GOI, t));

const co = (d: string): number => readdirSync(d, { withFileTypes: true }).reduce((t, x) => t + (x.isDirectory() ? co(join(d, x.name)) : statSync(join(d, x.name)).size), 0);
console.log(`Đã gói phiên bản ${phienBan}, ${Math.round(co(GOI) / 1024 / 1024)} MB: ${GOI}`);

// 5. Tạo bộ cài.
const iscc = [process.env.ISCC, 'C:\\Program Files (x86)\\Inno Setup 6\\ISCC.exe', 'C:\\Program Files\\Inno Setup 6\\ISCC.exe'].find((x) => x && existsSync(x));
if (!iscc) {
  console.log('Máy này không có Inno Setup nên chưa tạo GaraPro-Setup.exe. CI trên Windows tạo file này.');
  process.exit(win ? 1 : 0);
}
execFileSync(iscc, ['/Qp', `/DPhienBan=${phienBan}`, join(GOC, 'installer', 'garapro.iss')], { stdio: 'inherit' });
console.log(`Đã tạo ${join(RA, 'GaraPro-Setup.exe')}, ${Math.round(statSync(join(RA, 'GaraPro-Setup.exe')).size / 1024 / 1024)} MB`);
