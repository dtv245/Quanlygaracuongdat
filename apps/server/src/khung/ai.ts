import { request } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAU_AI, DIA_CHI_AI, type DungAi, laMayNay, MO_HINH_AI, ngayCua, TRANG_AI_TOI_DA } from '@garapro/core';
import { z } from 'zod';
import type { HeThong } from '../app.ts';
import { aiGoi } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { docCaiDat } from '../nghiepVu/caiDat.ts';
import { LoiNghiepVu } from './loi.ts';

/**
 * Bộ nhớ của mô hình cho một lần hỏi, tính bằng token: lời dặn, ảnh và câu trả lời cộng lại. Mọi việc dùng chung một mức,
 * vì đổi mức thì Ollama phải nạp lại mô hình. Mức này tốn thêm khoảng 2,4 GB RAM ngoài 3,3 GB của mô hình.
 */
const BO_NHO = 16_384;
/** Cạnh dài của ảnh gửi đi. Một trang A4 cỡ này tốn khoảng 2.300 token. */
const CANH_ANH = 1800;
/** Ảnh xe chỉ cần thấy chỗ hư, không cần đọc chữ, nên gửi nhỏ hơn và gửi được nhiều hơn. */
export const CANH_ANH_XE = 1000;
/** Ảnh biển số. Đã thử: 1000 thì biển ở xa đọc sai số, 1800 thì không đúng hơn mà chậm hơn. */
export const CANH_ANH_BIEN = 1400;
const PHUT = 60_000;

type MaLoiAi = 'tat' | 'matMang' | 'banQua' | 'quaLau' | 'khongDoc' | 'thieuMoHinh' | 'pdfHong' | 'nhieuTrang';
/** AI không dùng được. Câu báo luôn nói rõ vẫn nhập tay được. */
export class LoiAi extends LoiNghiepVu {
  readonly loai: MaLoiAi;
  constructor(loai: MaLoiAi) {
    super('AI', CAU_AI[loai], { loaiAi: loai }, 503);
    this.loai = loai;
  }
  /** Lỗi sẽ tự hết, nên giữ ảnh lại và đọc sau. Đọc quá lâu thì đọc lại cũng lâu như vậy, nên không tự thử lại. */
  get docSau(): boolean {
    return ['tat', 'matMang', 'banQua', 'thieuMoHinh'].includes(this.loai);
  }
}

export const tinhTrangAi = (db: Db): 'san_sang' | 'tat' => (docCaiDat(db, 'ai')?.bat === false ? 'tat' : 'san_sang');

export type NoiDungAi = { type: 'text'; text: string } | { type: 'pdf'; nd: Buffer } | { type: 'image'; nd: Buffer; canh: number };
type GoiHam = { function: { name: string; arguments: unknown } };
export type TinAi = { role: 'system' | 'user' | 'assistant' | 'tool'; content: string; images?: string[]; tool_name?: string; tool_calls?: GoiHam[] };
type SoToken = { vao: number; ra: number };
export type TraAi = { chu: string; /** Dài quá nên bị cắt giữa chừng. */ cut: boolean; ham: GoiHam[]; dung: SoToken; moHinh: string };

export function cauHinhAi(ht: HeThong) {
  const c = docCaiDat(ht.duLieu.db, 'ai');
  return { diaChi: ht.aiDiaChi ?? c?.diaChi ?? DIA_CHI_AI, moHinh: c?.moHinh ?? MO_HINH_AI };
}

/**
 * Gửi một yêu cầu tới Ollama. Dùng node:http chứ không dùng fetch, vì fetch tự ngắt khi máy chủ chưa trả gì sau 5 phút,
 * mà đọc ảnh bằng CPU có thể lâu hơn.
 */
function gui(diaChi: string, duong: string, than: object, han: number): Promise<{ ma: number; nd: Record<string, unknown> }> {
  // Dữ liệu của gara chỉ được gửi trong máy này, dù địa chỉ trong cài đặt có bị sửa.
  if (!laMayNay(diaChi)) throw new LoiAi('matMang');
  const dung = AbortSignal.timeout(han);
  return new Promise((xong, loi) => {
    const hong = () => loi(new LoiAi(dung.aborted ? 'quaLau' : 'matMang'));
    const yc = request(new URL(duong, diaChi), { method: 'POST', headers: { 'content-type': 'application/json' }, agent: false, signal: dung }, (tra) => {
      const manh: Buffer[] = [];
      tra.on('data', (m: Buffer) => manh.push(m)).on('error', hong).on('end', () => {
        let nd: Record<string, unknown> = {};
        try { nd = JSON.parse(Buffer.concat(manh).toString('utf8')) as Record<string, unknown>; } catch { /* Không phải JSON thì xét theo mã trả về. */ }
        xong({ ma: tra.statusCode ?? 0, nd });
      });
    });
    yc.on('error', hong).end(JSON.stringify(than));
  });
}
function kiemMa(ma: number, nd: Record<string, unknown>) {
  if (ma === 200) return;
  console.error('Ollama', ma, String(nd.error ?? '').slice(0, 300));
  throw new LoiAi(ma === 404 ? 'thieuMoHinh' : ma === 429 || ma >= 500 ? 'banQua' : 'khongDoc');
}

