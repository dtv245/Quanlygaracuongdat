import { CAU_AI } from '@garapro/core';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { taoZip } from '../../apps/server/src/khung/zip.ts';
import { docHangCho } from '../../apps/server/src/nghiepVu/docHoaDon.ts';
import { docXml } from '../../apps/server/src/nghiepVu/docXml.ts';
import { type AiGia, batAiGia, HOA_DON_PPG, HOA_DON_PPG_SAI, KHOA_GIA, xmlHoaDon } from '../aiGia.ts';
import { type Nen, taoNen } from './so.ts';
import { type MayThu, taoThu } from './thu.ts';

let ai: AiGia;
let t: MayThu;
let s: Nen;
let lot: number;
beforeEach(async () => {
  ai = await batAiGia();
  ai.dan(() => ({ json: HOA_DON_PPG, dung: { vao: 5200, ra: 900 } }));
  t = await taoThu('2026-12-31T09:42:00+07:00', ai.diaChi);
  s = taoNen(t);
  t.db.update(b.nhaCungCap).set({ maSoThue: '0900000009' }).where(eq(b.nhaCungCap.id, s.n.ppg)).run();
  lot = t.db.insert(b.matHang).values({ ma: 'SN-01', ten: 'Sơn lót 2K Sikkens', kho: 'son_go', dvt: 'Cái', giaVon: 280_000, giaVonDau: 280_000, giaBan: 364_000, taoLuc: 0 }).returning().get().id;
  await t.lam('chu_gara', '/cai-dat/ai', { bat: true, khoa: KHOA_GIA });
});
afterEach(async () => {
  await t.dong();
  await ai.tat();
});

let so = 0;
/** Ảnh nào cũng khác nhau, để không trùng nội dung. */
const anh = () => Buffer.concat([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), Buffer.from([++so & 255, so >> 8])]);
type Cho = { id: number; ncc: string | null; soHoaDon: string | null; tong: number | null; tinhTrang: string; loi: string | null; nguon: string; trung: { so: string } | null };
const cho = (): Promise<Cho[]> => t.xem('ke_toan', '/hoa-don/cho');
/** Chờ AI đọc xong mọi tờ. */
async function docXong(tinhTrang = (ds: Cho[]) => ds.every((h) => h.tinhTrang !== 'dang_doc' && h.tinhTrang !== 'cho_doc')): Promise<Cho[]> {
  for (let i = 0; i < 200; i++) {
    const ds = await cho();
    if (tinhTrang(ds)) return ds;
    await new Promise((x) => setTimeout(x, 25));
  }
  throw new Error(`Chờ quá lâu: ${JSON.stringify(await cho())}`);
}
const guiAnh = async (): Promise<number> => (await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: [await t.taiTep('ke_toan', 'hoa-don-ppg.png', anh())] })).ids[0];
const xem = (id: number) => t.xem('ke_toan', `/hoa-don/xem?id=${id}`);
type Form = { dong: { matHangId: number | null; dvt: string; soLuong: number; donGia: number; tenHoaDon: string | null; tienHoaDon: number | null }[] } & Record<string, unknown>;
/** Phiếu điền sẵn, các dòng chưa có mã thì ghép vào mã đã cho. */
const phieu = async (id: number, ghep: Record<number, { matHangId: number; dvt: string }> = {}, tc: object = {}) => {
  const f: Form = (await xem(id)).form;
  return { id, ...f, dong: f.dong.map((d, i) => ({ ...d, ...ghep[i] })), ...tc };
};
const taoRap = async (): Promise<number> => (await t.lam('ke_toan', '/mat-hang/luu', { ma: 'SN-07', ten: 'Giấy ráp P240, hộp 100 tờ', kho: 'son_go', dvt: 'Hộp', giaVon: 102_600, giaBan: 133_400, tonToiThieu: 2000 })).id;

