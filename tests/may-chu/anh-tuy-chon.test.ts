import { afterEach, beforeEach, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { type Ban, cong, hang, taoBan } from './ban.ts';

let m: Ban;
beforeEach(async () => void (m = await taoBan()));
afterEach(() => m.t.dong());

const khongAnh = () => expect(m.t.db.select().from(b.tepDinhKem).all()).toEqual([]);

it('lập báo giá, kể cả khách bảo hiểm, không có ảnh nào vẫn lưu và gửi được, không cảnh báo', async () => {
  const r = await m.t.goi('ke_toan', '/bao-gia/luu', m.baoGia([cong('Gò nắn tai xe trước', 900_000, { aiTra: 'bao_hiem' })], { loaiKhach: 'bao_hiem', congTyBhId: m.s.k.baoViet, soHoSo: 'BV-HY-2612-045', chia: { mucTuTra: 0, tepIds: [] } }));
  expect([r.ma, r.nd.canhBao]).toEqual([200, undefined]);
  await m.lam('/bao-gia/gui', { id: r.nd.id });
  const le = m.baoGia([cong('Gò nắn tai xe trước', 900_000)]);
  expect(await m.lam('/bao-gia/luu', { ...le, tepIds: undefined })).toMatchObject({ tong: 900_000 });
  khongAnh();
});

it('báo phát sinh, giao xe, nhận bảo hành không có ảnh nào vẫn lưu được', async () => {
  const g = await m.lap([cong('Sơn tai xe trước', 1_200_000, { baoHanhThang: 6 })]);
  await m.duyet(g.id);
  const ps = await m.lam('/bao-gia/phat-sinh', { id: g.id, dong: [cong('Thay giá đỡ cản trước', 450_000)], nguoiPhatHienId: m.tho, henXong: '2027-01-03T17:00', moTa: 'Tháo cản ra thấy giá đỡ bên trong bị gãy' });
  expect(ps).toMatchObject({ them: 450_000 });
  await m.duyet(g.id);
  const o = await m.taoDon(g.id);
  const { khoan, dong, don } = await m.don(o.id);
  await m.lam('/don-ban/thu', { donBanId: o.id, dong: [{ khoanId: khoan[0].id, cach: m.s.q.tienMat, soTien: 1_650_000 }] });
  await m.lam('/don-ban/giao-xe', { donBanId: o.id, nguoiNhan: 'A. Dũng', soKm: 42_850, luc: '2026-12-30T09:00', phuTungCu: 'tra_khach' });
  expect(await m.lam('/tiep-nhan/nhan-bao-hanh', { xeId: don.xeId, donBanId: o.id, donBanDongId: dong[0].id, loiGi: 'Sơn phồng một chỗ', aiChiu: 'gara' })).toMatchObject({ so: 'TN-001' });
  khongAnh();
});

it('ảnh tin nhắn khách đồng ý vẫn bắt buộc như cũ', async () => {
  const g = await m.lap([hang(m.s.h.can, 1_800_000)]);
  await m.lam('/bao-gia/gui', { id: g.id });
  const ban = (await m.bg(g.id)).cacBan[0];
  expect(await m.loi('/bao-gia/duyet', { id: g.id, banId: ban.id, dong: [{ id: ban.dong[0].id, dongY: true }], cach: 'zalo', nguoi: 'A. Dũng', luc: '2026-12-30T08:50', henXong: '2027-01-05T17:00', tepIds: [] })).toEqual({ tepIds: 'Thêm ảnh chụp tin nhắn làm bằng chứng' });
});
