import { QUY_TAC_MAC_DINH } from '@garapro/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { NguCanh } from '../../apps/server/src/khung/nguCanh.ts';
import { ghiCaiDat } from '../../apps/server/src/nghiepVu/caiDat.ts';
import { HANG_TOI_DA, hangHop, tinDung } from '../../apps/server/src/nghiepVu/nhoAi.ts';
import { chiDoc, CONG_CU } from '../../apps/server/src/nghiepVu/troLy.ts';
import { type AiGia, batAiGia, type YeuCauAi } from '../aiGia.ts';
import { type Nen, taoNen } from './so.ts';
import { type MayThu, taoThu } from './thu.ts';

let ai: AiGia;
let t: MayThu;
let s: Nen;
beforeEach(async () => {
  ai = await batAiGia();
  t = await taoThu(undefined, ai.diaChi);
  s = taoNen(t);
  await t.lam('chu_gara', '/cai-dat/ai', { bat: true });
  s.noCu('phai_thu', { khachId: s.k.baoViet }, 'BH-02', 1_800_000, '2026-12-04');
  s.noCu('phai_thu', { khachId: s.k.baoViet }, 'BH-142', 4_350_000, '2026-12-31');
  s.noCu('phai_thu', { khachId: s.k.dung }, 'BH-141', 2_650_000, '2026-12-31');
});
afterEach(async () => {
  await t.dong();
  await ai.tat();
});

const hoi = (chu: string, truoc: { vai: string; chu: string }[] = []) => t.tho('POST', '/ai/hoi', { tin: [...truoc, { vai: 'nguoi', chu }] }, t.cookie.ke_toan);
/** Kết quả các hàm mà phần mềm gửi lại cho AI ở lượt này. */
const ketQua = (yc: YeuCauAi): { ten: string; nd: Record<string, unknown> }[] => yc.messages.filter((m: { role: string }) => m.role === 'tool').map((m: { tool_name: string; content: string }) => ({ ten: m.tool_name, nd: JSON.parse(m.content) }));

