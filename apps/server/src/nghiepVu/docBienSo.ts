import { bienGanGiong, CAU_AI, chuanBienSo } from '@garapro/core';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { khach, xe } from '../db/bang.ts';
import { CANH_ANH_BIEN, hoiCoCau, khoiTep } from '../khung/ai.ts';
import { LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { nhanKieu, TEP_TOI_DA } from './tep.ts';

const BienSoAi = z.object({
  bienSo: z.string().nullable().describe('Biển số đọc được, dòng trên trước rồi đến dòng dưới, ví dụ 89C-112.99. Không thấy biển hoặc có ký tự không đọc rõ thì null.'),
});
const HE = `Bạn đọc biển số ô tô Việt Nam trong ảnh chụp ở gara. Kế toán sẽ so lại với xe trước khi lưu.

- Biển số có 2 chữ số, rồi 1 hoặc 2 chữ cái, rồi 4 hoặc 5 chữ số. Biển có thể nằm trên một dòng hoặc hai dòng.
- Chép đúng từng ký tự thấy trên biển. Ký tự nào không rõ thì trả null, đừng đoán.
- Ảnh có nhiều xe thì đọc biển của xe to nhất, gần nhất.
- Tên đại lý, số điện thoại, chữ dán trên xe không phải là biển số.`;

export type BienDoc = { bienSo: string; /** Xe đã có hồ sơ mà biển chỉ sai, thiếu hoặc thừa một ký tự. */ gan: { bienSo: string; khach: string } | null };
/** Đọc biển số trong một ảnh. Chỉ trả chữ để điền vào form, không ghi gì vào sổ. */
export async function docBienSo(nc: NguCanh, nd: unknown): Promise<BienDoc> {
  const kieu = Buffer.isBuffer(nd) ? nhanKieu(nd) : null;
  if (Buffer.isBuffer(nd) && nd.length > TEP_TOI_DA) throw new LoiNghiepVu('TEP_LON', 'File lớn hơn 10 MB. Chọn file nhỏ hơn.', {}, 422);
  if (kieu === 'image/heic') throw new LoiNghiepVu('AI', CAU_AI.heicBien, {}, 422);
  if (!Buffer.isBuffer(nd) || !kieu?.startsWith('image/')) throw new LoiNghiepVu('AI', CAU_AI.khongBien, {}, 422);
  const kq = await hoiCoCau(nc.ht, { viec: 'doc_bien_so', nguoiId: nc.nguoi.id, he: HE, noiDung: [khoiTep({ kieu, nd }, CANH_ANH_BIEN), { type: 'text', text: 'Biển số xe này là gì?' }], schema: BienSoAi, toiDa: 100 });
  const bienSo = chuanBienSo(kq.bienSo ?? '');
  if (!bienSo) throw new LoiNghiepVu('AI', CAU_AI.khongBien, {}, 422);
  const ds = nc.db.select({ bienSo: xe.bienSo, khach: khach.ten }).from(xe).innerJoin(khach, eq(khach.id, xe.khachId)).all();
  return { bienSo, gan: ds.some((x) => x.bienSo === bienSo) ? null : bienGanGiong(bienSo, ds) };
}