export async function goiChat(ht: HeThong, messages: TinAi[], c: { tools?: unknown[]; format?: unknown; toiDa: number; han?: number; nhietDo?: number }): Promise<TraAi> {
  if (tinhTrangAi(ht.duLieu.db) !== 'san_sang') throw new LoiAi('tat');
  const { diaChi, moHinh } = cauHinhAi(ht);
  const { ma, nd } = await gui(diaChi, '/api/chat', {
    model: moHinh, messages, stream: false, think: false, keep_alive: '10m',
    ...(c.tools ? { tools: c.tools } : {}), ...(c.format ? { format: c.format } : {}),
    options: { temperature: c.nhietDo ?? 0, num_ctx: BO_NHO, num_predict: c.toiDa },
  }, c.han ?? 5 * PHUT);
  kiemMa(ma, nd);
  const t = nd as { model?: string; done_reason?: string; message?: { content?: string; tool_calls?: GoiHam[] }; prompt_eval_count?: number; eval_count?: number };
  return { chu: t.message?.content?.trim() ?? '', cut: t.done_reason === 'length', ham: t.message?.tool_calls ?? [], dung: { vao: t.prompt_eval_count ?? 0, ra: t.eval_count ?? 0 }, moHinh: t.model ?? moHinh };
}

/** Hỏi Ollama xem đã có mô hình chưa. Việc này không chạy mô hình nên trả lời ngay. */
export async function thuMayAi(diaChi: string, moHinh: string): Promise<void> {
  const { ma, nd } = await gui(diaChi, '/api/show', { model: moHinh }, 20_000);
  kiemMa(ma, nd);
}

export function doiLoiAi(e: unknown): LoiNghiepVu {
  if (e instanceof LoiNghiepVu) return e;
  console.error('AI', e instanceof Error ? e.message : e);
  return new LoiAi('khongDoc');
}

export const TRONG: DungAi = { vao: 0, ra: 0, ghiNho: 0, docNho: 0 };
const congDung = (a: DungAi, u: SoToken): DungAi => ({ ...a, vao: a.vao + u.vao, ra: a.ra + u.ra });

export type LanGoi = { viec: 'doc_hoa_don' | 'doc_bien_so' | 'tro_ly' | 'dien_phieu' | 'goi_y_bao_gia' | 'soan_tin'; nguoiId: number | null; hoaDonId?: number };
/** Ghi lại mỗi lần dùng AI: mô hình nào, bao nhiêu token, mất bao lâu. Chạy trên máy gara nên không có chi phí. */
export async function ghiLanGoi<T>(ht: HeThong, l: LanGoi, lam: (ghi: (t: TraAi) => void) => Promise<T>): Promise<T> {
  const [luc, dau] = [ht.dongHo(), performance.now()];
  let dung = TRONG;
  let moHinh = cauHinhAi(ht).moHinh;
  let ketQua = 'xong';
  try {
    return await lam((t) => { dung = congDung(dung, t.dung); moHinh = t.moHinh; });
  } catch (e) {
    const l2 = doiLoiAi(e);
    ketQua = l2 instanceof LoiAi ? l2.loai : l2.ma;
    throw l2;
  } finally {
    ht.duLieu.db.insert(aiGoi).values({ luc, ngay: ngayCua(luc), viec: l.viec, nguoiId: l.nguoiId, hoaDonId: l.hoaDonId ?? null, moHinh, ...dung, chiPhi: 0, matMs: Math.round(performance.now() - dau), ketQua }).run();
  }
}

/** Thư mục có phông chữ, bảng mã và bộ giải nén ảnh đi kèm pdf.js. Thiếu thì chữ không nhúng phông và bản quét bị trắng. */
const thuMucPdf = () => dirname(fileURLToPath(import.meta.resolve('pdfjs-dist/package.json')));
const kemPdf = (ten: string) => `${join(thuMucPdf(), ten)}/`;

