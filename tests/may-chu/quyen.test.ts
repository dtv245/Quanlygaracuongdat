import { QUY_TAC_MAC_DINH } from '@garapro/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { capSo } from '../../apps/server/src/nghiepVu/soChungTu.ts';
import { ghiCaiDat, quyTac } from '../../apps/server/src/nghiepVu/caiDat.ts';
import { dsViec, dsXem, viec } from '../../apps/server/src/khung/viec.ts';
import { MAT_KHAU, type MayThu, taoThu } from './thu.ts';

// Việc thử: kế toán phải chờ duyệt, có cảnh báo, có cấp số.
viec({
  duong: '/thu/can-duyet',
  ten: 'Việc thử cần duyệt',
  quyen: 'ca_hai',
  schema: z.object({ heSo: z.number(), loi: z.boolean().optional(), canhBao: z.boolean().optional() }),
  lam: (nc, dl) => {
    nc.canDuyet('Đổi hệ số thử.');
    if (dl.canhBao) nc.canhBao({ ma: 'THU', tieuDe: 'Cảnh báo thử', noiDung: 'Số này lạ.', canLyDo: true });
    const so = capSo(nc.db, 'TU');
    ghiCaiDat(nc.db, 'quy_tac', { ...QUY_TAC_MAC_DINH, heSoGiaBan: dl.heSo }, nc.luc);
    if (dl.loi) throw new Error('hỏng giữa chừng');
    return { so };
  },
});

let m: MayThu;
beforeAll(async () => void (m = await taoThu()));
afterAll(() => m.dong());

describe('quyền kiểm tra ở máy chủ', () => {
  it('kế toán gọi thẳng API của chủ gara thì bị từ chối, ở mọi đường', async () => {
    const cuaChu = dsViec().filter((v) => v.quyen === 'chu_gara');
    expect(cuaChu.map((v) => v.duong)).toEqual(expect.arrayContaining(['/nguoi-dung/tao', '/nguoi-dung/sua', '/cai-dat/gara', '/cai-dat/quy-tac', '/cai-dat/gui-thu', '/yeu-cau-duyet/duyet']));
    const truoc = m.nhatKy().length;
    for (const v of cuaChu) {
      const r = await m.goi('ke_toan', v.duong, {}, { duyet: { cho: true } });
      expect(r.ma, v.duong).toBe(403);
      expect(r.nd.ma, v.duong).toBe('KHONG_QUYEN');
    }
    for (const x of dsXem().filter((x) => x.quyen === 'chu_gara')) expect((await m.tho('GET', x.duong, undefined, m.cookie.ke_toan)).ma, x.duong).toBe(403);
    expect(m.nhatKy()).toHaveLength(truoc);
  });

  it('chủ gara gọi thẳng API của kế toán thì bị từ chối', async () => {
    for (const v of dsViec().filter((v) => v.quyen === 'ke_toan')) expect((await m.goi('chu_gara', v.duong)).ma, v.duong).toBe(403);
  });

  it('trang web khác gửi lệnh vào thì bị chặn', async () => {
    const r = await m.app.inject({ method: 'POST', url: '/api/dang-xuat', headers: { cookie: m.cookie.ke_toan as string, origin: 'http://trang-la.example', host: 'gara.local' } });
    expect(r.statusCode).toBe(403);
    await m.xem('ke_toan', '/cai-dat');
  });

  it('kế toán không thấy đủ Gmail của chủ gara, không ai thấy mật khẩu ứng dụng', async () => {
    await m.lam('chu_gara', '/cai-dat/gui-thu', { gmail: 'gui@example.com', matKhauUngDung: 'abcd efgh ijkl mnop' });
    expect(JSON.stringify(await m.xem('ke_toan', '/nguoi-dung'))).not.toContain('chu@example.com');
    expect(JSON.stringify(await m.xem('chu_gara', '/cai-dat'))).not.toContain('abcdefghijklmnop');
    expect(JSON.stringify(m.nhatKy())).not.toContain('abcd');
  });
});

