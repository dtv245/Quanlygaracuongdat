import { chiaLuongTheoNgay, congNgay, cuoiThang, dauThang } from '@garapro/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { laiLoKy } from '../../apps/server/src/nghiepVu/laiLo.ts';
import { bangLuong, chiPhiLuong } from '../../apps/server/src/nghiepVu/luongTinh.ts';
import { MAT_KHAU, type MayThu, taoThu } from './thu.ts';

let t: MayThu;
beforeEach(async () => {
  t = await taoThu('2026-12-01T08:00:00+07:00');
});
afterEach(() => t.dong());

const T12 = '2026-12';
const ke = <X = any>(duong: string, dl: unknown, tc = {}) => t.lam('ke_toan', duong, dl, tc) as Promise<X>; // oxlint-disable-line typescript/no-explicit-any -- nội dung JSON tùy đường gọi
const bang = (thang = T12) => bangLuong(t.db, thang);
const cua = (ten: string, thang = T12) => {
  const d = bang(thang).dong.find((x) => x.ten.endsWith(ten));
  if (!d) throw new Error(`Không có ${ten} trong bảng lương`);
  return d;
};
const duQuy = async (id: number) => (await t.xem('ke_toan', '/danh-muc')).quy.find((q: { id: number }) => q.id === id).soDu as number;

const NGUOI = [
  ['Nguyễn Văn Cường', 'Thợ gò', 9_360_000],
  ['Trần Văn Đạt', 'Thợ sơn', 9_360_000],
  ['Lê Hữu Nam', 'Thợ máy', 8_840_000],
  ['Phạm Văn Hải', 'Thợ điện', 8_840_000],
  ['Đỗ Quang Minh', 'Thợ phụ', 6_240_000],
  ['Nguyễn Thị Hoa', 'Kế toán', 7_800_000],
] as const;
/** Ngày nghỉ và nửa ngày trong bảng công tháng 12 ở trang 1. Còn lại đi đủ, trừ chủ nhật. */
const NGHI: Record<string, number[]> = { Cường: [24], Đạt: [11, 12], Hải: [31], Minh: [1, 2] };
const CHU_NHAT = [6, 13, 20, 27];
const ngay12 = (d: number) => `2026-12-${String(d).padStart(2, '0')}`;
type Nen = { id: Record<string, number>; tienMat: number; vcb: number; mb: number; tcb: number; khoan: Record<string, number> };
const loaiNgay = (ten: string, d: number) => (NGHI[ten]?.includes(d) ? 'nghi' : ten === 'Nam' && d === 18 ? 'nua_ngay' : 'ca_ngay');

/** Dựng đúng tháng 12 ở trang 1: 6 người, bảng công, 3 khoản, 4 phiếu ứng. */
async function thang12(denNgay = 31): Promise<Nen> {
  t.datGio(ngay12(denNgay), '14:30');
  await dangNhapLai();
  const id: Record<string, number> = {};
  for (const [ten, viTri, luong] of NGUOI) id[ten.split(' ').at(-1) as string] = (await ke('/nhan-vien/luu', { ten, viTri, luongThang: luong, ngayVao: '2026-01-05' })).id;
  const quy = async (dl: object) => (await t.lam('chu_gara', '/quy/them', { tuNgay: '2026-12-01', ...dl })).id as number;
  const nh = (ten: string, soDuDau: number, so: string) => quy({ loai: 'ngan_hang', ten, nganHang: ten, soTaiKhoan: so, chuTaiKhoan: 'GARA CUONG DAT', soDuDau });
  const tienMat = await quy({ loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 60_000_000 });
  const [vcb, mb, tcb] = [await nh('Vietcombank', 96_200_000, '0011000001'), await nh('MB Bank', 50_000_000, '0033000003'), await nh('Techcombank', 0, '0022000002')];
  const khoan: Record<string, number> = {};
  const them = async (ten: string, theo: string, soTien: number, ai: string[], dungCho: string) => {
    khoan[ten] = (await ke('/bang-luong/khoan', { thang: T12, ten, dau: 'cong', theo, soTien, nhanVienIds: ai.map((a) => id[a]), dungCho })).id;
  };
  await them('Ăn trưa', 'ngay', 30_000, Object.keys(id), 'moi_thang');
  await them('Xăng xe', 'thang', 300_000, ['Cường', 'Hải'], 'moi_thang');
  for (let d = 1; d <= denNgay; d++) if (!CHU_NHAT.includes(d)) await ke('/cham-cong/luu', { ngay: ngay12(d), dong: Object.entries(id).map(([ten, nhanVienId]) => ({ nhanVienId, loai: loaiNgay(ten, d) })) });
  for (const [ten, d, soTien, quyId, ghiChu] of [['Minh', 10, 500_000, tienMat, 'Tiền thuê nhà'], ['Đạt', 15, 500_000, tienMat, null], ['Hải', 25, 1_500_000, vcb, 'Nộp học phí cho con'], ['Cường', 28, 1_000_000, tienMat, 'Việc gia đình']] as const) {
    if (d <= denNgay) await ke('/ung-luong/luu', { nhanVienId: id[ten], soTien, quyId, ngay: ngay12(d), ghiChu });
  }
  if (denNgay === 31) {
    await them('Thưởng', 'thang', 300_000, ['Cường', 'Đạt', 'Nam', 'Hải', 'Hoa'], 'thang_nay');
    for (const [ten, so] of [['Cường', 500_000], ['Hải', 200_000], ['Hoa', 200_000]] as const) await ke('/bang-luong/sua-o', { nhanVienId: id[ten], thang: T12, o: 'khoan', khoanId: khoan['Thưởng'], giaTri: so });
  }
  return { id, tienMat, vcb, mb, tcb, khoan };
}
/** Phiên đăng nhập hết hạn theo giờ giả, nên sang ngày mới thì đăng nhập lại. */
async function dangNhapLai() {
  t.cookie.ke_toan = (await t.tho('POST', '/dang-nhap', { tenDangNhap: 'hoakt', matKhau: MAT_KHAU.ke_toan })).cookie as string;
  t.cookie.chu_gara = (await t.tho('POST', '/dang-nhap', { tenDangNhap: 'chugara', matKhau: MAT_KHAU.chu_gara })).cookie as string;
}
const DUYET = { duyet: { matKhau: MAT_KHAU.chu_gara } };
const tra = (n: Nen, ai: Record<string, number | null>, them = {}) => t.goi('ke_toan', '/bang-luong/tra', { thang: T12, dong: Object.entries(ai).map(([ten, quyId]) => ({ nhanVienId: n.id[ten], conNhan: Math.max(cua(ten).conNhan, 0), quyId, ...them })) });