/** Vẽ từng trang PDF thành ảnh ngay trên máy này, vì mô hình chỉ nhận ảnh. */
async function anhTuPdf(nd: Buffer): Promise<string[]> {
  const ve = await import('@napi-rs/canvas');
  const chung = globalThis as Record<string, unknown>;
  for (const k of ['DOMMatrix', 'ImageData', 'Path2D'] as const) chung[k] ??= ve[k];
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  // pdf.js không nhận Buffer, phải là Uint8Array.
  const mo = getDocument({ data: new Uint8Array(nd), standardFontDataUrl: kemPdf('standard_fonts'), cMapUrl: kemPdf('cmaps'), wasmUrl: kemPdf('wasm'), verbosity: 0 });
  try {
    const pdf = await mo.promise;
    if (pdf.numPages > TRANG_AI_TOI_DA) throw new LoiAi('nhieuTrang');
    const anh: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const trang = await pdf.getPage(n);
      const goc = trang.getViewport({ scale: 1 });
      const viewport = trang.getViewport({ scale: CANH_ANH / Math.max(goc.width, goc.height) });
      const canvas = ve.createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      await trang.render({ canvas: canvas as never, canvasContext: canvas.getContext('2d') as never, viewport }).promise;
      anh.push(canvas.toBuffer('image/jpeg', 90).toString('base64'));
    }
    return anh;
  } catch (e) {
    if (e instanceof LoiAi) throw e;
    console.error('Mở PDF', e instanceof Error ? e.message : e);
    throw new LoiAi('pdfHong');
  } finally {
    await mo.destroy();
  }
}

/** Thu ảnh về cỡ vừa đủ đọc, vì ảnh gốc của điện thoại sẽ tràn bộ nhớ của mô hình. Ảnh JPG luôn vẽ lại, để ảnh chụp dọc được xoay đúng chiều. */
async function anhNho(nd: Buffer, canh: number): Promise<string> {
  const { createCanvas, loadImage } = await import('@napi-rs/canvas');
  const anh = await loadImage(nd).catch(() => { throw new LoiAi('khongDoc'); });
  const ti = Math.min(1, canh / Math.max(anh.width, anh.height));
  if (ti === 1 && nd[0] === 0x89) return nd.toString('base64');
  const canvas = createCanvas(Math.max(1, Math.round(anh.width * ti)), Math.max(1, Math.round(anh.height * ti)));
  canvas.getContext('2d').drawImage(anh, 0, 0, canvas.width, canvas.height);
  return canvas.toBuffer('image/jpeg', 90).toString('base64');
}

async function tinNguoiDung(noiDung: NoiDungAi[]): Promise<TinAi> {
  const images: string[] = [];
  let trang = 0;
  for (const k of noiDung) {
    if (k.type === 'text') continue;
    const them = k.type === 'pdf' ? await anhTuPdf(k.nd) : [await anhNho(k.nd, k.canh)];
    if (k.type === 'pdf' || k.canh === CANH_ANH) trang += them.length;
    if (trang > TRANG_AI_TOI_DA) throw new LoiAi('nhieuTrang');
    images.push(...them);
  }
  return { role: 'user', content: noiDung.flatMap((k) => (k.type === 'text' ? [k.text] : [])).join('\n'), ...(images.length ? { images } : {}) };
}

type HoiCoCau<S extends z.ZodType> = LanGoi & { he: string; noiDung: NoiDungAi[]; schema: S; toiDa?: number; han?: number };
/** Hỏi AI và nhận về dữ liệu đúng cấu trúc. Sai cấu trúc thì hỏi lại một lần, vẫn sai thì báo để nhập tay. Dài quá bị cắt thì hỏi lại cũng vậy, nên thôi luôn. */
export function hoiCoCau<S extends z.ZodType>(ht: HeThong, h: HoiCoCau<S>): Promise<z.output<S>> {
  return ghiLanGoi(ht, h, async (ghi) => {
    const { $schema: _, ...khuon } = z.toJSONSchema(h.schema, { io: 'input' });
    // Ollama chỉ dùng `format` để ép đúng khuôn, không cho mô hình xem lời mô tả từng ô, nên phải đưa khuôn vào lời dặn.
    const tin: TinAi[] = [{ role: 'system', content: `${h.he}\n\nTrả lời bằng một đối tượng JSON theo khuôn sau, mỗi ô làm đúng phần description:\n${JSON.stringify(khuon)}` }, await tinNguoiDung(h.noiDung)];
    for (let lan = 0; lan < 2; lan++) {
      const tra = await goiChat(ht, tin, { format: khuon, toiDa: h.toiDa ?? 1500, nhietDo: lan ? 0.4 : 0, ...(h.han ? { han: h.han } : {}) });
      ghi(tra);
      let json: unknown = null;
      try { json = JSON.parse(tra.chu); } catch { /* Bị cắt giữa chừng hoặc không phải JSON. */ }
      const kq = h.schema.safeParse(json);
      if (kq.success) return kq.data;
      if (tra.cut) break;
    }
    throw new LoiAi('khongDoc');
  });
}

export const khoiTep = (t: { kieu: string; nd: Buffer }, canh = CANH_ANH): NoiDungAi => (t.kieu === 'application/pdf' ? { type: 'pdf', nd: t.nd } : { type: 'image', nd: t.nd, canh });
