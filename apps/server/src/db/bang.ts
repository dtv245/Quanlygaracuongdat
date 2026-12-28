import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Cài đặt chung, mỗi dòng một mục, giá trị là JSON. */
export const caiDat = sqliteTable('cai_dat', {
  khoa: text().primaryKey(),
  giaTri: text('gia_tri', { mode: 'json' }).notNull(),
  luc: integer().notNull(),
});