describe('hóa đơn 0002841, 3.115.800 đ', () => {
  it('AI đọc, điền sẵn, lưu một lần: kho, công nợ cùng tăng đúng từng đồng, quỹ và lãi không đổi', async () => {
    s.noCu('phai_tra', { nccId: s.n.ppg }, 'MH cũ', 5_600_000);
    const id = await guiAnh();
    const [h] = await docXong();
    // Giấy ráp chưa có mã nên phải sửa trước, không tự ghép bừa.
    expect(h).toMatchObject({ id, ncc: 'NPP Sơn PPG Chính Hãng', soHoaDon: '0002841', tong: 3_115_800, tinhTrang: 'can_sua', nguon: 'anh' });
    const x = await xem(id);
    expect(x.form).toMatchObject({ nccId: s.n.ppg, maSoThue: '0900000009', kyHieu: '1C26TPG', soHoaDon: '0002841', ngayHoaDon: '2026-12-31', cachTra: 'ghi_no', hanTra: '2027-01-30' });
    expect(x.form.dong.map((d: { matHangId: number | null }) => d.matHangId)).toEqual([lot, s.h.ba, null]);
    const truoc = s.chup();
    expect((await t.goi('ke_toan', '/hoa-don/luu', await phieu(id))).nd.loi['dong.2.matHangId']).toBe('Chọn mã hàng');
    expect(s.chup()).toEqual(truoc);

    const rap = await taoRap();
    const kq = await t.lam('ke_toan', '/hoa-don/luu', await phieu(id, { 2: { matHangId: rap, dvt: 'Hộp' } }));
    expect(kq).toMatchObject({ so: 'MH-001', tong: 3_115_800, no: { tu: 5_600_000, den: 8_715_800 }, quy: null, nguoi: 'Nguyễn Thị Hoa', kho: [{ ma: 'SN-01', tu: 0, den: 5000 }, { ma: 'SN-02', tu: 8000, den: 16_000 }, { ma: 'SN-07', tu: 0, den: 3000 }] });
    const sau = s.chup();
    expect(sau.quy).toEqual(truoc.quy);
    expect(sau.laiLo).toEqual(truoc.laiLo);
    expect(sau.no.phai_tra - truoc.no.phai_tra).toBe(3_115_800);
    expect(await cho()).toEqual([]);
    // Ảnh gốc nằm ở phiếu mua, và tên hàng của nhà cung cấp này được nhớ.
    expect((await t.xem('ke_toan', `/mua-hang/chi-tiet?id=${kq.id}`)).tep).toHaveLength(1);
    expect(t.nhatKy().map((n) => n.viec)).toContain('Lưu MH-001');

    ai.dan(() => ({ json: { ...HOA_DON_PPG, soHoaDon: { giaTri: '0002842', chac: true } } }));
    const id2 = await guiAnh();
    expect((await docXong())[0]).toMatchObject({ id: id2, tinhTrang: 'cho_xac_nhan' });
    expect((await xem(id2)).form.dong[2]).toMatchObject({ matHangId: rap, dvt: 'Hộp' });
  });

  it('AI đọc nhầm 8 thành 6: báo đúng câu của bản vẽ, không cho lưu, sửa xong thì nhật ký ghi số đã sửa', async () => {
    ai.dan(() => ({ json: HOA_DON_PPG_SAI }));
    const id = await guiAnh();
    expect((await docXong())[0]).toMatchObject({ tinhTrang: 'can_sua' });
    expect((await xem(id)).xemLai).toEqual(['maSoThue', 'dong.1']);
    const ghep = { 2: { matHangId: await taoRap(), dvt: 'Hộp' } };
    const truoc = [s.chup(), s.demDong()];
    const r = await t.goi('ke_toan', '/hoa-don/luu', await phieu(id, ghep));
    expect(r.ma).toBe(422);
    expect(r.nd.loi).toEqual({ maSoThue: 'Mới có 9 số. Mã số thuế công ty có 10 số, chi nhánh có 13 số.', 'dong.1.soLuong': 'Hóa đơn ghi 1.296.000' });
    // Sửa ô của dòng mà quên tổng, hoặc bỏ số in trên giấy, thì tổng vẫn chặn.
    const boSo = await phieu(id, ghep, { maSoThue: '0900000009' });
    const r2 = await t.goi('ke_toan', '/hoa-don/luu', { ...boSo, dong: boSo.dong.map((d) => ({ ...d, tienHoaDon: null })) });
    expect(r2.nd.loi).toEqual({ tongHoaDon: 'Hóa đơn ghi 3.115.800 đ, đang thiếu 324.000 đ.' });
    expect([s.chup(), s.demDong()]).toEqual(truoc);

    const dung = await phieu(id, ghep, { maSoThue: '0900000009' });
    dung.dong[1] = { ...(dung.dong[1] as Form['dong'][number]), soLuong: 8000 } as never;
    await t.lam('ke_toan', '/hoa-don/luu', dung);
    expect(t.nhatKy().find((n) => n.viec === 'Sửa số AI đọc')).toMatchObject({ truocSau: 'Mã số thuế: 090000009 thành 0900000009. Bả Matit trét Autowave: 6 thành 8 cái', lyDo: 'So với ảnh' });
  });

  it('bấm lưu hai lần, hoặc hai máy cùng lưu, thì chỉ có một phiếu', async () => {
    const id = await guiAnh();
    await docXong();
    const dl = await phieu(id, { 2: { matHangId: await taoRap(), dvt: 'Hộp' } });
    const [a, b2] = await Promise.all([t.goi('ke_toan', '/hoa-don/luu', dl, { khoa: 'mot-lan' }), t.goi('ke_toan', '/hoa-don/luu', dl, { khoa: 'mot-lan' })]);
    expect([a.ma, b2.ma]).toEqual([200, 200]);
    expect(b2.nd.so).toBe(a.nd.so);
    expect(await t.goi('chu_gara', '/hoa-don/luu', dl)).toMatchObject({ ma: 409, nd: { thongBao: 'Hóa đơn này đã lưu ở phiếu MH-001' } });
    expect(t.db.select().from(b.phieuMua).all()).toHaveLength(1);
  });

  it('chụp lại hóa đơn đã nhập: báo trùng, không cho lưu lần nữa, bỏ ảnh thì sổ không đổi', async () => {
    const rap = await taoRap();
    const id = await guiAnh();
    await docXong();
    await t.lam('ke_toan', '/hoa-don/luu', await phieu(id, { 2: { matHangId: rap, dvt: 'Hộp' } }));
    // Máy đọc thiếu số 0 đứng đầu vẫn là một tờ.
    ai.dan(() => ({ json: { ...HOA_DON_PPG, soHoaDon: { giaTri: '2841', chac: true } } }));
    const id2 = await guiAnh();
    expect((await docXong())[0]).toMatchObject({ id: id2, tinhTrang: 'nghi_trung', trung: { so: 'MH-001' } });
    expect((await xem(id2)).trung).toMatchObject({ so: 'MH-001', soHoaDon: '0002841', tong: 3_115_800, nguoi: 'Nguyễn Thị Hoa' });
    const truoc = s.chup();
    const r = await t.goi('ke_toan', '/hoa-don/luu', await phieu(id2));
    expect(r).toMatchObject({ ma: 422, nd: { loi: { soHoaDon: 'Hóa đơn 2841 đã được nhập ngày 31/12' } } });
    await t.lam('ke_toan', '/hoa-don/bo', { id: id2 });
    expect(await cho()).toEqual([]);
    expect(s.chup()).toEqual(truoc);
    expect((await t.goi('ke_toan', '/hoa-don/luu', await phieu(id2))).nd.thongBao).toBe('Hóa đơn này đã bỏ rồi');
  });

  it('trả ngay bằng tiền mặt thì quỹ giảm, không ghi nợ. Mã số thuế khác hồ sơ, ngày sau hôm nay thì hỏi hoặc chặn', async () => {
    const id = await guiAnh();
    await docXong();
    const ghep = { 2: { matHangId: await taoRap(), dvt: 'Hộp' } };
    expect((await t.goi('ke_toan', '/hoa-don/luu', await phieu(id, ghep, { ngayHoaDon: '2027-01-01' }))).nd.loi.ngayHoaDon).toBeTruthy();
    const khac = await t.goi('ke_toan', '/hoa-don/luu', await phieu(id, ghep, { maSoThue: '0900000123' }));
    expect(khac.nd).toMatchObject({ ma: 'CAN_XAC_NHAN', canhBao: [{ ma: 'KHAC_MA_SO_THUE', o: 'maSoThue' }] });
    const truoc = s.chup();
    const kq = await t.lam('ke_toan', '/hoa-don/luu', await phieu(id, ghep, { cachTra: s.q.tienMat, hanTra: null }));
    expect(kq.quy).toEqual({ ten: 'Tiền mặt', tu: 25_811_000, den: 22_695_200 });
    expect(s.chup().no.phai_tra).toBe(truoc.no.phai_tra);
  });
});