describe('bảng lương tháng 12 mẫu', () => {
  it('đúng từng người, tổng còn nhận 53.575.000 đ', async () => {
    const n = await thang12();
    const dong = bang().dong.map((d) => [d.ten.split(' ').at(-1), d.soCong, d.theoCong, ...['Ăn trưa', 'Xăng xe', 'Thưởng'].map((k) => d.khoan.find((x) => x.ten === k)?.soTien ?? 0), d.daUng, d.conNhan]);
    expect(dong).toEqual([
      ['Cường', 26_000, 9_360_000, 780_000, 300_000, 500_000, 1_000_000, 9_940_000],
      ['Đạt', 25_000, 9_000_000, 750_000, 0, 300_000, 500_000, 9_550_000],
      ['Nam', 26_500, 9_010_000, 795_000, 0, 300_000, 0, 10_105_000],
      ['Hải', 26_000, 8_840_000, 780_000, 300_000, 200_000, 1_500_000, 8_620_000],
      ['Minh', 25_000, 6_000_000, 750_000, 0, 0, 500_000, 6_250_000],
      ['Hoa', 27_000, 8_100_000, 810_000, 0, 200_000, 0, 9_110_000],
    ]);
    const b = bang();
    expect(b.tong).toMatchObject({ soNguoi: 6, soCong: 155_500, theoCong: 50_310_000, daUng: 3_500_000, conNhan: 53_575_000 });
    expect(b.khoan.map((k) => [k.ten, k.muc, k.moiThang, k.tong])).toEqual([['Ăn trưa', 30_000, true, 4_665_000], ['Xăng xe', 300_000, true, 600_000], ['Thưởng', 300_000, false, 1_500_000]]);
    expect(n.khoan).toBeTruthy();
    const u = await t.xem('ke_toan', '/ung-luong?thang=2026-12');
    expect(u).toMatchObject({ soPhieu: 4, tong: 3_500_000 });
    expect(u.ds[0]).toMatchObject({ so: 'TU-004', ten: 'Nguyễn Văn Cường', quy: 'Tiền mặt', ghiChu: 'Việc gia đình', soTien: 1_000_000 });
    const nv = await t.xem('ke_toan', '/nhan-vien');
    expect(nv.map((x: { conNhan: number }) => x.conNhan)).toEqual([9_940_000, 9_550_000, 10_105_000, 8_620_000, 6_250_000, 9_110_000]);
  });

  it('đủ 26 công là đủ lương tháng, làm quá 26 công được cộng thêm', async () => {
    const n = await thang12();
    expect(cua('Hoa').theoCong).toBe(8_100_000);
    // Hoa làm thêm chủ nhật 27/12: 27 thành 28,5 công, cộng 1,5 ngày lương và một bữa trưa.
    await ke('/cham-cong/luu', { ngay: '2026-12-27', dong: [{ nhanVienId: n.id.Hoa, loai: 'ca_ngay' }] });
    expect(cua('Hoa')).toMatchObject({ soCong: 28_500, theoCong: 8_550_000, conNhan: 9_590_000 });
  });

  it('ngày 28/12 lương tạm tính của Cường 9.270.000 đ, ứng 1.000.000 đ còn 8.270.000 đ', async () => {
    const n = await thang12(27);
    t.datGio('2026-12-28', '14:30');
    await dangNhapLai();
    await ke('/cham-cong/luu', { ngay: '2026-12-28', dong: [{ nhanVienId: n.id.Cường, loai: 'ca_ngay' }] });
    expect(await t.xem('ke_toan', `/ung-luong/tam-tinh?nhanVienId=${n.id.Cường}&ngay=2026-12-28`)).toEqual({ thang: T12, tamTinh: 9_270_000 });
    const truoc = await duQuy(n.tienMat);
    const kq = await ke('/ung-luong/luu', { nhanVienId: n.id.Cường, soTien: 1_000_000, quyId: n.tienMat, ngay: '2026-12-28', ghiChu: 'Việc gia đình' });
    expect(kq).toMatchObject({ so: 'TU-004', conLai: 8_270_000, thang: T12 });
    expect(await duQuy(n.tienMat)).toBe(truoc - 1_000_000);
    const p = await t.xem('ke_toan', `/thu-chi/chi-tiet?id=${kq.phieu.id}`);
    expect(p).toMatchObject({ chieu: 'chi', soTien: 1_000_000, goc: '/ung-luong?thang=2026-12', doiTuong: 'Nguyễn Văn Cường' });
    expect(p.thayDoi).toContain('Lương tháng 12 của Cường bớt 1.000.000 đ.');
  });
});