describe('chờ chủ gara duyệt', () => {
  const heSo = () => quyTac(m.db).heSoGiaBan;

  it('kế toán làm việc cần duyệt thì bị giữ lại, chưa ghi gì', async () => {
    const r = await m.goi('ke_toan', '/thu/can-duyet', { heSo: 1500 });
    expect(r.ma).toBe(403);
    expect(r.nd).toMatchObject({ ma: 'CAN_DUYET', canDuyet: ['Đổi hệ số thử.'] });
    expect(heSo()).toBe(1300);
  });

  it('chủ gara nhập mật khẩu ngay trong popup thì ghi luôn, nhật ký có tên người duyệt', async () => {
    expect((await m.goi('ke_toan', '/thu/can-duyet', { heSo: 1500 }, { duyet: { matKhau: 'sai' } })).nd.loi).toEqual({ matKhauChuGara: 'Mật khẩu không đúng' });
    expect(heSo()).toBe(1300);
    await m.lam('ke_toan', '/thu/can-duyet', { heSo: 1500 }, { duyet: { matKhau: MAT_KHAU.chu_gara } });
    expect(heSo()).toBe(1500);
  });

  it('gửi chờ duyệt rồi chủ gara bấm Duyệt thì mới ghi, duyệt lần hai bị chặn', async () => {
    const { choDuyet } = await m.lam('ke_toan', '/thu/can-duyet', { heSo: 1600 }, { duyet: { cho: true } });
    expect(heSo()).toBe(1500);
    expect(await m.xem('chu_gara', '/yeu-cau-duyet')).toMatchObject([{ id: choDuyet, nguoi: 'Nguyễn Thị Hoa', moTa: 'Đổi hệ số thử.' }]);
    await m.lam('chu_gara', '/yeu-cau-duyet/duyet', { id: choDuyet });
    expect(heSo()).toBe(1600);
    expect((await m.goi('chu_gara', '/yeu-cau-duyet/duyet', { id: choDuyet })).ma).toBe(409);
    expect(m.nhatKy().map((d) => d.viec)).toEqual(expect.arrayContaining(['Gửi chủ gara duyệt', 'Duyệt yêu cầu']));
  });

  it('chủ gara từ chối thì không ghi', async () => {
    const { choDuyet } = await m.lam('ke_toan', '/thu/can-duyet', { heSo: 1700 }, { duyet: { cho: true } });
    await m.lam('chu_gara', '/yeu-cau-duyet/tu-choi', { id: choDuyet, lyDo: 'Chưa cần' });
    expect(heSo()).toBe(1600);
    expect((await m.goi('chu_gara', '/yeu-cau-duyet/duyet', { id: choDuyet })).ma).toBe(409);
  });
});

describe('mỗi lần lưu là một giao dịch', () => {
  it('lỗi giữa chừng thì trả lại toàn bộ, kể cả số chứng từ và nhật ký', async () => {
    const truoc = { heSo: quyTac(m.db).heSoGiaBan, so: (await m.xem('chu_gara', '/cai-dat')).soTiepTheo, nk: m.nhatKy().length };
    expect((await m.goi('chu_gara', '/thu/can-duyet', { heSo: 9000, loi: true })).ma).toBe(500);
    expect({ heSo: quyTac(m.db).heSoGiaBan, so: (await m.xem('chu_gara', '/cai-dat')).soTiepTheo, nk: m.nhatKy().length }).toEqual(truoc);
  });

  it('gửi lại cùng một khóa thì trả kết quả cũ, không ghi lần hai', async () => {
    const [a, b] = await Promise.all([m.goi('chu_gara', '/thu/can-duyet', { heSo: 1800 }, { khoa: 'mot-lan' }), m.goi('chu_gara', '/thu/can-duyet', { heSo: 1800 }, { khoa: 'mot-lan' })]);
    expect(a.nd).toEqual(b.nd);
    const c = await m.lam('chu_gara', '/thu/can-duyet', { heSo: 1800 });
    expect(Number(c.so.slice(3))).toBe(Number(a.nd.so.slice(3)) + 1);
  });

  it('cảnh báo thì phải xác nhận kèm lý do mới ghi, và nhật ký ghi người đã chọn làm tiếp', async () => {
    const r = await m.goi('chu_gara', '/thu/can-duyet', { heSo: 1900, canhBao: true });
    expect(r.nd).toMatchObject({ ma: 'CAN_XAC_NHAN', canhBao: [{ ma: 'THU' }] });
    expect((await m.goi('chu_gara', '/thu/can-duyet', { heSo: 1900, canhBao: true }, { xacNhan: { THU: true } })).ma).toBe(409);
    await m.lam('chu_gara', '/thu/can-duyet', { heSo: 1900, canhBao: true }, { xacNhan: { THU: 'Khách quen' } });
    expect(m.nhatKy().at(-1)).toMatchObject({ viec: 'Vẫn làm tiếp: Cảnh báo thử', nguoi: 'Chủ gara', lyDo: 'Khách quen' });
  });

  it('chạy thử thì chỉ báo lỗi và cảnh báo, không ghi gì', async () => {
    const truoc = m.nhatKy().length;
    const r = await m.goi('ke_toan', '/thu/can-duyet', { heSo: 2000, canhBao: true }, { kiemTra: true });
    expect(r.nd).toMatchObject({ loi: {}, canhBao: [{ ma: 'THU' }], canDuyet: ['Đổi hệ số thử.'], xem: { so: expect.any(String) } });
    expect(quyTac(m.db).heSoGiaBan).toBe(1900);
    expect(m.nhatKy()).toHaveLength(truoc);
  });
});