it('20 hóa đơn, AI đọc sai ở đâu máy chủ cũng không cho lưu, và chi phí từng tờ được ghi lại', async () => {
  const hang = Array.from({ length: 6 }, (_, i) => t.db.insert(b.matHang).values({ ma: `TH-${i}`, ten: `Hàng thử ${i}`, kho: 'phu_tung', dvt: 'Cái', giaVon: 0, giaVonDau: 0, giaBan: 0, taoLuc: 0 }).returning().get());
  const mau = Array.from({ length: 20 }, (_, k) => {
    const dong = hang.slice(0, 1 + (k % 6)).map((h, i) => { const [sl, gia] = [1 + ((k * 7 + i * 3) % 12), 15_500 + k * 7300 + i * 41_000]; return { ten: h.ten, dvt: 'Cái', soLuong: sl, donGia: gia, thanhTien: sl * gia, thueSuat: null, chac: true }; });
    return { ...HOA_DON_PPG, soHoaDon: { giaTri: `8${String(k).padStart(4, '0')}`, chac: true }, dong, tongThanhToan: { giaTri: dong.reduce((a, d) => a + d.thanhTien, 0), chac: true } };
  });
  // Mỗi tờ sai một kiểu: tổng, số lượng, đơn giá, thành tiền, sót dòng hoặc thêm dòng.
  const lamSai = (h: (typeof mau)[number], k: number) => {
    const d = h.dong.map((x) => ({ ...x }));
    const cuoi = d.at(-1) as (typeof d)[number];
    if (k % 5 === 0) return { ...h, tongThanhToan: { giaTri: h.tongThanhToan.giaTri + 90_000, chac: true } };
    if (k % 5 === 1) cuoi.soLuong += 3;
    else if (k % 5 === 2) cuoi.donGia += 9000;
    else if (k % 5 === 3) cuoi.thanhTien += 100_000;
    else d.push({ ...cuoi, ten: 'Hàng thử 0 ghi hai lần', thanhTien: cuoi.thanhTien });
    return { ...h, dong: d };
  };
  let sai = true;
  const theoAnh = new Map<string, number>();
  ai.dan((yc) => {
    const ma = yc.messages[0].content[0].source.data as string;
    if (!theoAnh.has(ma)) theoAnh.set(ma, theoAnh.size);
    const k = theoAnh.get(ma) as number;
    const h = mau[k] as (typeof mau)[number];
    return { json: sai ? lamSai(h, k) : h, dung: { vao: 5000 + k, ra: 800 } };
  });
  const tep = [];
  for (let i = 0; i < 20; i++) tep.push(await t.taiTep('ke_toan', `hd-${i}.png`, anh()));
  const ids: number[] = [...(await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: tep.slice(0, 10) })).ids, ...(await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: tep.slice(10) })).ids];
  expect((await docXong()).map((h) => h.tinhTrang)).toEqual(Array(20).fill('can_sua'));
  const truoc = s.chup();
  for (const id of ids) {
    const f = await phieu(id);
    const r = await t.goi('ke_toan', '/hoa-don/luu', { ...f, dong: f.dong.map((d) => ({ ...d, matHangId: d.matHangId ?? hang[5]?.id, dvt: 'Cái' })) });
    expect(r.ma, `tờ ${id}: ${JSON.stringify(r.nd)}`).toBe(422);
    expect(Object.keys(r.nd.loi).some((o) => o === 'tongHoaDon' || /^dong\.\d+\.(soLuong|donGia)$/.test(o)), JSON.stringify(r.nd.loi)).toBe(true);
  }
  expect(s.chup()).toEqual(truoc);

  // Đọc lại cho đúng thì cả 20 tờ lưu được, công nợ tăng đúng bằng tổng 20 tờ.
  sai = false;
  for (const id of ids) await t.lam('ke_toan', '/hoa-don/doc-lai', { id });
  expect((await docXong((ds) => ds.every((h) => h.tinhTrang === 'cho_xac_nhan'))).length).toBe(20);
  for (const id of ids) await t.lam('ke_toan', '/hoa-don/luu', await phieu(id), { xacNhan: Object.fromEntries(hang.map((h) => [`LECH_GIA_${h.ma}`, true as const])) });
  expect(s.chup().no.phai_tra).toBe(mau.reduce((a, h) => a + h.tongThanhToan.giaTri, 0));

  const chiPhi = await t.xem('ke_toan', '/cai-dat/ai?thang=2026-12');
  expect(chiPhi.hoaDon).toHaveLength(20);
  // Mỗi tờ đọc hai lần: 2 x (5.0xx token vào x 4 USD + 800 token ra x 20 USD) / 1 triệu.
  expect(chiPhi.hoaDon.every((h: { chiPhi: number; soLan: number }) => h.soLan === 2 && h.chiPhi >= 72_000 && h.chiPhi < 73_000)).toBe(true);
  expect(chiPhi.tong).toBe(chiPhi.hoaDon.reduce((a: number, h: { chiPhi: number }) => a + h.chiPhi, 0));
}, 30_000);

