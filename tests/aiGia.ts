import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

// oxlint-disable-next-line typescript/no-explicit-any -- thân yêu cầu gửi tới Ollama, kiểm thử tự đọc phần cần
export type YeuCauAi = any;
type TraLoi = { chu?: string; json?: unknown; ham?: { ten: string; dl: unknown }[]; dung?: { vao: number; ra: number }; dungVi?: string; loi?: number; cat?: true };
/** Tên mô hình mà máy giả coi là chưa tải. */
export const CHUA_TAI = 'mo-hinh-chua-tai';

/** AI chép số tiền của hóa đơn như in trên giấy, ví dụ "1.512.000", chứ không trả về số. */
const nhuIn = (x: unknown): unknown => (typeof x === 'number' ? x.toLocaleString('vi-VN') : Array.isArray(x) ? x.map(nhuIn) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, nhuIn(v)])) : x);
const chuTra = (json: unknown) => JSON.stringify(json && typeof json === 'object' && 'laHoaDon' in json ? nhuIn(json) : json);

/** Máy AI giả, nói đúng giao thức /api/chat và /api/show của Ollama qua HTTP. `yeuCau` là nguyên văn những gì phần mềm gửi đi. */
export async function batAiGia() {
  const yeuCau: YeuCauAi[] = [];
  let traLoi: (yc: YeuCauAi, lan: number) => TraLoi | Promise<TraLoi> = () => ({ chu: 'Chưa dặn trả lời gì' });
  const may = createServer(async (req, tra) => {
    const manh: Buffer[] = [];
    for await (const m of req) manh.push(m as Buffer);
    const nd = (ma: number, than: object) => void tra.writeHead(ma, { 'content-type': 'application/json' }).end(JSON.stringify(than));
    const yc = JSON.parse(Buffer.concat(manh).toString('utf8')) as YeuCauAi;
    if (req.url === '/api/chat') yeuCau.push(yc);
    if (yc.model === CHUA_TAI) return nd(404, { error: `model '${CHUA_TAI}' not found` });
    if (req.url === '/api/show') return nd(200, { capabilities: ['completion', 'vision', 'tools'] });
    if (req.url !== '/api/chat') return nd(404, { error: 'not found' });
    const t = await traLoi(yc, yeuCau.length);
    if (t.cat) return void req.socket.destroy();
    if (t.loi) return nd(t.loi, { error: 'model failed to load' });
    const message = { role: 'assistant', content: t.json !== undefined ? chuTra(t.json) : (t.chu ?? ''), ...(t.ham ? { tool_calls: t.ham.map((h) => ({ function: { name: h.ten, arguments: h.dl } })) } : {}) };
    return nd(200, { model: yc.model, created_at: '2026-12-31T00:00:00Z', message, done: true, done_reason: t.dungVi ?? 'stop', prompt_eval_count: t.dung?.vao ?? 1000, eval_count: t.dung?.ra ?? 100 });
  });
  await new Promise<void>((x) => may.listen(0, '127.0.0.1', x));
  return {
    diaChi: `http://127.0.0.1:${(may.address() as AddressInfo).port}`,
    yeuCau,
    dan: (f: typeof traLoi) => void (traLoi = f),
    tat: () => new Promise<void>((x) => { may.closeAllConnections(); may.close(() => x()); }),
  };
}
export type AiGia = Awaited<ReturnType<typeof batAiGia>>;

const o = <T>(giaTri: T, chac = true) => ({ giaTri, chac });
/** Hóa đơn 0002841 của bản vẽ, như AI đọc ra. */
export const HOA_DON_PPG = {
  laHoaDon: true, nhaCungCap: o('NPP Sơn PPG Chính Hãng'), maSoThue: o('0900000009'), kyHieu: o('1C26TPG'), soHoaDon: o('0002841'), ngayHoaDon: o('2026-12-31'),
  dong: [
    { ten: 'Sơn lót 2K Sikkens', dvt: 'Cái', soLuong: 5, donGia: 302_400, thanhTien: 1_512_000, thueSuat: null, chac: true },
    { ten: 'Bả Matit trét Autowave', dvt: 'Cái', soLuong: 8, donGia: 162_000, thanhTien: 1_296_000, thueSuat: null, chac: true },
    { ten: 'Giấy ráp P240, hộp 100 tờ', dvt: 'Hộp', soLuong: 3, donGia: 102_600, thanhTien: 307_800, thueSuat: null, chac: true },
  ],
  chietKhau: null, tienThue: null, tongThanhToan: o(3_115_800), thieu: [] as string[],
};
/** Đúng như màn 4 của bản vẽ: thiếu một số của mã số thuế, đọc nhầm 8 thành 6. */
export const HOA_DON_PPG_SAI = { ...HOA_DON_PPG, maSoThue: o('090000009', false), dong: HOA_DON_PPG.dong.map((d, i) => (i === 1 ? { ...d, soLuong: 6, chac: false } : d)) };

const thoat = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
/** File XML theo định dạng hóa đơn điện tử của Tổng cục Thuế. */
export function xmlHoaDon(h: { ten: string; mst: string; mau?: string; kyHieu: string; so: string; ngay: string; dong: { ten: string; dvt: string; sl: number; gia: number; tien?: number; thue?: string; tchat?: number }[]; thue?: number; tong: number; tienTe?: string }): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<HDon><DLHDon Id="data"><TTChung><PBan>2.0.1</PBan><THDon>Hóa đơn giá trị gia tăng</THDon><KHMSHDon>${h.mau ?? '1'}</KHMSHDon><KHHDon>${h.kyHieu}</KHHDon><SHDon>${h.so}</SHDon><NLap>${h.ngay}</NLap><DVTTe>${h.tienTe ?? 'VND'}</DVTTe><TGia>1</TGia></TTChung>
<NDHDon><NBan><Ten>${thoat(h.ten)}</Ten><MST>${h.mst}</MST></NBan><NMua><Ten>Gara Cường Đạt</Ten><MST>0900000888</MST></NMua>
<DSHHDVu>${h.dong.map((d, i) => `<HHDVu><TChat>${d.tchat ?? 1}</TChat><STT>${i + 1}</STT><THHDVu>${thoat(d.ten)}</THHDVu><DVTinh>${d.dvt}</DVTinh><SLuong>${d.sl}</SLuong><DGia>${d.gia}</DGia><ThTien>${d.tien ?? d.sl * d.gia}</ThTien><TSuat>${d.thue ?? 'KCT'}</TSuat></HHDVu>`).join('')}</DSHHDVu>
<TToan><TgTThue>${h.thue ?? 0}</TgTThue><TgTTTBSo>${h.tong}</TgTTTBSo></TToan></NDHDon></DLHDon></HDon>`;
}
