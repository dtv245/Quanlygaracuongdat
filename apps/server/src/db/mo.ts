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

export function moDuLieu(tep: string, khoa: Buffer) {
  const sqlite = moSqlite(tep, khoa);
  const db = drizzle({ client: sqlite, schema: bang });
  migrate(db, { migrationsFolder: THU_MUC_MIGRATION });
  return { sqlite, db };
}

export type DuLieu = ReturnType<typeof moDuLieu>;
export type Db = DuLieu['db'];
