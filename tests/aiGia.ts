import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

// oxlint-disable-next-line typescript/no-explicit-any -- thân yêu cầu gửi tới Anthropic, kiểm thử tự đọc phần cần
export type YeuCauAi = any;
type TraLoi = { chu?: string; json?: unknown; ham?: { ten: string; dl: unknown }[]; dung?: { vao: number; ra: number }; dungVi?: string; loi?: number; cat?: true };

/**
 * Máy AI giả, nói đúng giao thức của Anthropic qua HTTP. Phần mềm vẫn chạy nguyên bộ thư viện thật, chỉ khác địa chỉ,
 * nên kiểm thử thấy được đúng những gì sẽ gửi ra ngoài.
 */
export async function batAiGia() {
  const yeuCau: YeuCauAi[] = [];
  const khoa: string[] = [];
  let traLoi: (yc: YeuCauAi, lan: number) => TraLoi | Promise<TraLoi> = () => ({ chu: 'Chưa dặn trả lời gì' });
  let so = 0;
  const may = createServer(async (req, tra) => {
    const manh: Buffer[] = [];
    for await (const m of req) manh.push(m as Buffer);
    const loi = (ma: number, type: string) => tra.writeHead(ma, { 'content-type': 'application/json', 'x-should-retry': 'false' }).end(JSON.stringify({ type: 'error', error: { type, message: type } }));
    khoa.push(String(req.headers['x-api-key'] ?? req.headers.authorization ?? '').replace('Bearer ', ''));
    if (khoa.at(-1) !== KHOA_GIA) return loi(401, 'authentication_error');
    if (req.method === 'GET') return tra.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ type: 'model', id: req.url?.split('/').at(-1)?.split('?')[0], display_name: 'Claude', created_at: '2026-12-01T00:00:00Z' }));
    const yc = JSON.parse(Buffer.concat(manh).toString('utf8'));
    yeuCau.push(yc);
    const t = await traLoi(yc, yeuCau.length);
    if (t.cat) return void req.socket.destroy();
    if (t.loi) return loi(t.loi, 'api_error');
    const content = [
      ...(t.json !== undefined || t.chu !== undefined ? [{ type: 'text', text: t.json !== undefined ? JSON.stringify(t.json) : t.chu, citations: null }] : []),
      ...(t.ham ?? []).map((h) => ({ type: 'tool_use', id: `toolu_${++so}`, name: h.ten, input: h.dl })),
    ];
    tra.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({
      id: `msg_${++so}`, type: 'message', role: 'assistant', model: yc.model, content, stop_reason: t.dungVi ?? (t.ham ? 'tool_use' : 'end_turn'), stop_sequence: null,
      usage: { input_tokens: t.dung?.vao ?? 1000, output_tokens: t.dung?.ra ?? 100, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
    }));
  });
  await new Promise<void>((x) => may.listen(0, '127.0.0.1', x));
  return {
    diaChi: `http://127.0.0.1:${(may.address() as AddressInfo).port}`,
    yeuCau,
    khoa,
    dan: (f: typeof traLoi) => void (traLoi = f),
    tat: () => new Promise<void>((x) => { may.closeAllConnections(); may.close(() => x()); }),
  };
}
export type AiGia = Awaited<ReturnType<typeof batAiGia>>;
/** Khóa giả, không phải khóa thật của ai. */
export const KHOA_GIA = 'khoa-gia-de-kiem-thu';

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
