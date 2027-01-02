import { CAU, CAU_BAN, CAU_EXCEL, CAU_SO_DU, docBangDem, docBangTonDau, TEN_VANG_LAI } from '@garapro/core';
import { eq } from 'drizzle-orm';
import Excel from 'exceljs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { soDuQuy, tonKho } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { type Ban, taoBan } from './ban.ts';

const PIN = '246810';
let m: Ban;
beforeEach(async () => void (m = await taoBan('2026-12-30T09:00:00+07:00')));
afterEach(() => m.t.dong());

const datPin = () => m.t.lam('chu_gara', '/cai-dat/mat-khau-so-du', { matKhauMoi: PIN, nhapLai: PIN });
async function file(dong: unknown[][], trang = 'Kho'): Promise<Buffer> {
  const so = new Excel.Workbook();
  so.addWorksheet('Trống');
  so.addWorksheet(trang).addRows(dong);
  return Buffer.from(await so.xlsx.writeBuffer());
}
const doc = async (nd: Buffer, vai: 'ke_toan' | null = 'ke_toan') => {
  const r = await m.t.app.inject({ method: 'POST', url: '/api/kho/doc-excel', headers: { 'content-type': 'application/octet-stream', ...(vai ? { cookie: m.t.cookie[vai] as string } : {}) }, payload: nd });
  return { ma: r.statusCode, nd: r.json() };
};
const hang = (ma: string) => m.t.db.select().from(b.matHang).where(eq(b.matHang.ma, ma)).get()!;

describe('đọc file Excel', () => {
  it('đọc trang đầu tiên có dữ liệu, cột nào cũng nhận theo tên dù đổi thứ tự, có dòng tiêu đề to ở trên, có công thức', async () => {
    const { ma, nd } = await doc(await file([
      ['DANH SÁCH TỒN KHO GARA'],
      [],
      ['STT', 'Tên hàng', 'Mã hàng', 'ĐVT', 'SL', 'Giá nhập', 'Kho'],
      [1, 'Bugi Denso Iridium', 'pt-02', 'cái', 10, { formula: '300000/2', result: 150_000 }, 'Phụ tùng'],
      [2, { richText: [{ text: 'Dầu bóng ' }, { text: '2K' }] }, 'SN-94', 'Lít', 2.5, '340.000', 'Kho sơn gò'],
      [3, 'Ốc nhựa', 1001, 'Cái', 0, 2000.4, 'Phụ tùng'],
      ['', 'Tổng cộng', '', '', 12.5, '', ''],
    ]));
    expect(ma).toBe(200);
    expect(nd.trang).toBe('Kho');
    expect(docBangTonDau(nd.bang)).toEqual([
      { ma: 'PT-02', ten: 'Bugi Denso Iridium', kho: 'phu_tung', dvt: 'Cái', soLuong: 10_000, giaVon: 150_000 },
      { ma: 'SN-94', ten: 'Dầu bóng 2K', kho: 'son_go', dvt: 'Lít', soLuong: 2500, giaVon: 340_000 },
      { ma: '1001', ten: 'Ốc nhựa', kho: 'phu_tung', dvt: 'Cái', soLuong: 0, giaVon: 2000 },
    ]);
  });

  it('đọc lại được đúng file mẫu của phần mềm', async () => {
    const mau = await m.t.app.inject({ url: '/api/kho/mau-ton-dau', headers: { cookie: m.t.cookie.ke_toan as string } });
    const { nd } = await doc(mau.rawPayload);
    expect(docBangTonDau(nd.bang)).toMatchObject([{ ma: 'PT-02', soLuong: 10_000, giaVon: 150_000 }, { ma: 'SN-04', soLuong: 2000, giaVon: 340_000 }]);
  });

  it('không phải file .xlsx thì nói rõ phải làm gì, chưa đăng nhập thì bị chặn', async () => {
    expect((await doc(Buffer.from('ma;ten\n1;2')))).toMatchObject({ ma: 422, nd: { thongBao: CAU_EXCEL.saiLoai } });
    expect((await doc(Buffer.from('d0cf11e0a1b11ae1', 'hex')))).toMatchObject({ ma: 422, nd: { thongBao: CAU_EXCEL.xlsCu } });
    expect((await doc(Buffer.from('PK\x03\x04hỏng')))).toMatchObject({ ma: 422, nd: { thongBao: CAU_EXCEL.hong } });
    expect((await doc(await file([])))).toMatchObject({ ma: 422, nd: { thongBao: CAU_EXCEL.trong } });
    expect((await doc(await file([['a']]), null)).ma).toBe(401);
  });
});