describe('nhật ký', () => {
  it('mọi thay đổi đều có trong nhật ký, việc nào quên ghi thì phần mềm tự ghi', async () => {
    const truoc = m.nhatKy().length;
    await m.lam('chu_gara', '/thu/can-duyet', { heSo: 1300 });
    expect(m.nhatKy().slice(truoc)).toMatchObject([{ viec: 'Việc thử cần duyệt', nguoi: 'Chủ gara', ngay: '2026-12-31' }]);
    await m.lam('chu_gara', '/cai-dat/quy-tac', { ...QUY_TAC_MAC_DINH, nhacNoTruoc: 5 });
    expect(m.nhatKy().at(-1)).toMatchObject({ viec: 'Sửa quy tắc', truocSau: 'nhắc nợ trước hạn: 3 thành 5' });
    const { dong } = await m.xem('ke_toan', '/nhat-ky?tim=nhắc nợ'.replace(/[^\x20-\x7e]/g, encodeURIComponent));
    expect(dong).toHaveLength(1);
  });

  it('không ai sửa hay xóa được nhật ký', () => {
    expect(() => m.sqlite.prepare(`UPDATE nhat_ky SET viec = 'khác'`).run()).toThrow('Nhật ký không sửa được');
    expect(() => m.sqlite.prepare('DELETE FROM nhat_ky').run()).toThrow('Nhật ký không xóa được');
  });
});

describe('thông tin gara và file đính kèm', () => {
  const taiLen = (ten: string, nd: Buffer) =>
    m.app.inject({ method: 'POST', url: '/api/tep', headers: { cookie: m.cookie.chu_gara as string, 'content-type': 'application/octet-stream', 'x-ten-tep': encodeURIComponent(ten) }, payload: nd });
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

  it('báo đúng câu ở từng ô', async () => {
    const r = await m.goi('chu_gara', '/cai-dat/gara', { ten: '', diaChi: 'Hưng Yên', dienThoai: '0912', maSoThue: '12345', khoGiay: null });
    expect(r.nd.loi).toEqual({
      ten: 'Nhập tên gara',
      diaChi: 'Ghi rõ thôn, xã để khách tìm được',
      dienThoai: 'Số điện thoại cần đủ 10 số',
      maSoThue: 'Mới có 5 số. Cần 10, 12 hoặc 13 số.',
      khoGiay: 'Chọn khổ giấy',
    });
  });

  it('logo lưu được, trên đĩa đã mã hóa, đọc lại đúng từng byte', async () => {
    const up = await taiLen('logo gara.png', PNG);
    expect(up.json()).toMatchObject({ kieu: 'image/png', ten: 'logo gara.png' });
    await m.lam('chu_gara', '/cai-dat/gara', { ten: 'Gara Cường Đạt', diaChi: 'Thôn Thổ Hoàng, Xã Ân Thi, Hưng Yên', dienThoai: '0900.000.888', maSoThue: '0900000123', khoGiay: 'A5', logoId: up.json().id });
    const ve = await m.app.inject({ url: `/api/tep/${up.json().id}`, headers: { cookie: m.cookie.ke_toan as string } });
    expect(ve.rawPayload.equals(PNG)).toBe(true);
  });

  it('không nhận file Word và file giả đuôi ảnh', async () => {
    expect((await taiLen('unc.docx', Buffer.from('PK\x03\x04'))).json().thongBao).toBe('Không nhận file Word. Dùng ảnh hoặc PDF.');
    expect((await taiLen('anh.png', Buffer.from('<script>alert(1)</script>'))).statusCode).toBe(422);
    const pdf = await taiLen('logo.pdf', Buffer.from('%PDF-1.4 thu'));
    const r = await m.goi('chu_gara', '/cai-dat/gara', { ten: 'Gara Cường Đạt', diaChi: 'Thôn Thổ Hoàng, Xã Ân Thi', dienThoai: '0900000888', khoGiay: 'A5', logoId: pdf.json().id });
    expect(r.nd.loi).toEqual({ logoId: 'Chỉ nhận PNG hoặc JPG dưới 2 MB' });
  });
});
