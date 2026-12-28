import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { conNo, soDuQuy, tonKho } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { laiMotXe } from '../../apps/server/src/nghiepVu/laiLo.ts';
import { type Nen, taoNen } from './so.ts';
import { MAT_KHAU, type MayThu, taoThu } from './thu.ts';

let t: MayThu;
let s: Nen;
let nv: { hoa: number; cuong: number; dat: number; minh: number };
beforeEach(async () => {
  t = await taoThu('2026-12-30T09:00:00+07:00');
  s = taoNen(t);
  const them = (ten: string, viTri: string) => t.db.insert(b.nhanVien).values({ ten, viTri, taoLuc: 0 }).returning().get().id;
  nv = { hoa: them('Nguyễn Thị Hoa', 'Kế toán'), cuong: them('Nguyễn Văn Cường', 'Thợ gò'), dat: them('Trần Văn Đạt', 'Thợ sơn'), minh: them('Đỗ Quang Minh', 'Thợ điện') };
  t.db.update(b.khach).set({ dienThoai: '0900000112' }).where(eq(b.khach.id, s.k.dung)).run();
});
afterEach(() => t.dong());

const DUYET = { duyet: { matKhau: MAT_KHAU.chu_gara } };
const loi = async (duong: string, dl: unknown) => (await t.goi('ke_toan', duong, dl)).nd.loi;
/** Sang ngày khác thì phiên cũ hết hạn, hai người vào lại. */
async function quaNgay(ngay: string) {
  t.datGio(ngay);
  for (const [vai, tenDangNhap] of [['chu_gara', 'chugara'], ['ke_toan', 'hoakt']] as const) t.cookie[vai] = (await t.tho('POST', '/dang-nhap', { tenDangNhap, matKhau: MAT_KHAU[vai] })).cookie as string;
}
let soTep = 0;
const anh = () => t.db.insert(b.tepDinhKem).values({ ten: `anh${++soTep}.jpg`, kieu: 'image/jpeg', kichThuoc: 10, bam: `ma${soTep}`, luc: 0, nguoiId: 1 }).returning().get().id;
const XE = { bienSo: '89C-112.99', tenKhach: 'A. Dũng', dienThoai: '0900000112', dongXe: 'Toyota Vios', soKm: 42_850 };
const nhanXe = (tc: Record<string, unknown> = {}) => ({ ...XE, mucXang: 'nua', henTra: '2027-01-02T17:00', yeuCau: 'Gò, sơn tai xe trước bên lái', kiemTra: [], anh: { truoc: anh(), sau: anh(), trai: anh(), phai: anh() }, anhHong: [], ...tc });

type DongBg = Record<string, unknown>;
const cong = (ten: string, donGia: number, tc: DongBg = {}): DongBg => ({ loai: 'dich_vu', ten, dvt: 'Lần', soLuong: 1000, donGia, ...tc });
const hang = (matHangId: number, donGia: number, tc: DongBg = {}): DongBg => ({ loai: 'hang_hoa', matHangId, dvt: 'Cái', soLuong: 1000, donGia, ...tc });
const baoGia = (dong: DongBg[], tc: Record<string, unknown> = {}) => ({ ...XE, loaiKhach: 'le', dong, chietKhau: 0, hieuLuc: '2027-01-15', henXong: '2027-01-02T17:00', tepIds: [], ...tc });
/** Báo giá BG-142: gò 900, sơn 1.200, cản 1.800, đèn 950 bảo hiểm trả, kiểm đèn 350 khách trả, tự trả 500. */
const BG142 = () =>
  baoGia(
    [
      cong('Gò nắn tai xe trước', 900_000, { aiTra: 'bao_hiem', thoId: nv.cuong }), cong('Sơn tai xe trước', 1_200_000, { aiTra: 'bao_hiem', thoId: nv.dat, baoHanhThang: 6 }), hang(s.h.can, 1_800_000, { aiTra: 'bao_hiem' }),
      hang(s.h.den, 950_000, { aiTra: 'bao_hiem', baoHanhThang: 3 }), cong('Kiểm tra, cân chỉnh đèn', 350_000, { aiTra: 'khach' }),
    ],
    { loaiKhach: 'bao_hiem', congTyBhId: s.k.baoViet, soHoSo: 'BV-HY-2612-045', chia: { mucTuTra: 500_000, giamDinh: 'Anh Nam', dienThoaiGiamDinh: '0900000333', tepIds: [] }, tepIds: [anh()] },
  );
