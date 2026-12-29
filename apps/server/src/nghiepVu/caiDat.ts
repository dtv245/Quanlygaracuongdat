import { DIA_CHI_AI, MO_HINH_AI, QUY_TAC_MAC_DINH, type QuyTac, type ThongTinGara } from '@garapro/core';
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
  /** AI chạy bằng Ollama trên máy chính, hoặc Gemini của Google khi chủ gara chọn. Khóa nằm trong file dữ liệu đã mã hóa, không bao giờ gửi về trình duyệt. */
  ai: { bat: boolean; nguon?: 'ollama' | 'gemini'; diaChi?: string; moHinh?: string; moHinhGemini?: string; khoaGemini?: string | null };
  /** Hai nơi để bản sao lưu tự động. Để trống nơi thứ nhất thì dùng thư mục mặc định của máy. */
  sao_luu: { noi1: string | null; noi2: string | null };
  /** Lần sao lưu gần nhất ở từng nơi, và vì sao lần cuối không được. */
  sao_luu_tt: Partial<Record<'noi1' | 'noi2', { duong: string; luc: number | null; ten: string | null; loi: string | null }>>;
  /** Khóa làm từ mật khẩu chủ gara, để 18:00 sao lưu được mà không cần ai gõ mật khẩu. */
  khoa_sao_luu: { nguoiId: number; bamMatKhau: string; muoi: string; khoa: string };
};

const MAC_DINH: Partial<MucCaiDat> = { quy_tac: QUY_TAC_MAC_DINH, ai: { bat: true, diaChi: DIA_CHI_AI, moHinh: MO_HINH_AI }, sao_luu: { noi1: null, noi2: null }, sao_luu_tt: {} };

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
