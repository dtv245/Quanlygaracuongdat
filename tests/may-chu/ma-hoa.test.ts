import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { caiDat } from '../../apps/server/src/db/bang.ts';
import { moDuLieu, moSqlite } from '../../apps/server/src/db/mo.ts';
import { docKhoa, ghiKhoa, layKhoa } from '../../apps/server/src/khoa.ts';

let thuMuc: string;
let tep: string;
let tepKhoa: string;
beforeEach(() => {
  thuMuc = mkdtempSync(join(tmpdir(), 'garapro-'));
  tep = join(thuMuc, 'garapro.db');
  tepKhoa = join(thuMuc, 'khoa.bin');
});
afterEach(() => rmSync(thuMuc, { recursive: true, force: true }));

function taoFile() {
  const khoa = layKhoa(tepKhoa, tep);
  const { db, sqlite } = moDuLieu(tep, khoa);
  db.insert(caiDat).values({ khoa: 'ten_gara', giaTri: 'Gara Cường Đạt thử khóa', luc: 1 }).run();
  sqlite.close();
  return khoa;
}

describe('file dữ liệu được mã hóa', () => {
  it('có khóa thì mở lại đọc được đúng dữ liệu', () => {
    taoFile();
    const { db, sqlite } = moDuLieu(tep, layKhoa(tepKhoa, tep));
    expect(db.select().from(caiDat).all()).toEqual([{ khoa: 'ten_gara', giaTri: 'Gara Cường Đạt thử khóa', luc: 1 }]);
    sqlite.close();
  });

  it('thiếu khóa thì không mở được', () => {
    taoFile();
    const d = new Database(tep);
    expect(() => d.prepare('SELECT * FROM cai_dat').all()).toThrow('file is not a database');
    d.close();
  });

  it('sai khóa thì không mở được', () => {
    taoFile();
    expect(() => moSqlite(tep, randomBytes(32))).toThrow('file is not a database');
  });

  it('trong file không thấy chữ nào đọc được, kể cả đầu file SQLite', () => {
    taoFile();
    const nd = readFileSync(tep);
    expect(nd.includes('Gara')).toBe(false);
    expect(nd.includes('cai_dat')).toBe(false);
    expect(nd.subarray(0, 15).toString('latin1')).not.toBe('SQLite format 3');
  });

  it('mất file khóa mà còn dữ liệu thì báo lỗi, không tạo khóa mới đè lên', () => {
    taoFile();
    rmSync(tepKhoa);
    expect(() => layKhoa(tepKhoa, tep)).toThrow('thiếu file khóa');
    expect(existsSync(tepKhoa)).toBe(false);
  });

  it('file khóa bị hỏng thì báo lỗi rõ ràng', () => {
    writeFileSync(tepKhoa, 'hỏng');
    expect(() => docKhoa(tepKhoa)).toThrow('Không đọc được file khóa');
  });

  it('khóa ghi xuống rồi đọc lại đúng, trên Windows được DPAPI bảo vệ', () => {
    const khoa = randomBytes(32);
    ghiKhoa(tepKhoa, khoa);
    expect(docKhoa(tepKhoa).equals(khoa)).toBe(true);
    const nd = JSON.parse(readFileSync(tepKhoa, 'utf8')) as { kieu: string; khoa: string };
    expect(nd.kieu).toBe(process.platform === 'win32' ? 'dpapi' : 'tho');
    if (process.platform === 'win32') expect(nd.khoa).not.toContain(khoa.toString('base64'));
  });
});