describe('làm chủ nhật', () => {
  const CN = '2026-12-27';
  const cham = (n: Nen, loai: string, ten = 'Hoa', ghiChu: string | null = null) => ke('/cham-cong/luu', { ngay: CN, dong: [{ nhanVienId: n.id[ten], loai, ghiChu }] });
  const anTrua = (ten: string) => cua(ten).khoan.find((k) => k.ten === 'Ăn trưa')?.soTien;
  const oCong = async (n: Nen, ten = 'Hoa') => (await t.xem('ke_toan', `/cham-cong?thang=${T12}`)).nguoi.find((x: { id: number }) => x.id === n.id[ten]);

  it('cả ngày 1,5 công, nửa ngày 0,75 công, bỏ chấm thì về như cũ', async () => {
    const n = await thang12();
    await cham(n, 'ca_ngay');
    expect(cua('Hoa').soCong).toBe(28_500);
    expect(await oCong(n)).toMatchObject({ tong: 28_500, o: { [CN]: { loai: 'ca_ngay', soCong: 1500 } } });
    await cham(n, 'nua_ngay');
    expect(cua('Hoa')).toMatchObject({ soCong: 27_750, theoCong: 8_325_000, conNhan: 8_325_000 + 825_000 + 200_000 });
    expect((await oCong(n)).o[CN]).toEqual({ loai: 'nua_ngay', ghiChu: null, soCong: 750 });
    await cham(n, 'nghi');
    expect(cua('Hoa').soCong).toBe(27_000);
    await cham(n, 'bo');
    expect(cua('Hoa')).toMatchObject({ soCong: 27_000, conNhan: 9_110_000 });
    expect(t.nhatKy().filter((x) => x.viec === 'Chấm công ngày 27/12/2026').map((x) => x.truocSau)).toEqual([
      'Nguyễn Thị Hoa cả ngày 1,5 công', 'Nguyễn Thị Hoa cả ngày 1,5 công thành nửa ngày 0,75 công', 'Nguyễn Thị Hoa nửa ngày 0,75 công thành nghỉ', 'Nguyễn Thị Hoa nghỉ thành để trống',
    ]);
  });
  it('ăn trưa tính theo ngày đi làm thật, một chủ nhật vẫn là một bữa', async () => {
    const n = await thang12();
    expect(anTrua('Hoa')).toBe(27 * 30_000);
    await cham(n, 'ca_ngay');
    expect(anTrua('Hoa')).toBe(28 * 30_000);
    expect(cua('Hoa').soNgay).toBe(28_000);
    // Sửa tay ngày công thì ăn trưa đổi theo đúng phần sửa thêm.
    await ke('/bang-luong/sua-o', { nhanVienId: n.id.Hoa, thang: T12, o: 'cong', giaTri: 27_500 });
    expect(cua('Hoa')).toMatchObject({ soCong: 27_500, congCham: 28_500, soNgay: 27_000 });
    expect(anTrua('Hoa')).toBe(27 * 30_000);
    await ke('/bang-luong/sua-o', { nhanVienId: n.id.Hoa, thang: T12, o: 'cong', giaTri: 0 });
    expect(cua('Hoa').soNgay).toBe(0);
  });
  it('chủ nhật đã chấm từ bản cũ giữ 1 công, mở ra bấm Lưu lại thì thành 1,5 công', async () => {
    const n = await thang12();
    await cham(n, 'ca_ngay');
    t.sqlite.prepare('UPDATE cham_cong SET so_cong = 1000, cong_them = 0 WHERE ngay = ?').run(CN);
    expect(cua('Hoa')).toMatchObject({ soCong: 28_000, soNgay: 28_000, conNhan: 9_440_000 });
    await cham(n, 'ca_ngay');
    expect(cua('Hoa')).toMatchObject({ soCong: 28_500, conNhan: 9_590_000 });
  });
  it('tháng đã trả lương thì không đổi, lưu lại chủ nhật cũ cũng không báo lỗi', async () => {
    const n = await thang12();
    await cham(n, 'ca_ngay');
    t.sqlite.prepare('UPDATE cham_cong SET so_cong = 1000, cong_them = 0 WHERE ngay = ?').run(CN);
    expect((await tra(n, { Hoa: n.mb })).ma).toBe(200);
    await cham(n, 'ca_ngay');
    expect(cua('Hoa')).toMatchObject({ soCong: 28_000, conNhan: 9_440_000 });
    expect(t.sqlite.prepare('SELECT so_cong c FROM cham_cong WHERE ngay = ?').get(CN)).toEqual({ c: 1000 });
  });
  it('lãi từng ngày cộng lại vẫn đúng bằng cả tháng', async () => {
    const n = await thang12();
    await cham(n, 'ca_ngay');
    await cham(n, 'nua_ngay', 'Nam');
    let tong = 0;
    for (let d = '2026-12-01'; d <= '2026-12-31'; d = congNgay(d, 1)) tong += chiPhiLuong(t.db, d, d);
    expect(tong).toBe(bang().tong.chiPhi);
    expect(tong).toBe(chiPhiLuong(t.db, dauThang(T12), cuoiThang(T12)));
  });
});