describe('file XML, không cần mạng', () => {
  const XML = { ten: 'Phụ Tùng Hùng Phát', mst: '0900000201', kyHieu: 'C26THP', so: '512', ngay: '2026-12-30', dong: [{ ten: 'Cản trước Toyota Vios', dvt: 'Cái', sl: 2, gia: 1_250_000 }, { ten: 'Đèn sương mù trái Vios', dvt: 'Cái', sl: 2, gia: 620_000 }], tong: 3_740_000 };
  it('AI tắt và mất mạng vẫn đọc đúng từng số, lưu được', async () => {
    await t.lam('chu_gara', '/cai-dat/ai', { bat: false });
    await ai.tat();
    const id = (await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: [await t.taiTep('ke_toan', '0000512.xml', Buffer.from(xmlHoaDon(XML)))] })).ids[0];
    expect((await cho())[0]).toMatchObject({ nguon: 'xml', tinhTrang: 'cho_xac_nhan', ncc: 'Phụ Tùng Hùng Phát', soHoaDon: '512', tong: 3_740_000 });
    expect((await xem(id)).form).toMatchObject({ kyHieu: '1C26THP', maSoThue: '0900000201', ngayHoaDon: '2026-12-30' });
    const kq = await t.lam('ke_toan', '/hoa-don/luu', await phieu(id));
    expect(kq.tong).toBe(3_740_000);
    expect(ai.yeuCau).toEqual([]);
  });
  it('hóa đơn có thuế: giá nhập kho đã gồm thuế, công nợ bằng đúng số phải trả', async () => {
    const doc = docXml(Buffer.from(xmlHoaDon({ ...XML, dong: [{ ten: 'Cản trước Toyota Vios', dvt: 'Cái', sl: 3, gia: 1_157_407.41, tien: 3_472_222, thue: '8%' }], thue: 277_778, tong: 3_750_000 })));
    expect(doc).toMatchObject({ tienThue: 277_778, tongThanhToan: { giaTri: 3_750_000 }, dong: [{ thueSuat: 8 }] });
    const id = (await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: [await t.taiTep('ke_toan', 'thue.xml', Buffer.from(xmlHoaDon({ ...XML, so: '513', dong: [{ ten: 'Cản trước Toyota Vios', dvt: 'Cái', sl: 7, gia: 1_157_407.41, tien: 8_101_852, thue: '8%' }], thue: 648_148, tong: 8_750_000 })))] })).ids[0];
    const f = await phieu(id);
    expect(f.dong[0]).toMatchObject({ donGia: 1_250_000, tienHoaDon: 8_750_000 });
    expect((await t.lam('ke_toan', '/hoa-don/luu', f)).tong).toBe(8_750_000);
  });
  it('mua nhiều cái giá lẻ thì công nợ vẫn bằng đúng hóa đơn, trả hết hàng thì nợ về 0', async () => {
    const oc = t.db.insert(b.matHang).values({ ma: 'PT-20', ten: 'Ốc 6 ly', kho: 'phu_tung', dvt: 'Cái', giaVon: 0, giaVonDau: 0, giaBan: 0, taoLuc: 0 }).returning().get().id;
    const id = (await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: [await t.taiTep('ke_toan', 'oc.xml', Buffer.from(xmlHoaDon({ ...XML, so: '514', dong: [{ ten: 'Ốc 6 ly', dvt: 'Cái', sl: 100, gia: 1234.5 }], tong: 123_450 })))] })).ids[0];
    const kq = await t.lam('ke_toan', '/hoa-don/luu', await phieu(id));
    expect(kq.tong).toBe(123_450);
    const c = await t.xem('ke_toan', `/mua-hang/chi-tiet?id=${kq.id}`);
    const tra = (soLuong: number) => t.lam('ke_toan', '/mua-hang/tra-hang', { phieuMuaId: kq.id, dongId: c.dong[0].id, soLuong, ngay: '2026-12-31', lyDo: 'Hàng lỗi', cachXuLy: 'tru_no', tepIds: [] });
    await tra(40_000);
    await tra(60_000);
    expect(s.chup().no.phai_tra).toBe(0);
    expect((await t.xem('ke_toan', '/kho/the?id=' + oc)).ton).toBe(0);
  });
  it.each([
    ['không phải hóa đơn', '<?xml version="1.0"?><a><b>1</b></a>', 'File XML này không phải hóa đơn điện tử. Chọn file khác, hoặc nhập tay.'],
    ['có DOCTYPE', `<?xml version="1.0"?><!DOCTYPE a [<!ENTITY x "x">]>${xmlHoaDon(XML).split('\n').slice(1).join('')}`, 'File XML này không phải hóa đơn điện tử. Chọn file khác, hoặc nhập tay.'],
    ['ghi bằng đô la', xmlHoaDon({ ...XML, tienTe: 'USD' }), 'Hóa đơn ghi bằng USD, không phải tiền Việt. Nhập tay theo số tiền đã quy đổi.'],
  ])('file XML %s thì nói rõ vì sao', async (_, nd, cau) => {
    await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: [await t.taiTep('ke_toan', 'a.xml', Buffer.from(nd))] });
    expect((await cho())[0]).toMatchObject({ tinhTrang: 'chua_doc_duoc', loi: cau });
  });
});

