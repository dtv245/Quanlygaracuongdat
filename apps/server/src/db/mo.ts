import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as bang from './bang.ts';

export const THU_MUC_MIGRATION = process.env.GARAPRO_MIGRATIONS ?? fileURLToPath(new URL('../../migrations', import.meta.url));

/** Mở file SQLite đã mã hóa. Sai khóa hoặc thiếu khóa thì báo lỗi ngay ở đây. */
export function moSqlite(tep: string, khoa: Buffer): Database.Database {
  const sqlite = new Database(tep);
  try {
    sqlite.pragma(`cipher='sqlcipher'`);
    sqlite.pragma(`key="x'${khoa.toString('hex')}'"`);
    sqlite.prepare('SELECT count(*) FROM sqlite_master').get();
    // Ghi xong xuống đĩa rồi mới báo đã lưu, mất điện giữa chừng thì trả lại trạng thái trước.
    sqlite.pragma('journal_mode = WAL');
    sqlite.pragma('synchronous = FULL');
    sqlite.pragma('foreign_keys = ON');
    return sqlite;
  } catch (e) {
    sqlite.close();
    throw e;
  }
}

/** Số bước cập nhật dữ liệu mà phần mềm này biết, và số bước file dữ liệu đã qua. */
export const SO_BUOC = (JSON.parse(readFileSync(join(THU_MUC_MIGRATION, 'meta', '_journal.json'), 'utf8')) as { entries: unknown[] }).entries.length;
export function buocDaQua(sqlite: Database.Database): number {
  if (!sqlite.prepare("SELECT 1 FROM sqlite_master WHERE name = '__drizzle_migrations'").get()) return 0;
  return (sqlite.prepare('SELECT count(*) n FROM __drizzle_migrations').get() as { n: number }).n;
}

/** Phần mềm bản mới có thể đổi cấu trúc dữ liệu. Chép nguyên file cũ ra trước, để bản mới có lỗi thì vẫn quay lại được. */
export function chepTruocCapNhat(tep: string, khoa: Buffer, thuMuc: string): string | null {
  if (!existsSync(tep)) return null;
  const sqlite = moSqlite(tep, khoa);
  try {
    const co = buocDaQua(sqlite);
    if (co > SO_BUOC) throw new Error('Dữ liệu do bản phần mềm mới hơn tạo ra. Cài bản mới nhất rồi mở lại.');
    if (co === 0 || co === SO_BUOC) return null;
    sqlite.pragma('wal_checkpoint(TRUNCATE)');
    mkdirSync(thuMuc, { recursive: true });
    const den = join(thuMuc, `garapro-buoc-${co}.db`);
    copyFileSync(tep, den);
    return den;
  } finally {
    sqlite.close();
  }
}

export function moDuLieu(tep: string, khoa: Buffer) {
  const sqlite = moSqlite(tep, khoa);
  const db = drizzle({ client: sqlite, schema: bang });
  migrate(db, { migrationsFolder: THU_MUC_MIGRATION });
  return { sqlite, db };
}

export type DuLieu = ReturnType<typeof moDuLieu>;
export type Db = DuLieu['db'];