describe('lãi không bị trừ hai lần', () => {
  it('ứng lương và trả lương chỉ làm quỹ giảm, lãi không đổi', async () => {
    const n = await thang12();
    const thang = () => laiLoKy(t.db, '2026-12-01', '2026-12-31');
    const truoc = thang();
    expect(truoc.luong).toBe(53_575_000 + 3_500_000);
    await ke('/ung-luong/luu', { nhanVienId: n.id.Nam, soTien: 700_000, quyId: n.vcb, ngay: '2026-12-31' });
    expect(thang()).toEqual(truoc);
    const du = await duQuy(n.vcb);
    expect((await tra(n, { Nam: n.vcb })).ma).toBe(200);
    expect(await duQuy(n.vcb)).toBe(du - 9_405_000);
    expect(thang()).toEqual(truoc);
  });
  it('các ngày cộng lại đúng bằng cả tháng, kể cả khi đã trả lương vài người', async () => {
    const n = await thang12();
    await ke('/bang-luong/sua-o', { nhanVienId: n.id.Minh, thang: T12, o: 'cong', giaTri: 24_500 });
    const kiem = () => {
      let tong = 0;
      for (let d = '2026-12-01'; d <= '2026-12-31'; d = congNgay(d, 1)) tong += chiPhiLuong(t.db, d, d);
      expect(tong).toBe(chiPhiLuong(t.db, dauThang(T12), cuoiThang(T12)));
      expect(tong).toBe(bang().tong.chiPhi);
      expect(chiPhiLuong(t.db, '2026-12-01', '2026-12-15') + chiPhiLuong(t.db, '2026-12-16', '2026-12-31')).toBe(tong);
      expect(chiPhiLuong(t.db, '2026-01-01', '2026-12-31')).toBe(tong);
    };
    kiem();
    await tra(n, { Cường: n.vcb, Minh: n.tienMat });
    kiem();
    expect(chiaLuongTheoNgay({ theoNgay: 0, caThang: 0, congCaThang: 0 }, 0, 31, 31)).toBe(0);
  });
  it('phụ cấp cả tháng không tự sinh lương cho tháng chưa ai đi làm', async () => {
    await thang12();
    t.datGio('2027-01-02');
    await dangNhapLai();
    expect(bang('2027-01').tong).toMatchObject({ soNguoi: 6, soCong: 0, chiPhi: 0, conNhan: 0 });
    expect(chiPhiLuong(t.db, '2027-01-01', '2030-12-31')).toBe(0);
  });
});

