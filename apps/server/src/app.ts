import { existsSync } from 'node:fs';
import fastifyStatic from '@fastify/static';
import { ngayCua } from '@garapro/core';
import Fastify, { type FastifyInstance } from 'fastify';
import type { CauHinh, DongHo } from './cauHinh.ts';
import type { DuLieu } from './db/mo.ts';

export type HeThong = { cauHinh: CauHinh; duLieu: DuLieu; dongHo: DongHo };

export const PHIEN_BAN = '0.1.0';

export async function taoApp(ht: HeThong): Promise<FastifyInstance> {
  const app = Fastify({ logger: false, bodyLimit: 1024 * 1024 });

  app.addHook('onSend', async (_req, tra) => {
    tra.header('X-Content-Type-Options', 'nosniff');
    tra.header('Referrer-Policy', 'same-origin');
    tra.header('X-Frame-Options', 'SAMEORIGIN');
  });

  app.get('/api/he-thong', async () => ({ phienBan: PHIEN_BAN, homNay: ngayCua(ht.dongHo()) }));

  if (existsSync(ht.cauHinh.thuMucWeb)) {
    await app.register(fastifyStatic, { root: ht.cauHinh.thuMucWeb, index: 'index.html' });
  }
  app.setNotFoundHandler((req, tra) => {
    if (req.method === 'GET' && !req.url.startsWith('/api/') && existsSync(ht.cauHinh.thuMucWeb)) return tra.sendFile('index.html');
    return tra.code(404).send({ thongBao: 'Không có trang này' });
  });

  return app;
}
