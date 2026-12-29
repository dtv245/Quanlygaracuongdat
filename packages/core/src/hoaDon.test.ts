import { describe, expect, it } from 'vitest';
import { dienTuHoaDon, docNgayIn, docSoIn, gopDong, hangGanGiong, type HoaDonDoc, maTiepTheo, soDaSua, soTienTrongCau, timNcc } from './hoaDon.ts';
import { DIA_CHI_AI, laMayNay, MO_HINH_AI, MO_HINH_GEMINI, QtCaiDatAi } from './quyTac/hoaDon.ts';
import { loiTheoO } from './quyTac/chung.ts';
import { lechTongHoaDon, QtHoaDonVao } from './quyTac/hoaDon.ts';

const NCC = [{ id: 1, ten: 'NPP Sơn PPG Chính Hãng', maSoThue: '0900000009', hoatDong: true }, { id: 2, ten: 'Phụ Tùng Hùng Phát', maSoThue: null, hoatDong: true }, { id: 3, ten: 'Phụ Tùng Hùng Phát Hà Nội', maSoThue: null, hoatDong: true }];
const HANG = [{ id: 1, ma: 'SN-01', ten: 'Sơn lót 2K Sikkens', dvt: 'Cái' }, { id: 2, ma: 'SN-02', ten: 'Bả Matit trét Autowave', dvt: 'Cái' }, { id: 5, ma: 'SN-05', ten: 'Giấy ráp P400', dvt: 'Tờ' }];
const kho = (them = {}) => ({ ncc: NCC, hang: HANG, daNho: [], dvtMua: () => [], lechToiDa: 10, ...them });
const o = <T>(giaTri: T, chac = true) => ({ giaTri, chac });
const dong = (ten: string, soLuong: number, donGia: number, tc = {}) => ({ ten, dvt: 'Cái', soLuong, donGia, thanhTien: soLuong * donGia, thueSuat: null, chac: true, ...tc });
const PPG = (tc: Partial<HoaDonDoc> = {}): HoaDonDoc => ({
  laHoaDon: true, nhaCungCap: o('NPP Sơn PPG Chính Hãng'), maSoThue: o('0900000009'), kyHieu: o('1C26TPG'), soHoaDon: o('0002841'), ngayHoaDon: o('2026-12-31'),
  dong: [dong('Sơn lót 2K Sikkens', 5, 302_400), dong('Bả Matit trét Autowave', 8, 162_000), dong('Giấy ráp P240, hộp 100 tờ', 3, 102_600, { dvt: 'Hộp' })], chietKhau: null, tienThue: null, tongThanhToan: o(3_115_800), thieu: [], ...tc,
});
/** Phiếu như người dùng thấy sau khi ghép đủ mã hàng. */
const phieu = (doc: HoaDonDoc) => {
  const d = dienTuHoaDon(doc, kho());
  return { id: 1, nccId: d.nccId, maSoThue: d.maSoThue, kyHieu: d.kyHieu, soHoaDon: d.soHoaDon, ngayHoaDon: d.ngayHoaDon, tongHoaDon: d.tongHoaDon, cachTra: 'ghi_no', hanTra: '2027-01-30', dong: d.dong.map((x, i) => ({ ...x, matHangId: x.matHangId ?? 90 + i, dvt: x.dvt || 'Hộp' })) };
};
/** Chỗ sai mà phần mềm chỉ ra, theo đúng hai lớp kiểm: từng dòng và tổng. */
const loi = (p: ReturnType<typeof phieu>) => {
  const kq = QtHoaDonVao.safeParse(p);
  const cau = lechTongHoaDon(p.dong, p.tongHoaDon, 10).cau;
  return { ...(kq.success ? {} : loiTheoO(kq.error)), ...(cau ? { tongHoaDon: cau } : {}) };
};

