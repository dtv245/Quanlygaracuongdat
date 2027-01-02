import Excel from 'exceljs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tonKho } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { tungNgay } from '../../apps/server/src/nghiepVu/soLieu.ts';
import { type Ban, cong, hang, taoBan } from './ban.ts';
import { MAT_KHAU } from './thu.ts';

// Bấm Làm tròn hay gõ số tiền giảm đều là một: bớt một số đồng trên tổng, sau phần giảm theo phần trăm.
let m: Ban;
beforeEach(async () => void (m = await taoBan()));
afterEach(() => m.t.dong());

type D = Record<string, unknown> & { id: number; ten: string; giamTien: number; soLuong: number };
const DUYET = { duyet: { matKhau: MAT_KHAU.chu_gara } };
const XAC_NHAN = { xacNhan: { 'BAN_LO_PT-11': 'Khách quen, bớt cho khách' } };
/** Form báo giá ở trang 8 bản vẽ: gò 900, cản 1.800, đèn 950, giảm 5% còn 3.467.500 đ. */
const TRANG_8 = () => [cong('Gò nắn tai xe trước', 900_000), hang(m.s.h.can, 1_800_000), hang(m.s.h.den, 950_000)];
const ghiNo = async (id: number) => {
  const d = await m.don(id);
  await m.lam('/don-ban/thu', { donBanId: id, dong: d.khoan.filter((k: { con: number }) => k.con > 0).map((k: { id: number; con: number }) => ({ khoanId: k.id, cach: 'ghi_no', soTien: k.con, hanTra: '2027-01-15' })) });
};
const traHang = (donBanId: number, d: D, soLuong = d.soLuong) => m.lam('/don-ban/tra-hang', { donBanId, dong: [{ id: d.id, soLuong, tinhTrang: 'dung_duoc' }], lyDo: 'Giao sai hàng', cachXuLy: 'tru_no' });
const tongGiam = (ds: D[]) => ds.reduce((t, d) => t + d.giamTien, 0);

