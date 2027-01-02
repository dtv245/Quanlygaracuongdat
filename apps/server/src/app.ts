import { existsSync } from 'node:fs';
import cookie from '@fastify/cookie';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import type { CauHinh, DongHo } from './cauHinh.ts';
import type { DuLieu } from './db/mo.ts';
import { duongAi } from './duong/ai.ts';
import { duongChup } from './duong/chup.ts';
import { duongCongKhai } from './duong/congKhai.ts';
import { duongDuLieu } from './duong/duLieu.ts';
import { docExcel } from './khung/excel.ts';
import type { CongHttps } from './khung/https.ts';
import type { HopThu } from './khung/thu.ts';
import { dangKyDuong, traLoi } from './khung/viec.ts';
import './nghiepVu/tatCa.ts';
import { batDocHoaDon } from './nghiepVu/docHoaDon.ts';
import { batSaoLuu } from './nghiepVu/saoLuu.ts';
import { docTep, luuTep, TEP_TOI_DA } from './nghiepVu/tep.ts';
import { nguoiTuYeuCau } from './nghiepVu/phien.ts';

export type HeThong = { cauHinh: CauHinh; duLieu: DuLieu; khoa: Buffer; dongHo: DongHo; guiThu: HopThu; /** Địa chỉ máy AI giả, chỉ dùng khi kiểm thử. */ aiDiaChi?: string | undefined; /** Tắt và bật lại máy chủ trong cùng tiến trình, sau khi đã chuẩn bị xong dữ liệu khôi phục. */ khoiDongLai?: () => void; /** Có khi cổng HTTPS đang chạy. */ https?: CongHttps };

const CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'self'";

export async function taoApp(ht: HeThong): Promise<FastifyInstance> {
  const app = Fastify({ logger: false, bodyLimit: 2 * 1024 * 1024 });
  await app.register(cookie);
  app.addContentTypeParser('application/octet-stream', { parseAs: 'buffer', bodyLimit: TEP_TOI_DA + 1024 }, (_req, nd, xong) => xong(null, nd));

  app.addHook('onSend', async (req, tra) => {
    tra.header('X-Content-Type-Options', 'nosniff');
    tra.header('Referrer-Policy', 'same-origin');
    tra.header('X-Frame-Options', 'SAMEORIGIN');
    // Trang ở cổng thường được hỏi thử cổng HTTPS của chính máy này, ngoài ra không gọi đi đâu.
    const may = ht.https && /^[\w.-]+$/.test(req.hostname) ? ` https://${req.hostname}:${ht.https.cong}` : '';
    tra.header('Content-Security-Policy', `${CSP}; connect-src 'self'${may}`);
    if (req.url.startsWith('/api/') && !tra.hasHeader('Cache-Control')) tra.header('Cache-Control', 'no-store');
  });
  // Trang web khác không gửi lệnh vào phần mềm được.
  app.addHook('onRequest', async (req, tra) => {
    const goc = req.headers.origin;
    if (req.method !== 'GET' && goc && new URL(goc).host !== req.headers.host) return tra.code(403).send({ ma: 'SAI_NGUON', thongBao: 'Yêu cầu đến từ trang khác nên bị chặn' });
  });
  app.setErrorHandler((e, _req, tra) => traLoi(tra, e));

  duongCongKhai(app, ht);
  dangKyDuong(app, ht);
  duongChup(app, ht);
  duongAi(app, ht);
  duongDuLieu(app, ht);
  const tatDoc = batDocHoaDon(ht);
  const tatSaoLuu = batSaoLuu(ht);
  app.addHook('onClose', async () => { tatSaoLuu(); await tatDoc(); });

  app.post('/api/tep', async (req) => {
    const { nguoi } = nguoiTuYeuCau(ht, req);
    return luuTep(ht, nguoi, decodeURIComponent(String(req.headers['x-ten-tep'] ?? 'tep')), req.body as Buffer);
  });
  /** File Excel tồn kho hoặc số đếm: đọc ra bảng rồi bỏ. Người dùng xem lại trên màn hình rồi mới ghi vào kho. */
  app.post('/api/kho/doc-excel', async (req) => {
    nguoiTuYeuCau(ht, req);
    return docExcel(req.body);
  });
  app.get<{ Params: { id: string } }>('/api/tep/:id', async (req, tra) => {
    nguoiTuYeuCau(ht, req);
    const t = docTep(ht, Number(req.params.id));
    return tra
      .type(t.kieu === 'application/xml' ? 'text/plain; charset=utf-8' : t.kieu)
      .header('Cache-Control', 'private, max-age=86400')
      .header('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(t.ten)}`)
      .send(t.nd);
  });

  const coWeb = existsSync(ht.cauHinh.thuMucWeb);
  if (coWeb) await app.register(fastifyStatic, { root: ht.cauHinh.thuMucWeb, index: 'index.html' });
  app.setNotFoundHandler((req, tra) => {
    if (coWeb && req.method === 'GET' && !req.url.startsWith('/api/')) return tra.sendFile('index.html');
    return tra.code(404).send({ ma: 'KHONG_CO', thongBao: 'Không có trang này' });
  });

  return app;
}