describe('tắt AI, mất mạng, khóa sai', () => {
  it('tắt AI thì ảnh vẫn lưu, nhập tay theo ảnh vẫn được. Bật lại thì AI đọc tiếp', async () => {
    await t.lam('chu_gara', '/cai-dat/ai', { bat: false });
    const [a, c] = [await guiAnh(), await guiAnh()];
    expect((await cho()).map((h) => [h.tinhTrang, h.loi])).toEqual([['cho_doc', CAU_AI.tat], ['cho_doc', CAU_AI.tat]]);
    const tay = { id: a, nccId: s.n.hungPhat, maSoThue: '', kyHieu: '1C26THP', soHoaDon: '0000600', ngayHoaDon: '2026-12-31', tongHoaDon: 1_250_000, cachTra: 'ghi_no', hanTra: '2027-01-30', dong: [{ matHangId: s.h.can, dvt: 'Cái', soLuong: 1000, donGia: 1_250_000, giam: 0, tenHoaDon: null, tienHoaDon: null }] };
    expect((await t.goi('ke_toan', '/hoa-don/luu', { ...tay, tongHoaDon: 1_520_000 })).nd.loi).toEqual({ tongHoaDon: 'Hóa đơn ghi 1.520.000 đ, đang thiếu 270.000 đ.' });
    await t.lam('ke_toan', '/hoa-don/luu', tay);
    expect(ai.yeuCau).toEqual([]);
    // Các đường AI khác cũng báo rõ, không treo.
    expect(await t.tho('POST', '/ai/dien-phieu', { cau: 'trả tiền cơm 350k' }, t.cookie.ke_toan)).toMatchObject({ ma: 503, nd: { thongBao: CAU_AI.tat } });
    await t.lam('chu_gara', '/cai-dat/ai', { bat: true });
    expect((await docXong())[0]).toMatchObject({ id: c, soHoaDon: '0002841' });
  });
  it('mất mạng thì giữ ảnh, có mạng lại thì tự đọc, không tốn tiền cho lần hỏng', async () => {
    ai.dan(() => ({ cat: true }));
    const id = await guiAnh();
    await docXong((ds) => ds[0]?.loi !== null);
    expect((await cho())[0]).toMatchObject({ tinhTrang: 'cho_doc', loi: CAU_AI.matMangAnh });
    ai.dan(() => ({ json: HOA_DON_PPG }));
    docHangCho(t.ht);
    expect((await docXong())[0]).toMatchObject({ id, tinhTrang: 'can_sua' });
    expect(t.db.select().from(b.aiGoi).all().map((g) => [g.ketQua, g.chiPhi > 0])).toEqual([['matMang', false], ['xong', true]]);
  }, 20_000);
  it('khóa sai thì nói là khóa sai, đổi khóa đúng thì đọc tiếp. Khóa không lộ ra đâu cả', async () => {
    await t.lam('chu_gara', '/cai-dat/ai', { bat: true, khoa: 'khoa-sai-bi-mat' });
    await guiAnh();
    await docXong((ds) => ds[0]?.loi !== null);
    expect((await cho())[0]).toMatchObject({ tinhTrang: 'cho_doc', loi: CAU_AI.saiKhoa });
    expect((await t.tho('POST', '/ai/thu-khoa', {}, t.cookie.chu_gara)).nd.thongBao).toBe(CAU_AI.saiKhoa);
    expect((await t.tho('POST', '/ai/thu-khoa', { khoa: KHOA_GIA }, t.cookie.chu_gara)).nd).toEqual({ duoc: true });
    expect((await t.tho('POST', '/ai/thu-khoa', { khoa: KHOA_GIA }, t.cookie.ke_toan)).ma).toBe(403);
    await t.lam('chu_gara', '/cai-dat/ai', { bat: true, khoa: KHOA_GIA });
    await docXong();
    const lo = JSON.stringify([await t.xem('chu_gara', '/cai-dat/ai?thang=2026-12'), await t.xem('chu_gara', '/cai-dat'), t.nhatKy(), ai.yeuCau]);
    expect(lo).not.toContain('khoa-sai-bi-mat');
    expect(lo).not.toContain(KHOA_GIA);
  });
  it('ảnh không phải hóa đơn, AI trả lời hỏng, ảnh HEIC: chuyển sang Chưa đọc được, không tự đọc lại mãi', async () => {
    ai.dan(() => ({ json: { ...HOA_DON_PPG, laHoaDon: false } }));
    await guiAnh();
    expect((await docXong())[0]).toMatchObject({ tinhTrang: 'chua_doc_duoc', loi: CAU_AI.khongPhaiHoaDon });
    ai.dan(() => ({ chu: '{"laHoaDon": tr', dungVi: 'max_tokens' }));
    await guiAnh();
    expect((await docXong())[0]).toMatchObject({ tinhTrang: 'chua_doc_duoc', loi: CAU_AI.khongDoc });
    const n = ai.yeuCau.length;
    await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: [await t.taiTep('ke_toan', 'IMG_1.HEIC', Buffer.from('\x00\x00\x00\x18ftypheic\x00\x00\x00\x00', 'latin1'))] });
    expect((await docXong())[0]).toMatchObject({ tinhTrang: 'chua_doc_duoc', loi: CAU_AI.heic });
    docHangCho(t.ht);
    expect(ai.yeuCau).toHaveLength(n);
    // Lần trả lời hỏng vẫn tốn tiền, nên vẫn ghi chi phí.
    expect(t.db.select().from(b.aiGoi).all().at(-1)).toMatchObject({ ketQua: 'khongDoc', chiPhi: 6000 });
  });
});

