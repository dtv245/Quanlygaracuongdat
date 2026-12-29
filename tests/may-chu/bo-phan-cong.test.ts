import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { type Ban, cong, hang, taoBan } from './ban.ts';

let m: Ban;
beforeEach(async () => void (m = await taoBan()));
afterEach(() => m.t.dong());

it('khách đồng ý xong là lập được đơn bán, không ghi việc nào cho thợ', async () => {
  const g = await m.lap([cong('Gò nắn tai xe trước', 900_000), hang(m.s.h.can, 1_800_000)]);
  await m.duyet(g.id);
  expect((await m.bg(g.id)).trangThai).toBe('da_duyet');
  expect((await m.xem('/don-ban?thang=2026-12')).choDon).toMatchObject([{ id: g.id, tong: 2_700_000 }]);
  expect((await m.taoDon(g.id)).tong).toBe(2_700_000);
  expect(m.t.db.select().from(b.phanCong).all()).toEqual([]);
});

it('phiếu cũ đang làm dở hiện là Khách đã duyệt, việc cũ của thợ vẫn giữ trong dữ liệu', async () => {
  const g = await m.lap([cong('Gò nắn tai xe trước', 900_000)]);
  await m.duyet(g.id);
  const viec = (trangThai: 'cho_lam' | 'dang_lam') => m.t.db.insert(b.phanCong).values({ xeId: 1, baoGiaId: g.id, viec: 'Gò nắn tai xe trước', thoId: m.tho, trangThai, luc: 0, nguoiId: 1 }).run();
  viec('dang_lam');
  viec('cho_lam');
  expect((await m.bg(g.id)).trangThai).toBe('da_duyet');
  const cu = m.t.db.select().from(b.phanCong).all();
  await m.lam('/bao-gia/huy', { id: g.id, lyDo: 'Khách không làm nữa' });
  expect(m.t.db.select().from(b.phanCong).where(eq(b.phanCong.baoGiaId, g.id)).all()).toEqual(cu);
});

it('không còn đường gọi phân công việc', async () => {
  expect((await m.t.tho('GET', '/phan-cong', undefined, m.t.cookie.chu_gara)).ma).toBe(404);
  expect((await m.t.goi('chu_gara', '/phan-cong/luu', { viec: 'Gò nắn', xeId: 1 })).ma).toBe(404);
});

it('không còn chữ Phân công việc, Giao thợ, Thợ dự kiến ở màn nào', () => {
  const thay = ['apps/web/src', 'apps/server/src', 'packages/core/src'].flatMap((goc) =>
    readdirSync(join(import.meta.dirname, '../..', goc), { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && /\.tsx?$/.test(f.name) && !f.name.endsWith('.test.ts'))
      .flatMap((f) => (/phân công|phan-cong|giao thợ|thợ dự kiến|thợ làm lại|ghi chú cho thợ/i.test(readFileSync(join(f.parentPath, f.name), 'utf8')) ? [f.name] : [])),
  );
  expect(thay).toEqual([]);
});