describe('trả lương', () => {
  it('trả 3 người còn lại 23.980.000 đ, mỗi người một phiếu chi riêng', async () => {
    const n = await thang12();
    expect((await tra(n, { Cường: n.vcb, Đạt: n.vcb, Nam: n.vcb })).ma).toBe(200);
    expect(bang()).toMatchObject({ daTra: 3, chuaTra: { soNguoi: 3, soTien: 23_980_000 } });
    const sai = await tra(n, { Hải: n.tcb, Minh: n.tienMat, Hoa: null });
    expect(sai).toMatchObject({ ma: 422, nd: { loi: { 'dong.2.quyId': 'Chọn quỹ trả lương' } } });
    const thieu = await tra(n, { Hải: n.tcb, Minh: n.tienMat, Hoa: n.mb });
    expect(thieu).toMatchObject({ ma: 422, nd: { loi: { 'dong.0.quyId': 'Techcombank còn 0 đ. Chọn quỹ khác.' } } });
    expect(bang().daTra).toBe(3);
    const du = [await duQuy(n.vcb), await duQuy(n.tienMat), await duQuy(n.mb)];
    const r = await tra(n, { Hải: n.vcb, Minh: n.tienMat, Hoa: n.mb });
    expect(r.nd).toMatchObject({ soNguoi: 3, tong: 23_980_000 });
    expect(r.nd.phieu).toHaveLength(3);
    expect([await duQuy(n.vcb), await duQuy(n.tienMat), await duQuy(n.mb)]).toEqual([(du[0] ?? 0) - 8_620_000, (du[1] ?? 0) - 6_250_000, (du[2] ?? 0) - 9_110_000]);
    expect(bang()).toMatchObject({ daTra: 6, chuaTra: { soNguoi: 0, soTien: 0 }, tong: { conNhan: 53_575_000 } });
    // Tiền ứng đã trừ hết vào lương.
    expect(t.sqlite.prepare("SELECT coalesce(sum(c.so_tien), 0) s FROM cong_no c JOIN khoan_no k ON k.id = c.khoan_id WHERE k.so = 'ung_luong'").get()).toEqual({ s: 0 });
  });
  it('trả hai lần cho một người thì bị chặn, bấm cùng lúc cũng chỉ trả một lần', async () => {
    const n = await thang12();
    const dl = { thang: T12, dong: [{ nhanVienId: n.id.Hải, conNhan: 8_620_000, quyId: n.vcb }] };
    const du = await duQuy(n.vcb);
    const [a, b] = await Promise.all([t.goi('ke_toan', '/bang-luong/tra', dl), t.goi('chu_gara', '/bang-luong/tra', dl)]);
    expect([a.ma, b.ma].toSorted()).toEqual([200, 422]);
    expect((a.ma === 422 ? a : b).nd.loi).toEqual({ 'dong.0.nhanVienId': 'Người này đã nhận lương tháng 12' });
    expect(await duQuy(n.vcb)).toBe(du - 8_620_000);
    expect((await t.goi('ke_toan', '/bang-luong/tra', { thang: T12, dong: [dl.dong[0], dl.dong[0]] })).ma).toBe(422);
    // Khóa ngay trong cơ sở dữ liệu, dù mã có sai.
    expect(() => t.sqlite.exec("INSERT INTO tra_luong (nhan_vien_id, thang, ngay, con_nhan, bang, luc, nguoi_id) SELECT nhan_vien_id, thang, ngay, con_nhan, bang, luc, nguoi_id FROM tra_luong")).toThrow(/UNIQUE/);
  });
  it('bảng lương đổi sau khi mở màn hình thì không trả nhầm số cũ', async () => {
    const n = await thang12();
    await ke('/cham-cong/luu', { ngay: '2026-12-30', dong: [{ nhanVienId: n.id.Hoa, loai: 'nghi' }] });
    const r = await t.goi('ke_toan', '/bang-luong/tra', { thang: T12, dong: [{ nhanVienId: n.id.Hoa, conNhan: 9_110_000, quyId: n.vcb }] });
    expect(r).toMatchObject({ ma: 409, nd: { ma: 'BANG_LUONG_DA_DOI' } });
  });
  it('đã trả thì khóa ngày công và phụ cấp, Hủy trả thì tiền về quỹ và mở lại', async () => {
    const n = await thang12();
    const du = await duQuy(n.vcb);
    await tra(n, { Cường: n.vcb });
    const cham = (loai: string) => t.goi('ke_toan', '/cham-cong/luu', { ngay: '2026-12-24', dong: [{ nhanVienId: n.id.Cường, loai }] });
    expect(await cham('ca_ngay')).toMatchObject({ ma: 422, nd: { loi: { 'dong.0.loai': 'Cường đã nhận lương tháng 12' } } });
    for (const dl of [{ o: 'cong', giaTri: 27_000 }, { o: 'luong', giaTri: 1_000_000 }, { o: 'khoan', khoanId: n.khoan['Ăn trưa'], giaTri: 0 }]) {
      expect(await t.goi('ke_toan', '/bang-luong/sua-o', { nhanVienId: n.id.Cường, thang: T12, ...dl })).toMatchObject({ ma: 409, nd: { ma: 'DA_TRA_LUONG', tieuDe: 'Cường đã nhận lương tháng 12' } });
    }
    expect(await t.goi('ke_toan', '/bang-luong/khoan', { thang: T12, ten: 'Chuyên cần', dau: 'cong', theo: 'thang', soTien: 100_000, nhanVienIds: [n.id.Cường], dungCho: 'thang_nay' })).toMatchObject({ ma: 422, nd: { loi: { nhanVienIds: 'Cường đã nhận lương tháng 12' } } });
    // Đổi quy tắc 26 công hay xóa khoản cũng không đổi số đã trả.
    await ke('/bang-luong/xoa-khoan', { id: n.khoan['Ăn trưa'], thang: T12 });
    expect(cua('Cường').conNhan).toBe(9_940_000);
    expect(cua('Đạt').conNhan).toBe(8_800_000);

    const { id } = cua('Cường').tra as { id: number };
    const huy = { id, lyDo: 'Sai ngày công' };
    expect(await t.goi('ke_toan', '/bang-luong/huy-tra', huy)).toMatchObject({ ma: 403, nd: { ma: 'CAN_DUYET' } });
    expect(await duQuy(n.vcb)).toBe(du - 9_940_000);
    await ke('/bang-luong/huy-tra', huy, DUYET);
    expect(await duQuy(n.vcb)).toBe(du);
    expect(cua('Cường').tra).toBeNull();
    expect((await cham('ca_ngay')).ma).toBe(200);
    expect(cua('Cường')).toMatchObject({ soCong: 27_000, daUng: 1_000_000 });
    expect((await tra(n, { Cường: n.vcb })).ma).toBe(200);
    expect(await t.goi('chu_gara', '/bang-luong/huy-tra', huy)).toMatchObject({ ma: 409, nd: { ma: 'DA_HUY' } });
  });
  it('phiếu lương chỉ in được khi đã trả, đủ các dòng', async () => {
    const n = await thang12();
    await tra(n, { Cường: n.vcb });
    const id = cua('Cường').tra?.id;
    const [p] = await t.xem('ke_toan', `/in/phieu-luong?ids=${id}`);
    expect(p).toMatchObject({ ten: 'Nguyễn Văn Cường', viTri: 'Thợ gò', thang: T12, luongThang: 9_360_000, soCong: 26_000, conNhan: 9_940_000, ung: [{ so: 'TU-004', ngay: '2026-12-28', soTien: 1_000_000 }] });
    await ke('/bang-luong/huy-tra', { id, lyDo: 'Sai ngày công' }, DUYET);
    expect((await t.tho('GET', `/in/phieu-luong?ids=${id}`, undefined, t.cookie.ke_toan)).nd.thongBao).toBe('Trả lương xong mới in phiếu.');
  });
});