const lap = async (dl: unknown): Promise<{ id: number; so: string; tong: number }> => t.lam('ke_toan', '/bao-gia/luu', dl);
const bg = (id: number) => t.xem('ke_toan', `/bao-gia/chi-tiet?id=${id}`);
const banCuoi = async (id: number) => (await bg(id)).cacBan.at(-1);
const gui = (id: number) => t.lam('ke_toan', '/bao-gia/gui', { id });
async function dlDuyet(id: number, bo: string[] = [], tc: Record<string, unknown> = {}) {
  const ban = await banCuoi(id);
  return { id, banId: ban.id, dong: ban.dong.map((d: { id: number; ten: string }) => (bo.includes(d.ten) ? { id: d.id, dongY: false, lyDoBo: 'Khách không cần làm' } : { id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: '2026-12-30T08:50', henXong: '2027-01-02T17:00', tepIds: [], ...tc };
}
const duyet = async (id: number, bo?: string[], tc?: Record<string, unknown>) => t.lam('ke_toan', '/bao-gia/duyet', await dlDuyet(id, bo, tc));
async function xongViec(id: number) {
  for (const v of (await bg(id)).viec) if (v.trangThai !== 'da_xong') await t.lam('ke_toan', '/phan-cong/luu', { id: v.id, thoId: v.thoId ?? nv.cuong, henXong: v.henXong, trangThai: 'da_xong' });
}
const taoDon = (baoGiaId: number, tc: Record<string, unknown> = {}): Promise<{ id: number; so: string; tong: number }> => t.lam('ke_toan', '/don-ban/tu-bao-gia', { baoGiaId, ngay: t.ht.dongHo() ? new Date(t.ht.dongHo() + 7 * 3_600_000).toISOString().slice(0, 10) : '', ...tc });
const don = (id: number) => t.xem('ke_toan', `/don-ban/chi-tiet?id=${id}`);
const khoan = async (donId: number, i = 0): Promise<number> => (await don(donId)).khoan[i].id;
const thu = (donBanId: number, dong: Record<string, unknown>[], tc: Record<string, unknown> = {}) => ({ donBanId, dong, ...tc });
/** Từ báo giá đến đơn đã lưu, mọi việc đã xong. */
async function xongDon(dl: unknown, bo?: string[]) {
  const g = await lap(dl);
  await gui(g.id);
  await duyet(g.id, bo);
  await xongViec(g.id);
  return { bgId: g.id, ...(await taoDon(g.id)) };
}

describe('Trọn vẹn xe 89C-112.99', () => {
  it('nhận xe, báo giá, duyệt 4 trên 5 việc, xuất vật tư sơn, đơn 4.850.000 đ, thu 500.000 đ, bảo hiểm nợ 4.350.000 đ, giao xe, lãi 2.510.000 đ', async () => {
    const truoc = s.chup();
    const tn = await t.lam('ke_toan', '/tiep-nhan/nhan', nhanXe());
    expect(tn.so).toBe('TN-001');
    const g = await lap(BG142());
    expect(g).toMatchObject({ so: 'BG-001', tong: 5_200_000 });
    await gui(g.id);
    expect((await bg(g.id)).tien.chia).toMatchObject({ baoHiem: 4_350_000, khach: 850_000 });
    const d = await duyet(g.id, ['Kiểm tra, cân chỉnh đèn']);
    expect(d).toMatchObject({ tong: 4_850_000, thieu: [] });
    // Duyệt mới giữ hàng, chưa đụng vào kho, quỹ, nợ.
    expect(s.chup()).toEqual({ ...truoc, giu: { can: 1000, den: 1000 } });
    expect(await bg(g.id)).toMatchObject({ trangThai: 'da_duyet', tiepNhan: { so: 'TN-001' } });

    const xeId = (await bg(g.id)).baoGia.xeId;
    await t.lam('ke_toan', '/kho/xuat', { nguoiNhanId: nv.dat, dungCho: `xe:${xeId}`, ngay: '2026-12-30', dong: [{ matHangId: s.h.ba, soLuong: 2000 }, { matHangId: s.h.dau, soLuong: 500 }] });
    t.datGio('2026-12-31', '17:10');
    await xongViec(g.id);
    expect((await bg(g.id)).trangThai).toBe('cho_thu');
    const truocDon = s.chup();
    const o = await taoDon(g.id);
    expect(o).toMatchObject({ so: 'BH-001', tong: 4_850_000 });
    expect(s.chup()).toMatchObject({ kho: { can: truocDon.kho.can - 1000, den: truocDon.kho.den - 1000 }, giu: { can: 0, den: 0 }, no: { phai_thu: 4_850_000 }, quy: truocDon.quy });

    const [cuaKhach, cuaBh] = (await don(o.id)).khoan;
    expect([cuaKhach.phaiTra, cuaBh.phaiTra]).toEqual([500_000, 4_350_000]);
    const giao = { donBanId: o.id, nguoiNhan: 'A. Dũng', soKm: 42_855, luc: '2026-12-31T17:20', phuTungCu: 'tra_khach', kiemTra: [], tepIds: [anh()] };
    t.datGio('2026-12-31', '17:12');
    expect((await loi('/don-ban/giao-xe', { ...giao, luc: '2026-12-31T17:12' })).thanhToan).toBeTruthy();
    const kq = await t.lam('ke_toan', '/don-ban/thu', thu(o.id, [{ khoanId: cuaKhach.id, cach: s.q.tienMat, soTien: 500_000, khachDua: 500_000 }, { khoanId: cuaBh.id, cach: 'ghi_no', soTien: 4_350_000, hanTra: '2027-01-15' }]));
    expect(kq).toMatchObject({ thuNgay: 500_000, ghiNo: 4_350_000, phieu: [{ so: 'PT-001' }] });
    expect(soDuQuy(t.db, s.q.tienMat)).toBe(truoc.quy.tienMat + 500_000);
    expect(s.chup().no.phai_thu).toBe(4_350_000);
    expect((await don(o.id)).trangThai).toBe('con_no');

    t.datGio('2026-12-31', '17:20');
    expect(await loi('/don-ban/giao-xe', { ...giao, soKm: 42_000 })).toHaveProperty('soKm');
    expect(await loi('/don-ban/giao-xe', { ...giao, nguoiNhan: 'Chị Hạnh' })).toEqual({ dienThoaiNhan: expect.any(String) });
    expect(await loi('/don-ban/giao-xe', { ...giao, luc: '2026-12-31T17:00' })).toEqual({ luc: expect.stringContaining('17:12') });
    await t.lam('ke_toan', '/don-ban/giao-xe', giao);
    const xong = await don(o.id);
    expect(xong.baoHanh.map((x: { ten: string; denNgay: string }) => [x.ten, x.denNgay])).toEqual([['Sơn tai xe trước', '2027-06-30'], ['Đèn sương mù trái Vios', '2027-03-31']]);
    expect((await t.xem('ke_toan', '/tiep-nhan'))[0]).toMatchObject({ so: 'TN-001', trangThai: 'da_giao' });
    expect((await bg(g.id)).trangThai).toBe('da_xong');
    expect(laiMotXe(t.db, g.id)).toMatchObject({ doanhThu: 4_850_000, giaVon: 2_340_000, laiRong: 2_510_000 });
    expect(xong.lai).toEqual({ khachTra: 4_850_000, phuTung: 1_870_000, vatTu: 470_000, chiRieng: 0, thuKhac: 0, haoHut: 0, conLai: 2_510_000 });
  });

  it('BG-001: 870.000 và 750.000, chiết khấu 5% còn đúng 1.539.000 đ, đơn bán cũng đúng số đó', async () => {
    const o = await xongDon(baoGia([cong('Bảo dưỡng định kỳ', 870_000), cong('Đảo lốp, cân bằng động', 750_000)], { chietKhau: 500 }));
    expect(o.tong).toBe(1_539_000);
    expect(s.chup().no.phai_thu).toBe(1_539_000);
  });
});

describe('Báo giá', () => {
  it('kiểm đủ các ô của form, đúng câu trong bảng quy tắc', async () => {
    await t.lam('ke_toan', '/tiep-nhan/nhan', nhanXe());
    expect(await loi('/bao-gia/luu', baoGia([cong('Gò tai xe', 900_000)], { soKm: 41_200, hieuLuc: '2026-12-30', henXong: '2026-12-30T08:00' }))).toEqual({ hieuLuc: 'Phải sau ngày lập 30/12/2026', henXong: 'Giờ này đã qua', soKm: 'Lần trước là 42.850 km. Kiểm tra lại.' });
    expect(await loi('/bao-gia/luu', baoGia([cong('', 0), hang(s.h.can, 1_800_000, { soLuong: 1500 })], { bienSo: '89C-112', dienThoai: '090000011', tenKhach: '' }))).toMatchObject({
      bienSo: 'Thiếu số. Ví dụ đúng: 89C-112.99', dienThoai: 'Mới có 9 số, cần đủ 10 số', tenKhach: 'Nhập tên chủ xe', 'dong.0.ten': 'Nhập tên việc, hoặc xóa dòng này', 'dong.0.donGia': 'Chưa có giá.', 'dong.1.soLuong': 'Tính theo cái, nhập số tròn',
    });
    const bh = BG142();
    expect(await loi('/bao-gia/luu', { ...bh, congTyBhId: null, soHoSo: '', dong: bh.dong.map((d) => ({ ...d, aiTra: null })) })).toMatchObject({ congTyBhId: 'Chọn công ty bảo hiểm', soHoSo: 'Khách bảo hiểm phải có số hồ sơ', 'dong.0.aiTra': 'Chọn ai trả' });
    expect(await loi('/bao-gia/luu', { ...bh, tepIds: [] })).toEqual({ tepIds: 'Chưa có ảnh hư hỏng cho bảo hiểm' });
    expect(s.demDong().so_chung_tu).toMatchObject({ n: 1 }); // chỉ có TN-001, báo giá lỗi không tốn số
  });

  it('bán dưới giá vốn: kế toán phải ghi lý do và chờ chủ gara duyệt, chủ gara chỉ cần ghi lý do', async () => {
    const dl = baoGia([hang(s.h.den, 600_000)]);
    const r = await t.goi('ke_toan', '/bao-gia/luu', dl);
    expect(r.ma).toBe(409);
    expect(r.nd.canhBao[0]).toMatchObject({ ma: 'BAN_LO_PT-11', canLyDo: true });
    const xacNhan = { 'BAN_LO_PT-11': 'Khách quen, bù ở tiền công' };
    expect((await t.goi('ke_toan', '/bao-gia/luu', dl, { xacNhan })).ma).toBe(403);
    expect((await t.goi('chu_gara', '/bao-gia/luu', dl, { xacNhan })).ma).toBe(200);
  });

  it('sửa báo giá đã gửi thì thành bản 2, bản cũ giữ lại, phải gửi lại mới duyệt được', async () => {
    const g = await lap(BG142());
    expect((await t.goi('ke_toan', '/bao-gia/duyet', await dlDuyet(g.id))).nd.thongBao).toBe('Khách chưa nhận được báo giá.');
    await gui(g.id);
    expect((await t.goi('ke_toan', '/bao-gia/luu', { ...BG142(), id: g.id })).nd.ma).toBe('KHONG_SUA_DUOC');
    const cu = await banCuoi(g.id);
    const dong = cu.dong.map((d: DongBg) => ({ ...d, gocId: d['id'], donGia: d['ten'] === 'Đèn sương mù trái Vios' ? 900_000 : d['donGia'] }));
    expect(await loi('/bao-gia/ban-moi', { id: g.id, dong })).toEqual({ lyDo: 'Chọn lý do. Lý do này lưu vào nhật ký.' });
    expect(await t.lam('ke_toan', '/bao-gia/ban-moi', { id: g.id, dong, lyDo: 'Khách xin bớt giá' })).toMatchObject({ ban: 2, tong: 5_150_000 });
    const sau = await bg(g.id);
    expect(sau).toMatchObject({ trangThai: 'nhap', cacBan: [{ ban: 1, trangThai: 'thay_the', tien: { tong: 5_200_000 } }, { ban: 2, trangThai: 'nhap', tien: { tong: 5_150_000 } }] });
    expect(sau.nhatKy[0]).toMatchObject({ viec: 'Sửa báo giá, tạo bản 2', lyDo: 'Khách xin bớt giá' });
    await gui(g.id);
    await duyet(g.id);
    expect((await t.goi('ke_toan', '/bao-gia/ban-moi', { id: g.id, dong, lyDo: 'Khách xin bớt giá' })).nd.ma).toBe('KHONG_SUA_DUOC');
  });

  it('quá hạn hiệu lực thì không duyệt được, sửa thành bản mới thì có hạn mới', async () => {
    const g = await lap(baoGia([cong('Bảo dưỡng định kỳ', 870_000)], { hieuLuc: '2027-01-05' }));
    await gui(g.id);
    await quaNgay('2027-01-06');
    expect((await t.goi('ke_toan', '/bao-gia/duyet', await dlDuyet(g.id, [], { henXong: '2027-01-08T17:00' }))).nd.ma).toBe('HET_HIEU_LUC');
    const dong = (await banCuoi(g.id)).dong.map((d: DongBg) => ({ ...d, gocId: d['id'] }));
    await t.lam('ke_toan', '/bao-gia/ban-moi', { id: g.id, dong, lyDo: 'Giá phụ tùng thay đổi' });
    expect((await bg(g.id)).baoGia.hieuLuc).toBe('2027-01-21');
  });

  it('khách bỏ việc phải có lý do, bỏ hết thì phải từ chối, cần bằng chứng khi khách nhắn tin', async () => {
    const g = await lap(BG142());
    await gui(g.id);
    const dl = await dlDuyet(g.id);
    const bo = dl.dong.map((d: { id: number }) => ({ id: d.id, dongY: false }));
    const l = await loi('/bao-gia/duyet', { ...dl, dong: bo, cach: 'zalo', nguoi: '', luc: null });
    expect(l).toMatchObject({ dong: 'Phải chọn ít nhất một hạng mục', 'dong.0.lyDoBo': 'Chọn vì sao khách không làm', tepIds: 'Thêm ảnh chụp tin nhắn làm bằng chứng', nguoi: 'Ghi tên người đã đồng ý', luc: 'Nhập giờ khách trả lời' });
    await t.lam('ke_toan', '/bao-gia/tu-choi', { id: g.id, lyDo: 'Giá cao' });
    expect((await bg(g.id)).trangThai).toBe('tu_choi');
  });

  it('phát sinh: khách chưa đồng ý thì chưa lên đơn, đồng ý rồi mới cộng vào tổng và giao thợ', async () => {
    const g = await lap(BG142());
    await gui(g.id);
    await duyet(g.id, ['Kiểm tra, cân chỉnh đèn']);
    const ps = { id: g.id, dong: [cong('Thay giá đỡ cản trước', 450_000, { aiTra: 'khach' })], nguoiPhatHienId: nv.cuong, henXong: '2027-01-03T17:00', moTa: 'Tháo cản ra thấy giá đỡ bên trong bị gãy', tepIds: [anh()] };
    expect(await loi('/bao-gia/phat-sinh', { ...ps, moTa: 'gãy', tepIds: [], henXong: '2026-12-30T09:30' })).toMatchObject({ moTa: 'Ghi rõ vì sao phát sinh, ít nhất 10 chữ cái', tepIds: 'Cần ít nhất 1 ảnh để khách tin và đồng ý' });
    expect(await t.lam('ke_toan', '/bao-gia/phat-sinh', ps)).toMatchObject({ them: 450_000, tong: 5_300_000 });
    await xongViec(g.id);
    expect((await t.goi('ke_toan', '/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay: '2026-12-30' })).nd.ma).toBe('CON_PHAT_SINH');
    expect((await bg(g.id)).tong).toBe(4_850_000);
    await t.lam('ke_toan', '/bao-gia/gui', { id: g.id, banId: (await banCuoi(g.id)).id });
    await duyet(g.id, [], { henXong: '2027-01-03T17:00' });
    expect(await bg(g.id)).toMatchObject({ tong: 5_300_000, trangThai: 'dang_lam' });
    await xongViec(g.id);
    expect((await taoDon(g.id)).tong).toBe(5_300_000);
  });

  it('giữ hàng theo thứ tự duyệt: xe duyệt sau thiếu hàng thì Chờ hàng, hủy báo giá trước thì đến lượt', async () => {
    const xeB = { bienSo: '99A-402.71', tenKhach: 'A. Tuấn', dienThoai: '0900000271', dongXe: 'Ford Ranger', soKm: 60_000 };
    const a = await lap(baoGia([hang(s.h.den, 950_000, { soLuong: 2000 })]));
    const c = await lap(baoGia([hang(s.h.den, 950_000)], xeB));
    await gui(a.id);
    await gui(c.id);
    await duyet(a.id);
    expect(await duyet(c.id)).toMatchObject({ thieu: [{ matHangId: s.h.den, thieu: 1000 }] });
    expect([(await bg(a.id)).trangThai, (await bg(c.id)).trangThai]).toEqual(['cho_thu', 'cho_hang']);
    expect(await loi('/don-ban/tu-bao-gia', { baoGiaId: c.id, ngay: '2026-12-30' })).toHaveProperty(['dong.0.soLuong']);
    await t.lam('ke_toan', '/bao-gia/huy', { id: a.id, lyDo: 'Khách không làm nữa' });
    expect((await bg(c.id)).trangThai).toBe('cho_thu');
  });

  it('mua cho xe nào: chỉ chọn được báo giá đang chờ món đó', async () => {
    const g = await lap(baoGia([hang(s.h.den, 950_000, { soLuong: 5000 })]));
    await gui(g.id);
    expect(await t.xem('ke_toan', '/mua-hang/cho-hang')).toEqual([]);
    await duyet(g.id);
    expect(await t.xem('ke_toan', '/mua-hang/cho-hang')).toEqual([{ baoGiaId: g.id, matHangId: s.h.den, so: 'BG-001', bienSo: '89C-112.99' }]);
    const mua = (matHangId: number) => ({ nccId: s.n.hungPhat, ngayDat: '2026-12-30', henGiao: '2026-12-31', cachTra: 'ghi_no', hanTra: '2027-01-29', dong: [{ matHangId, dvt: 'Cái', soLuong: 2000, donGia: matHangId === s.h.den ? 620_000 : 1_250_000, baoGiaId: g.id }] });
    expect(await loi('/mua-hang/luu', mua(s.h.can))).toEqual({ 'dong.0.baoGiaId': 'Báo giá này không chờ món này' });
    const m = await t.lam('ke_toan', '/mua-hang/luu', mua(s.h.den));
    expect((await t.xem('ke_toan', `/mua-hang/chi-tiet?id=${m.id}`)).dong[0].muaCho).toEqual({ id: g.id, so: 'BG-001', bienSo: '89C-112.99' });
  });

  it('đổi hàng khác khi món đã duyệt hết: giá với khách giữ nguyên, giữ món mới', async () => {
    const den2 = t.db.insert(b.matHang).values({ ma: 'PT-12', ten: 'Đèn sương mù Vios, hãng khác', kho: 'phu_tung', dvt: 'Cái', giaVon: 500_000, giaVonDau: 500_000, giaBan: 700_000, taoLuc: 0 }).returning().get().id;
    const g = await lap(baoGia([hang(s.h.den, 950_000)]));
    await gui(g.id);
    await duyet(g.id);
    const dongId = (await banCuoi(g.id)).dong[0].id;
    await t.lam('ke_toan', '/bao-gia/doi-hang', { id: g.id, dongId, matHangId: den2 });
    expect(await bg(g.id)).toMatchObject({ tong: 950_000, trangThai: 'cho_hang', hangThieu: [{ ma: 'PT-12' }] });
    expect(s.chup().giu.den).toBe(0);
  });
});

describe('Đặt cọc', () => {
  it('nhận cọc vào quỹ, không cọc quá tổng duyệt, trừ cọc khi thu tiền', async () => {
    const g = await lap(baoGia([cong('Sơn cả xe', 6_400_000)]));
    await gui(g.id);
    await duyet(g.id);
    const coc = { baoGiaId: g.id, soTien: 1_920_000, quyId: s.q.vcb, maGiaoDich: 'FT1', ngay: '2026-12-30', khiBo: 'tru_phu_tung' };
    expect(await loi('/coc/nhan', { ...coc, soTien: 7_000_000 })).toEqual({ soTien: expect.stringContaining('6.400.000') });
    expect(await loi('/coc/nhan', { ...coc, maGiaoDich: null, khiBo: null })).toEqual({ khiBo: 'Chọn trước để tránh cãi nhau' });
    const c = await t.lam('ke_toan', '/coc/nhan', coc);
    expect(c).toMatchObject({ so: 'PT-001', tongCoc: 1_920_000 });
    expect(s.chup()).toMatchObject({ quy: { vcb: 98_120_000 }, no: { coc: 1_920_000 }, laiLo: { laiRong: 0 } });
    await xongViec(g.id);
    const o = await taoDon(g.id);
    const k = await khoan(o.id);
    expect(await loi('/don-ban/thu', thu(o.id, [{ khoanId: k, cach: `coc:${c.khoanId}`, soTien: 2_000_000 }, { khoanId: k, cach: s.q.tienMat, soTien: 4_400_000 }]))).toHaveProperty(['dong.0.soTien']);
    await t.lam('ke_toan', '/don-ban/thu', thu(o.id, [{ khoanId: k, cach: `coc:${c.khoanId}`, soTien: 1_920_000 }, { khoanId: k, cach: s.q.tienMat, soTien: 4_480_000 }]));
    expect(s.chup()).toMatchObject({ quy: { vcb: 98_120_000, tienMat: 25_811_000 + 4_480_000 }, no: { coc: 0, phai_thu: 0 }, laiLo: { doanhThu: 6_400_000 } });
    expect((await don(o.id)).trangThai).toBe('thu_du');
  });

  it('hoàn cọc 1.920.000 đ, khấu trừ 420.000 đ: quỹ giảm 1.500.000 đ, phần giữ lại là thu nhập khác, phải có chủ gara duyệt', async () => {
    const g = await lap(baoGia([cong('Sơn cả xe', 6_400_000)]));
    await gui(g.id);
    await duyet(g.id, [], { coc: { soTien: 1_920_000, quyId: s.q.vcb, maGiaoDich: 'FT1', khiBo: 'tru_phu_tung' } });
    const khoanId = (await bg(g.id)).cacCoc[0].khoanId;
    const dl = { khoanId, khauTru: 420_000, quyId: s.q.vcb, lyDo: 'Khách bán xe nên không sửa. Trừ phí hủy đặt phụ tùng.' };
    expect(await loi('/coc/hoan', { ...dl, khauTru: 2_500_000 })).toEqual({ khauTru: 'Lớn hơn số đã nhận 1.920.000 đ' });
    expect((await t.goi('ke_toan', '/coc/hoan', dl)).ma).toBe(403);
    expect(await t.lam('ke_toan', '/coc/hoan', dl, DUYET)).toMatchObject({ hoan: 1_500_000, khauTru: 420_000, so: 'PC-001' });
    expect(s.chup()).toMatchObject({ quy: { vcb: 96_200_000 + 420_000 }, no: { coc: 0 }, laiLo: { thuKhac: 420_000, laiRong: 420_000 } });
    expect(await loi('/coc/hoan', dl)).toEqual({ khoanId: 'Phiếu này đã hoàn hết tiền' });
  });
});

describe('Thu tiền', () => {
  it('bấm Xác nhận hai lần chỉ có một phiếu thu', async () => {
    const o = await xongDon(baoGia([cong('Bảo dưỡng định kỳ', 870_000)]));
    const dl = thu(o.id, [{ khoanId: await khoan(o.id), cach: s.q.tienMat, soTien: 870_000 }]);
    const khoa = s.khoa();
    const [r1, r2] = await Promise.all([t.goi('ke_toan', '/don-ban/thu', dl, { khoa }), t.goi('ke_toan', '/don-ban/thu', dl, { khoa })]);
    expect([r1.ma, r2.ma]).toEqual([200, 200]);
    expect(r2.nd).toEqual(r1.nd);
    expect(s.phieu()).toHaveLength(1);
    expect(soDuQuy(t.db, s.q.tienMat)).toBe(25_811_000 + 870_000);
    // Mở lại form rồi bấm lần nữa thì đơn đã thu đủ.
    expect((await t.goi('ke_toan', '/don-ban/thu', dl)).nd.ma).toBe('HET_PHAI_THU');
  });

  it('từng cách trả: khách đưa thiếu, thiếu mã giao dịch, hạn trả trước ngày bán, tổng chưa đủ', async () => {
    const o = await xongDon(baoGia([cong('Sơn cả xe', 4_850_000)]));
    const khoanId = await khoan(o.id);
    expect(await loi('/don-ban/thu', thu(o.id, [{ khoanId, cach: s.q.tienMat, soTien: 500_000, khachDua: 400_000 }]))).toEqual({ 'dong.0.khachDua': expect.stringContaining('100.000'), 'dong.0.soTien': 'A. Dũng phải trả 4.850.000 đ' });
    expect(await loi('/don-ban/thu', thu(o.id, [{ khoanId, cach: s.q.vcb, soTien: 4_850_000 }]))).toEqual({ 'dong.0.maGiaoDich': 'Nhập mã giao dịch sau khi thấy tiền về tài khoản' });
    expect(await loi('/don-ban/thu', thu(o.id, [{ khoanId, cach: 'the', soTien: 4_850_000 }]))).toEqual({ 'dong.0.maGiaoDich': 'Nhập mã chuẩn chi in trên hóa đơn thẻ' });
    expect(await loi('/don-ban/thu', thu(o.id, [{ khoanId, cach: 'ghi_no', soTien: 4_850_000 }]))).toEqual({ 'dong.0.hanTra': 'Ghi nợ phải có hạn trả' });
    expect(await loi('/don-ban/thu', thu(o.id, [{ khoanId, cach: 'ghi_no', soTien: 4_850_000, hanTra: '2026-12-01' }]))).toHaveProperty(['dong.0.hanTra']);
    expect(s.phieu()).toHaveLength(0);
  });

  it('quẹt thẻ: tiền vào quỹ chờ về, phí 1,1% là chi phí, khách vẫn trả đủ', async () => {
    const o = await xongDon(baoGia([cong('Sơn cả xe', 2_000_000)]));
    await t.lam('ke_toan', '/don-ban/thu', thu(o.id, [{ khoanId: await khoan(o.id), cach: 'the', soTien: 2_000_000, maGiaoDich: '831442' }]));
    const q = t.db.select().from(b.quy).where(eq(b.quy.ten, 'Tiền thẻ chờ về')).get();
    expect(soDuQuy(t.db, q?.id ?? 0)).toBe(1_978_000);
    expect(s.chup()).toMatchObject({ no: { phai_thu: 0 }, laiLo: { doanhThu: 2_000_000, chiPhi: 22_000 } });
  });

  it('khách trả thừa: giữ làm tiền cọc, hoặc trả lại khi chủ gara duyệt. Doanh thu không đổi', async () => {
    const o = await xongDon(baoGia([cong('Bảo dưỡng định kỳ', 870_000)]));
    const dl = thu(o.id, [{ khoanId: await khoan(o.id), cach: s.q.vcb, soTien: 1_000_000, maGiaoDich: 'FT1' }]);
    expect(await loi('/don-ban/thu', dl)).toEqual({ xuLyThua: expect.stringContaining('130.000') });
    expect((await t.goi('ke_toan', '/don-ban/thu', { ...dl, xuLyThua: 'tra_lai' })).ma).toBe(403);
    await t.lam('ke_toan', '/don-ban/thu', { ...dl, xuLyThua: 'giu_coc' });
    expect(s.chup()).toMatchObject({ quy: { vcb: 97_200_000 }, no: { phai_thu: 0, coc: 130_000 }, laiLo: { doanhThu: 870_000, laiRong: 870_000 } });
    // Tiền thừa đang giữ dùng được cho đơn sau của khách này.
    const o2 = await xongDon(baoGia([cong('Rửa khoang máy', 130_000)]));
    const c = (await don(o2.id)).coc;
    expect(c).toMatchObject([{ con: 130_000 }]);
    await t.lam('ke_toan', '/don-ban/thu', thu(o2.id, [{ khoanId: await khoan(o2.id), cach: `coc:${c[0].khoanId}`, soTien: 130_000 }]));
    expect(s.chup().no).toMatchObject({ coc: 0, phai_thu: 0 });
  });

  it('trả lại tiền thừa ngay: quỹ chỉ tăng đúng tiền đơn', async () => {
    const o = await xongDon(baoGia([cong('Bảo dưỡng định kỳ', 870_000)]));
    await t.lam('ke_toan', '/don-ban/thu', { ...thu(o.id, [{ khoanId: await khoan(o.id), cach: s.q.vcb, soTien: 1_000_000, maGiaoDich: 'FT1' }]), xuLyThua: 'tra_lai' }, DUYET);
    expect(s.chup()).toMatchObject({ quy: { vcb: 97_070_000 }, no: { phai_thu: 0, coc: 0 } });
    expect(s.phieu().map((p) => [p.chieu, p.soTien])).toEqual([['thu', 1_000_000], ['chi', 130_000]]);
  });

  it('khách nợ quá hạn vẫn ghi nợ thêm được sau khi xác nhận. Khách chưa có số điện thoại thì không cho nợ', async () => {
    const o1 = await xongDon(baoGia([cong('Bảo dưỡng định kỳ', 870_000)]));
    await t.lam('ke_toan', '/don-ban/thu', thu(o1.id, [{ khoanId: await khoan(o1.id), cach: 'ghi_no', soTien: 870_000, hanTra: '2026-12-31' }]));
    await quaNgay('2027-01-10');
    const g = await lap(baoGia([cong('Sơn ba đờ sốc', 1_500_000)], { hieuLuc: '2027-01-25', henXong: '2027-01-12T17:00' }));
    await gui(g.id);
    await duyet(g.id, [], { henXong: '2027-01-12T17:00' });
    await xongViec(g.id);
    const o2 = await taoDon(g.id);
    const dl = thu(o2.id, [{ khoanId: await khoan(o2.id), cach: 'ghi_no', soTien: 1_500_000, hanTra: '2027-01-30' }]);
    const r = await t.goi('ke_toan', '/don-ban/thu', dl);
    expect(r.ma).toBe(409);
    expect(r.nd.canhBao[0]).toMatchObject({ tieuDe: 'Khách đang nợ quá hạn', nutTiep: 'Vẫn ghi nợ thêm', noiDung: 'A. Dũng còn 870.000 đ quá hạn 10 ngày ở đơn BH-001.' });
    expect(r.nd.canhBao[0].ngan).toContain('Tổng nợ mới 2.370.000 đ');
    await t.lam('ke_toan', '/don-ban/thu', dl, { xacNhan: { [r.nd.canhBao[0].ma]: true } });
    expect(s.chup().no.phai_thu).toBe(2_370_000);
    expect(await t.xem('ke_toan', `/khach/no?id=${s.k.dung}`)).toMatchObject({ khachId: s.k.dung, tongNo: 2_370_000, quaHan: [{ gocSo: 'BH-001', con: 870_000 }] });
  });
});

describe('Bán lẻ', () => {
  const le = (tc: Record<string, unknown> = {}) => ({ khachId: s.k.dung, loaiKhach: 'le', ngay: '2026-12-30', dong: [{ loai: 'hang_hoa', matHangId: s.h.ba, dvt: 'Cái', soLuong: 2000, donGia: 195_000 }], thuNgay: 390_000, quyId: s.q.tienMat, ghiNo: 0, ...tc });
  it('bán 2 hộp bả thu tiền ngay: kho trừ 2, quỹ cộng 390.000 đ, lãi 90.000 đ', async () => {
    expect(await t.lam('ke_toan', '/don-ban/ban-le', le())).toMatchObject({ so: 'BH-001', tong: 390_000, phieu: [{ so: 'PT-001' }] });
    expect(s.chup()).toMatchObject({ quy: { tienMat: 26_201_000 }, kho: { ba: 6000 }, no: { phai_thu: 0 }, laiLo: { doanhThu: 390_000, giaVon: 300_000, laiRong: 90_000 } });
  });
  it('thu ngay cộng ghi nợ phải bằng tổng đơn, ghi nợ phải có hạn, không bán quá số còn', async () => {
    expect(await loi('/don-ban/ban-le', le({ thuNgay: 100_000 }))).toEqual({ ghiNo: 'Tổng đơn 390.000, mới có 100.000. Còn thiếu 290.000 đ.' });
    expect(await loi('/don-ban/ban-le', le({ thuNgay: 100_000, ghiNo: 290_000 }))).toEqual({ hanTra: 'Có ghi nợ thì phải có hạn trả' });
    expect(await loi('/don-ban/ban-le', le({ dong: [{ loai: 'hang_hoa', matHangId: s.h.ba, dvt: 'Cái', soLuong: 9000, donGia: 195_000 }], thuNgay: 1_755_000 }))).toEqual({ 'dong.0.soLuong': 'Kho còn 8, thiếu 1' });
    // Hai dòng cùng món mà cộng lại quá số còn cũng bị chặn.
    const hai = [{ loai: 'hang_hoa', matHangId: s.h.ba, dvt: 'Cái', soLuong: 5000, donGia: 195_000 }, { loai: 'hang_hoa', matHangId: s.h.ba, dvt: 'Cái', soLuong: 5000, donGia: 200_000 }];
    expect(await loi('/don-ban/ban-le', le({ dong: hai, thuNgay: 1_975_000 }))).toEqual({ 'dong.1.soLuong': 'Kho còn 8, thiếu 2' });
    expect(s.demDong().the_kho).toMatchObject({ n: 4 });
  });
});

describe('Hủy đơn', () => {
  it('hủy đơn đã thu tiền: kho, quỹ, công nợ, lãi về đúng như trước, phải có chủ gara duyệt', async () => {
    const g = await lap(BG142());
    await gui(g.id);
    await duyet(g.id, ['Kiểm tra, cân chỉnh đèn']);
    await xongViec(g.id);
    const truoc = s.chup();
    const o = await taoDon(g.id);
    const [a, bh] = (await don(o.id)).khoan;
    await t.lam('ke_toan', '/don-ban/thu', thu(o.id, [{ khoanId: a.id, cach: s.q.tienMat, soTien: 500_000 }, { khoanId: bh.id, cach: 'ghi_no', soTien: 4_350_000, hanTra: '2027-01-15' }]));
    const huy = { id: o.id, lyDo: 'Ghi nhầm hàng, giá' };
    expect((await t.goi('ke_toan', '/don-ban/huy', huy)).ma).toBe(403);
    await t.lam('ke_toan', '/don-ban/huy', huy, DUYET);
    // Hàng về kho và lại được giữ cho xe này như lúc chưa lên đơn.
    expect(s.chup()).toEqual(truoc);
    expect(s.phieu()[0]).toMatchObject({ trangThai: 'da_huy' });
    expect((await bg(g.id)).trangThai).toBe('cho_thu');
    expect((await t.goi('chu_gara', '/don-ban/huy', huy)).nd.ma).toBe('DA_HUY');
    // Lên đơn lại được, số cũ không dùng lại.
    expect((await taoDon(g.id)).so).toBe('BH-002');
  });

  it('ngày bán đã chốt sổ thì không hủy được, cũng không lập đơn lùi về ngày đó', async () => {
    const o = await xongDon(baoGia([cong('Bảo dưỡng định kỳ', 870_000)]));
    s.chot('2026-12-30');
    t.datGio('2026-12-31');
    expect(await loi('/don-ban/huy', { id: o.id, lyDo: 'Khách đổi ý' })).toHaveProperty('id');
    expect(await loi('/don-ban/ban-le', { khachId: s.k.dung, loaiKhach: 'le', ngay: '2026-12-30', dong: [{ loai: 'dich_vu', ten: 'Vá lốp', dvt: 'Lần', soLuong: 1000, donGia: 50_000 }], thuNgay: 50_000, quyId: s.q.tienMat })).toEqual({ ngay: 'Ngày 30/12 đã chốt sổ, chọn ngày khác' });
  });
});

describe('Trả hàng, bảo hành', () => {
  const xongBh142 = async () => {
    const o = await xongDon(BG142(), ['Kiểm tra, cân chỉnh đèn']);
    const [a, bh] = (await don(o.id)).khoan;
    await t.lam('ke_toan', '/don-ban/thu', thu(o.id, [{ khoanId: a.id, cach: s.q.tienMat, soTien: 500_000 }, { khoanId: bh.id, cach: 'ghi_no', soTien: 4_350_000, hanTra: '2027-01-15' }]));
    t.troi(5 * 60_000);
    await t.lam('ke_toan', '/don-ban/giao-xe', { donBanId: o.id, nguoiNhan: 'A. Dũng', soKm: 42_855, luc: '2026-12-30T09:05', phuTungCu: 'tra_khach', tepIds: [anh()] });
    const c = await don(o.id);
    const dong = (ten: string) => c.dong.find((d: { ten: string }) => d.ten === ten).id as number;
    return { ...o, den: dong('Đèn sương mù trái Vios'), can: dong('Cản trước Toyota Vios'), son: dong('Sơn tai xe trước') };
  };

  it('đèn lỗi đổi cái mới: kho xuất 1 đèn, quỹ và công nợ không đổi, món lỗi chờ trả nhà cung cấp', async () => {
    const o = await xongBh142();
    const truoc = s.chup();
    const dl = { donBanId: o.id, dong: [{ id: o.den, soLuong: 1000, tinhTrang: 'loi' }], lyDo: 'Hàng lỗi, trong hạn bảo hành', cachXuLy: 'doi', nccId: s.n.hungPhat, thoId: nv.minh, tepIds: [] };
    expect(await loi('/don-ban/tra-hang', { ...dl, dong: [{ id: o.den, soLuong: 2000, tinhTrang: null }] })).toEqual({ 'dong.0.tinhTrang': 'Chọn để biết có nhập lại kho không' });
    expect(await loi('/don-ban/tra-hang', { ...dl, dong: [{ id: o.den, soLuong: 2000, tinhTrang: 'loi' }] })).toEqual({ 'dong.0.soLuong': 'Đơn chỉ bán 1 cái' });
    expect(await t.lam('ke_toan', '/don-ban/tra-hang', dl)).toMatchObject({ so: 'TH-001', soTien: 0 });
    const sau = s.chup();
    expect(sau).toMatchObject({ quy: truoc.quy, no: truoc.no, kho: { ...truoc.kho, den: truoc.kho.den - 1000 }, laiLo: { doanhThu: truoc.laiLo.doanhThu, haoHut: 620_000, laiRong: truoc.laiLo.laiRong - 620_000 } });
    const loi1 = (await t.xem('ke_toan', '/hang-loi'))[0];
    expect(loi1).toMatchObject({ ten: 'Đèn sương mù trái Vios', soLuong: 1000, ncc: 'Phụ Tùng Hùng Phát', cach: null });
    // Nhà cung cấp đổi cái mới thì kho và lãi trở lại như chưa có gì.
    await t.lam('ke_toan', '/hang-loi/xu-ly', { id: loi1.id, cach: 'doi' });
    expect(s.chup()).toEqual(truoc);
    expect(await loi('/don-ban/huy', { id: o.id, lyDo: 'Khách đổi ý' })).toEqual({ id: 'Đơn này đã có phiếu trả hàng TH-001. Hủy phiếu đó trước.' });
  });

  it('nhà cung cấp trừ tiền hàng lỗi vào nợ: nợ phải trả giảm đúng giá vốn, kho không tăng', async () => {
    const o = await xongBh142();
    await t.lam('ke_toan', '/don-ban/tra-hang', { donBanId: o.id, dong: [{ id: o.den, soLuong: 1000, tinhTrang: 'loi' }], lyDo: 'Hàng lỗi, trong hạn bảo hành', cachXuLy: 'doi', nccId: s.n.hungPhat });
    const khoanId = s.noCu('phai_tra', { nccId: s.n.hungPhat }, 'MH-118', 1_250_000);
    const truoc = s.chup();
    const h = (await t.xem('ke_toan', '/hang-loi'))[0];
    await t.lam('ke_toan', '/hang-loi/xu-ly', { id: h.id, cach: 'tru_no', khoanId });
    expect(conNo(t.db, khoanId)).toBe(630_000);
    expect(s.chup()).toMatchObject({ kho: truoc.kho, quy: truoc.quy, laiLo: { haoHut: 0 } });
  });

  it('trả lại cản còn dùng được, trừ vào nợ bảo hiểm: kho cộng lại đúng giá vốn cũ, nợ và doanh thu giảm 1.800.000 đ', async () => {
    const o = await xongBh142();
    const truoc = s.chup();
    const dl = { donBanId: o.id, dong: [{ id: o.can, soLuong: 1000, tinhTrang: 'dung_duoc' }], lyDo: 'Khách không cần nữa', cachXuLy: 'tru_no' };
    const r = await t.lam('ke_toan', '/don-ban/tra-hang', dl);
    expect(r).toMatchObject({ soTien: 1_800_000, traMat: 0 });
    expect(s.chup()).toMatchObject({ quy: truoc.quy, kho: { can: truoc.kho.can + 1000 }, no: { phai_thu: 2_550_000 }, laiLo: { doanhThu: 3_050_000, giaVon: 620_000 } });
    expect((await loi('/don-ban/tra-hang', dl))['dong.0.soLuong']).toBe('Đơn chỉ còn 0 cái chưa trả');
    await t.lam('ke_toan', '/don-ban/huy-tra-hang', { id: r.id, lyDo: 'Ghi nhầm đơn' }, DUYET);
    expect(s.chup()).toEqual(truoc);
  });

  it('hoàn tiền thì phải có chủ gara duyệt, tiền đưa lại không quá số khách đã trả', async () => {
    const o = await t.lam('ke_toan', '/don-ban/ban-le', { khachId: s.k.dung, loaiKhach: 'le', ngay: '2026-12-30', dong: [{ loai: 'hang_hoa', matHangId: s.h.can, dvt: 'Cái', soLuong: 1000, donGia: 1_800_000 }], thuNgay: 1_000_000, quyId: s.q.tienMat, ghiNo: 800_000, hanTra: '2027-01-15' });
    const id = (await don(o.id)).dong[0].id;
    const dl = { donBanId: o.id, dong: [{ id, soLuong: 1000, tinhTrang: 'dung_duoc' }], lyDo: 'Khách không cần nữa', cachXuLy: 'hoan_tien', quyId: s.q.tienMat };
    expect((await t.goi('ke_toan', '/don-ban/tra-hang', dl)).ma).toBe(403);
    expect(await t.lam('ke_toan', '/don-ban/tra-hang', dl, DUYET)).toMatchObject({ soTien: 1_800_000, traMat: 1_000_000 });
    expect(s.chup()).toMatchObject({ quy: { tienMat: 25_811_000 }, no: { phai_thu: 0 }, kho: { can: 3000 }, laiLo: { doanhThu: 0, giaVon: 0, laiRong: 0 } });
  });

  it('trả hết đơn có chiết khấu lẻ thì tổng tiền trả lại đúng bằng tổng đơn', async () => {
    const o = await xongDon(baoGia([hang(s.h.den, 950_333), hang(s.h.can, 1_800_777), hang(s.h.ba, 195_111)], { chietKhau: 333 }));
    await t.lam('ke_toan', '/don-ban/thu', thu(o.id, [{ khoanId: await khoan(o.id), cach: 'ghi_no', soTien: o.tong, hanTra: '2027-01-15' }]));
    for (const d of (await don(o.id)).dong) await t.lam('ke_toan', '/don-ban/tra-hang', { donBanId: o.id, dong: [{ id: d.id, soLuong: 1000, tinhTrang: 'dung_duoc' }], lyDo: 'Giao sai hàng', cachXuLy: 'tru_no' });
    expect(s.chup()).toMatchObject({ no: { phai_thu: 0 }, laiLo: { doanhThu: 0, giaVon: 0 } });
  });

  it('chưa giao xe thì hạn bảo hành chưa bắt đầu: đổi món có bảo hành không bị nhắc, món không bảo hành vẫn nhắc', async () => {
    const o = await xongDon(baoGia([hang(s.h.den, 950_000, { baoHanhThang: 3 }), hang(s.h.can, 1_800_000)]));
    await t.lam('ke_toan', '/don-ban/thu', thu(o.id, [{ khoanId: await khoan(o.id), cach: s.q.tienMat, soTien: o.tong }]));
    const [den, can] = (await don(o.id)).dong;
    const dl = (id: number) => ({ donBanId: o.id, dong: [{ id, soLuong: 1000, tinhTrang: 'loi' }], lyDo: 'Hàng lỗi, trong hạn bảo hành', cachXuLy: 'doi', nccId: s.n.hungPhat });
    expect((await t.goi('ke_toan', '/don-ban/tra-hang', dl(can.id))).nd.canhBao[0].tieuDe).toBe('Món này không có bảo hành');
    expect(await t.lam('ke_toan', '/don-ban/tra-hang', dl(den.id))).toMatchObject({ so: 'TH-001' });
  });

  it('nhận xe bảo hành, gara chịu: vật tư làm lại vào chi phí bảo hành. Món không bảo hành thì cảnh báo', async () => {
    const o = await xongBh142();
    const xeId = (await don(o.id)).don.xeId;
    await quaNgay('2027-02-10');
    const dl = { xeId, donBanId: o.id, donBanDongId: o.son, loiGi: 'Sơn phồng một chỗ', aiChiu: 'gara', tepIds: [anh()] };
    expect(await loi('/tiep-nhan/nhan-bao-hanh', { ...dl, loiGi: 'hỏng', tepIds: [], aiChiu: null })).toEqual({ loiGi: 'Ghi rõ hơn, ít nhất 5 chữ cái', tepIds: 'Cần ít nhất 1 ảnh', aiChiu: 'Chọn gara, nhà cung cấp hoặc khách' });
    expect((await t.goi('ke_toan', '/tiep-nhan/nhan-bao-hanh', { ...dl, donBanDongId: o.can })).nd.canhBao[0].ngan).toBe('Món này không có bảo hành. Vẫn nhận được, khách trả tiền.');
    await t.lam('ke_toan', '/tiep-nhan/nhan-bao-hanh', dl);
    await t.lam('ke_toan', '/kho/xuat', { nguoiNhanId: nv.dat, dungCho: `xe:${xeId}`, ngay: '2027-02-10', dong: [{ matHangId: s.h.ba, soLuong: 1000 }] });
    expect(s.chup().laiLo).toMatchObject({ giaVon: 1_870_000, haoHut: 150_000, laiRong: 4_850_000 - 1_870_000 - 150_000 });
    expect((await loi('/tiep-nhan/nhan', nhanXe({ henTra: '2027-02-12T17:00', soKm: 43_000 }))).bienSo).toContain('TN-001');
  });
});

describe('Bản in cho khách', () => {
  it('không có giá vốn, tồn kho, ghi chú nội bộ. In lại thì đếm số lần', async () => {
    const g = await lap({ ...BG142(), ghiChuNoiBo: 'Khách hay trả giá, giữ mức này' });
    await gui(g.id);
    await duyet(g.id, ['Kiểm tra, cân chỉnh đèn']);
    await xongViec(g.id);
    const o = await taoDon(g.id);
    const [a, bh] = (await don(o.id)).khoan;
    const p = await t.lam('ke_toan', '/don-ban/thu', thu(o.id, [{ khoanId: a.id, cach: s.q.tienMat, soTien: 500_000 }, { khoanId: bh.id, cach: 'ghi_no', soTien: 4_350_000, hanTra: '2027-01-15' }]));
    t.troi(5 * 60_000);
    await t.lam('ke_toan', '/don-ban/giao-xe', { donBanId: o.id, nguoiNhan: 'A. Dũng', soKm: 42_855, luc: '2026-12-30T09:05', phuTungCu: 'tra_khach', tepIds: [anh()] });
    const tn = await t.lam('ke_toan', '/tiep-nhan/nhan', nhanXe({ soKm: 42_900 }));
    const ban = [await t.xem('ke_toan', `/in/bao-gia?id=${g.id}`), await t.xem('ke_toan', `/in/phieu?id=${p.phieu[0].id}`), await t.xem('ke_toan', `/in/giao-xe?donBanId=${o.id}`), await t.xem('ke_toan', `/in/bien-nhan?id=${tn.id}`)];
    for (const x of ban) {
      const chu = JSON.stringify(x);
      expect(chu).not.toMatch(/giaVon|gia_von|tonKho|"ton"|noiBo|lai(Gop|Rong)|Khách hay trả giá/);
      // Giá vốn của cản và đèn cũng không được nằm dưới tên khác.
      expect(chu).not.toMatch(/1250000|620000/);
    }
    expect(ban[0]).toMatchObject({ so: 'BG-001', tien: { tong: 5_200_000 }, chia: { baoHiem: 4_350_000, khach: 850_000 }, baoHiem: { congTy: 'Bảo Việt Hưng Yên', soHoSo: 'BV-HY-2612-045' }, soLan: 0 });
    expect(await t.lam('ke_toan', '/in/dem', { loai: 'bao_gia', id: ban[0].banId })).toEqual({ soLan: 1 });
    expect((await t.xem('ke_toan', `/in/bao-gia?id=${g.id}`)).soLan).toBe(1);
  });

  it('khách từ chối phần phát sinh thì phiếu giao xe ghi lại là gara đã báo', async () => {
    const g = await lap(baoGia([cong('Gò nắn tai xe trước', 900_000)]));
    await gui(g.id);
    await duyet(g.id);
    await t.lam('ke_toan', '/bao-gia/phat-sinh', { id: g.id, dong: [cong('Thay giá đỡ cản trước', 450_000)], nguoiPhatHienId: nv.cuong, henXong: '2027-01-03T17:00', moTa: 'Tháo cản ra thấy giá đỡ bên trong bị gãy', tepIds: [anh()] });
    const banId = (await banCuoi(g.id)).id;
    await t.lam('ke_toan', '/bao-gia/gui', { id: g.id, banId });
    await t.lam('ke_toan', '/bao-gia/tu-choi', { id: g.id, banId, lyDo: 'Khách chưa muốn sửa' });
    await xongViec(g.id);
    const o = await taoDon(g.id);
    expect(o.tong).toBe(900_000);
    await t.lam('ke_toan', '/don-ban/thu', thu(o.id, [{ khoanId: await khoan(o.id), cach: s.q.tienMat, soTien: 900_000 }]));
    t.troi(5 * 60_000);
    await t.lam('ke_toan', '/don-ban/giao-xe', { donBanId: o.id, nguoiNhan: 'A. Dũng', soKm: 42_855, luc: '2026-12-30T09:05', phuTungCu: 'khach_bo', tepIds: [anh()] });
    expect((await t.xem('ke_toan', `/in/giao-xe?donBanId=${o.id}`)).daBao).toEqual(['Thay giá đỡ cản trước']);
  });
});

it('tồn kho của món bán ra luôn khớp thẻ kho', () => expect(tonKho(t.db, s.h.can)).toBe(3000));