it('chỉ gửi ra ngoài ảnh hóa đơn và lời dặn, không gửi dữ liệu nào khác của gara', async () => {
  const id = (await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: [await t.taiTep('ke_toan', 'trang-1.png', anh()), await t.taiTep('ke_toan', 'trang-2.png', anh())], gop: true })).ids;
  expect(id).toHaveLength(1);
  await docXong();
  const [yc] = ai.yeuCau;
  expect(yc).toMatchObject({ model: 'claude-opus-5-6', fallbacks: 'default', output_config: { effort: 'medium', format: { type: 'json_schema' } } });
  expect(yc.messages[0].content.map((c: { type: string }) => c.type)).toEqual(['image', 'image', 'text']);
  for (const x of ['tools', 'temperature', 'thinking']) expect(yc).not.toHaveProperty(x);
  const chu = JSON.stringify({ ...yc, messages: yc.messages[0].content[2] });
  for (const x of ['Bảo Việt', 'A. Dũng', '0900000201', 'Nguyễn Thị Hoa', 'trang-1.png']) expect(chu).not.toContain(x);
  // PDF gửi dạng tài liệu, không phải ảnh.
  await t.lam('ke_toan', '/hoa-don/nhan', { tepIds: [await t.taiTep('ke_toan', 'hoa-don.pdf', Buffer.from('%PDF-1.4\n%%EOF'))] });
  await docXong();
  expect(ai.yeuCau[1].messages[0].content[0]).toMatchObject({ type: 'document', source: { type: 'base64', media_type: 'application/pdf' } });
});