describe('hóa đơn 0002841 của bản vẽ', () => {
  it('đọc đúng thì điền đủ, 5 x 302.400, 8 x 162.000, 3 x 102.600 ra 3.115.800 đ', () => {
    const d = dienTuHoaDon(PPG(), kho());
    expect(d).toMatchObject({ nccId: 1, maSoThue: '0900000009', kyHieu: '1C26TPG', soHoaDon: '0002841', ngayHoaDon: '2026-12-31', tongHoaDon: 3_115_800, xemLai: [], daCongThue: false });
    expect(d.dong.map((x) => [x.matHangId, x.dvt, x.soLuong, x.donGia, x.tienHoaDon])).toEqual([[1, 'Cái', 5000, 302_400, 1_512_000], [2, 'Cái', 8000, 162_000, 1_296_000], [null, '', 3000, 102_600, 307_800]]);
    expect(lechTongHoaDon(d.dong, d.tongHoaDon, 10)).toEqual({ tong: 3_115_800, cau: null });
    expect(loi(phieu(PPG()))).toEqual({});
  });
  it('AI đọc nhầm 8 thành 6 và thiếu một số của mã số thuế: đủ câu báo như bản vẽ, không lưu được', () => {
    const sai = PPG({ maSoThue: o('090000009', false), dong: [dong('Sơn lót 2K Sikkens', 5, 302_400), dong('Bả Matit trét Autowave', 6, 162_000, { thanhTien: 1_296_000, chac: false }), dong('Giấy ráp P240, hộp 100 tờ', 3, 102_600)] });
    const d = dienTuHoaDon(sai, kho());
    expect(d.xemLai).toEqual(['maSoThue', 'dong.1']);
    expect(d.nccId).toBe(1);
    expect(loi(phieu(sai))).toEqual({ maSoThue: 'Mới có 9 số. Mã số thuế công ty có 10 số, chi nhánh có 13 số.', 'dong.1.soLuong': 'Hóa đơn ghi 1.296.000', tongHoaDon: 'Hóa đơn ghi 3.115.800 đ, đang thiếu 324.000 đ.' });
  });
  it('sai đơn giá thì chỉ vào ô đơn giá, bỏ sót một dòng thì tổng lệch', () => {
    expect(loi(phieu(PPG({ dong: [dong('Sơn lót 2K Sikkens', 5, 302_400), dong('Bả Matit trét Autowave', 8, 126_000, { thanhTien: 1_296_000 }), dong('Giấy ráp P240, hộp 100 tờ', 3, 102_600)] })))).toEqual({ 'dong.1.donGia': 'Hóa đơn ghi 1.296.000', tongHoaDon: 'Hóa đơn ghi 3.115.800 đ, đang thiếu 288.000 đ.' });
    expect(loi(phieu(PPG({ dong: PPG().dong.slice(0, 2) })))).toEqual({ tongHoaDon: 'Hóa đơn ghi 3.115.800 đ, đang thiếu 307.800 đ.' });
  });
});

describe('20 hóa đơn mẫu', () => {
  // Số ngẫu nhiên có hạt giống cố định, chạy lần nào cũng như nhau.
  let hat = 20261231;
  const ngauNhien = (n: number) => { hat = (hat * 1_103_515_245 + 12_345) % 2_147_483_648; return hat % n; };
  const mau = Array.from({ length: 20 }, (_, k) => {
    const ds = Array.from({ length: 1 + ngauNhien(8) }, (__, i) => dong(`Mặt hàng ${k}-${i}`, 1 + ngauNhien(40), (1 + ngauNhien(2000)) * 1000 + ngauNhien(10) * 100));
    return PPG({ soHoaDon: o(String(k + 1).padStart(7, '0')), dong: ds, tongThanhToan: o(ds.reduce((t, d) => t + (d.thanhTien ?? 0), 0)) });
  });
  it('đọc đúng thì cả 20 tờ lưu được', () => {
    expect(mau.map((m) => Object.keys(loi(phieu(m))).length)).toEqual(Array(20).fill(0));
  });
  it('sai một chữ số ở số lượng, đơn giá, thành tiền, tổng, hoặc sót một dòng thì tờ nào cũng bị chặn', () => {
    const saiSo = (n: number) => (String(n).length > 1 ? Number(String(n).replace(/\d(?=\d*$)/, (c) => String((Number(c) + 3) % 10))) || n + 7 : n + 3);
    for (const m of mau) {
      const i = ngauNhien(m.dong.length);
      const sua = (doi: object) => m.dong.map((d, j) => (j === i ? { ...d, ...doi } : d));
      const d = m.dong[i] as (typeof m.dong)[number];
      const bienThe: [string, HoaDonDoc][] = [
        ['số lượng', { ...m, dong: sua({ soLuong: saiSo(d.soLuong as number) }) }],
        ['đơn giá', { ...m, dong: sua({ donGia: saiSo((d.donGia as number) / 100) * 100 }) }],
        ['thành tiền', { ...m, dong: sua({ thanhTien: saiSo(d.thanhTien as number) + 1000 }) }],
        ['tổng', { ...m, tongThanhToan: o((m.tongThanhToan.giaTri as number) + 100_000) }],
        ['sót dòng', { ...m, dong: [...m.dong.slice(0, i), ...m.dong.slice(i + 1)] }],
        ['số lượng và thành tiền cùng sai', { ...m, dong: sua({ soLuong: (d.soLuong as number) + 1, thanhTien: (d.thanhTien as number) + (d.donGia as number) }) }],
      ];
      for (const [ten, x] of bienThe) expect(Object.keys(loi(phieu(x))), `hóa đơn ${m.soHoaDon.giaTri}, sai ${ten}`).not.toEqual([]);
    }
  });
});

