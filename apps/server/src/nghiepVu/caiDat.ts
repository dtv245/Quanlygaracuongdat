import { QUY_TAC_MAC_DINH, type QuyTac, type ThongTinGara } from '@garapro/core';
import { eq } from 'drizzle-orm';
import { caiDat } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';

/** Các mục cài đặt và kiểu của từng mục. */
export type MucCaiDat = {
  gara: ThongTinGara;
  quy_tac: QuyTac;
  gui_thu: { gmail: string; matKhauUngDung: string };
  /** Khóa mã hóa bản chụp sổ ngày. Nằm trong file dữ liệu đã mã hóa nên đi theo khi sao lưu. */
  khoa_ban_chup: string;
  /** Khóa API nằm trong file dữ liệu đã mã hóa, không bao giờ gửi ra trình duyệt. */
  ai: { bat: boolean; khoa: string | null };
};

const MAC_DINH: Partial<MucCaiDat> = { quy_tac: QUY_TAC_MAC_DINH, ai: { bat: true, khoa: null } };

export function docCaiDat<K extends keyof MucCaiDat>(db: Db, khoa: K): MucCaiDat[K] | null {
  const d = db.select().from(caiDat).where(eq(caiDat.khoa, khoa)).get();
  const mac = MAC_DINH[khoa] ?? null;
  if (!d) return mac;
  return mac && typeof mac === 'object' ? ({ ...mac, ...(d.giaTri as object) } as MucCaiDat[K]) : (d.giaTri as MucCaiDat[K]);
}

export const quyTac = (db: Db): QuyTac => docCaiDat(db, 'quy_tac') as QuyTac;

export function ghiCaiDat<K extends keyof MucCaiDat>(db: Db, khoa: K, giaTri: MucCaiDat[K], luc: number): void {
  db.insert(caiDat).values({ khoa, giaTri, luc }).onConflictDoUpdate({ target: caiDat.khoa, set: { giaTri, luc } }).run();
}
