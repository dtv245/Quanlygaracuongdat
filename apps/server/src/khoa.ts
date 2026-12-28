import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

/**
 * Khóa mở file dữ liệu nằm ở file riêng. Trên Windows khóa được DPAPI bảo vệ, chép sang máy khác thì không mở được.
 * Trên Linux (chỉ dùng lúc phát triển và chạy kiểm thử) khóa để trong file chỉ người chạy đọc được.
 */
type TepKhoa = { kieu: 'dpapi' | 'tho'; khoa: string };

const KICH_BAN = (viec: 'Protect' | 'Unprotect') =>
  `$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;` +
  `$v=[Convert]::FromBase64String([Console]::In.ReadToEnd());` +
  `$e=[Text.Encoding]::UTF8.GetBytes('GaraPro');` +
  `[Console]::Out.Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::${viec}($v,$e,'LocalMachine')))`;

function dpapi(viec: 'Protect' | 'Unprotect', vao: Buffer): Buffer {
  const ra = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', KICH_BAN(viec)], {
    input: vao.toString('base64'),
    windowsHide: true,
    encoding: 'utf8',
  });
  return Buffer.from(ra.trim(), 'base64');
}

export class MatKhoa extends Error {}

export function ghiKhoa(tep: string, khoa: Buffer): void {
  const nd: TepKhoa =
    process.platform === 'win32'
      ? { kieu: 'dpapi', khoa: dpapi('Protect', khoa).toString('base64') }
      : { kieu: 'tho', khoa: khoa.toString('base64') };
  const tam = `${tep}.tam`;
  writeFileSync(tam, JSON.stringify(nd), { mode: 0o600, flush: true });
  renameSync(tam, tep);
}

export function docKhoa(tep: string): Buffer {
  let nd: TepKhoa;
  try {
    nd = JSON.parse(readFileSync(tep, 'utf8')) as TepKhoa;
  } catch (e) {
    throw new MatKhoa(`Không đọc được file khóa ${tep}`, { cause: e });
  }
  let khoa: Buffer;
  try {
    khoa = nd.kieu === 'dpapi' ? dpapi('Unprotect', Buffer.from(nd.khoa, 'base64')) : Buffer.from(nd.khoa, 'base64');
  } catch (e) {
    throw new MatKhoa('File khóa không mở được trên máy này', { cause: e });
  }
  if (khoa.length !== 32) throw new MatKhoa('File khóa bị hỏng');
  return khoa;
}

/** Lấy khóa đã có. Chỉ tạo khóa mới khi chưa có dữ liệu, để không bao giờ khóa mất dữ liệu cũ. */
export function layKhoa(tepKhoa: string, tepDuLieu: string): Buffer {
  if (existsSync(tepKhoa)) return docKhoa(tepKhoa);
  if (existsSync(tepDuLieu)) throw new MatKhoa(`Có file dữ liệu nhưng thiếu file khóa ${tepKhoa}. Hãy chép lại file khóa, hoặc khôi phục từ bản sao lưu.`);
  const khoa = randomBytes(32);
  ghiKhoa(tepKhoa, khoa);
  return khoa;
}
