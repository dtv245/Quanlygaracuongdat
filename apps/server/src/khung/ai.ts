import Anthropic, { APIConnectionError, APIError } from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { CAU_AI, chiPhiAi, type DungAi, ngayCua } from '@garapro/core';
import type { z } from 'zod';
import type { HeThong } from '../app.ts';
import { aiGoi } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { docCaiDat } from '../nghiepVu/caiDat.ts';
import { LoiNghiepVu } from './loi.ts';

export const MO_HINH = 'claude-opus-5-6';
/** Mô hình từ chối vì chính sách thì máy chủ của Anthropic tự chuyển sang mô hình khác, không phải gọi lại. */
export const GOI_CHUNG = { model: MO_HINH, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } satisfies Partial<Anthropic.Beta.Messages.MessageCreateParamsNonStreaming>;

type MaLoiAi = 'tat' | 'thieuKhoa' | 'matMang' | 'saiKhoa' | 'hetTien' | 'banQua' | 'khongDoc';
/** AI không dùng được. Câu báo luôn nói rõ vẫn nhập tay được. */
export class LoiAi extends LoiNghiepVu {
  readonly loai: MaLoiAi;
  constructor(loai: MaLoiAi) {
    super('AI', CAU_AI[loai], { loaiAi: loai }, 503);
    this.loai = loai;
  }
  /** Lỗi sẽ tự hết, nên giữ ảnh lại và đọc sau. */
  get docSau(): boolean {
    return this.loai !== 'khongDoc';
  }
}

export const tinhTrangAi = (db: Db): 'san_sang' | 'tat' | 'thieuKhoa' => {
  const c = docCaiDat(db, 'ai');
  return c?.bat === false ? 'tat' : c?.khoa ? 'san_sang' : 'thieuKhoa';
};

/** Chỉ dùng khóa chủ gara đã nhập, không lấy khóa có sẵn trong biến môi trường của máy. */
export function mayAi(ht: HeThong, khoa?: string): Anthropic {
  if (!khoa) {
    const t = tinhTrangAi(ht.duLieu.db);
    if (t !== 'san_sang') throw new LoiAi(t);
  }
  return new Anthropic({ apiKey: khoa ?? docCaiDat(ht.duLieu.db, 'ai')?.khoa ?? null, authToken: null, timeout: 180_000, baseURL: ht.aiDiaChi ?? 'https://api.anthropic.com' });
}

export function doiLoiAi(e: unknown): LoiNghiepVu {
  if (e instanceof LoiNghiepVu) return e;
  if (e instanceof APIConnectionError) return new LoiAi('matMang');
  if (e instanceof APIError) {
    if (e.status === 401 || e.status === 403) return new LoiAi('saiKhoa');
    if (e.status === 402) return new LoiAi('hetTien');
    if (e.status === 429 || (e.status ?? 500) >= 500) return new LoiAi('banQua');
  }
  console.error('AI', e instanceof Error ? e.message : e);
  return new LoiAi('khongDoc');
}

type Usage = Anthropic.Beta.Messages.BetaUsage;
export const TRONG: DungAi = { vao: 0, ra: 0, ghiNho: 0, docNho: 0 };
export const congDung = (a: DungAi, u: Usage): DungAi => ({ vao: a.vao + u.input_tokens, ra: a.ra + u.output_tokens, ghiNho: a.ghiNho + (u.cache_creation_input_tokens ?? 0), docNho: a.docNho + (u.cache_read_input_tokens ?? 0) });

export type LanGoi = { viec: 'doc_hoa_don' | 'tro_ly' | 'dien_phieu' | 'goi_y_bao_gia' | 'soan_tin'; nguoiId: number | null; hoaDonId?: number };
/** Ghi lại mọi lần gọi, kể cả lần hỏng, vì lần hỏng vẫn có thể tốn tiền. */
export async function ghiLanGoi<T>(ht: HeThong, l: LanGoi, lam: (ghi: (u: Usage, moHinh: string) => void) => Promise<T>): Promise<T> {
  const [luc, dau] = [ht.dongHo(), performance.now()];
  let dung = TRONG;
  let moHinh: string = MO_HINH;
  let ketQua = 'xong';
  try {
    return await lam((u, m) => { dung = congDung(dung, u); moHinh = m; });
  } catch (e) {
    const l2 = doiLoiAi(e);
    ketQua = l2 instanceof LoiAi ? l2.loai : l2.ma;
    throw l2;
  } finally {
    ht.duLieu.db.insert(aiGoi).values({ luc, ngay: ngayCua(luc), viec: l.viec, nguoiId: l.nguoiId, hoaDonId: l.hoaDonId ?? null, moHinh, ...dung, chiPhi: chiPhiAi(dung), matMs: Math.round(performance.now() - dau), ketQua }).run();
  }
}

type HoiCoCau<S extends z.ZodType> = LanGoi & { he: string; noiDung: Anthropic.Beta.Messages.BetaContentBlockParam[]; schema: S; effort: 'low' | 'medium' | 'high' };
/** Hỏi một lần, nhận về đúng dạng dữ liệu đã khai. Trả lời hỏng dạng thì hỏi lại một lần. */
export function hoiCoCau<S extends z.ZodType>(ht: HeThong, h: HoiCoCau<S>): Promise<z.output<S>> {
  return ghiLanGoi(ht, h, async (ghi) => {
    const may = mayAi(ht);
    const dang = betaZodOutputFormat(h.schema);
    // Trả lời bị cắt ngang thì coi như không có, không ném lỗi, để vẫn ghi được chi phí.
    const parse = (chu: string) => { try { return dang.parse(chu); } catch { return null; } };
    for (let lan = 0; lan < 2; lan++) {
      const tra = await may.beta.messages.parse({ ...GOI_CHUNG, max_tokens: 16_000, system: h.he, messages: [{ role: 'user', content: h.noiDung }], output_config: { effort: h.effort, format: { ...dang, parse } } });
      ghi(tra.usage, tra.model);
      if (tra.stop_reason === 'end_turn' && tra.parsed_output !== null) return tra.parsed_output as z.output<S>;
      if (tra.stop_reason !== 'schema_enforcement_failed') break;
    }
    throw new LoiAi('khongDoc');
  });
}

/** Ảnh và PDF cho AI xem. */
export function khoiTep(t: { kieu: string; nd: Buffer }): Anthropic.Beta.Messages.BetaContentBlockParam {
  const data = t.nd.toString('base64');
  if (t.kieu === 'application/pdf') return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } };
  return { type: 'image', source: { type: 'base64', media_type: t.kieu as 'image/jpeg' | 'image/png' | 'image/webp', data } };
}