describe('ứng lương', () => {
  it('ứng quá lương thì hỏi lại, phần thừa trừ sang tháng sau', async () => {
    const n = await thang12(3);
    // Minh nghỉ ngày 1, 2 nên mới có 1 công: 240.000 + 30.000 ăn trưa.
    const dl = { nhanVienId: n.id.Minh, soTien: 400_000, quyId: n.tienMat, ngay: '2026-12-03' };
    expect(await t.goi('ke_toan', '/ung-luong/luu', dl)).toMatchObject({ ma: 409, nd: { ma: 'CAN_XAC_NHAN', canhBao: [{ ma: 'UNG_QUA', ngan: 'Lương tháng 12 mới có 270.000 đ' }] } });
    await ke('/ung-luong/luu', dl, { xacNhan: { UNG_QUA: true } });
    expect(cua('Minh')).toMatchObject({ daUng: 400_000, ungTru: 270_000, conNhan: 0, ungConLai: 130_000 });

    t.datGio('2027-01-04');
    await dangNhapLai();
    await ke('/cham-cong/luu', { ngay: '2027-01-04', dong: [{ nhanVienId: n.id.Minh, loai: 'ca_ngay' }] });
    // Tháng 12 chưa trả mà tháng 1 đã biết còn phải trừ 130.000 đ.
    expect(cua('Minh', '2027-01')).toMatchObject({ daUng: 130_000, conNhan: 140_000 });
    // Tháng 12 trừ hết vào tiền ứng: chốt được, không có phiếu chi.
    const r = await t.goi('ke_toan', '/bang-luong/tra', { thang: T12, dong: [{ nhanVienId: n.id.Minh, conNhan: 0, quyId: null }] });
    expect(r).toMatchObject({ ma: 200, nd: { phieu: [] } });
    expect(cua('Minh', '2027-01')).toMatchObject({ daUng: 130_000, conNhan: 140_000 });
    const u = (await t.xem('ke_toan', '/ung-luong?thang=2026-12')).ds[0];
    expect(u).toMatchObject({ daTru: 270_000 });
    expect(await t.goi('chu_gara', '/ung-luong/huy', { id: u.id, lyDo: 'Ghi sai số tiền' })).toMatchObject({ ma: 409, nd: { ma: 'DA_TRU_LUONG', thongBao: 'Đã trừ vào lương tháng này.' } });
  });
  it('không còn gì để trả thì báo', async () => {
    const n = await thang12(2);
    expect(await tra(n, { Minh: n.tienMat })).toMatchObject({ ma: 422, nd: { loi: { 'dong.0.nhanVienId': 'Không còn tiền phải trả' } } });
  });
  it('hủy phiếu ứng: tiền về quỹ, lương không bị trừ nữa', async () => {
    const n = await thang12();
    const du = await duQuy(n.vcb);
    const u = (await t.xem('ke_toan', '/ung-luong?thang=2026-12')).ds.find((x: { ten: string }) => x.ten === 'Phạm Văn Hải');
    expect(await t.goi('ke_toan', '/ung-luong/huy', { id: u.id, lyDo: 'Ghi nhầm người' })).toMatchObject({ ma: 403, nd: { ma: 'CAN_DUYET' } });
    await ke('/ung-luong/huy', { id: u.id, lyDo: 'Ghi nhầm người' }, DUYET);
    expect(await duQuy(n.vcb)).toBe(du + 1_500_000);
    expect(cua('Hải')).toMatchObject({ daUng: 0, conNhan: 10_120_000 });
    expect(await t.xem('ke_toan', '/ung-luong?thang=2026-12')).toMatchObject({ soPhieu: 3, tong: 2_000_000 });
    await ke('/ung-luong/ghi-chu', { id: u.id, ghiChu: 'Đã trả lại' });
  });
  it('đã trả lương tháng 12 mà ứng tiếp thì trừ vào tháng 1', async () => {
    const n = await thang12();
    await tra(n, { Hoa: n.vcb });
    const r = await ke('/ung-luong/luu', { nhanVienId: n.id.Hoa, soTien: 500_000, quyId: n.tienMat, ngay: '2026-12-31' }, { xacNhan: { UNG_QUA: true } });
    expect(r.thang).toBe('2027-01');
    expect(cua('Hoa').conNhan).toBe(9_110_000);
    expect(cua('Hoa', '2027-01').daUng).toBe(500_000);
  });
  it('báo đúng từng ô', async () => {
    const n = await thang12(3);
    expect((await t.goi('ke_toan', '/ung-luong/luu', { nhanVienId: null, soTien: 0, quyId: n.tcb, ngay: '2026-02-30' })).nd.loi).toEqual({ nhanVienId: 'Chọn nhân viên', soTien: 'Phải lớn hơn 0', ngay: 'Không có ngày này' });
    expect((await t.goi('ke_toan', '/ung-luong/luu', { nhanVienId: n.id.Cường, soTien: 100_000, quyId: n.tcb, ngay: '2026-12-03' })).nd.loi).toEqual({ quyId: 'Techcombank còn 0 đ' });
    expect((await t.goi('ke_toan', '/ung-luong/luu', { nhanVienId: n.id.Cường, soTien: 100_000, quyId: n.vcb, ngay: '2026-12-04' })).nd.loi).toEqual({ ngay: 'Ngày này chưa tới' });
  });
});