describe('Báo giá giảm tiền', () => {
  it('giảm 5% còn 3.467.500 đ, làm tròn còn 3.460.000 đ: báo giá, bản in, đơn bán và công nợ cùng một số', async () => {
    const g = await m.lap(TRANG_8(), { chietKhau: 500, giamTien: 7_500 });
    expect(g.tong).toBe(3_460_000);
    const d = await m.bg(g.id);
    expect(d.tien).toMatchObject({ tienHang: 3_650_000, chietKhau: 182_500, giamTien: 7_500, tong: 3_460_000 });
    expect(tongGiam(d.cacBan[0].dong)).toBe(7_500);
    expect((await m.xem(`/in/bao-gia?id=${g.id}`)).tien).toMatchObject({ chietKhau: 182_500, giamTien: 7_500, tong: 3_460_000 });
    expect((await m.duyet(g.id)).tong).toBe(3_460_000);
    const o = await m.taoDon(g.id);
    expect(o.tong).toBe(3_460_000);
    expect(m.s.chup()).toMatchObject({ no: { phai_thu: 3_460_000 }, laiLo: { doanhThu: 3_460_000, giaVon: 1_870_000, laiRong: 1_590_000 } });
    expect((await m.don(o.id)).don).toMatchObject({ tienHang: 3_650_000, chietKhau: 500, tong: 3_460_000 });
  });

  it('giảm nhiều hơn tổng hoặc nhập số âm thì không lưu được. Giảm đúng bằng tổng sau phần trăm thì được', async () => {
    const dong = [cong('Rửa khoang máy', 200_000)];
    expect(await m.loi('/bao-gia/luu', m.baoGia(dong, { chietKhau: 1000, giamTien: 180_001 }))).toEqual({ giamTien: 'Lớn hơn tổng báo giá 180.000 đ' });
    expect(await m.loi('/bao-gia/luu', m.baoGia(dong, { giamTien: -1 }))).toEqual({ giamTien: 'Không nhập số âm' });
    expect((await m.lap(dong, { chietKhau: 1000, giamTien: 180_000 })).tong).toBe(0);
  });

  it('khách bỏ bớt việc thì phần giảm của việc đó cũng bỏ theo, không bớt hết vào việc còn lại', async () => {
    const g = await m.lap([cong('Gò nắn tai xe trước', 900_000), cong('Rửa khoang máy', 100_000)], { giamTien: 100_000 });
    const ban = (await m.bg(g.id)).cacBan[0];
    expect(ban.dong.map((d: D) => d.giamTien)).toEqual([90_000, 10_000]);
    await m.lam('/bao-gia/gui', { id: g.id });
    const kq = await m.lam('/bao-gia/duyet', { id: g.id, banId: ban.id, dong: [{ id: ban.dong[0].id, dongY: false, lyDoBo: 'Khách để lần sau' }, { id: ban.dong[1].id, dongY: true }], cach: 'dien_thoai', nguoi: 'A. Dũng', luc: '2026-12-30T08:50', henXong: '2027-01-02T17:00', tepIds: [] });
    expect(kq.tong).toBe(90_000);
    expect((await m.taoDon(g.id)).tong).toBe(90_000);
  });

  it('bảo hiểm và khách cùng được giảm theo phần của mình', async () => {
    const g = await m.lap([cong('Gò nắn tai xe trước', 900_000, { aiTra: 'bao_hiem' }), cong('Kiểm tra, cân chỉnh đèn', 100_000, { aiTra: 'khach' })], {
      loaiKhach: 'bao_hiem', congTyBhId: m.s.k.baoViet, soHoSo: 'BV-HY-2612-045', giamTien: 50_000, chia: { mucTuTra: 200_000, giamDinh: 'Anh Nam', dienThoaiGiamDinh: '0900000333', tepIds: [] },
    });
    expect((await m.bg(g.id)).tien.chia).toMatchObject({ tong: 950_000, khongTra: 95_000, baoHiem: 655_000, khach: 295_000 });
    await m.duyet(g.id);
    // Số với bảo hiểm đã chốt ở báo giá, lúc lập đơn không bớt thêm được.
    expect(await m.loi('/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay: m.homNay(), giamTien: 5_000 })).toEqual({ giamTien: 'Xe bảo hiểm thì số tiền đã chốt ở báo giá. Muốn bớt cho khách thì bấm Giảm nợ ở màn Công nợ.' });
    const o = await m.taoDon(g.id);
    expect((await m.don(o.id)).khoan.map((k: { phaiTra: number }) => k.phaiTra)).toEqual([295_000, 655_000]);
  });

  it('sửa báo giá đã gửi: đổi được số giảm, nhật ký ghi rõ cũ và mới, bản cũ giữ nguyên', async () => {
    const g = await m.lap([cong('Gò nắn tai xe trước', 903_000)], { giamTien: 3_000 });
    await m.lam('/bao-gia/gui', { id: g.id });
    const cu = (await m.bg(g.id)).cacBan[0];
    const kq = await m.lam('/bao-gia/ban-moi', { id: g.id, dong: cu.dong.map((d: D) => ({ ...d, gocId: d.id })), chietKhau: 0, giamTien: 53_000, lyDo: 'Khách xin bớt giá' });
    expect(kq.tong).toBe(850_000);
    const d = await m.bg(g.id);
    expect(d.cacBan.map((b: { tien: { tong: number } }) => b.tien.tong)).toEqual([900_000, 850_000]);
    expect(d.nhatKy[0].truocSau).toBe('giảm tiền 3.000 đ thành 53.000 đ. Tổng 900.000 đ thành 850.000 đ');
  });

  it('gọi máy chủ gắn sẵn phần giảm vào từng dòng thì không được tính', async () => {
    expect((await m.lap([cong('Gò nắn tai xe trước', 900_000, { giamTien: 500_000 })])).tong).toBe(900_000);
  });
});

describe('Giảm tiền làm giá bán xuống dưới giá vốn', () => {
  it('kế toán phải ghi lý do và chờ chủ gara duyệt, không lách được bằng ô giảm tiền', async () => {
    const dl = m.baoGia([hang(m.s.h.den, 950_000)], { giamTien: 400_000 });
    const r = await m.t.goi('ke_toan', '/bao-gia/luu', dl);
    expect(r.nd.canhBao[0]).toMatchObject({ tieuDe: 'Giá bán thấp hơn giá vốn', noiDung: expect.stringContaining('bán 550.000 đ') });
    expect((await m.t.goi('ke_toan', '/bao-gia/luu', dl, XAC_NHAN)).ma).toBe(403);
    expect(await m.lam('/bao-gia/luu', dl, { ...DUYET, ...XAC_NHAN })).toMatchObject({ tong: 550_000 });
    // Còn trên giá vốn thì lưu như thường.
    expect((await m.lap([hang(m.s.h.den, 950_000)], { giamTien: 300_000 })).tong).toBe(650_000);
  });

  it('món chủ gara đã cho bán lỗ mà lúc lập đơn bớt thêm nữa thì hỏi lại', async () => {
    const g = await m.lam('/bao-gia/luu', m.baoGia([hang(m.s.h.den, 550_000)]), { ...DUYET, ...XAC_NHAN });
    await m.duyet(g.id);
    const dl = { baoGiaId: g.id, ngay: m.homNay() };
    expect((await m.t.goi('ke_toan', '/don-ban/tu-bao-gia', { ...dl, giamTien: 50_000 }, XAC_NHAN)).ma).toBe(403);
    expect(tonKho(m.t.db, m.s.h.den)).toBe(2000);
    expect((await m.lam('/don-ban/tu-bao-gia', dl)).tong).toBe(550_000);
  });
});

describe('Đơn bán bớt thêm lúc lập đơn', () => {
  it('khách duyệt 3.467.500 đ, lúc lập đơn làm tròn còn 3.460.000 đ. Báo giá giữ số khách đã duyệt', async () => {
    const g = await m.lap(TRANG_8(), { chietKhau: 500 });
    await m.duyet(g.id);
    expect(await m.loi('/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay: m.homNay(), giamTien: 3_467_501 })).toEqual({ giamTien: 'Lớn hơn tổng đơn 3.467.500 đ' });
    const o = await m.lam('/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay: m.homNay(), giamTien: 7_500 });
    expect(o.tong).toBe(3_460_000);
    expect(m.s.chup().no.phai_thu).toBe(3_460_000);
    expect((await m.bg(g.id)).tien.tong).toBe(3_467_500);
    const d = await m.don(o.id);
    expect(tongGiam(d.dong)).toBe(7_500);
    expect(d.lai.khachTra).toBe(3_460_000);
    expect(d.nhatKy[0].truocSau).toContain('tổng 3.460.000 đ, bớt thêm 7.500 đ');
  });

  it('đã giảm ở báo giá rồi bớt thêm lúc lập đơn, cả phần phát sinh: cộng lại đúng từng đồng', async () => {
    const g = await m.lap(TRANG_8(), { chietKhau: 333, giamTien: 12_345 });
    const truoc = (await m.duyet(g.id)).tong;
    await m.lam('/bao-gia/phat-sinh', { id: g.id, dong: [cong('Thay dây an toàn', 77_777)], nguoiPhatHienId: m.tho, henXong: '2027-01-05T17:00', moTa: 'Dây an toàn bị kẹt khóa', tepIds: [] });
    const tong = (await m.duyet(g.id)).tong;
    expect(tong).toBe(truoc + 77_777);
    const o = await m.lam('/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay: m.homNay(), giamTien: 54_321 });
    expect(o.tong).toBe(tong - 54_321);
    expect(tongGiam((await m.don(o.id)).dong)).toBe(12_345 + 54_321);
  });
});

describe('Bán lẻ giảm tiền', () => {
  const ban = (tc: Record<string, unknown> = {}) => ({ khachId: m.s.k.dung, loaiKhach: 'le', ngay: m.homNay(), dong: [{ loai: 'hang_hoa', matHangId: m.s.h.den, dvt: 'Cái', soLuong: 2000, donGia: 953_000 }], giamTien: 6_000, thuNgay: 1_900_000, quyId: m.s.q.tienMat, ghiNo: 0, ...tc });
  it('1.906.000 đ làm tròn còn 1.900.000 đ: thu đủ 1.900.000 đ là hết nợ', async () => {
    const quy = m.s.chup().quy.tienMat;
    const o = await m.lam('/don-ban/ban-le', ban());
    expect(o.tong).toBe(1_900_000);
    expect(m.s.chup()).toMatchObject({ no: { phai_thu: 0 }, laiLo: { doanhThu: 1_900_000 }, quy: { tienMat: quy + 1_900_000 } });
    expect((await m.don(o.id)).don).toMatchObject({ tienHang: 1_906_000, tong: 1_900_000 });
  });
  it('thu theo số chưa giảm thì báo thừa, giảm quá tổng thì báo ở ô giảm tiền. Khách vãng lai cũng giảm được', async () => {
    expect(await m.loi('/don-ban/ban-le', ban({ thuNgay: 1_906_000 }))).toEqual({ ghiNo: 'Tổng đơn 1.900.000, mới có 1.906.000. Thừa 6.000 đ.' });
    expect(await m.loi('/don-ban/ban-le', ban({ giamTien: 1_906_001 }))).toMatchObject({ giamTien: 'Lớn hơn tổng đơn 1.906.000 đ' });
    expect((await m.lam('/don-ban/ban-le', ban({ vangLai: true, khachId: null }))).tong).toBe(1_900_000);
  });
});

describe('Trả hàng của đơn đã giảm tiền', () => {
  it('trả 1 trong 2 đèn thì trả lại đúng giá đã giảm, trả nốt thì nợ về đúng 0', async () => {
    const o = await m.lam('/don-ban/ban-le', { khachId: m.s.k.dung, loaiKhach: 'le', ngay: m.homNay(), dong: [{ loai: 'hang_hoa', matHangId: m.s.h.den, dvt: 'Cái', soLuong: 2000, donGia: 953_000 }], giamTien: 6_000, thuNgay: 0, ghiNo: 1_900_000, hanTra: '2027-01-15' });
    const den = (await m.don(o.id)).dong[0];
    expect(den.giaTra).toBe(950_000);
    expect(await traHang(o.id, den, 1000)).toMatchObject({ soTien: 950_000 });
    expect(m.s.chup().no.phai_thu).toBe(950_000);
    await traHang(o.id, den, 1000);
    expect(m.s.chup()).toMatchObject({ no: { phai_thu: 0 }, laiLo: { doanhThu: 0, giaVon: 0 } });
  });
  it('giảm phần trăm lẻ cộng giảm tiền lẻ, trả từng món một thì nợ vẫn về đúng 0', async () => {
    const g = await m.lap([hang(m.s.h.den, 950_333, { soLuong: 2000 }), hang(m.s.h.can, 1_800_777), hang(m.s.h.ba, 195_111, { soLuong: 3000 })], { chietKhau: 333, giamTien: 9_871 });
    await m.duyet(g.id);
    const o = await m.lam('/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay: m.homNay(), giamTien: 1_234 });
    await ghiNo(o.id);
    for (const d of (await m.don(o.id)).dong as D[]) for (let da = 0; da < d.soLuong; da += 1000) expect((await traHang(o.id, d, 1000)).soTien).toBeGreaterThan(0);
    expect(m.s.chup()).toMatchObject({ no: { phai_thu: 0 }, laiLo: { doanhThu: 0, giaVon: 0 } });
  });
});

describe('Báo cáo và file Excel', () => {
  it('doanh thu dịch vụ cộng phụ tùng bằng đúng đơn sau khi giảm, file Excel cộng lại cũng đúng số đó', async () => {
    const g = await m.lap([cong('Gò nắn tai xe trước', 900_000), hang(m.s.h.can, 1_800_000)], { giamTien: 90_000 });
    await m.duyet(g.id);
    await m.taoDon(g.id);
    expect(tungNgay(m.t.db, m.homNay(), m.homNay())[0]).toMatchObject({ doanhThu: 2_610_000, dichVu: 870_000, phuTung: 1_740_000 });
    const r = await m.t.app.inject({ method: 'GET', url: `/api/xuat-excel?phan=ban&tu=${m.homNay()}&den=${m.homNay()}&giaVon=co`, headers: { cookie: m.t.cookie.ke_toan as string } });
    const so = new Excel.Workbook();
    await so.xlsx.load(r.rawPayload as unknown as ArrayBuffer);
    const dong = (so.getWorksheet('Bán hàng')?.getSheetValues() ?? []).slice(2) as unknown[][];
    // Đơn giá sau giảm, thành tiền, giá vốn, lãi trước lương.
    expect(dong.map((d) => d.slice(10))).toEqual([[870_000, 870_000, 0, 870_000], [1_740_000, 1_740_000, 1_250_000, 490_000]]);
  });
});
