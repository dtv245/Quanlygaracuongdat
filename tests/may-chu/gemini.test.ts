import { CAU_AI, CAU_THIEU_KHOA, MO_HINH_AI, MO_HINH_GEMINI } from '@garapro/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { docHangCho } from '../../apps/server/src/nghiepVu/docHoaDon.ts';
import { type AiGia, batAiGia, CHUA_TAI, HOA_DON_PPG, LOI_KHOA_GEMINI } from '../aiGia.ts';
import { type Nen, taoNen } from './so.ts';
import { type MayThu, taoThu } from './thu.ts';

const KHOA = 'AQ.khoa-gia-de-thu-0123456789-WXYZ';
const ANH = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
let ai: AiGia;
let t: MayThu;
let s: Nen;
beforeEach(async () => {
  ai = await batAiGia();
  t = await taoThu(undefined, ai.diaChi);
  s = taoNen(t);
});
afterEach(async () => {
  await t.dong();
  await ai.tat();
});
const dungGemini = (dl: object = {}) => t.lam('chu_gara', '/cai-dat/ai', { bat: true, nguon: 'gemini', khoaGemini: KHOA, ...dl });
const caiDat = () => t.xem('ke_toan', '/cai-dat/ai?thang=2026-12');
const docBien = () => t.tho('POST', '/ai/doc-bien-so', ANH, t.cookie.ke_toan, { 'content-type': 'application/octet-stream' });
const hoi = (chu: string) => t.tho('POST', '/ai/hoi', { tin: [{ vai: 'nguoi', chu }] }, t.cookie.ke_toan);
async function docHoaDon() {
  await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: [await t.taiTep('ke_toan', 'hd.png', ANH)] });
  return choXong();
}
async function choXong(dat = (h: { tinhTrang: string; loi: string | null }) => !['cho_doc', 'dang_doc'].includes(h.tinhTrang) || h.loi !== null) {
  for (;;) {
    const h = (await t.xem('ke_toan', '/hoa-don/cho'))[0];
    if (dat(h)) return h;
    await new Promise((x) => setTimeout(x, 20));
  }
}

it('chưa chọn Gemini thì không gửi gì tới Google, kể cả khi đã lưu khóa', async () => {
  ai.dan(() => ({ json: { bienSo: '89C-112.99' } }));
  expect(await caiDat()).toMatchObject({ nguon: 'ollama', cuoiKhoa: null });
  await docBien();
  await dungGemini();
  await t.lam('chu_gara', '/cai-dat/ai', { bat: true, nguon: 'ollama' });
  expect(await caiDat()).toMatchObject({ nguon: 'ollama', moHinh: MO_HINH_AI, cuoiKhoa: 'WXYZ' });
  await docBien();
  expect(ai.yeuCau).toHaveLength(2);
  expect(ai.gemini).toEqual([]);
});

it('chọn Gemini thì đọc hóa đơn, biển số qua Google: khóa chỉ nằm ở đầu thư, dặn Google không giữ lại, không gọi Ollama', async () => {
  await dungGemini();
  ai.dan(() => ({ json: HOA_DON_PPG, dung: { vao: 3000, ra: 900 } }));
  expect(await docHoaDon()).toMatchObject({ tinhTrang: 'can_sua', soHoaDon: '0002841', tong: 3_115_800 });
  const [g] = ai.gemini;
  expect(g).toMatchObject({ duong: '/v1beta/interactions', khoa: KHOA });
  expect(g?.than).toMatchObject({ model: MO_HINH_GEMINI, store: false, generation_config: { thinking_level: 'low' }, response_format: { type: 'text', mime_type: 'application/json', schema: { type: 'object' } } });
  expect(g?.than.input).toEqual([{ type: 'user_input', content: [{ type: 'image', data: ANH.toString('base64'), mime_type: 'image/png' }, { type: 'text', text: 'Chép hóa đơn này.' }] }]);
  expect(g?.than.system_instruction).toContain('Bạn đọc hóa đơn mua hàng');
  expect(JSON.stringify(g?.than)).not.toContain(KHOA);

  ai.dan(() => ({ json: { bienSo: '89C 11299' } }));
  expect((await docBien()).nd).toEqual({ bienSo: '89C-112.99', gan: null });
  expect(ai.yeuCau).toEqual([]);
  expect(t.db.select().from(b.aiGoi).all().map((x) => [x.viec, x.moHinh, x.vao, x.ra, x.ketQua])).toEqual([['doc_hoa_don', MO_HINH_GEMINI, 3000, 920, 'xong'], ['doc_bien_so', MO_HINH_GEMINI, 1000, 120, 'xong']]);
  expect((await caiDat()).gemini).toEqual({ soLan: 2, token: 5040 });
});