describe('ghép tên hàng và nhà cung cấp', () => {
  it('mã số thuế khớp trước, không có thì so tên, hai nơi giống nhau thì không đoán', () => {
    expect(timNcc('Công ty khác hẳn', '0900000009', NCC)).toBe(1);
    expect(timNcc('CÔNG TY TNHH SƠN PPG CHÍNH HÃNG', null, NCC)).toBe(1);
    expect(timNcc('Cửa hàng Phụ Tùng Hùng Phát', null, NCC)).toBe(2);
    expect(timNcc('Hùng', null, NCC)).toBeNull();
    expect(timNcc('Lốp Minh Đức', null, NCC)).toBeNull();
    expect(timNcc(null, null, NCC)).toBeNull();
  });
  it('gần giống thì chỉ gợi ý, không tự ghép. Đã nhớ thì tự ghép đúng nhà cung cấp đó', () => {
    expect(dienTuHoaDon(PPG(), kho()).dong[2]?.matHangId).toBeNull();
    expect(hangGanGiong('Giấy ráp P240, hộp 100 tờ', HANG)).toMatchObject({ ma: 'SN-05', khac: ['P240', 'hộp', '100', 'tờ'] });
    expect(hangGanGiong('Lốp Michelin 185/60R15', HANG)).toBeNull();
    const daNho = [{ nccId: 1, ten: 'GIẤY RÁP P240 hộp 100 tờ', matHangId: 5, dvt: 'Hộp' }];
    expect(dienTuHoaDon(PPG(), kho({ daNho, dvtMua: () => ['Hộp'] })).dong[2]).toMatchObject({ matHangId: 5, dvt: 'Hộp' });
    expect(dienTuHoaDon(PPG({ nhaCungCap: o('Phụ Tùng Hùng Phát'), maSoThue: o(null as unknown as string) }), kho({ daNho })).dong[2]?.matHangId).toBeNull();
  });
  it('gợi ý mã tiếp theo cùng kho', () => {
    expect(maTiepTheo('SN', ['SN-01', 'SN-06', 'PT-11'])).toBe('SN-07');
    expect(maTiepTheo('PT', [])).toBe('PT-01');
  });
});

