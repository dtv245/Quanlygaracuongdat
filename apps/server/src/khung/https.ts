import { createServer, type Server } from 'node:https';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { capChungChi, type ChungChiGoc, layGoc } from './chungChi.ts';
import { diaChiMang } from './mang.ts';

/** Cổng HTTPS chạy song song với cổng thường, chỉ để điện thoại dùng được camera trong trang. */
export type CongHttps = { cong: number; goc: ChungChiGoc; /** Địa chỉ mạng vừa đổi thì cấp lại chứng chỉ ngay. */ xemDiaChi: () => void; dong: () => Promise<void> };

const XEM_LAI = 30_000;
const CAP_LAI = 30 * 86_400_000;

/** Không mở được cổng HTTPS thì ghi lại rồi thôi. Phần mềm vẫn chạy ở cổng thường, điện thoại chụp bằng máy ảnh của máy. */
export async function moHttps(o: { thuMuc: string; cong: number; host: string; xuLy: (q: IncomingMessage, t: ServerResponse) => void; layDiaChi?: () => string[] }): Promise<CongHttps | null> {
  const layDiaChi = o.layDiaChi ?? diaChiMang;
  const dangCo = () => [...new Set(['127.0.0.1', ...layDiaChi()])].toSorted();
  let mayChu: Server | undefined;
  try {
    const goc = layGoc(o.thuMuc);
    let diaChi = dangCo();
    let capLuc = Date.now();
    const s = createServer({ ...capChungChi(goc, diaChi), minVersion: 'TLSv1.2' }, o.xuLy);
    mayChu = s;
    await new Promise<void>((xong, hong) => { s.once('error', hong); s.listen(o.cong, o.host, () => { s.off('error', hong); xong(); }); });
    s.on('error', (e) => console.error('Lỗi ở cổng HTTPS', e));
    const xemDiaChi = () => {
      const moi = dangCo();
      if (moi.join() === diaChi.join() && Date.now() - capLuc < CAP_LAI) return;
      s.setSecureContext({ ...capChungChi(goc, moi), minVersion: 'TLSv1.2' });
      [diaChi, capLuc] = [moi, Date.now()];
    };
    const hen = setInterval(xemDiaChi, XEM_LAI);
    hen.unref();
    const d = s.address();
    return {
      cong: typeof d === 'object' && d ? d.port : o.cong,
      goc,
      xemDiaChi,
      dong: async () => { clearInterval(hen); s.closeAllConnections(); await new Promise<void>((xong) => { s.close(() => xong()); }); },
    };
  } catch (e) {
    mayChu?.close();
    console.error(`Không mở được cổng HTTPS ${o.cong}. Điện thoại vẫn chụp được bằng máy ảnh của máy.`, e);
    return null;
  }
}
