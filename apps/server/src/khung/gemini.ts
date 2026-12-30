import { type CachHoi, LoiAi, type TinAi, type TraAi } from './aiChung.ts';

/** Địa chỉ cố định, không cho sửa trong cài đặt, để khóa API và số liệu của gara không bị gửi nhầm chỗ khác. */
const DIA_CHI = 'https://generativelanguage.googleapis.com';
/** Gemini suy nghĩ trước khi trả lời, và phần đó cũng tính vào mức tối đa. Mức sát quá thì câu trả lời bị cắt mất. */
const THEM_SUY_NGHI = 8000;
const HAN = 3 * 60_000;

type Buoc = { type: string; id?: string; name?: string; arguments?: unknown; content?: { type: string; text?: string }[] };
type TraGemini = { status?: string; steps?: Buoc[]; usage?: { total_input_tokens?: number; total_output_tokens?: number; total_thought_tokens?: number } };
type LoiGemini = { error?: { code?: string | number; status?: string; message?: string; details?: { reason?: string }[] } };

/** Tin nhắn của phần mềm đổi sang các bước của Gemini. */
export const thanhBuoc = (tin: readonly TinAi[]): unknown[] =>
  tin.flatMap((t): unknown[] => {
    const chu = t.content ? [{ type: 'text', text: t.content }] : [];
    if (t.role === 'system') return [];
    if (t.role === 'tool') return [{ type: 'function_result', name: t.tool_name, call_id: t.tool_call_id, result: [{ type: 'text', text: t.content }] }];
    if (t.role === 'assistant') return t.buoc ?? [{ type: 'model_output', content: chu }];
    // Ảnh PNG giữ nguyên, còn lại đã được vẽ lại thành JPG.
    return [{ type: 'user_input', content: [...(t.images ?? []).map((data) => ({ type: 'image', data, mime_type: data.startsWith('iVBOR') ? 'image/png' : 'image/jpeg' })), ...chu] }];
  });

/** Zod ghi thêm `$schema` ở đầu khuôn. Tài liệu của Google không nói có nhận mục này không, nên bỏ đi. */
const boSchema = (khuon: object): object => Object.fromEntries(Object.entries(khuon).filter(([k]) => k !== '$schema'));

function loiCua(ma: number, nd: unknown, khoa: string): LoiAi {
  // Khóa sai thì Google trả mã 400 và bọc lỗi trong một mảng, khác với tài liệu.
  const e = ((Array.isArray(nd) ? nd[0] : nd) as LoiGemini | null)?.error;
  // Có câu báo của Google chép lại cả khóa, nên che đi trước khi ghi vào nhật ký máy chủ.
  console.error('Gemini', ma, e?.status ?? e?.code ?? '', String(e?.message ?? '').replaceAll(khoa, '***').slice(0, 300));
  const saiKhoa = e?.details?.some((d) => d.reason === 'API_KEY_INVALID') || e?.status === 'FAILED_PRECONDITION' || e?.code === 'failed_precondition';
  if (saiKhoa || ma === 401 || ma === 403) return new LoiAi('saiKhoa');
  if (ma === 402) return new LoiAi('hetTien');
  if (ma === 404) return new LoiAi('saiMoHinh');
  if (ma === 429) return new LoiAi('hetLuot');
  return new LoiAi(ma >= 500 ? 'banQua' : 'tuChoi');
}

export async function hoiGemini(ch: { khoa: string; moHinh: string; /** Máy giả, chỉ dùng khi kiểm thử. */ diaChi?: string | undefined }, tin: readonly TinAi[], c: CachHoi): Promise<TraAi> {
  const he = tin.filter((t) => t.role === 'system').map((t) => t.content).join('\n\n');
  const hetGio = AbortSignal.timeout(HAN);
  const ngat = c.dung ? AbortSignal.any([hetGio, c.dung]) : hetGio;
  let ma: number;
  let chuTra: string;
  try {
    const tra = await fetch(`${ch.diaChi ?? DIA_CHI}/v1beta/interactions`, {
      method: 'POST', signal: ngat, redirect: 'error',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': ch.khoa },
      body: JSON.stringify({
        // store: false để Google không giữ lại cuộc hỏi đáp cho lần sau.
        model: ch.moHinh, store: false, input: thanhBuoc(tin), ...(he ? { system_instruction: he } : {}),
        ...(c.tools ? { tools: c.tools.map(({ function: { name, description, parameters } }) => ({ type: 'function', name, description, parameters: boSchema(parameters) })) } : {}),
        ...(c.format ? { response_format: { type: 'text', mime_type: 'application/json', schema: c.format } } : {}),
        generation_config: { thinking_level: 'low', max_output_tokens: c.toiDa + THEM_SUY_NGHI },
      }),
    });
    ma = tra.status;
    chuTra = await tra.text();
  } catch {
    throw new LoiAi(c.dung?.aborted ? 'daDung' : hetGio.aborted ? 'quaLau' : 'matInternet');
  }
  let nd: unknown = null;
  try { nd = JSON.parse(chuTra); } catch { /* Không phải JSON thì xét theo mã trả về. */ }
  if (ma !== 200) throw loiCua(ma, nd, ch.khoa);
  const t = (nd ?? {}) as TraGemini;
  const buoc = t.steps ?? [];
  return {
    chu: buoc.flatMap((b) => (b.type === 'model_output' ? (b.content ?? []) : [])).map((k) => (k.type === 'text' ? (k.text ?? '') : '')).join('').trim(),
    cut: t.status === 'incomplete',
    ham: buoc.flatMap((b) => (b.type === 'function_call' && b.name ? [{ ...(b.id ? { id: b.id } : {}), function: { name: b.name, arguments: b.arguments ?? {} } }] : [])),
    dung: { vao: t.usage?.total_input_tokens ?? 0, ra: (t.usage?.total_output_tokens ?? 0) + (t.usage?.total_thought_tokens ?? 0) },
    moHinh: ch.moHinh, buoc,
  };
}

/** Hỏi thật một câu rất ngắn, để biết khóa, mô hình và cách gọi đều dùng được. */
export async function thuGemini(ch: Parameters<typeof hoiGemini>[0]): Promise<void> {
  const format = { type: 'object', properties: { duoc: { type: 'boolean' } }, required: ['duoc'] };
  const { chu } = await hoiGemini(ch, [{ role: 'user', content: 'Đây là câu thử kết nối. Trả về duoc là true.' }], { format, toiDa: 100 });
  if (!chu) throw new LoiAi('tuChoi');
}