describe('hóa đơn có thuế', () => {
  it('đơn giá chưa thuế thì tự cộng thuế, tổng vẫn đúng từng đồng', () => {
    const d = dienTuHoaDon(PPG({ dong: [dong('Sơn lót 2K Sikkens', 5, 280_000, { thueSuat: 8 }), dong('Bả Matit trét Autowave', 7, 143_333, { thueSuat: 8 })], tienThue: 192_266, tongThanhToan: o(2_595_597) }), kho());
    expect(d.daCongThue).toBe(true);
    expect(d.dong.map((x) => [x.donGia, x.tienHoaDon])).toEqual([[302_400, 1_512_000], [154_800, 1_083_597]]);
    expect(lechTongHoaDon(d.dong, d.tongHoaDon, 10).cau).toBeNull();
  });
  it('mua nhiều cái giá lẻ thì tiền từng dòng vẫn bằng đúng hóa đơn, không lệch vì làm tròn đơn giá', () => {
    // 100 con ốc 1.234,5 đ là 123.450 đ. Đơn giá trong kho chỉ ghi được 1.235 đ, nhân lại ra 123.500 đ.
    const d = dienTuHoaDon(PPG({ dong: [dong('Ốc 6 ly', 100, 1234.5)], tongThanhToan: o(123_450) }), kho());
    expect(d.dong[0]).toMatchObject({ donGia: 1235, tienHoaDon: 123_450 });
    expect(lechTongHoaDon(d.dong, d.tongHoaDon, 10)).toEqual({ tong: 123_450, cau: null });
  });
  it('chiết khấu chung thì chia vào từng dòng, mỗi dòng một thuế suất thì tính riêng', () => {
    const ck = dienTuHoaDon(PPG({ dong: [dong('A', 2, 500_000), dong('B', 1, 1_000_000)], chietKhau: 200_000, tongThanhToan: o(1_800_000) }), kho());
    expect(ck.dong.map((x) => [x.donGia, x.tienHoaDon])).toEqual([[450_000, 900_000], [900_000, 900_000]]);
    const thue = dienTuHoaDon(PPG({ dong: [dong('A', 1, 1_000_000, { thueSuat: 8 }), dong('B', 1, 1_000_000, { thueSuat: 10 })], tienThue: 180_000, tongThanhToan: o(2_180_000) }), kho());
    expect(thue.dong.map((x) => x.tienHoaDon)).toEqual([1_080_000, 1_100_000]);
  });
  it('đơn giá đã gồm thuế thì giữ nguyên', () => {
    expect(dienTuHoaDon(PPG({ tienThue: 230_800 }), kho())).toMatchObject({ daCongThue: false, tongHoaDon: 3_115_800 });
  });
});

it('đổi số in trên giấy ra số, dấu chấm dấu phẩy kiểu nào cũng đúng', () => {
  const dung: [string | null, number | null][] = [
    ['650.000', 650_000], ['1.512.000', 1_512_000], ['1,512,000', 1_512_000], ['3.844.800 đ', 3_844_800], ['1.512.000,00', 1_512_000], ['1,512,000.50', 1_512_000.5], ['302400', 302_400], ['1 512 000', 1_512_000], ['350.000 VNĐ', 350_000],
    ['5', 5], ['2,5', 2.5], ['2.5', 2.5], ['0,125', 0.125], ['1,25', 1.25], ['8%', 8], ['-50.000', -50_000], ['0', 0], ['', null], [null, null], ['x', null], ['không rõ', null],
  ];
  for (const [chu, so] of dung) expect(docSoIn(chu), String(chu)).toBe(so);
});

it('đổi ngày in trên giấy, ngày không có thật thì bỏ', () => {
  for (const s of ['2026-12-28', '28/12/2026', '28-12-2026', '28.12.2026', 'Ngày 28 tháng 12 năm 2026', '28 tháng 12 năm 2026']) expect(docNgayIn(s), s).toBe('2026-12-28');
  expect(docNgayIn('Ngày 5 tháng 1 năm 2027')).toBe('2027-01-05');
  for (const s of [null, '', '31/02/2026', 'tháng 12 năm 2026', '45/13/2026']) expect(docNgayIn(s), String(s)).toBeNull();
});