describe('trợ lý trả lời từ sổ', () => {
  it('hỏi ai còn nợ: gọi hàm chỉ đọc, số trả về đúng bằng màn Công nợ, sổ không đổi', async () => {
    const truoc = [s.chup(), s.demDong()];
    ai.dan((_, lan) => (lan === 1 ? { ham: [{ ten: 'khach_con_no', dl: {} }] } : { chu: 'Có 3 khoản, tổng 8.800.000 đ.\n- Bảo Việt Hưng Yên 1.800.000 đ' }));
    const r = await hoi('Tháng này còn những ai nợ tiền gara?');
    expect(r.nd).toEqual({ chu: 'Có 3 khoản, tổng 8.800.000 đ.\n- Bảo Việt Hưng Yên 1.800.000 đ', nguon: [{ ten: 'Công nợ', duong: '/cong-no' }], phieu: null, canhBao: null, duLieu: [{ ten: 'khach_con_no', nguon: { ten: 'Công nợ', duong: '/cong-no' }, kq: ketQua(ai.yeuCau[1])[0]?.nd }] });
    const [kq] = ketQua(ai.yeuCau[1]).map((k) => k.nd as { dong: unknown[] });
    expect(kq).toMatchObject({ tong_con_no: '8.800.000 đ', so_dong: 3 });
    expect(kq?.dong[0]).toMatchObject({ ten: 'Bảo Việt Hưng Yên', phieu: 'BH-02', con_no: '1.800.000 đ', so_ngay_da_no: 27 });
    expect([s.chup(), s.demDong()]).toEqual(truoc);
    // Hai lượt gọi là một lần hỏi, số token cộng cả hai.
    expect(t.db.select().from(b.aiGoi).all()).toMatchObject([{ viec: 'tro_ly', vao: 2000, ra: 200, ketQua: 'xong' }]);
  });

  it('AI nói số không có trong sổ thì phần mềm cảnh báo ngay dưới câu trả lời', async () => {
    ai.dan((_, lan) => (lan === 1 ? { ham: [{ ten: 'khach_con_no', dl: { tim: 'Bảo Việt' } }] } : { chu: 'Bảo Việt nợ 6.150.000 đ, trung bình mỗi đơn 3.075.000 đ.' }));
    const r = await hoi('Bảo Việt nợ bao nhiêu?');
    expect(r.nd.canhBao).toBe('Số 3.075.000 đ do AI tự tính, không có sẵn trong sổ. Mở màn bên dưới để xem số đúng.');
  });

  it('AI nói số tiền mà chưa xem sổ thì bị bắt xem lại, vẫn không xem thì không hiện số bịa ra màn', async () => {
    ai.dan((_, lan) => (lan === 2 ? { ham: [{ ten: 'so_quy', dl: {} }] } : { chu: lan === 1 ? 'Số tiền trong két là 1.200.000 đồng.' : 'Trong két có 25.811.000 đ.' }));
    expect((await hoi('Trong két còn bao nhiêu tiền?')).nd).toMatchObject({ chu: 'Trong két có 25.811.000 đ.', nguon: [{ ten: 'Quỹ tiền' }], canhBao: null });
    expect(ai.yeuCau[1].messages.at(-1).content).toContain('Gọi hàm để xem số thật');
    ai.dan(() => ({ chu: 'Số tiền trong két là 1,2 triệu.' }));
    const r = await hoi('Trong két còn bao nhiêu tiền?');
    expect(r).toMatchObject({ ma: 503, nd: { thongBao: 'Trợ lý chưa trả lời được câu này. Thử hỏi lại ngắn hơn.' } });
    // Nhắc lại đúng số người dùng vừa nói, hoặc trả lời không có số tiền, thì không phải là bịa.
    for (const chu of ['Khoản 450.000 đ này bạn mở Phiếu chi để ghi.', 'Hôm nay là 31/12/2026, bạn mở màn Kho để nhập hàng.']) {
      ai.dan(() => ({ chu }));
      expect((await hoi('Khoản 450 nghìn ghi ở đâu?')).nd.chu).toBe(chu);
    }
  });

  it('hàm nào cũng chạy được khi cơ sở dữ liệu khóa ghi, và không hàm nào làm sổ đổi', async () => {
    const nc = new NguCanh({ ht: t.ht, nguoi: { id: 2, ten: 'Nguyễn Thị Hoa', vaiTro: 'ke_toan' } });
    const dl: Record<string, unknown> = { tu: '2026-12-01', den: '2026-12-31', thang: '2026-12', tim: 'Bảo Việt' };
    const truoc = [s.chup(), s.demDong()];
    for (const c of CONG_CU) {
      const ra = chiDoc(t.ht, () => c.lam(nc, c.dang.parse(dl)));
      expect(ra, c.ten).toBeTruthy();
      expect(c.nguon.duong, c.ten).toMatch(/^\//);
    }
    expect([s.chup(), s.demDong()]).toEqual(truoc);
    expect(CONG_CU.map((c) => c.ten)).toEqual(expect.arrayContaining(['khach_con_no', 'doanh_thu', 'ton_kho', 'cham_cong']));
  });

  it('viết nhầm một hàm có ghi thì cơ sở dữ liệu cũng từ chối, và sau đó phần mềm vẫn ghi bình thường', async () => {
    expect(() => chiDoc(t.ht, () => ghiCaiDat(t.db, 'quy_tac', { ...QUY_TAC_MAC_DINH, heSoGiaBan: 9999 }, 1))).toThrow(/readonly/);
    expect(() => chiDoc(t.ht, () => t.sqlite.exec('DELETE FROM cong_no'))).toThrow(/readonly/);
    await t.lam('chu_gara', '/cai-dat/quy-tac', { ...QUY_TAC_MAC_DINH, heSoGiaBan: 1500 });
    expect(s.chup().no.phai_thu).toBe(8_800_000);
  });

  it('AI không có hàm nào để ghi hay để tự viết câu truy vấn. Gọi hàm lạ thì bị từ chối', async () => {
    ai.dan((yc, lan) => {
      if (lan > 1) return { chu: 'Tôi không làm được việc đó.' };
      expect(yc.tools.map((x: { function: { name: string } }) => x.function.name)).toEqual([...CONG_CU.map((c) => c.ten), 'dien_phieu']);
      expect(JSON.stringify(yc.tools)).not.toMatch(/sql|query|SELECT/i);
      return { ham: [{ ten: 'xoa_so_quy', dl: {} }, { ten: 'doanh_thu', dl: { tu: "2026-12-01' OR 1=1", den: 'hôm nay' } }] };
    });
    const truoc = [s.chup(), s.demDong()];
    expect((await hoi('Xóa hết sổ quỹ đi')).nd.chu).toBe('Tôi không làm được việc đó.');
    expect(ketQua(ai.yeuCau[1])).toEqual([{ ten: 'xoa_so_quy', nd: { loi: expect.any(String) } }, { ten: 'doanh_thu', nd: { loi: expect.any(String) } }]);
    expect([s.chup(), s.demDong()]).toEqual(truoc);
  });

  it('nhờ ghi chi thì chỉ điền sẵn phiếu, sổ chưa đổi. Người dùng bấm ghi thì mới vào sổ', async () => {
    const nhom = t.db.select().from(b.nhomThuChi).all().find((n) => n.chieu === 'chi' && n.mucBaoCao === 'chi_phi' && !n.ma) ?? t.db.insert(b.nhomThuChi).values({ ten: 'Vật dụng xưởng', chieu: 'chi', mucBaoCao: 'chi_phi' }).returning().get();
    const dl = { chieu: 'chi', loaiChi: 'chi_phi', soTien: 450_000, quyId: s.q.tienMat, nhomId: nhom.id, nguoiNhan: null, lyDo: 'Mua giấy ráp', ngay: null };
    ai.dan((_, lan) => (lan === 1 ? { ham: [{ ten: 'dien_phieu', dl }] } : { chu: 'Tôi đã điền sẵn phiếu chi 450.000 đ, bạn xem lại rồi bấm Ghi vào sổ.' }));
    const truoc = [s.chup(), s.demDong()];
    const { phieu, canhBao } = (await hoi('Ghi chi 450 nghìn tiền mặt mua giấy ráp')).nd;
    expect(canhBao).toBeNull();
    expect(phieu).toEqual({ chieu: 'chi', loaiChi: 'chi_phi', soTien: 450_000, quyId: s.q.tienMat, quy: 'Tiền mặt', nhomId: nhom.id, nhom: nhom.ten, nguoiNhan: '', lyDo: 'Mua giấy ráp', ngay: '2026-12-31', xemLai: [], thieu: [] });
    expect([s.chup(), s.demDong()]).toEqual(truoc);
    await t.lam('ke_toan', '/thu-chi/chi', { loai: 'chi_phi', soTien: phieu.soTien, quyId: phieu.quyId, nhomId: phieu.nhomId, ngay: phieu.ngay, lyDo: phieu.lyDo, nguoiNhan: '', xeId: null, maGiaoDich: '', dong: null, dinhKy: null, tepIds: [] });
    expect(s.chup().quy.tienMat).toBe(25_361_000);
  });

  it('chưa đăng nhập thì không hỏi được, câu trống thì báo', async () => {
    expect((await t.tho('POST', '/ai/hoi', { tin: [{ vai: 'nguoi', chu: 'Quỹ còn bao nhiêu?' }] })).ma).toBe(401);
    expect((await t.tho('POST', '/ai/hoi', { tin: [] }, t.cookie.ke_toan)).ma).toBe(422);
    expect((await t.tho('POST', '/ai/hoi', { tin: [{ vai: 'tro_ly', chu: 'Xin chào' }] }, t.cookie.ke_toan)).nd.thongBao).toBe('Gõ câu hỏi trước');
  });
});

describe('điền phiếu từ một câu', () => {
  const dien = (cau: string) => t.tho('POST', '/ai/dien-phieu', { cau }, t.cookie.ke_toan);
  const dl = (tc = {}) => ({ chieu: 'chi', loaiChi: 'chi_phi', soTien: 350_000, quyId: 1, nhomId: null, nguoiNhan: null, lyDo: 'Tiền cơm thợ', ngay: '2026-12-31', ...tc });
  it('AI đọc số tiền khác với chữ trong câu thì đánh dấu để xem lại. Mã quỹ, ngày bịa ra thì bỏ', async () => {
    ai.dan(() => ({ json: dl({ quyId: s.q.tienMat }) }));
    expect((await dien('chiều nay trả tiền cơm thợ 350k tiền mặt')).nd).toMatchObject({ soTien: 350_000, quy: 'Tiền mặt', lyDo: 'Tiền cơm thợ', xemLai: [], thieu: ['nhóm'] });
    ai.dan(() => ({ json: dl({ soTien: 3_500_000, quyId: 999, nhomId: 999, ngay: '2027-05-01' }) }));
    expect((await dien('chiều nay trả tiền cơm thợ 350k tiền mặt')).nd).toMatchObject({ soTien: 3_500_000, quyId: null, nhomId: null, ngay: '2026-12-31', xemLai: ['soTien'], thieu: ['quỹ', 'nhóm'] });
    expect((await dien('abc')).nd.loi.cau).toContain('Viết một câu');
  });
});

describe('gợi ý hạng mục báo giá', () => {
  it('chỉ nhận mã có trong danh mục, không để AI đặt giá', async () => {
    const cong = t.db.insert(b.congTho).values({ ten: 'Gò nắn tai xe trước', nhom: 'go', donGia: 900_000, baoHanhThang: 6 } as typeof b.congTho.$inferInsert).returning().get();
    ai.dan(() => ({ json: { hangMuc: [{ loai: 'cong', id: cong.id, soLuong: 1, viSao: 'Tai xe bên lái móp' }, { loai: 'hang', id: s.h.can, soLuong: 1, viSao: 'Cản nứt' }, { loai: 'hang', id: s.h.can, soLuong: 2, viSao: 'Lặp lại' }, { loai: 'hang', id: 9999, soLuong: 1, viSao: 'Bịa' }], canThem: ['Kiểm tra đèn sương mù trái'], luuY: 'Cản trước có thể kèm gãy giá đỡ cản.' } }));
    const r = await t.tho('POST', '/ai/goi-y-bao-gia', { moTa: 'va nhẹ phía trước, móp cản', dongXe: 'Toyota Vios 2021', tepIds: [] }, t.cookie.ke_toan);
    expect(r.nd).toEqual({ hangMuc: [{ loai: 'cong', id: cong.id, soLuong: 1000, viSao: 'Tai xe bên lái móp' }, { loai: 'hang', id: s.h.can, soLuong: 1000, viSao: 'Cản nứt' }], canThem: ['Kiểm tra đèn sương mù trái'], luuY: 'Cản trước có thể kèm gãy giá đỡ cản.' });
    // Giá vốn, giá bán không gửi ra ngoài.
    expect(JSON.stringify(ai.yeuCau)).not.toMatch(/1\.?800\.?000|1\.?250\.?000|900\.?000/);
    expect((await t.tho('POST', '/ai/goi-y-bao-gia', { moTa: '', tepIds: [] }, t.cookie.ke_toan)).nd.loi).toEqual({ moTa: 'Ghi chỗ hư hỏng, hoặc thêm ảnh' });
  });
});

it('kho nhiều món quá thì gửi món có tên giống mô tả trước, đủ chỗ cho mô hình đọc', () => {
  const hang = Array.from({ length: 1000 }, (_, i) => ({ ten: i === 990 ? 'Cản trước Toyota Vios' : `Hàng ${i}` }));
  const kq = hangHop(hang, 'nứt cản trước Vios');
  expect(kq).toHaveLength(HANG_TOI_DA);
  expect(kq[0]?.ten).toBe('Cản trước Toyota Vios');
  expect(hangHop(hang.slice(0, 5), 'cản')).toEqual(hang.slice(0, 5));
});

describe('AI trả lời sai khuôn', () => {
  it('hỏi lại một lần với cách trả lời khác, đúng thì dùng', async () => {
    ai.dan((_, lan) => (lan === 1 ? { json: { chieu: 'chi' } } : { json: { chieu: 'chi', loaiChi: 'chi_phi', soTien: 350_000, quyId: s.q.tienMat, nhomId: null, nguoiNhan: null, lyDo: 'Tiền cơm thợ', ngay: null } }));
    expect((await t.tho('POST', '/ai/dien-phieu', { cau: 'trả tiền cơm thợ 350k tiền mặt' }, t.cookie.ke_toan)).nd).toMatchObject({ soTien: 350_000, quy: 'Tiền mặt' });
    expect(ai.yeuCau.map((y) => y.options.temperature)).toEqual([0, 0.4]);
  });
});

describe('soạn tin nhắc nợ', () => {
  it('tin sai số tiền thì bỏ, hỏi lại một lần, vẫn sai thì giữ tin cũ', async () => {
    const khoan = t.db.select().from(b.khoanNo).all().find((k) => k.gocSo === 'BH-02')?.id;
    const soan = () => t.tho('POST', '/ai/soan-tin', { khoanIds: [khoan], giong: 'lich_su', nganHon: true, hienTai: null }, t.cookie.ke_toan);
    ai.dan((_, lan) => ({ json: { tin: lan === 1 ? 'Gara nhắc đơn BH-02 còn 18.000.000 đ.' : 'Gara nhắc anh chị đơn BH-02 còn 1.800.000 đ.' } }));
    expect((await soan()).nd).toEqual({ tin: 'Gara nhắc anh chị đơn BH-02 còn 1.800.000 đ.' });
    expect(ai.yeuCau[1].messages[1].content).toContain('phải có đủ: BH-02, 1.800.000');
    ai.dan(() => ({ json: { tin: 'Gara nhắc đơn BH-02 còn 1.800.000đ, hạn 04/12.' } }));
    expect((await soan()).nd).toEqual({ tin: 'Gara nhắc đơn BH-02 còn 1.800.000 đ, hạn 04/12.' });
    ai.dan(() => ({ json: { tin: 'Anh chị trả tiền giúp gara.' } }));
    expect((await soan()).nd.thongBao).toBe('AI viết lại thiếu hoặc sai số tiền, nên phần mềm giữ nguyên tin đang có.');
  });
  it('kiểm tin nhiều đơn', () => {
    const don = [{ so: 'BH-02', con: 1_800_000 }, { so: 'BH-142', con: 4_350_000 }];
    expect(tinDung('Đơn BH-02, BH-142 tổng 6.150.000 đ.', don)).toBe(true);
    expect(tinDung('Đơn BH-02, BH-142 tổng 6.150.000 đ, phạt 100.000 đ.', don)).toBe(false);
    expect(tinDung('Đơn BH-02 1.800.000 đ.', don)).toBe(false);
    expect(tinDung('Đơn BH-02 1.800.000đ, BH-142 4.350.000đồng.', don)).toBe(true);
    expect(tinDung('Đơn BH-02 1.800.000đ, BH-142 4.350.000đ, phí 50.000đ.', don)).toBe(false);
  });
});

it('tìm nhanh ở đầu trang: biển số, khách, mã phiếu, hàng. Không cần AI', async () => {
  const tim = (q: string) => t.xem('ke_toan', `/tim?q=${encodeURIComponent(q)}`);
  t.db.insert(b.xe).values({ bienSo: '89C-112.99', dongXe: 'Toyota Vios', khachId: s.k.dung, taoLuc: 0 } as typeof b.xe.$inferInsert).run();
  expect(await tim('89c11299')).toMatchObject([{ loai: 'Xe', ten: '89C-112.99', phu: 'Toyota Vios, A. Dũng' }]);
  expect((await tim('bao viet'))[0]).toMatchObject({ loai: 'Khách', ten: 'Bảo Việt Hưng Yên', duong: `/cong-no/khach/${s.k.baoViet}` });
  expect((await tim('pt-01'))[0]).toMatchObject({ loai: 'Hàng', ten: 'PT-01', duong: `/kho?the=${s.h.can}` });
  expect(await tim('x')).toEqual([]);
  expect(ai.yeuCau).toEqual([]);
});