describe('khoản tự thêm', () => {
  it('Điện thoại 100.000 đ cho 6 người, mọi tháng: tổng lương tháng 12 tăng 600.000 đ', async () => {
    const n = await thang12();
    const dl = { thang: T12, ten: 'Điện thoại', dau: 'cong', theo: 'thang', soTien: 100_000, nhanVienIds: Object.values(n.id), dungCho: 'moi_thang' };
    expect((await t.goi('ke_toan', '/bang-luong/khoan', { ...dl, ten: 'ăn TRƯA' })).nd.loi).toEqual({ ten: 'Đã có khoản Ăn trưa' });
    expect((await t.goi('ke_toan', '/bang-luong/khoan', { thang: T12, ten: 'Điện thoại', dau: 'cong', nhanVienIds: [], dungCho: 'thang_nay' })).nd.loi).toEqual({ theo: 'Chọn cả tháng hay theo ngày đi làm', soTien: 'Chỉ nhập số', nhanVienIds: 'Chọn ít nhất 1 người' });
    const thu = await t.goi('ke_toan', '/bang-luong/khoan', dl, { kiemTra: true });
    expect(thu.nd.xem.tang).toBe(600_000);
    expect(bang().tong.conNhan).toBe(53_575_000);
    const { id } = await ke('/bang-luong/khoan', dl);
    expect(bang().tong.conNhan).toBe(54_175_000);
    // Đổi thành khoản trừ cho 2 người, chỉ tháng này.
    await ke('/bang-luong/khoan', { ...dl, id, dau: 'tru', nhanVienIds: [n.id.Cường, n.id.Đạt], dungCho: 'thang_nay' });
    expect(bang().tong.conNhan).toBe(53_375_000);
    expect(cua('Cường').conNhan).toBe(9_840_000);
    await ke('/bang-luong/xoa-khoan', { id: bang().khoan.find((k) => k.ten === 'Điện thoại')?.id, thang: T12 });
    expect(bang().tong.conNhan).toBe(53_575_000);
  });
  it('sửa mức, sửa lương tháng này thì tháng cũ giữ nguyên', async () => {
    const n = await thang12();
    t.datGio('2027-01-05');
    await dangNhapLai();
    await ke('/cham-cong/luu', { ngay: '2027-01-04', dong: [{ nhanVienId: n.id.Cường, loai: 'ca_ngay' }] });
    await ke('/nhan-vien/luu', { id: n.id.Cường, ten: 'Nguyễn Văn Cường', viTri: 'Thợ gò', luongThang: 10_400_000, phuCap: [{ ten: 'Ăn trưa', theo: 'ngay', soTien: 40_000 }, { ten: 'Chuyên cần', theo: 'thang', soTien: 200_000 }] });
    expect(cua('Cường').conNhan).toBe(9_940_000);
    expect(cua('Cường', '2027-01')).toMatchObject({ luongThang: 10_400_000, theoCong: 400_000, conNhan: 640_000 });
    // Mỗi người một mức thì đầu cột không ghi số tiền chung.
    expect(bang('2027-01').khoan.find((k) => k.ten === 'Ăn trưa')?.muc).toBeNull();
    expect(['Cường', 'Đạt'].map((x) => cua(x, '2027-01').khoan.find((k) => k.ten === 'Ăn trưa')?.muc)).toEqual([40_000, 30_000]);
    // Sửa lương của tháng 12 trên bảng lương thì tháng 1 vẫn giữ.
    await ke('/bang-luong/sua-o', { nhanVienId: n.id.Cường, thang: T12, o: 'luong', giaTri: 8_840_000 });
    expect(cua('Cường').luongThang).toBe(8_840_000);
    expect(cua('Cường', '2027-01').luongThang).toBe(10_400_000);
    expect(cua('Cường', '2026-11').luongThang).toBe(9_360_000);
  });
  it('sửa thẳng ô ngày công và khoản, để trống thì về số tự tính', async () => {
    const n = await thang12();
    const sua = (dl: object) => t.goi('ke_toan', '/bang-luong/sua-o', { nhanVienId: n.id.Đạt, thang: T12, ...dl });
    expect((await sua({ o: 'cong', giaTri: 26_000 })).nd.conNhan).toBe(9_940_000);
    expect(cua('Đạt')).toMatchObject({ soCong: 26_000, congCham: 25_000 });
    expect((await sua({ o: 'khoan', khoanId: n.khoan['Ăn trưa'], giaTri: 0 })).nd.conNhan).toBe(9_160_000);
    expect((await sua({ o: 'cong', giaTri: 26_200 })).nd.loi.giaTri).toBe('Nhập từ 0 đến 33,5 công, lẻ thì 0,25, 0,5 hoặc 0,75');
    await sua({ o: 'khoan', khoanId: n.khoan['Ăn trưa'], giaTri: null });
    expect((await sua({ o: 'cong', giaTri: null })).nd.conNhan).toBe(9_550_000);
    expect(t.nhatKy().filter((x) => x.viec === 'Sửa bảng lương').at(-1)?.truocSau).toBe('Trần Văn Đạt, tháng 12: ngày công 26 thành 25');
  });
});