it('địa chỉ AI chỉ nhận đúng máy này, không nhận địa chỉ nào gửi được dữ liệu ra ngoài', () => {
  for (const d of ['http://127.0.0.1:11434', 'http://localhost:11434/', 'http://[::1]:11434', DIA_CHI_AI]) expect(laMayNay(d), d).toBe(true);
  for (const d of ['', 'http://192.168.1.5:11434', 'https://ollama.com', 'http://localhost.vi-du.com', 'http://localhost@vi-du.com', 'http://127.0.0.1:11434@vi-du.com', 'http://127.0.0.1:99999', 'http://127.0.0.1:11434/api', 'file:///C:/']) expect(laMayNay(d), d).toBe(false);
  expect(QtCaiDatAi.parse({ bat: true })).toEqual({ bat: true, nguon: 'ollama', diaChi: DIA_CHI_AI, moHinh: MO_HINH_AI, moHinhGemini: MO_HINH_GEMINI, khoaGemini: null });
  expect(QtCaiDatAi.safeParse({ bat: true, diaChi: 'http://192.168.1.5:11434' }).success).toBe(false);
});

it('khóa và mô hình Gemini: chép dính khoảng trắng thì tự bỏ, để trống là giữ khóa cũ, chữ lạ thì báo', () => {
  const doc = (dl: object) => QtCaiDatAi.safeParse({ bat: true, nguon: 'gemini', ...dl });
  expect(doc({ khoaGemini: ' AQ.Ab8RN6-khoa_gia 0123456789\n' }).data?.khoaGemini).toBe('AQ.Ab8RN6-khoa_gia0123456789');
  for (const k of ['', '   ', null, undefined]) expect(doc({ khoaGemini: k }).data?.khoaGemini).toBeNull();
  for (const k of ['ngan', 'https://aistudio.google.com/apikey', 'khóa-có-dấu-0123456789-abc']) expect(doc({ khoaGemini: k }).success, k).toBe(false);
  for (const m of ['', 'gpt-5', 'gemini-', 'gemini-3/../khac', 'gemini-3?key=1']) expect(doc({ moHinhGemini: m }).success, m).toBe(false);
  expect(doc({ moHinhGemini: 'gemini-helium' }).success).toBe(true);
});

it('ghi lại số nào đã sửa so với số AI đọc', () => {
  const doc = dienTuHoaDon(PPG({ maSoThue: o('090000009', false), dong: [dong('Bả Matit', 6, 162_000), dong('Dòng thừa', 1, 1000)] }), kho());
  expect(soDaSua(doc, doc)).toEqual([]);
  expect(soDaSua(doc, { ...doc, maSoThue: '0900000009', dong: [{ ...doc.dong[0], soLuong: 8000, dvt: 'Cái' }, { tenHoaDon: null, matHangId: 1, dvt: 'Cái', soLuong: 1000, donGia: 5 }] })).toEqual(['Mã số thuế: 090000009 thành 0900000009', 'Bả Matit: 6 thành 8 cái', 'Thêm dòng nhập tay', 'Bỏ dòng Dòng thừa']);
});

it.each([
  ['chiều nay trả tiền cơm thợ 350k tiền mặt', [350_000]], ['Ghi chi 450 nghìn tiền mặt mua giấy ráp', [450_000]], ['mua sơn hết 1tr2', [1_200_000]], ['trả 1tr250 tiền nước', [1_250_000]], ['tiền điện 3.180.000 đ', [3_180_000]],
  ['ứng 2,5 triệu', [2_500_000]], ['2.5tr tiền rác', [2_500_000]], ['2 triệu rưỡi', [2_500_000]], ['ngày 31/12 mua 2 can xăng 500k', [500_000]], ['trả tiền nước', []],
])('đọc số tiền trong câu: %s', (cau, so) => expect(soTienTrongCau(cau)).toEqual(so));

it('mua 10 tặng 1 cùng một mã: gộp thành 11 cái, tổng tiền không đổi', () => {
  const d = dienTuHoaDon(PPG({ dong: [dong('Sơn lót 2K Sikkens', 10, 302_400), dong('Sơn lót 2K Sikkens', 1, 0)], tongThanhToan: o(3_024_000) }), kho());
  const g = gopDong(d.dong, 0, 1);
  expect(g).toMatchObject([{ soLuong: 11_000, donGia: 274_909, tienHoaDon: 3_024_000 }]);
  expect(lechTongHoaDon(g, d.tongHoaDon, 10)).toEqual({ tong: 3_024_000, cau: null });
});