it('trợ lý gọi hàm xem sổ qua Gemini: gửi lại nguyên văn các bước, ghép đúng lần gọi, vẫn chặn số tiền bịa', async () => {
  await dungGemini();
  s.noCu('phai_thu', { khachId: s.k.dung }, 'BH-02', 1_800_000, '2026-12-04');
  ai.dan((_, lan) => (lan === 1 ? { ham: [{ ten: 'khach_con_no', dl: {} }, { ten: 'khong_co_ham_nay', dl: {} }] } : { chu: 'A. Dũng còn nợ 1.800.000 đ.' }));
  const kq = await hoi('ai đang nợ gara');
  expect(kq.nd).toMatchObject({ chu: 'A. Dũng còn nợ 1.800.000 đ.', canhBao: null });
  const [mot, hai] = ai.gemini.map((g) => g.than);
  expect(JSON.stringify(mot.tools)).not.toContain('$schema');
  expect(mot.tools[0]).toMatchObject({ type: 'function', name: expect.any(String), description: expect.any(String), parameters: { type: 'object' } });
  expect(hai.input.map((x: { type: string }) => x.type)).toEqual(['user_input', 'thought', 'function_call', 'function_call', 'function_result', 'function_result']);
  expect(hai.input[1]).toEqual({ type: 'thought', signature: 'chu-ky-1' });
  expect(hai.input[4]).toMatchObject({ name: 'khach_con_no', call_id: 'goi-1-0' });
  expect(hai.input[4].result[0].text).toContain('1.800.000');
  expect(hai.input[5]).toMatchObject({ call_id: 'goi-1-1' });

  ai.dan(() => ({ chu: 'Quỹ còn 9.999.000 đ.' }));
  expect((await hoi('quỹ còn bao nhiêu')).nd.thongBao).toBe('Trợ lý chưa trả lời được câu này. Thử hỏi lại ngắn hơn.');
});

it.each([
  ['khóa sai', LOI_KHOA_GEMINI, CAU_AI.saiKhoa],
  ['khóa sai, theo tài liệu', { ma: 401, nd: { error: { code: 'authentication', message: '' } } }, CAU_AI.saiKhoa],
  ['dự án bị chặn', { ma: 403, nd: { error: { code: 'permission_denied', message: '' } } }, CAU_AI.saiKhoa],
  ['hết tiền', { ma: 402, nd: { error: { code: 'payment_required', message: '' } } }, CAU_AI.hetTien],
  ['hết lượt', { ma: 429, nd: { error: { code: 'quota_exceeded', message: '' } } }, CAU_AI.hetLuot],
  ['không có mô hình', { ma: 404, nd: { error: { code: 'model_not_found', message: '' } } }, CAU_AI.saiMoHinh],
  ['Google đang bận', { ma: 503, nd: null }, CAU_AI.banQua],
])('%s: báo rõ, giữ ảnh hóa đơn lại, hết lỗi thì tự đọc', async (_, loiGemini, cau) => {
  await dungGemini();
  ai.dan(() => ({ loiGemini }));
  expect((await docBien()).nd.thongBao).toBe(cau);
  expect(await docHoaDon()).toMatchObject({ tinhTrang: 'cho_doc', loi: cau });
  ai.dan(() => ({ json: HOA_DON_PPG }));
  docHangCho(t.ht);
  expect(await choXong((h) => h.tinhTrang === 'can_sua')).toMatchObject({ loi: null });
});

it('Google chép lại khóa trong câu báo lỗi thì nhật ký máy chủ vẫn không có khóa', async () => {
  await dungGemini();
  const ghi = vi.spyOn(console, 'error').mockImplementation(() => {});
  ai.dan(() => ({ loiGemini: { ma: 403, nd: { error: { code: 403, status: 'PERMISSION_DENIED', message: `Consumer 'api_key:${KHOA}' has been suspended.` } } } }));
  expect((await docBien()).nd.thongBao).toBe(CAU_AI.saiKhoa);
  const nhatKy = JSON.stringify(ghi.mock.calls);
  ghi.mockRestore();
  expect(nhatKy).toContain('has been suspended');
  expect(nhatKy).not.toContain(KHOA);
});

it('mất internet: nói là mất internet chứ không nói Ollama, ảnh giữ lại', async () => {
  await dungGemini();
  ai.dan(() => ({ cat: true }));
  expect((await docBien()).nd.thongBao).toBe(CAU_AI.matInternet);
  expect(await docHoaDon()).toMatchObject({ tinhTrang: 'cho_doc', loi: CAU_AI.matInternetAnh });
});

it('Google không nhận yêu cầu, hoặc trả lời bị cắt: chuyển sang Chưa đọc được, không gọi lại mãi', async () => {
  await dungGemini();
  ai.dan(() => ({ loiGemini: { ma: 400, nd: { error: { code: 'invalid_request', message: 'x' } } } }));
  expect(await docHoaDon()).toMatchObject({ tinhTrang: 'chua_doc_duoc', loi: CAU_AI.tuChoi });
  ai.dan(() => ({ chu: '{"laHoaDon": tr', dungVi: 'length' }));
  expect((await docBien()).nd.thongBao).toBe(CAU_AI.khongDoc);
  expect(ai.gemini).toHaveLength(2);
});

