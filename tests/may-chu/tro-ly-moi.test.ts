import { CAU_AI, CAU_TRO_LY, CUOC_TOI_DA } from '@garapro/core';
import { createCanvas } from '@napi-rs/canvas';
import { eq } from 'drizzle-orm';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { hamCuaCheDo } from '../../apps/server/src/nghiepVu/troLy.ts';
import { type AiGia, batAiGia, CHUA_TAI, LOI_KHOA_GEMINI, type YeuCauAi } from '../aiGia.ts';
import { type Ban, cong, hang, taoBan, XE } from './ban.ts';

let ai: AiGia;
let m: Ban;
beforeEach(async () => {
  ai = await batAiGia();
  m = await taoBan(undefined, ai.diaChi);
  await m.t.lam('chu_gara', '/cai-dat/ai', { bat: true });
});
afterEach(async () => {
  await m.t.dong();
  await ai.tat();
});

const hoi = (chu: string, tc: Record<string, unknown> = {}, tin: Record<string, unknown> = {}) => m.t.tho('POST', '/ai/hoi', { tin: [{ vai: 'nguoi', chu, ...tin }], ...tc }, m.t.cookie.ke_toan);
const he = (yc: YeuCauAi): string => yc.messages[0].content;
const anh = (canh = 1600) => { const c = createCanvas(canh, canh / 2); c.getContext('2d').fillRect(0, 0, 50, 50); return c.toBuffer('image/jpeg'); };
/** PDF tối thiểu có chừng này trang trắng. */
function pdf(trang: number): Buffer {
  const con = Array.from({ length: trang }, (_, i) => `${i + 3} 0 R`).join(' ');
  return Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count ${trang}/Kids[${con}]>>endobj\n${Array.from({ length: trang }, (_, i) => `${i + 3} 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj`).join('\n')}\ntrailer<</Root 1 0 R>>`);
}

describe('lịch sử trò chuyện', () => {
  const cuoc = (tc: Record<string, unknown> = {}) => ({ id: null, ten: 'Ai còn nợ tiền gara', cheDo: 'tong_hop', nguCanh: null, tin: [{ vai: 'nguoi', chu: 'Ai còn nợ tiền gara?', luc: 1 }, { vai: 'tro_ly', chu: 'Bảo Việt nợ 1.800.000 đ', luc: 2, duLieu: [{ ten: 'khach_con_no' }], danhGia: 'dung' }], ...tc });

  it('lưu, mở lại đủ nội dung, hỏi tiếp không đổi tên, đổi tên, xóa. Không đụng tới sổ, chữ trong cuộc không vào nhật ký', async () => {
    const truoc = [m.s.chup(), m.s.demDong()];
    const { id } = await m.lam('/tro-ly/cuoc/luu', cuoc());
    expect(await m.xem(`/tro-ly/cuoc/chi-tiet?id=${id}`)).toEqual({ ...cuoc(), id });
    m.t.troi(60_000);
    await m.lam('/tro-ly/cuoc/doi-ten', { id, ten: 'Nợ tháng 12' });
    await m.lam('/tro-ly/cuoc/luu', cuoc({ id, ten: 'Tên khác', tin: [...cuoc().tin, { vai: 'nguoi', chu: 'Còn A. Dũng thì sao?', luc: 3 }] }));
    expect(await m.xem('/tro-ly/cuoc')).toEqual([{ id, ten: 'Nợ tháng 12', luc: m.t.ht.dongHo(), ngay: '2026-12-30', cheDo: 'tong_hop', soTin: 3 }]);
    expect([m.s.chup(), m.s.demDong()]).toEqual(truoc);
    await m.lam('/tro-ly/cuoc/xoa', { id });
    expect(await m.xem('/tro-ly/cuoc')).toEqual([]);
    expect((await m.t.goi('ke_toan', '/tro-ly/cuoc/luu', cuoc({ id }))).nd.thongBao).toBe('Không tìm thấy cuộc trò chuyện này');
    // Nhật ký chỉ có việc xóa, không có chữ nào của cuộc trò chuyện.
    const nk = m.t.nhatKy().filter((n) => n.loai === 'ban_nhap');
    expect(nk.map((n) => n.viec)).toEqual(['Xóa cuộc trò chuyện']);
    expect(JSON.stringify(m.t.nhatKy())).not.toMatch(/Bảo Việt nợ|Ai còn nợ|Nợ tháng 12/);
  });

  it('cuộc của ai thì chỉ người đó thấy. Người khác không xem, sửa, đổi tên, xóa được, chủ gara cũng vậy', async () => {
    const { id } = await m.lam('/tro-ly/cuoc/luu', cuoc());
    expect(await m.t.xem('chu_gara', '/tro-ly/cuoc')).toEqual([]);
    expect((await m.t.tho('GET', `/tro-ly/cuoc/chi-tiet?id=${id}`, undefined, m.t.cookie.chu_gara)).ma).toBe(404);
    for (const [duong, dl] of [['luu', cuoc({ id })], ['doi-ten', { id, ten: 'Của tôi' }], ['xoa', { id }]] as const) expect((await m.t.goi('chu_gara', `/tro-ly/cuoc/${duong}`, dl)).ma, duong).toBe(404);
    expect((await m.t.tho('GET', '/tro-ly/cuoc')).ma).toBe(401);
    // Các đường nháp chung ai cũng vào được, nên không được lộ hay đụng tới cuộc trò chuyện.
    expect(await m.t.xem('chu_gara', '/nhap')).toEqual([]);
    expect(await m.t.xem('chu_gara', '/nhap?loai=tro_ly')).toEqual([]);
    expect((await m.t.lam('chu_gara', '/nhap/luu', { id, loai: 'don_ban', ten: 'x', duLieu: {} })).id).not.toBe(id);
    expect((await m.t.goi('chu_gara', '/nhap/luu', { id: null, loai: 'tro_ly', ten: 'x', duLieu: {} })).ma).toBe(404);
    expect((await m.t.goi('chu_gara', '/nhap/xoa', { id })).ma).toBe(404);
    expect((await m.xem(`/tro-ly/cuoc/chi-tiet?id=${id}`)).ten).toBe('Ai còn nợ tiền gara');
  });

  it('tìm theo tên và theo nội dung, gõ không dấu cũng ra. Mỗi người giữ 100 cuộc gần nhất', async () => {
    await m.lam('/tro-ly/cuoc/luu', cuoc());
    await m.lam('/tro-ly/cuoc/luu', cuoc({ ten: 'Tồn kho sơn', tin: [{ vai: 'nguoi', chu: 'Bả Matit còn mấy hộp?', luc: 1 }] }));
    const ten = async (tim: string) => (await m.xem(`/tro-ly/cuoc?tim=${encodeURIComponent(tim)}`)).map((c: { ten: string }) => c.ten);
    expect(await ten('bao viet')).toEqual(['Ai còn nợ tiền gara']);
    expect(await ten('TON KHO')).toEqual(['Tồn kho sơn']);
    expect(await ten('không có đâu')).toEqual([]);
    await m.t.lam('chu_gara', '/tro-ly/cuoc/luu', cuoc({ ten: 'Của chủ gara' }));
    for (let i = 0; i < CUOC_TOI_DA; i++) { m.t.troi(1000); await m.lam('/tro-ly/cuoc/luu', cuoc({ ten: `Cuộc ${i}` })); }
    const ds = await m.xem('/tro-ly/cuoc');
    expect([ds.length, ds[0].ten, ds.at(-1).ten]).toEqual([CUOC_TOI_DA, 'Cuộc 99', 'Cuộc 0']);
    expect((await m.t.xem('chu_gara', '/tro-ly/cuoc')).length).toBe(1);
  }, 30_000);
});

describe('chế độ', () => {
  it('chế độ nào cũng dùng chung một AI, chỉ khác hàm được gọi và lời dặn. Gọi hàm ngoài chế độ thì bị từ chối', async () => {
    for (const cheDo of ['ky_thuat', 'bao_gia', 'kho', 'tai_chinh'] as const) {
      const { ham, dienPhieu } = hamCuaCheDo(cheDo);
      expect(ham.length).toBeGreaterThan(2);
      const lanDau = ai.yeuCau.length;
      ai.dan((yc, lan) => {
        expect(yc.tools.map((x: { function: { name: string } }) => x.function.name)).toEqual([...ham.map((c) => c.ten), ...(dienPhieu ? ['dien_phieu'] : [])]);
        return lan === lanDau + 1 ? { ham: [{ ten: cheDo === 'tai_chinh' ? 'lich_su_kho' : 'dien_phieu', dl: {} }] } : { chu: 'Xong' };
      });
      expect((await hoi('Thử', { cheDo })).nd).toMatchObject({ chu: 'Xong', phieu: null, duLieu: [] });
      expect(JSON.parse(ai.yeuCau.at(-1).messages.at(-1).content)).toEqual({ loi: 'Không có hàm này.' });
    }
    expect((await hoi('Thử', { cheDo: 'che_do_la' })).ma).toBe(422);
  });

  it('kỹ thuật: dặn AI không khẳng định khi chưa kiểm tra và nói rõ không có tài liệu của hãng. Vẫn chặn số tiền bịa', async () => {
    ai.dan(() => ({ chu: 'Có thể do má phanh mòn.' }));
    await hoi('Phanh kêu ken két', { cheDo: 'ky_thuat' });
    expect(he(ai.yeuCau[0])).toContain('không có tài liệu kỹ thuật của hãng');
    expect(he(ai.yeuCau[0])).toContain('Không khẳng định xe hỏng bộ phận nào khi chưa ai kiểm tra trên xe');
    ai.dan(() => ({ chu: 'Thay má phanh hết khoảng 1.500.000 đ.' }));
    expect((await hoi('Thay hết bao nhiêu?', { cheDo: 'ky_thuat' })).ma).toBe(503);
  });

  it('hỏi lại thì cho AI trả lời khác đi, hỏi lần đầu thì không', async () => {
    ai.dan(() => ({ chu: 'Được.' }));
    await hoi('Thử');
    await hoi('Thử', { lamLai: true });
    expect(ai.yeuCau.map((y) => y.options.temperature)).toEqual([0, 0.4]);
  });
});

describe('các hàm tra cứu mới lấy đúng số trên màn', () => {
  it('xe trong gara, bảng giá công, thẻ kho. Gọi trùng thì chỉ trả về một bảng', async () => {
    m.t.db.insert(b.congTho).values([{ ten: 'Gò nắn tai xe trước', nhom: 'go', donGia: 900_000, baoHanhThang: 6 }, { ten: 'Việc cũ', nhom: 'go', donGia: 1, hoatDong: false }]).run();
    await m.lam('/tiep-nhan/nhan', { ...XE, yeuCau: 'Móp cản', tepIds: [] });
    const goi = [{ ten: 'xe_trong_gara', dl: {} }, { ten: 'bang_gia_cong', dl: { tim: 'gò nắn' } }, { ten: 'lich_su_kho', dl: { tim: 'pt-01' } }, { ten: 'bang_gia_cong', dl: { tim: 'gò nắn' } }];
    ai.dan((_, lan) => (lan === 1 ? { ham: goi } : { chu: 'Đây là số liệu.' }));
    const { duLieu, nguon } = (await hoi('Xem giúp')).nd;
    expect(duLieu.map((d: { ten: string }) => d.ten)).toEqual(['xe_trong_gara', 'bang_gia_cong', 'lich_su_kho']);
    expect(duLieu[0].kq).toMatchObject({ so_dong: 1, dong: [{ bien_so: '89C-112.99', xe: 'Toyota Vios', khach: 'A. Dũng', dang_ra_tam: false, no_cu: '0 đ' }] });
    expect(duLieu[1].kq).toEqual({ so_dong: 1, dong: [{ viec: 'Gò nắn tai xe trước', nhom: 'Gò', don_gia: '900.000 đ', bao_hanh: '6 tháng' }] });
    expect(duLieu[2].kq).toMatchObject({ so_mon_khop: 1, mon: [{ ma: 'PT-01', dang_con: '3', gan_nhat: [{ ngay: '01/12/2026', nhap: '3', xuat: null, con_lai: '3' }] }] });
    expect(nguon.map((n: { duong: string }) => n.duong)).toEqual(['/xe-trong-gara', '/cai-dat/gia-cong', '/kho']);
  });
});

describe('khách, xe, phiếu đang làm việc', () => {
  const chon = (loai: string, id: number, vai: 'ke_toan' | 'chu_gara' = 'ke_toan') => m.t.tho('GET', `/ai/ngu-canh?loai=${loai}&id=${id}`, undefined, m.t.cookie[vai]);
  async function motDon() {
    const g = await m.lap([hang(m.s.h.can, 1_800_000), cong('Gò nắn tai xe trước', 900_000)]);
    await m.duyet(g.id);
    return { g, d: await m.taoDon(g.id), xeId: m.t.db.select().from(b.xe).all().find((x) => x.bienSo === '89C-112.99')?.id as number };
  }

  it('khung bên phải và AI nhận cùng một phần đọc từ sổ, số bằng số trên màn. Số điện thoại, số khung không gửi cho AI', async () => {
    const { g, d, xeId } = await motDon();
    m.t.db.update(b.xe).set({ soKhung: 'RL4BT9F3XG0000001' }).where(eq(b.xe.id, xeId)).run();
    const { nd } = await chon('don_ban', d.id);
    expect(nd).toMatchObject({
      loai: 'don_ban', id: d.id, khach: { ten: 'A. Dũng', dienThoai: '0900000112', dangNo: 2_700_000 }, xe: { bienSo: '89C-112.99', soKhung: 'RL4BT9F3XG0000001', soKm: 42_850 },
      phieu: { so: d.so, trangThai: 'Chờ thu tiền', tong: 2_700_000, conNo: 2_700_000, duong: `/ban-hang/${d.id}`, hangMuc: [{ ten: 'Cản trước Toyota Vios', tien: 1_800_000 }, { ten: 'Gò nắn tai xe trước', tien: 900_000 }] },
      lichSu: [{ so: d.so, tong: 2_700_000 }],
    });
    expect((await chon('bao_gia', g.id)).nd.phieu).toMatchObject({ loai: 'bao_gia', so: g.so, tong: 2_700_000, duong: `/bao-gia/${g.id}` });
    expect((await chon('xe', xeId)).nd).toMatchObject({ xe: { id: xeId }, khach: { ten: 'A. Dũng' } });
    expect((await chon('khach', nd.khach.id)).nd).toMatchObject({ khach: { soXe: 1 }, xe: { id: xeId }, phieu: null });

    ai.dan(() => ({ chu: 'Đơn này tổng 2.700.000 đ, khách chưa trả.' }));
    const r = await hoi('Đơn này khách trả chưa?', { nguCanh: { loai: 'don_ban', id: d.id } });
    // Số lấy từ phần đang chọn thì không phải số bịa, cũng không phải số AI tự tính.
    expect(r.nd).toMatchObject({ chu: 'Đơn này tổng 2.700.000 đ, khách chưa trả.', canhBao: null, nguon: [] });
    const gui = JSON.stringify(ai.yeuCau);
    expect(gui).toContain('89C-112.99');
    expect(gui).toContain('Cản trước Toyota Vios');
    expect(gui).not.toMatch(/0900000112|RL4BT9F3XG0000001/);
  });

  it('hai khách trùng tên thì lấy đúng người được chọn. Mã không có thì báo, không hỏi AI', async () => {
    const khac = m.t.db.insert(b.khach).values({ ten: 'A. Dũng', loai: 'le', dienThoai: '0900000999', taoLuc: 0 }).returning().get();
    m.s.noCu('phai_thu', { khachId: khac.id }, 'BH-09', 5_550_000);
    expect((await chon('khach', khac.id)).nd.khach).toMatchObject({ id: khac.id, dienThoai: '0900000999', dangNo: 5_550_000 });
    expect((await chon('khach', m.s.k.dung)).nd.khach).toMatchObject({ id: m.s.k.dung, dangNo: 0 });
    for (const loai of ['khach', 'xe', 'bao_gia', 'don_ban']) expect((await chon(loai, 9999)).ma, loai).toBe(404);
    expect((await hoi('Nợ bao nhiêu?', { nguCanh: { loai: 'khach', id: 9999 } })).ma).toBe(404);
    expect(ai.yeuCau).toHaveLength(0);
    expect((await m.t.tho('GET', '/ai/ngu-canh?loai=khach&id=1')).ma).toBe(401);
  });

  it('xe chưa có phiếu nào vẫn chọn được, xe đang ở xưởng thì hiện phiếu nhận', async () => {
    const x = m.t.db.insert(b.xe).values({ bienSo: '89A-222.22', dongXe: 'Kia Morning', khachId: m.s.k.dung, taoLuc: 0 } as typeof b.xe.$inferInsert).returning().get();
    expect((await chon('xe', x.id)).nd).toMatchObject({ ten: '89A-222.22, Kia Morning', phieu: null, lichSu: [], xe: { soKhung: null } });
    m.t.db.insert(b.tiepNhan).values({ so: 'TN-900', ngay: '2026-12-30', xeId: x.id, khachId: m.s.k.dung, soKm: 10, yeuCau: 'Móp cản', kiemTra: [], luc: m.t.ht.dongHo(), nguoiId: 1 }).run();
    expect((await chon('xe', x.id)).nd.phieu).toMatchObject({ loai: 'tiep_nhan', so: 'TN-900', trangThai: 'Đang ở xưởng', tong: null });
  });
});

describe('ảnh và file gửi kèm', () => {
  const tai = (ten: string, nd: Buffer) => m.t.taiTep('ke_toan', ten, nd);
  it('ảnh và PDF đi cùng câu hỏi, ảnh to được thu nhỏ. File AI không đọc được thì báo đúng câu, không gọi AI', async () => {
    ai.dan(() => ({ chu: 'Cản trước bị nứt.' }));
    const a = await tai('can.jpg', anh());
    expect((await hoi('Hỏng gì?', {}, { tepIds: [a] })).nd.chu).toBe('Cản trước bị nứt.');
    const [gui] = ai.yeuCau[0].messages.at(-1).images as string[];
    expect(gui && Buffer.from(gui, 'base64').length).toBeGreaterThan(100);
    await hoi('Đọc giúp', {}, { tepIds: [await tai('bao-gia.pdf', pdf(2))] });
    expect(ai.yeuCau[1].messages.at(-1).images).toHaveLength(2);
    const daGoi = ai.yeuCau.length;
    const loi = async (tepIds: number[]) => { const r = await hoi('Đọc giúp', {}, { tepIds }); return [r.ma, r.nd.thongBao]; };
    expect(await loi([await tai('dai.pdf', pdf(5))])).toEqual([422, CAU_TRO_LY.pdfDai]);
    expect(await loi([await tai('hd.xml', Buffer.from('<?xml version="1.0"?><a/>'))])).toEqual([422, CAU_TRO_LY.loaiTep]);
    expect(await loi([a, await tai('mot.pdf', pdf(1))])).toEqual([422, CAU_TRO_LY.motPdf]);
    expect((await hoi('Đọc giúp', {}, { tepIds: [a, a, a, a, a] })).ma).toBe(422);
    expect(ai.yeuCau).toHaveLength(daGoi);
  });

  it('hỏi tiếp thì ảnh của câu trước còn gửi lại khi còn chỗ, hết chỗ thì nói là không xem lại được', async () => {
    ai.dan(() => ({ chu: 'Được.' }));
    const a = await tai('a.jpg', anh(400));
    const gui = (tin: Record<string, unknown>[]) => m.t.tho('POST', '/ai/hoi', { tin }, m.t.cookie.ke_toan);
    await gui([{ vai: 'nguoi', chu: 'Ảnh 1', tepIds: [a, a, a] }, { vai: 'tro_ly', chu: 'Được.' }, { vai: 'nguoi', chu: 'Ảnh 2', tepIds: [a, a] }, { vai: 'tro_ly', chu: 'Được.' }, { vai: 'nguoi', chu: 'So hai ảnh' }]);
    const [, m1, , m2, , m3] = ai.yeuCau[0].messages;
    expect([m1.images, m2.images.length, m3.images]).toEqual([undefined, 2, undefined]);
    expect(m1.content).toContain('không xem lại được');
    // File của câu cũ đã mất thì vẫn hỏi tiếp được.
    expect((await gui([{ vai: 'nguoi', chu: 'Ảnh cũ', tepIds: [9999] }, { vai: 'tro_ly', chu: 'Được.' }, { vai: 'nguoi', chu: 'Hỏi tiếp' }])).ma).toBe(200);
  });
});

describe('đang trả lời', () => {
  const MA = 'ab'.repeat(16);
  const buoc = (vai: 'ke_toan' | 'chu_gara' = 'ke_toan') => m.t.xem(vai, `/ai/tien-trinh?ma=${MA}`);

  it('bước đang làm là bước thật, chỉ người hỏi xem được, xong thì hết', async () => {
    const thay: unknown[] = [];
    ai.dan(async (_, lan) => {
      thay.push(await buoc(), await buoc('chu_gara'));
      return lan === 1 ? { ham: [{ ten: 'khach_con_no', dl: {} }] } : { chu: 'Không ai nợ.' };
    });
    expect(await buoc()).toBeNull();
    await hoi('Ai nợ?', { ma: MA });
    expect(thay).toEqual([{ daXem: [], dang: 'AI đang đọc câu hỏi' }, null, { daXem: ['Công nợ'], dang: 'AI đang đọc số liệu và trả lời' }, null]);
    expect(await buoc()).toBeNull();
    ai.dan(() => ({ loi: 500 }));
    await hoi('Ai nợ?', { ma: MA });
    expect(await buoc()).toBeNull();
  });

  it('bấm Dừng thì phần mềm ngắt luôn lần gọi AI, không gọi thêm lượt nào, và không coi là AI hỏng', async () => {
    await m.t.app.listen({ port: 0, host: '127.0.0.1' });
    const goc = `http://127.0.0.1:${(m.t.app.server.address() as AddressInfo).port}/api/ai/hoi`;
    const ngat = new AbortController();
    let tha = () => {};
    ai.dan(() => { setTimeout(() => ngat.abort(), 50); return new Promise((x) => { tha = () => x({ ham: [{ ten: 'khach_con_no', dl: {} }] }); }); });
    await expect(fetch(goc, { method: 'POST', signal: ngat.signal, headers: { 'content-type': 'application/json', cookie: m.t.cookie.ke_toan as string }, body: JSON.stringify({ tin: [{ vai: 'nguoi', chu: 'Ai nợ?' }] }) })).rejects.toThrow();
    await expect.poll(() => m.t.db.select().from(b.aiGoi).all().map((g) => g.ketQua)).toEqual(['daDung']);
    // Máy AI giả thấy kết nối đóng sau khi phần mềm đã ghi sổ một nhịp, nên phải chờ.
    await expect.poll(() => ai.boNgang()).toBe(1);
    tha();
    expect(ai.yeuCau).toHaveLength(1);
  });
});