describe('nhập thẳng vào kho', () => {
  const dong = [{ ma: 'PT-90', ten: 'Gương chiếu hậu Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 4000, giaVon: 450_000 }];
  it('phải có mật khẩu 6 số. Chọn được ngày cũ, quỹ và công nợ không đổi', async () => {
    const quy = soDuQuy(m.t.db, m.s.q.tienMat);
    expect(await m.loi('/kho/ton-dau', { dong, matKhau: PIN })).toEqual({ matKhau: CAU_SO_DU.chuaDat });
    await datPin();
    expect(await m.loi('/kho/ton-dau', { dong })).toEqual({ matKhau: CAU_SO_DU.dinhDang });
    expect(await m.loi('/kho/ton-dau', { dong, matKhau: '000000' })).toEqual({ matKhau: CAU_SO_DU.saiMatKhau });
    expect(await m.loi('/kho/ton-dau', { dong, matKhau: PIN, ngay: '2026-12-31' })).toEqual({ ngay: CAU.chuaToi });
    expect(hang('PT-90')).toBeUndefined();

    expect(await m.lam('/kho/ton-dau', { dong, matKhau: PIN, ngay: '2026-12-15' })).toEqual({ soMatHang: 1, giaTri: 1_800_000 });
    expect(tonKho(m.t.db, hang('PT-90').id)).toBe(4000);
    expect(m.t.db.select().from(b.theKho).where(eq(b.theKho.matHangId, hang('PT-90').id)).all()).toMatchObject([{ ngay: '2026-12-15', loai: 'dau_ky', soLuong: 4000 }]);
    expect(soDuQuy(m.t.db, m.s.q.tienMat)).toBe(quy);
    expect(m.t.nhatKy().at(-1)?.truocSau).toBe('1 mặt hàng, 1.800.000 đ, tính từ ngày 15/12/2026');
    expect(JSON.stringify(m.t.nhatKy())).not.toContain(PIN);
  });

  it('không ghi vào ngày đã chốt sổ', async () => {
    await datPin();
    m.t.db.insert(b.soNgay).values({ ngay: '2026-12-15', trangThai: 'da_chot', luc: 0, nguoi: 'Nguyễn Thị Hoa', tienDem: 0, tienSo: 0, nguoiDem: 'Nguyễn Thị Hoa', soLanSua: 0 }).run();
    expect(await m.loi('/kho/ton-dau', { dong, matKhau: PIN, ngay: '2026-12-15' })).toEqual({ ngay: 'Ngày 15/12 đã chốt sổ' });
    m.t.db.delete(b.soNgay).run();
  });
});

describe('kiểm kê bằng file Excel', () => {
  it('tải file đếm của đợt, điền rồi đọc lại. Ẩn số trên sổ thì file cũng không có', async () => {
    const { id } = await m.lam('/kiem-ke/tao', { kho: 'ca_hai', demGi: 'tat_ca', hang: [], ngay: '2026-12-30', nguoiDemId: m.tho, anSo: true });
    const r = await m.t.app.inject({ url: `/api/kiem-ke/mau-dem?id=${id}`, headers: { cookie: m.t.cookie.ke_toan as string } });
    const { nd } = await doc(r.rawPayload);
    const dot = await m.xem(`/kiem-ke/chi-tiet?id=${id}`);
    expect(nd.bang[0]).toEqual(['Mã hàng', 'Tên hàng', 'Kho', 'Đơn vị tính', 'Số đếm được', 'Lý do lệch']);
    expect(nd.bang).toHaveLength(dot.dong.length + 1);
    nd.bang[1][4] = 7;
    nd.bang[1][5] = 'Vỡ khi lắp';
    nd.bang[2][4] = '2,5';
    const dem = docBangDem(nd.bang);
    expect(dem[0]).toEqual({ ma: dot.dong[0].ma, kho: dot.dong[0].kho, demDuoc: 7000, lyDo: 'Vỡ khi lắp', saiSo: false });
    expect(dem[1]).toMatchObject({ demDuoc: 2500, saiSo: false });
    expect(dem[2]).toMatchObject({ demDuoc: null, saiSo: false });
  });

  it('file tự làm chỉ có mã và số lượng cũng đọc được, chữ không phải số thì báo', () => {
    expect(docBangDem([['Mã SP', 'Thực tế'], ['pt-01', 3], ['SN-02', 'hết'], ['', '']])).toEqual([
      { ma: 'PT-01', kho: null, demDuoc: 3000, lyDo: null, saiSo: false },
      { ma: 'SN-02', kho: null, demDuoc: null, lyDo: null, saiSo: true },
    ]);
    expect(docBangDem([['abc', 'xyz']])).toEqual([]);
  });
});

describe('khách vãng lai', () => {
  const le = (tc: object = {}) => ({ vangLai: true, khachId: null, xeId: null, loaiKhach: 'le', ngay: '2026-12-30', dong: [{ loai: 'hang_hoa', matHangId: m.s.h.can, dvt: 'Cái', soLuong: 1000, donGia: 1_800_000 }], thuNgay: 1_800_000, quyId: m.s.q.tienMat, maGiaoDich: null, ghiNo: 0, hanTra: null, ...tc });
  it('bán không cần tên, số điện thoại, biển số: kho trừ hàng, quỹ cộng tiền, mọi lần dùng chung một khách', async () => {
    const [ton, quy] = [tonKho(m.t.db, m.s.h.can), soDuQuy(m.t.db, m.s.q.tienMat)];
    const a = await m.lam('/don-ban/ban-le', le());
    const c = await m.lam('/don-ban/ban-le', le({ dong: [{ loai: 'dich_vu', ten: 'Vá lốp', dvt: 'Lần', soLuong: 1000, donGia: 50_000 }], thuNgay: 50_000 }));
    expect(tonKho(m.t.db, m.s.h.can)).toBe(ton - 1000);
    expect(soDuQuy(m.t.db, m.s.q.tienMat)).toBe(quy + 1_850_000);
    const [d1, d2] = [await m.don(a.id), await m.don(c.id)];
    expect(d1).toMatchObject({ khach: TEN_VANG_LAI, bienSo: null, trangThai: 'thu_du', conNo: 0 });
    expect(d1.don.khachId).toBe(d2.don.khachId);
    expect(m.t.db.select().from(b.khach).where(eq(b.khach.ten, TEN_VANG_LAI)).all()).toMatchObject([{ dienThoai: null, loai: 'le' }]);
  });

  it('phải trả đủ tiền ngay, không ghi nợ. Không chọn vãng lai thì vẫn phải chọn khách', async () => {
    expect(await m.loi('/don-ban/ban-le', le({ thuNgay: 1_000_000 }))).toEqual({ thuNgay: CAU_BAN.vangLaiTraDu(1_800_000) });
    expect(await m.loi('/don-ban/ban-le', le({ thuNgay: 800_000, ghiNo: 1_000_000, hanTra: '2027-01-15' }))).toEqual({ ghiNo: CAU_BAN.vangLaiKhongNo });
    expect(await m.loi('/don-ban/ban-le', le({ vangLai: false }))).toEqual({ khachId: 'Chọn khách, hoặc thêm khách mới' });
    expect(m.t.db.select().from(b.khach).where(eq(b.khach.ten, TEN_VANG_LAI)).all()).toEqual([]);
  });
});