describe('chụp bằng điện thoại', () => {
  const may = (duong: string, tc: { ck?: string | undefined; than?: unknown; ip?: string; tep?: Buffer } = {}) =>
    t.app.inject({ method: tc.than !== undefined || tc.tep ? 'POST' : 'GET', url: `/api${duong}`, remoteAddress: tc.ip ?? '192.168.1.23', headers: { ...(tc.ck ? { cookie: tc.ck } : {}), 'user-agent': 'iPhone', ...(tc.tep ? { 'content-type': 'application/octet-stream' } : {}) }, ...(tc.tep ? { payload: tc.tep } : tc.than !== undefined ? { payload: tc.than as object } : {}) });
  const taoMa = async () => {
    const r = await t.tho('POST', '/chup/tao-ma', {}, t.cookie.ke_toan);
    return { id: r.nd.id as number, ma: (r.nd.diaChi[0] as string).split('/chup/')[1] as string, nd: r.nd };
  };
  const noi = async () => {
    const { ma, id } = await taoMa();
    const r = await may('/chup/noi', { than: { ma } });
    return { id, ma, ck: String(r.headers['set-cookie']).split(';')[0] as string, r };
  };

  it('mã dùng một lần, trong 10 phút, chỉ trong mạng của gara', async () => {
    const { ma, nd } = await taoMa();
    expect(nd.hetHan - t.ht.dongHo()).toBe(600_000);
    expect(JSON.stringify(t.db.select().from(b.maChup).all())).not.toContain(ma);
    expect((await may('/chup/noi', { than: { ma }, ip: '113.160.1.1' })).json().thongBao).toBe('Điện thoại đang dùng 4G hoặc Wi-Fi khác. Chuyển về Wi-Fi của gara rồi quét lại.');
    expect((await may('/chup/noi', { than: { ma: 'doan-bua' } })).statusCode).toBe(403);
    const r = await may('/chup/noi', { than: { ma } });
    expect(r.json()).toEqual({ nguoi: 'Nguyễn Thị Hoa' });
    expect((await may('/chup/noi', { than: { ma } })).json().ma).toBe('DA_DUNG');
    // Tải lại trang trên đúng điện thoại đó thì vẫn dùng tiếp.
    expect((await may('/chup/noi', { than: { ma }, ck: String(r.headers['set-cookie']).split(';')[0] })).statusCode).toBe(200);
    const cu = await taoMa();
    t.troi(11 * 60_000);
    expect((await may('/chup/noi', { than: { ma: cu.ma } })).json().ma).toBe('HET_HAN');
    expect((await t.tho('GET', `/chup/ma/${cu.id}`, undefined, t.cookie.ke_toan)).nd.noi).toBeNull();
  });

  it('điện thoại chỉ gửi được ảnh, không xem được sổ, không xem được tờ của máy khác', async () => {
    const { ck } = await noi();
    for (const d of ['/danh-muc', '/cong-no', '/hoa-don/cho', '/tep/1', '/cai-dat', '/thu-chi?tu=2026-12-01&den=2026-12-31']) expect((await may(d, { ck })).statusCode, d).toBe(401);
    expect((await may('/hoa-don/luu', { ck, than: { dl: {} } })).statusCode).toBe(401);
    expect((await may('/chup/tep', { tep: anh() })).statusCode).toBe(401);
    const cuaMay = await guiAnh();
    expect((await may(`/chup/hoa-don/${cuaMay}`, { ck })).statusCode).toBe(404);
    // Khóa tài khoản kế toán thì điện thoại cũng bị ngắt.
    t.db.update(b.nguoiDung).set({ hoatDong: false }).where(eq(b.nguoiDung.ten, 'Nguyễn Thị Hoa')).run();
    expect((await may('/chup/toi', { ck })).statusCode).toBe(401);
    t.db.update(b.nguoiDung).set({ hoatDong: true }).where(eq(b.nguoiDung.ten, 'Nguyễn Thị Hoa')).run();
    t.troi(12 * 3_600_000 + 1);
    expect((await may('/chup/toi', { ck })).statusCode).toBe(401);
  });

  it('thiếu phần cuối thì báo ngay trên điện thoại, chụp lại thì thay ảnh cũ, máy tính nhận đúng một tờ', async () => {
    const { ck, id: maId } = await noi();
    expect((await t.tho('GET', `/chup/ma/${maId}`, undefined, t.cookie.ke_toan)).nd).toMatchObject({ noi: 'Nguyễn Thị Hoa' });
    ai.dan(() => ({ json: { ...HOA_DON_PPG, tongThanhToan: { giaTri: null, chac: false }, thieu: ['tong_thanh_toan'] } }));
    const tai = async () => (await may('/chup/tep', { ck, tep: anh() })).json().id as number;
    const dau = await tai();
    const id = (await may('/chup/hoa-don', { ck, than: { tepIds: [dau] } })).json().id;
    await docXong();
    expect((await may(`/chup/hoa-don/${id}`, { ck })).json()).toMatchObject({ trangThai: 'doc_xong', doc: { tong: null, thieu: [['Thiếu phần cuối hóa đơn', 'Không thấy dòng tổng thanh toán. Lùi điện thoại ra để thấy đủ 4 góc.']] } });
    ai.dan(() => ({ json: HOA_DON_PPG_SAI }));
    const lai = await tai();
    expect((await may('/chup/hoa-don', { ck, than: { id, tepIds: [lai] } })).json().id).toBe(id);
    await docXong();
    expect((await may(`/chup/hoa-don/${id}`, { ck })).json().doc).toMatchObject({ ncc: 'NPP Sơn PPG Chính Hãng', soHoaDon: '0002841', soDong: 3, tong: 3_115_800, chuaChac: ['Mã số thuế', 'Dòng Bả Matit trét Autowave'], thieu: [] });
    expect((await xem(id)).tep.map((x: { id: number }) => x.id)).toEqual([lai]);
    expect((await cho())[0]).toMatchObject({ id, nguon: 'dien_thoai' });
    expect(await cho()).toHaveLength(1);
    expect((await may('/chup/toi', { ck })).json()).toMatchObject({ nguoi: 'Nguyễn Thị Hoa', daGui: 1 });
    await t.lam('ke_toan', '/hoa-don/bo', { id });
    expect((await may('/chup/hoa-don', { ck, than: { id, tepIds: [lai] } })).json().thongBao).toBe('Máy tính đã xử lý hóa đơn này rồi. Bấm Chụp hóa đơn khác.');
  });
});