describe('trạng thái AI ở đầu màn', () => {
  const xem = () => m.xem('/ai/ket-noi');
  it('Ollama: hỏi thẳng máy chính, không chạy mô hình', async () => {
    expect(await xem()).toMatchObject({ trangThai: 'san_sang', nguon: 'ollama', cau: null });
    await m.t.lam('chu_gara', '/cai-dat/ai', { bat: true, moHinh: CHUA_TAI });
    expect(await xem()).toMatchObject({ trangThai: 'loi', cau: CAU_AI.thieuMoHinh });
    await m.t.lam('chu_gara', '/cai-dat/ai', { bat: false });
    expect(await xem()).toMatchObject({ trangThai: 'tat', cau: CAU_AI.tat });
    expect(ai.yeuCau).toHaveLength(0);
    await m.t.lam('chu_gara', '/cai-dat/ai', { bat: true });
    await ai.tat();
    expect(await xem()).toMatchObject({ trangThai: 'loi', cau: CAU_AI.matMang });
    ai = await batAiGia();
  });

  it('Gemini: không gọi thử để khỏi tốn lượt, nói theo lần gọi gần nhất, không bao giờ trả khóa ra', async () => {
    const KHOA = 'khoa-thu-chi-dung-trong-kiem-thu-0001';
    await m.t.lam('chu_gara', '/cai-dat/ai', { bat: true, nguon: 'gemini', khoaGemini: KHOA });
    expect(await xem()).toMatchObject({ trangThai: 'chua_ro', nguon: 'gemini', cau: null });
    expect(ai.gemini).toHaveLength(0);
    ai.dan(() => ({ chu: 'Xin chào.' }));
    await hoi('Xin chào');
    expect(await xem()).toMatchObject({ trangThai: 'san_sang', luc: m.t.ht.dongHo() });
    ai.dan(() => ({ loiGemini: LOI_KHOA_GEMINI }));
    await hoi('Xin chào');
    const kq = await xem();
    expect(kq).toMatchObject({ trangThai: 'loi', cau: CAU_AI.saiKhoa });
    expect(JSON.stringify(kq)).not.toContain(KHOA);
    expect(ai.gemini).toHaveLength(2);
  });
});
