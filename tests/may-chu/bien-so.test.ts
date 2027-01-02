import { CAU_AI } from '@garapro/core';
import { afterEach, beforeEach, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { type AiGia, batAiGia } from '../aiGia.ts';
import { type Nen, taoNen } from './so.ts';
import { type MayThu, taoThu } from './thu.ts';

let ai: AiGia;
let t: MayThu;
let s: Nen;
const ANH = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
beforeEach(async () => {
  ai = await batAiGia();
  t = await taoThu(undefined, ai.diaChi);
  s = taoNen(t);
  t.db.insert(b.xe).values({ bienSo: '89C-112.99', dongXe: 'Toyota Vios', khachId: s.k.dung, taoLuc: 0 } as typeof b.xe.$inferInsert).run();
});
afterEach(async () => {
  await t.dong();
  await ai.tat();
});
const doc = (nd = ANH, ck = t.cookie.ke_toan) => t.tho('POST', '/ai/doc-bien-so', nd, ck, { 'content-type': 'application/octet-stream' });
const doiBien = (bienSo: string | null) => ai.dan(() => ({ json: { bienSo } }));

it('đọc được biển thì viết lại đúng dạng, không ghi gì vào sổ, không lưu ảnh', async () => {
  const truoc = [s.chup(), s.demDong()];
  for (const [doc1, ra] of [['89C 11299', '89C-112.99'], ['30g\n771.08', '30G-771.08'], ['29LD-1234', '29LD-1234']] as const) {
    doiBien(doc1);
    expect((await doc()).nd).toEqual({ bienSo: ra, gan: null });
  }
  expect([s.chup(), s.demDong()]).toEqual(truoc);
  expect(t.db.select().from(b.xe).all()).toHaveLength(1);
  expect(t.db.select().from(b.tepDinhKem).all()).toHaveLength(0);
  expect((await t.xem('ke_toan', '/cai-dat/ai?thang=2026-12')).viec).toEqual([{ viec: 'doc_bien_so', soLan: 3 }]);
});

it('biển lạ mà chỉ khác một ký tự với xe đã có hồ sơ thì nhắc, để không lập hồ sơ trùng', async () => {
  doiBien('89C-112.69');
  expect((await doc()).nd).toEqual({ bienSo: '89C-112.69', gan: { bienSo: '89C-112.99', khach: 'A. Dũng' } });
});

it('không thấy biển, đọc thiếu số, file không phải ảnh: báo gõ tay, không điền bừa', async () => {
  for (const x of [null, '', '89C-112', '0900 000 112', 'TOYOTA']) {
    doiBien(x);
    expect(await doc(), String(x)).toMatchObject({ ma: 422, nd: { thongBao: CAU_AI.khongBien } });
  }
  const n = ai.yeuCau.length;
  expect((await doc(Buffer.from('%PDF-1.4\n%%EOF'))).nd.thongBao).toBe(CAU_AI.khongBien);
  expect((await doc(Buffer.from('\x00\x00\x00\x18ftypheic\x00\x00\x00\x00', 'latin1'))).nd.thongBao).toBe(CAU_AI.heicBien);
  expect((await t.tho('POST', '/ai/doc-bien-so', { tepId: 1 }, t.cookie.ke_toan)).nd.thongBao).toBe(CAU_AI.khongBien);
  expect(ai.yeuCau).toHaveLength(n);
});

it('chỉ gửi ảnh và lời dặn, không gửi tên khách hay biển đã có. Chưa đăng nhập, tắt AI thì không đọc', async () => {
  doiBien('89C-112.99');
  await doc();
  const [yc] = ai.yeuCau;
  expect(yc.messages[1]).toMatchObject({ role: 'user', images: [ANH.toString('base64')] });
  expect(JSON.stringify(yc)).not.toContain('A. Dũng');
  expect((await doc(ANH, '')).ma).toBe(401);
  await t.lam('chu_gara', '/cai-dat/ai', { bat: false });
  expect((await doc()).nd.thongBao).toBe(CAU_AI.tat);
  expect(ai.yeuCau).toHaveLength(1);
});

it('quét ở bãi: đọc xong so luôn với sổ, biển gần giống xe đang ở gara thì hỏi lại, kể cả khi biển đọc nhầm trùng một xe cũ', async () => {
  const r = await t.tho('POST', '/chup/tao-ma', { viec: 'kiem_xe' }, t.cookie.ke_toan);
  const than = { ma: (r.nd.diaChi[0] as string).split('/chup/')[1] };
  const noi = await t.app.inject({ method: 'POST', url: '/api/chup/noi', remoteAddress: '192.168.1.23', payload: than });
  const cookie = String(noi.headers['set-cookie']).split(';')[0] as string;
  const quet = async (bienSo: string) => { doiBien(bienSo); return (await t.app.inject({ method: 'POST', url: '/api/chup/bien-so', remoteAddress: '192.168.1.23', headers: { cookie, 'content-type': 'application/octet-stream' }, payload: ANH })).json(); };
  const { id } = await t.lam('ke_toan', '/tiep-nhan/nhan', { bienSo: '89C-112.99', dongXe: 'Toyota Vios', tenKhach: 'A. Dũng', dienThoai: '0900000112', soKm: 42_850 });
  t.db.insert(b.xe).values({ bienSo: '89C-112.69', dongXe: 'Kia Morning', khachId: s.k.dung, taoLuc: 0 } as typeof b.xe.$inferInsert).run();
  expect(await quet('89C-112.99')).toEqual({ bienSo: '89C-112.99', gan: null, trongSo: { tiepNhanId: id, raTam: false }, lanTruoc: null, moLai: null });
  expect(await quet('89C-112.69')).toMatchObject({ trongSo: null, gan: { bienSo: '89C-112.99' } });
  expect(await quet('30G-771.08')).toMatchObject({ trongSo: null, gan: null });
});