describe('kho lưu hóa đơn', () => {
  it('tìm theo số, nhà cung cấp, tên hàng. Tải về theo tháng, thay ảnh thì ảnh cũ vẫn giữ', async () => {
    const id = await guiAnh();
    await docXong();
    const kq = await t.lam('ke_toan', '/hoa-don/luu', await phieu(id, { 2: { matHangId: await taoRap(), dvt: 'Hộp' } }));
    const kho = (q: string) => t.xem('ke_toan', `/hoa-don/kho-luu?${q}`);
    expect((await kho('thang=2026-12'))[0]).toMatchObject({ soHoaDon: '0002841', loaiFile: 'Ảnh', conNo: 3_115_800, hanTra: '2027-01-30', nguoiChup: 'Nguyễn Thị Hoa', nguoiLuu: 'Nguyễn Thị Hoa' });
    expect(await kho('thang=2026-11')).toEqual([]);
    for (const tim of ['2841', 'ppg', 'giay rap', 'MH-001']) expect(await kho(`thang=2026-11&tim=${encodeURIComponent(tim)}`), tim).toHaveLength(1);
    await t.lam('ke_toan', '/hoa-don/thay-anh', { phieuMuaId: kq.id, tepIds: [await t.taiTep('ke_toan', 'ro-hon.png', anh())] });
    expect((await kho('thang=2026-12'))[0].tep.map((x: { nhom: string }) => x.nhom)).toEqual(['hoa_don_cu', 'hoa_don']);
    const zip = await t.app.inject({ method: 'GET', url: '/api/hoa-don/tai-ve?thang=2026-12', headers: { cookie: t.cookie.ke_toan as string } });
    expect(zip.headers['content-type']).toBe('application/zip');
    expect(zip.rawPayload.toString('latin1')).toContain('2026-12-31 NPP Son PPG Chinh Hang 0002841 MH-001 1.png');
  });
  it('file ZIP đúng chuẩn, giải nén ra đúng nội dung', () => {
    const z = taoZip([{ ten: 'a.txt', nd: Buffer.from('xin chào'), luc: new Date(2026, 11, 31, 9, 42) }, { ten: 'đ.txt', nd: Buffer.alloc(0), luc: new Date(2026, 11, 31) }]);
    expect(z.readUInt32LE(0)).toBe(0x04034b50);
    const cuoi = z.subarray(-22);
    expect([cuoi.readUInt16LE(10), z.readUInt32LE(cuoi.readUInt32LE(16))]).toEqual([2, 0x02014b50]);
  });
});