it('khóa API: chỉ chủ gara nhập, không trả về trình duyệt, không vào nhật ký, để trống là giữ khóa cũ', async () => {
  expect((await t.goi('chu_gara', '/cai-dat/ai', { bat: true, nguon: 'gemini' })).nd.loi).toEqual({ khoaGemini: CAU_THIEU_KHOA });
  expect((await t.goi('ke_toan', '/cai-dat/ai', { bat: true, nguon: 'gemini', khoaGemini: KHOA })).ma).toBe(403);
  await dungGemini();
  await dungGemini({ khoaGemini: '', moHinhGemini: 'gemini-helium' });
  const cd = await caiDat();
  expect(cd).toMatchObject({ nguon: 'gemini', moHinhGemini: 'gemini-helium', cuoiKhoa: 'WXYZ' });
  for (const x of [cd, await t.xem('chu_gara', '/cai-dat'), t.nhatKy()]) expect(JSON.stringify(x)).not.toContain(KHOA.slice(0, -4));
  expect(t.nhatKy().filter((x) => x.viec === 'Sửa cài đặt trợ lý AI').map((x) => x.truocSau)).toEqual([`Bật AI, dùng Google Gemini, mô hình ${MO_HINH_GEMINI}, đổi khóa API Gemini`, 'Bật AI, mô hình gemini-helium']);
  ai.dan(() => ({ json: { bienSo: '89C-112.99' } }));
  await docBien();
  expect(ai.gemini.at(-1)).toMatchObject({ khoa: KHOA, than: { model: 'gemini-helium' } });
});

it('thử kết nối: gọi thật một câu ngắn bằng khóa vừa gõ, hoặc khóa đã lưu. Kế toán không thử được', async () => {
  const thu = (dl: object, ck = t.cookie.chu_gara) => t.tho('POST', '/ai/thu-may', { nguon: 'gemini', ...dl }, ck);
  ai.dan(() => ({ json: { duoc: true } }));
  expect((await thu({})).nd.thongBao).toBe(CAU_AI.saiKhoa);
  expect(ai.gemini).toEqual([]);
  expect((await thu({ khoaGemini: KHOA })).nd).toEqual({ duoc: true });
  expect((await caiDat()).cuoiKhoa).toBeNull();
  await dungGemini();
  expect((await thu({})).nd).toEqual({ duoc: true });
  expect(ai.gemini.map((g) => g.khoa)).toEqual([KHOA, KHOA]);
  expect((await thu({}, t.cookie.ke_toan)).ma).toBe(403);
  ai.dan(() => ({ loiGemini: LOI_KHOA_GEMINI }));
  expect((await thu({ khoaGemini: 'AQ.khoa-sai-0123456789-abc' })).nd.thongBao).toBe(CAU_AI.saiKhoa);
});

it('máy chính chưa tải mô hình, chuyển sang Gemini thì ảnh đang chờ hết câu báo cũ ngay và được đọc luôn', async () => {
  await t.lam('chu_gara', '/cai-dat/ai', { bat: true, moHinh: CHUA_TAI });
  await docHoaDon();
  await docHoaDon();
  const cho = async () => (await t.xem('ke_toan', '/hoa-don/cho')) as { tinhTrang: string; loi: string | null }[];
  await vi.waitFor(async () => expect((await cho()).map((h) => h.loi)).toEqual([CAU_AI.thieuMoHinh, CAU_AI.thieuMoHinh]));
  let tha = () => {};
  const giu = new Promise<void>((x) => { tha = x; });
  ai.dan(async () => { await giu; return { json: HOA_DON_PPG }; });
  await dungGemini();
  expect((await cho()).map((h) => h.loi)).toEqual([null, null]);
  tha();
  // Chờ cả hai ảnh đọc xong hẳn. Ảnh sau vừa chuyển sang đang đọc thì yêu cầu có thể chưa tới Google.
  await vi.waitFor(async () => expect((await cho()).filter((h) => ['cho_doc', 'dang_doc'].includes(h.tinhTrang) || h.loi !== null)).toEqual([]), 10_000);
  expect(await cho()).toHaveLength(2);
  expect(ai.gemini).toHaveLength(2);
  expect(ai.yeuCau.every((y) => y.model === CHUA_TAI)).toBe(true);
});

it('đổi sang Gemini đúng lúc Ollama đang đọc dở rồi hỏng: đọc lại bằng Gemini ngay, không hiện câu báo của Ollama', async () => {
  let hong = () => {};
  const giu = new Promise<void>((x) => { hong = x; });
  ai.dan(async () => { await giu; return { cat: true }; });
  await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: [await t.taiTep('ke_toan', 'hd.png', ANH)] });
  await vi.waitFor(() => expect(ai.yeuCau).toHaveLength(1));
  await dungGemini();
  ai.dan(() => ({ json: HOA_DON_PPG }));
  hong();
  expect(await choXong()).toMatchObject({ tinhTrang: 'can_sua', loi: null });
  expect(ai.gemini).toHaveLength(1);
});