describe('nhân viên và chấm công', () => {
  it('phụ cấp trong hồ sơ: đủ 26 công nhận 9.920.000 đ', async () => {
    const { id } = await ke('/nhan-vien/luu', { ten: 'Vũ Đình Long', dienThoai: '0900000007', viTri: 'Thợ máy', luongThang: 8_840_000, phuCap: [{ ten: 'Ăn trưa', theo: 'ngay', soTien: 30_000 }, { ten: 'Xăng xe', theo: 'thang', soTien: 300_000 }] });
    t.datGio('2026-12-31');
    await dangNhapLai();
    await ke('/bang-luong/sua-o', { nhanVienId: id, thang: T12, o: 'cong', giaTri: 26_000 });
    expect(cua('Long').conNhan).toBe(9_920_000);
    expect((await t.goi('ke_toan', '/nhan-vien/luu', { ten: '', dienThoai: '0988.12', ngayVao: '2026-12-32', luongThang: 8_840, phuCap: [{ ten: 'Ăn trưa', theo: 'ngay', soTien: 1 }, { ten: 'ăn trưa', theo: null, soTien: null }] })).nd.loi).toEqual({
      ten: 'Nhập tên nhân viên', dienThoai: 'Thiếu số, cần đủ 10 số', ngayVao: 'Không có ngày này', 'phuCap.1.ten': 'Đã có khoản ăn trưa', 'phuCap.1.theo': 'Chọn cả tháng hay theo ngày đi làm', 'phuCap.1.soTien': 'Chỉ nhập số',
    });
    expect(await t.goi('ke_toan', '/nhan-vien/luu', { ten: 'Vũ Đình Long', luongThang: 8_840 })).toMatchObject({ ma: 409, nd: { canhBao: [{ ngan: 'Có phải 8.840.000 đ?' }] } });
  });
  it('chấm công: ngày chưa tới, chưa chọn, bỏ chấm', async () => {
    const n = await thang12(3);
    expect((await t.goi('ke_toan', '/cham-cong/luu', { ngay: '2026-12-04', dong: [{ nhanVienId: n.id.Nam, loai: 'nghi' }] })).nd.loi).toEqual({ ngay: 'Ngày này chưa tới' });
    expect((await t.goi('ke_toan', '/cham-cong/luu', { ngay: '2026-12-03', dong: [{ nhanVienId: n.id.Nam, loai: null }] })).nd.loi).toEqual({ 'dong.0.loai': 'Chọn cả ngày, nửa ngày hoặc nghỉ' });
    await ke('/cham-cong/luu', { ngay: '2026-12-03', dong: [{ nhanVienId: n.id.Nam, loai: 'bo' }] });
    const c = await t.xem('ke_toan', '/cham-cong?thang=2026-12');
    expect(c).toMatchObject({ ngayNghi: [0] });
    expect(c.nguoi[2]).toMatchObject({ ten: 'Lê Hữu Nam', tong: 2000, o: { '2026-12-01': { loai: 'ca_ngay' } } });
    expect(c.nguoi[2].o['2026-12-03']).toBeUndefined();
  });
  it('đổi quy tắc nửa ngày thì ngày đã chấm giữ nguyên', async () => {
    const n = await thang12(18);
    const qt = (await t.xem('chu_gara', '/cai-dat')).quyTac;
    await t.lam('chu_gara', '/cai-dat/quy-tac', { ...qt, congNuaNgay: 600 });
    expect(cua('Nam').soCong).toBe(15_500);
    await ke('/cham-cong/luu', { ngay: '2026-12-17', dong: [{ nhanVienId: n.id.Nam, loai: 'nua_ngay' }] });
    expect(cua('Nam').soCong).toBe(15_100);
  });
  it('cho nghỉ việc: còn lương tháng 12 vẫn trả được, tháng sau không còn tên', async () => {
    const n = await thang12();
    const hai = (await t.xem('ke_toan', '/nhan-vien')).find((x: { id: number }) => x.id === n.id.Hải);
    expect(hai).toMatchObject({ khoaXoa: 'Đã có ngày công. Bấm Cho nghỉ việc để ẩn đi.', chuaTra: [{ thang: T12, soTien: 8_620_000 }] });
    expect(await t.goi('ke_toan', '/nhan-vien/xoa', { id: n.id.Hải })).toMatchObject({ ma: 409, nd: { ma: 'CHUA_XOA_DUOC', thongBao: hai.khoaXoa } });
    await ke('/nhan-vien/nghi-viec', { id: n.id.Hải });
    expect(cua('Hải').conNhan).toBe(8_620_000);
    expect((await tra(n, { Hải: n.vcb })).ma).toBe(200);
    t.datGio('2027-01-02');
    await dangNhapLai();
    expect(bang('2027-01').dong.map((d) => d.ten)).not.toContain('Phạm Văn Hải');
    await ke('/nhan-vien/nghi-viec', { id: n.id.Hải });
    expect(bang('2027-01').dong.map((d) => d.ten)).toContain('Phạm Văn Hải');
    const { id } = await ke('/nhan-vien/luu', { ten: 'Ghi Nhầm', luongThang: 5_000_000, phuCap: [{ ten: 'Ăn trưa', theo: 'ngay', soTien: 30_000 }] });
    await ke('/nhan-vien/xoa', { id });
    expect((await t.xem('ke_toan', '/nhan-vien')).some((x: { id: number }) => x.id === id)).toBe(false);
  });
  it('người đang nghỉ phép thì không nhận hàng xuất kho được', async () => {
    const n = await thang12();
    await t.nhapTon('chu_gara', [{ ma: 'SN-02', ten: 'Bả Matit', kho: 'son_go', dvt: 'Hộp', soLuong: 5000, giaVon: 150_000 }]);
    const [m] = (await t.xem('ke_toan', '/danh-muc')).matHang;
    const xuat = (ten: string) => t.goi('ke_toan', '/kho/xuat', { nguoiNhanId: n.id[ten], dungCho: 'chung', ngay: '2026-12-31', dong: [{ matHangId: m.id, soLuong: 1000 }] });
    expect((await xuat('Hải')).nd.loi).toEqual({ nguoiNhanId: 'Hải đang nghỉ phép ngày 31/12' });
    expect((await xuat('Nam')).ma).toBe(200);
  });
});
