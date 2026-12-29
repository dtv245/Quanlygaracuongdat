import { congNgay, cuoiThang, dauThang } from '@garapro/core';
import Excel from 'exceljs';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { soDuQuy } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { ngayBiSua } from '../../apps/server/src/nghiepVu/kiemTraSo.ts';
import { laiLoKy } from '../../apps/server/src/nghiepVu/laiLo.ts';
import { cuoiNgay, tongKy, tungNgay } from '../../apps/server/src/nghiepVu/soLieu.ts';
import { MAT_KHAU, type MayThu, taoThu } from './thu.ts';

let t: MayThu;
let q: { tienMat: number; vcb: number; mb: number };
let anh: number;
beforeEach(async () => {
  t = await taoThu('2026-12-26T08:00:00+07:00');
  const quy = async (dl: object) => (await t.lam('chu_gara', '/quy/them', { tuNgay: '2026-12-01', ...dl })).id as number;
  const nh = (ten: string, soDuDau: number, so: string) => quy({ loai: 'ngan_hang', ten, nganHang: ten, soTaiKhoan: so, chuTaiKhoan: 'GARA CUONG DAT', soDuDau });
  // Tiền đầu kỳ chọn sao cho sáng 31/12 két có 25.811.000 đ và tổng quỹ 176.091.000 đ, đúng bản vẽ.
  q = { tienMat: await quy({ loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 26_861_000 }), vcb: await nh('Vietcombank', 99_380_000, '0011000001'), mb: await nh('MB Bank', 47_500_000, '0033000003') };
  t.db.insert(b.nhanVien).values([{ ten: 'Nguyễn Thị Hoa', viTri: 'Kế toán', taoLuc: 0 }, { ten: 'Nguyễn Văn Cường', viTri: 'Thợ gò', taoLuc: 0 }]).run();
  anh = t.db.insert(b.tepDinhKem).values({ ten: 'anh.jpg', kieu: 'image/jpeg', kichThuoc: 10, bam: 'x', luc: 0, nguoiId: 1 }).returning().get().id;
});
afterEach(() => t.dong());

const MK = 'chot-so-cua-hoa';
const lam = <X = any>(duong: string, dl: unknown, tc = {}) => t.lam('ke_toan', duong, dl, tc) as Promise<X>; // oxlint-disable-line typescript/no-explicit-any -- nội dung JSON tùy đường gọi
const goi = (duong: string, dl: unknown, tc = {}) => t.goi('ke_toan', duong, dl, tc);
const xem = (duong: string) => t.xem('ke_toan', duong);
async function quaNgay(ngay: string, gio = '09:00') {
  t.datGio(ngay, gio);
  for (const [vai, tenDangNhap] of [['chu_gara', 'chugara'], ['ke_toan', 'hoakt']] as const) t.cookie[vai] = (await t.tho('POST', '/dang-nhap', { tenDangNhap, matKhau: MAT_KHAU[vai] })).cookie as string;
}
const datMatKhau = () => lam('/chot-so/dat-mat-khau', { nguoiId: 2, matKhau: MK, nhapLai: MK, gmail: 'hoa.ke.toan@example.com' });
const nhom = (ten: string) => t.db.select().from(b.nhomThuChi).where(eq(b.nhomThuChi.ten, ten)).get()?.id as number;
const chi = (ngay: string, soTien: number, lyDo: string, tenNhom: string, quyId = q.tienMat) => lam('/thu-chi/chi', { loai: 'chi_phi', soTien, quyId, ngay, nhomId: nhom(tenNhom), nguoiNhan: 'Quán cơm Hương', xeId: null, lyDo, maGiaoDich: null, dong: null, dinhKy: null, tepIds: [] }, { xacNhan: { TRUNG_PHIEU: true, THIEU_ANH: true } });
const com = (ngay: string, soTien = 200_000) => chi(ngay, soTien, `Tiền cơm thợ ngày ${ngay.slice(8)}/12`, 'Ăn uống');
const khachLe = (ten: string, dienThoai: string) => t.db.insert(b.khach).values({ ten, dienThoai, loai: 'le', taoLuc: 0 }).returning().get().id;
/** Đơn chỉ có tiền công, thu ngay một phần, còn lại ghi nợ. */
const banLe = (ngay: string, khachId: number, tong: number, thuNgay: number, quyId = q.tienMat) =>
  lam('/don-ban/ban-le', { khachId, loaiKhach: 'le', ngay, dong: [{ loai: 'dich_vu', ten: 'Sơn cửa xe', dvt: 'Lần', soLuong: 1000, donGia: tong }], thuNgay, quyId: thuNgay ? quyId : null, maGiaoDich: quyId === q.tienMat ? null : 'FT26364001', ghiNo: tong - thuNgay, hanTra: tong > thuNgay ? '2027-01-15' : null });

/** Từ báo giá nháp đến đơn bán đã ghi. */
async function xongBaoGia(id: number, ngay: string) {
  await lam('/bao-gia/gui', { id });
  const ban = (await xem(`/bao-gia/chi-tiet?id=${id}`)).cacBan.at(-1);
  await lam('/bao-gia/duyet', { id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: `${ngay}T08:50`, henXong: '2027-01-05T17:00', tepIds: [] });
  for (const v of (await xem(`/bao-gia/chi-tiet?id=${id}`)).viec) await lam('/phan-cong/luu', { id: v.id, thoId: 2, henXong: v.henXong, trangThai: 'da_xong' });
  return lam('/don-ban/tu-bao-gia', { baoGiaId: id, ngay });
}
/** Xe 89C-112.99 của khách bảo hiểm, 4.850.000 đ, khách tự trả 500.000 đ. */
async function donBaoViet(ngay: string) {
  t.db.insert(b.khach).values({ ten: 'Bảo Việt Hưng Yên', dienThoai: '0900000500', loai: 'cong_ty_bh', taoLuc: 0 }).run();
  const baoViet = t.db.select().from(b.khach).where(eq(b.khach.loai, 'cong_ty_bh')).get()?.id as number;
  const g = await lam('/bao-gia/luu', { bienSo: '89C-112.99', tenKhach: 'A. Dũng', dienThoai: '0900000112', dongXe: 'Toyota Vios', soKm: 42_850, loaiKhach: 'bao_hiem', congTyBhId: baoViet, soHoSo: 'BV-HY-2612-045', dong: [{ loai: 'dich_vu', ten: 'Gò, sơn tai xe trước', dvt: 'Lần', soLuong: 1000, donGia: 4_850_000, aiTra: 'bao_hiem' }], chietKhau: 0, hieuLuc: '2027-01-15', henXong: '2027-01-02T17:00', tepIds: [anh], chia: { mucTuTra: 500_000, giamDinh: 'Anh Nam', dienThoaiGiamDinh: '0900000333', tepIds: [] } });
  const o = await xongBaoGia(g.id, ngay);
  const khoan = (await xem(`/don-ban/chi-tiet?id=${o.id}`)).khoan as { id: number; khachId: number; con: number }[];
  await lam('/don-ban/thu', { donBanId: o.id, dong: khoan.map((k) => (k.khachId === baoViet ? { khoanId: k.id, cach: 'ghi_no', soTien: k.con, hanTra: '2027-01-15' } : { khoanId: k.id, cach: q.tienMat, soTien: k.con })) });
  return o;
}
const chot = (ngay: string, tienDem: number, them: object = {}, tc = {}) => goi('/chot-so/chot', { ngay, tienDem, matKhau: MK, nguoiDemId: null, lyDoLech: null, ...them }, tc);

/** Các ngày 26 đến 30/12 của bản vẽ, ngày nào cũng có tiền cơm thợ trừ ngày 30. */
async function den30() {
  await datMatKhau();
  for (const d of ['2026-12-26', '2026-12-28', '2026-12-29']) {
    await quaNgay(d);
    await com(d);
  }
  await quaNgay('2026-12-30');
  await banLe('2026-12-30', khachLe('Chủ xe 89A-204.55', '0900000455'), 3_400_000, 3_400_000, q.mb);
  await chi('2026-12-30', 450_000, 'Mua giấy ráp P240, băng dính giấy 3M', 'Vật tư tiêu hao');
  for (const [d, dem] of [['2026-12-26', 26_661_000], ['2026-12-28', 26_461_000], ['2026-12-29', 26_261_000]] as const) expect((await chot(d, dem)).ma).toBe(200);
  t.datGio('2026-12-30', '17:35');
  expect((await chot('2026-12-30', 25_811_000)).ma).toBe(200);
}
/** Ngày 31/12 của bản vẽ, chưa ghi tiền cơm thợ. */
async function ngay31() {
  await den30();
  await quaNgay('2026-12-31');
  await chi('2026-12-31', 3_180_000, 'Tiền điện xưởng tháng 12', 'Điện, nước', q.vcb);
  await banLe('2026-12-31', khachLe('A. Hùng', '0900000318'), 2_650_000, 0);
  await banLe('2026-12-31', khachLe('A. Thắng', '0900000345'), 1_539_000, 1_539_000);
  await donBaoViet('2026-12-31');
  t.datGio('2026-12-31', '17:30');
}

describe('ngày 31/12 của bản vẽ', () => {
  it('Tổng quan đúng từng số, két 27.850.000 đ thiếu 200.000 đ, ghi phiếu cơm thợ thì khớp 27.650.000 đ rồi chốt', async () => {
    await ngay31();
    const tq = await xem('/tong-quan/ngay?ngay=2026-12-31');
    expect(tq).toMatchObject({ doanhThu: 9_039_000, soDon: 3, homTruoc: 3_400_000, thu: 2_039_000, soPhieuThu: 2, chi: 3_180_000, soPhieuChi: 1, ghiNo: 7_000_000, soDonNo: 2, so: null, cuoi: { tongQuy: 174_950_000, ket: 27_850_000, khachNo: 7_000_000 } });
    expect(tq.don.map((d: { tong: number; daThu: number; conNo: number }) => [d.tong, d.daThu, d.conNo])).toEqual([[4_850_000, 500_000, 4_350_000], [1_539_000, 1_539_000, 0], [2_650_000, 0, 2_650_000]]);
    expect(tq.bieuDo).toHaveLength(14);
    expect(tq.bieuDo.at(-1)).toEqual({ ngay: '2026-12-31', doanhThu: 9_039_000 });

    const c = await xem('/chot-so?ngay=2026-12-31');
    expect(c.ket).toMatchObject({ dau: 25_811_000, thu: { so: 2, tien: 2_039_000 }, chi: { so: 0, tien: 0 }, khac: 0, cuoi: 27_850_000 });
    expect(c.khoanQuen).toMatchObject({ noiDung: 'Tiền cơm thợ', soTien: 200_000, soNgay: 3, tongNgay: 4, nhom: 'Ăn uống', quyId: q.tienMat });
    expect(c.kiemTra.filter((m: { chan: boolean }) => m.chan).every((m: { khop: boolean }) => m.khop)).toBe(true);
    expect((await chot('2026-12-31', 27_650_000)).nd.loi).toEqual({ lyDoLech: 'Két thiếu 200.000 đ, ghi lý do', nguoiDemId: 'Chọn người đã đếm tiền' });

    await com('2026-12-31');
    expect(await xem('/chot-so?ngay=2026-12-31')).toMatchObject({ khoanQuen: null, chi: 3_380_000, soPhieuChi: 2, cuoi: { tongQuy: 174_750_000, ket: 27_650_000 } });
    expect((await chot('2026-12-31', 27_650_000)).nd).toEqual({ ngay: '2026-12-31', lech: 0, phieu: null, ket: 27_650_000 });
    expect(await xem('/so-ngay?ngay=2026-12-31')).toMatchObject({ so: { trangThai: 'da_chot', nguoi: 'Nguyễn Thị Hoa', tienDem: 27_650_000 }, biSua: [], lichSu: [{ viec: 'Chốt sổ', nguoi: 'Nguyễn Thị Hoa, kế toán', truocSau: 'Két khớp, 27.650.000 đ' }] });
  });

  it('chốt sai thì báo đủ các ô cùng lúc, kể cả mật khẩu', async () => {
    await ngay31();
    expect((await goi('/chot-so/chot', { ngay: '2026-12-30', tienDem: null, lyDoLech: null, matKhau: '1234' })).nd.loi).toEqual({ tienDem: 'Nhập số tiền đếm được' });
    expect((await goi('/chot-so/chot', { ngay: '2026-12-30', tienDem: 25_611_000, lyDoLech: null, matKhau: '1234' })).nd.loi).toEqual({ ngay: 'Ngày 30/12 đã chốt rồi', nguoiDemId: 'Chọn người đã đếm tiền', lyDoLech: 'Két thiếu 200.000 đ, ghi lý do', matKhau: 'Mật khẩu không đúng' });
    expect((await chot('2027-01-01', 0)).nd.loi).toHaveProperty('ngay', 'Ngày này chưa tới');
  });

  it('vẫn lệch mà có lý do: ghi vào chi khác, sổ bằng tiền thật trong két', async () => {
    await ngay31();
    const r = await chot('2026-12-31', 27_650_000, { nguoiDemId: 1, lyDoLech: 'Không tìm ra khoản nào' });
    expect(r.nd).toMatchObject({ lech: -200_000, phieu: 'PC-006' });
    expect(soDuQuy(t.db, q.tienMat)).toBe(27_650_000);
    expect(t.db.select().from(b.phieuThuChi).where(eq(b.phieuThuChi.so, 'PC-006')).get()).toMatchObject({ soTien: 200_000, doiTuong: 'Nguyễn Thị Hoa', dienGiai: 'Két thiếu khi đếm ngày 31/12: Không tìm ra khoản nào' });
    expect(laiLoKy(t.db, '2026-12-31', '2026-12-31').chiPhi).toBe(3_380_000);
    expect(ngayBiSua(t.db)).toEqual([]);
  });
  it('két thừa thì ghi vào thu khác', async () => {
    await datMatKhau();
    expect((await chot('2026-12-26', 26_961_000, { nguoiDemId: 2, lyDoLech: 'Khách trả thừa tiền lẻ' })).nd).toMatchObject({ lech: 100_000, phieu: 'PT-001' });
    expect(laiLoKy(t.db, '2026-12-26', '2026-12-26').thuKhac).toBe(100_000);
  });
});

describe('ai được chốt và mở khóa', () => {
  it('chủ gara gọi thẳng API chốt, mở khóa, chốt lại, đặt và lấy lại mật khẩu đều bị từ chối', async () => {
    await den30();
    const chu = (duong: string, dl: unknown) => t.goi('chu_gara', duong, dl);
    const tuChoi = { ma: 403, nd: { ma: 'KHONG_QUYEN', thongBao: 'Chỉ kế toán làm được việc này' } };
    // Có đúng mật khẩu chốt sổ cũng không được.
    expect(await chu('/chot-so/chot', { ngay: '2026-12-30', tienDem: 25_811_000, matKhau: MK })).toMatchObject(tuChoi);
    expect(await chu('/chot-so/mo-khoa', { ngay: '2026-12-30', matKhau: MK, lyDo: 'Xem lại sổ' })).toMatchObject(tuChoi);
    expect(await chu('/chot-so/chot-lai', { ngay: '2026-12-30', matKhau: MK })).toMatchObject(tuChoi);
    expect(await chu('/chot-so/dat-mat-khau', { nguoiId: 1, matKhau: 'mat-khau-khac', nhapLai: 'mat-khau-khac', gmail: 'chu@example.com' })).toMatchObject(tuChoi);
    expect(await t.tho('POST', '/chot-so/quen/gui-ma', {}, t.cookie.chu_gara)).toMatchObject(tuChoi);
    expect(await t.tho('POST', '/chot-so/quen/dat-lai', { ma: '000000', matKhau: 'mat-khau-khac', nhapLai: 'mat-khau-khac' }, t.cookie.chu_gara)).toMatchObject(tuChoi);
    // Chủ gara vẫn xem được sổ và nhật ký.
    expect((await t.xem('chu_gara', '/so-ngay?ngay=2026-12-30')).lichSu).toHaveLength(1);
    expect(t.db.select().from(b.soNgay).where(eq(b.soNgay.ngay, '2026-12-30')).get()?.trangThai).toBe('da_chot');
  });
  it('chưa đặt mật khẩu chốt sổ thì chưa chốt được, mật khẩu phải khác mật khẩu đăng nhập', async () => {
    expect((await chot('2026-12-26', 26_861_000)).nd.loi).toEqual({ matKhau: 'Chưa đặt mật khẩu chốt sổ. Đặt ở Cài đặt, mục Chốt sổ.' });
    expect((await goi('/chot-so/dat-mat-khau', { nguoiId: null, matKhau: '1234', nhapLai: '12345', gmail: 'hoa.gmail.com' })).nd.loi).toEqual({ nguoiId: 'Chọn tài khoản kế toán', matKhau: 'Cần ít nhất 8 ký tự', nhapLai: 'Không giống ô bên trên', gmail: 'Thiếu dấu @. Ví dụ: ten@gmail.com' });
    expect((await goi('/chot-so/dat-mat-khau', { nguoiId: 2, matKhau: MAT_KHAU.ke_toan, nhapLai: MAT_KHAU.ke_toan, gmail: 'hoa.ke.toan@example.com' })).nd.loi).toEqual({ matKhau: 'Phải khác mật khẩu đăng nhập' });
    await datMatKhau();
    expect((await goi('/chot-so/dat-mat-khau', { nguoiId: 2, matKhau: 'mat-khau-khac', nhapLai: 'mat-khau-khac', gmail: 'hoa.ke.toan@example.com' })).nd.ma).toBe('DA_DAT');
    // Mật khẩu không nằm ở đâu trong cơ sở dữ liệu.
    for (const x of [t.db.select().from(b.khoaKy).all(), t.nhatKy(), t.db.select().from(b.yeuCauDaLam).all()]) expect(JSON.stringify(x)).not.toContain(MK);
  });
  it('nhập sai 5 lần thì khóa 5 phút, dù lần chốt sổ bị trả lại', async () => {
    await datMatKhau();
    for (let i = 0; i < 5; i++) expect((await chot('2026-12-26', 26_861_000, { matKhau: `sai-${i}` })).nd.loi).toEqual({ matKhau: 'Mật khẩu không đúng' });
    expect((await chot('2026-12-26', 26_861_000)).nd.loi.matKhau).toMatch(/^Sai 5 lần thì khóa 5 phút/);
    t.troi(6 * 60_000);
    expect((await chot('2026-12-26', 26_861_000)).ma).toBe(200);
  });
});

describe('ngày đã chốt', () => {
  it('không ghi, không hủy vào ngày đã chốt, quỹ không đổi', async () => {
    await den30();
    const du = soDuQuy(t.db, q.tienMat);
    expect((await goi('/thu-chi/chi', { loai: 'chi_phi', soTien: 300_000, quyId: q.tienMat, ngay: '2026-12-30', nhomId: nhom('Ăn uống'), nguoiNhan: null, xeId: null, lyDo: 'Tiền cơm thợ', maGiaoDich: null, dong: null, dinhKy: null, tepIds: [] })).nd.loi).toHaveProperty('ngay');
    const p = t.db.select().from(b.phieuThuChi).where(eq(b.phieuThuChi.dienGiai, 'Mua giấy ráp P240, băng dính giấy 3M')).get();
    expect((await t.goi('chu_gara', '/thu-chi/huy', { id: p?.id, lyDo: 'Ghi nhầm số tiền' })).nd.loi).toEqual({ id: 'Ngày 30/12 đã chốt sổ. Lập phiếu điều chỉnh ngày hôm nay.' });
    expect(soDuQuy(t.db, q.tienMat)).toBe(du);
  });

  it('sửa thẳng một dòng trong cơ sở dữ liệu thì báo đúng ngày bị thay đổi và chỗ bị sửa', async () => {
    await den30();
    t.soSo = false;
    const sua = (cau: string) => t.sqlite.exec(cau);
    expect(ngayBiSua(t.db)).toEqual([]);
    // Người sửa trộm gỡ được cả khóa của cơ sở dữ liệu.
    for (const x of t.sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'trigger'").all() as { name: string }[]) sua(`DROP TRIGGER ${x.name}`);
    sua("UPDATE so_quy SET so_tien = -150000 WHERE ngay = '2026-12-30' AND so_tien = -450000");
    sua("UPDATE phieu_thu_chi SET so_tien = 150000 WHERE ngay = '2026-12-30' AND so_tien = 450000");
    expect(ngayBiSua(t.db)).toEqual([{ ngay: '2026-12-30', cho: ['PC-004, sổ quỹ: số tiền -450.000 đ thành -150.000 đ', 'PC-004, phiếu thu chi: số tiền 450.000 đ thành 150.000 đ'] }]);
    expect((await xem('/so-ngay?ngay=2026-12-30')).biSua).toHaveLength(2);
    expect((await xem('/bao-cao/kiem-tra')).muc.find((m: { ma: string }) => m.ma === 'da_chot')).toMatchObject({ khop: false, ketQua: '1 ngày bị thay đổi', chiTiet: 'Ngày 30/12. PC-004, sổ quỹ: số tiền -450.000 đ thành -150.000 đ', nut: { duong: '/so-ngay/2026-12-30' } });
    sua("UPDATE so_quy SET so_tien = -450000 WHERE ngay = '2026-12-30' AND so_tien = -150000; UPDATE phieu_thu_chi SET so_tien = 450000 WHERE ngay = '2026-12-30' AND so_tien = 150000");
    expect(ngayBiSua(t.db)).toEqual([]);

    // Chuyển dòng sang ngày khác, thêm dòng, đổi tiền đếm, mở khóa trộm, xóa dấu đã chốt: cách nào cũng lộ.
    sua("UPDATE phieu_thu_chi SET ngay = '2026-12-31' WHERE so = 'PC-004'");
    expect(ngayBiSua(t.db)).toMatchObject([{ ngay: '2026-12-30', cho: ['PC-004, phiếu thu chi: bị xóa hoặc chuyển sang ngày khác, 450.000 đ'] }]);
    sua("UPDATE phieu_thu_chi SET ngay = '2026-12-30' WHERE so = 'PC-004'; UPDATE so_ngay SET tien_dem = 1 WHERE ngay = '2026-12-29'");
    expect(ngayBiSua(t.db)).toMatchObject([{ ngay: '2026-12-29', cho: ['Tiền đếm trong két: 26.261.000 đ thành 1 đ'] }]);
    sua("UPDATE so_ngay SET tien_dem = 26261000 WHERE ngay = '2026-12-29'; UPDATE so_ngay SET trang_thai = 'dang_sua' WHERE ngay = '2026-12-28'");
    expect(ngayBiSua(t.db)).toMatchObject([{ ngay: '2026-12-28', cho: ['Sổ bị mở khóa mà không có mật khẩu chốt sổ của kế toán'] }]);
    sua("UPDATE so_ngay SET trang_thai = 'da_chot' WHERE ngay = '2026-12-28'; DELETE FROM so_ngay WHERE ngay = '2026-12-26'");
    expect(ngayBiSua(t.db)).toEqual([{ ngay: '2026-12-26', cho: ['Dấu đã chốt sổ của ngày này bị xóa'] }]);
  });

  it('sửa bản chụp hoặc chép bản chụp của ngày khác cũng bị phát hiện', async () => {
    await den30();
    t.sqlite.exec("UPDATE so_ngay SET ban_chup = (SELECT ban_chup FROM so_ngay WHERE ngay = '2026-12-29'), chu_ky = (SELECT chu_ky FROM so_ngay WHERE ngay = '2026-12-29') WHERE ngay = '2026-12-30'");
    expect(ngayBiSua(t.db)).toEqual([{ ngay: '2026-12-30', cho: ['Bản chụp lúc chốt sổ bị sửa, không đọc được'] }]);
    // Bản chụp là chữ đã mã hóa, không đọc thẳng được.
    expect(Buffer.from(t.db.select().from(b.soNgay).where(eq(b.soNgay.ngay, '2026-12-29')).get()?.banChup ?? '', 'base64').toString('utf8')).not.toContain('PC-003');
  });
});

describe('mở khóa để sửa', () => {
  it('mở ngày 30/12, thêm phiếu cơm thợ 300.000 đ, chốt lại: ngày 31/12 vẫn chốt, tiền đầu ngày tự tính lại', async () => {
    await ngay31();
    await com('2026-12-31');
    expect((await chot('2026-12-31', 27_650_000)).ma).toBe(200);
    expect((await goi('/chot-so/mo-khoa', { ngay: '2026-12-27', matKhau: '1234', lyDo: '' })).nd.loi).toEqual({ lyDo: 'Ghi lý do sửa' });
    expect((await goi('/chot-so/mo-khoa', { ngay: '2026-12-27', matKhau: '1234', lyDo: 'Quên ghi phiếu chi' })).nd.loi).toEqual({ ngay: 'Ngày này chưa chốt', matKhau: 'Mật khẩu không đúng' });
    t.datGio('2026-12-31', '18:05');
    await lam('/chot-so/mo-khoa', { ngay: '2026-12-30', matKhau: MK, lyDo: 'Quên ghi phiếu chi tiền cơm thợ' });
    t.datGio('2026-12-31', '18:07');
    const p = await com('2026-12-30', 300_000);
    const s = await xem('/so-ngay?ngay=2026-12-30');
    expect(s).toMatchObject({ so: { trangThai: 'dang_sua', moNguoi: 'Nguyễn Thị Hoa', moLyDo: 'Quên ghi phiếu chi tiền cơm thợ' }, chi: 750_000, soPhieuChi: 2, ket: { cuoi: 25_511_000 }, truocKhiSua: { chi: 450_000, thu: 3_400_000, doanhThu: 3_400_000, ket: 25_811_000 }, biSua: [] });
    expect(s.lichSu.map((x: { viec: string; truocSau: string; lyDo: string | null }) => [x.viec, x.truocSau, x.lyDo])).toEqual([
      [`Thêm phiếu chi ${p.so}, 300.000 đ`, 'Tiền chi 450.000 thành 750.000 đ', null],
      ['Mở khóa sổ', 'Sổ ngày 30/12/2026', 'Quên ghi phiếu chi tiền cơm thợ'],
      ['Chốt sổ', 'Két khớp, 25.811.000 đ', null],
    ]);
    expect((await goi('/chot-so/chot-lai', { ngay: '2026-12-30', matKhau: 'sai-roi' })).nd.loi).toEqual({ matKhau: 'Mật khẩu không đúng' });
    await lam('/chot-so/chot-lai', { ngay: '2026-12-30', matKhau: MK });

    const sau = await xem('/so-ngay?ngay=2026-12-31');
    expect(sau).toMatchObject({ so: { trangThai: 'da_chot', soLanSua: 0 }, biSua: [], ket: { dau: 25_511_000, cuoi: 27_350_000 } });
    expect(ngayBiSua(t.db)).toEqual([]);
    expect((await xem('/so-ngay?ngay=2026-12-30')).so).toMatchObject({ trangThai: 'da_chot', soLanSua: 1, tienDem: 25_811_000 });
    expect((await xem('/tong-quan/thang?thang=2026-12')).ngay.filter((n: { so: object | null }) => n.so).map((n: { ngay: string; so: { soLanSua: number } }) => [n.ngay.slice(8), n.so.soLanSua])).toEqual([['31', 0], ['30', 1], ['29', 0], ['28', 0], ['26', 0]]);
    // Sửa xong vẫn khóa như cũ.
    expect((await goi('/thu-chi/chi', { loai: 'chi_phi', soTien: 1000, quyId: q.tienMat, ngay: '2026-12-30', nhomId: nhom('Ăn uống'), nguoiNhan: null, xeId: null, lyDo: 'Tiền cơm thợ', maGiaoDich: null, dong: null, dinhKy: null, tepIds: [] })).ma).toBe(422);
  });
  it('hủy phiếu của ngày đang mở cũng vào lịch sử', async () => {
    await den30();
    await lam('/chot-so/mo-khoa', { ngay: '2026-12-30', matKhau: MK, lyDo: 'Ghi nhầm phiếu chi' });
    const p = t.db.select().from(b.phieuThuChi).where(eq(b.phieuThuChi.so, 'PC-004')).get();
    await t.lam('chu_gara', '/thu-chi/huy', { id: p?.id, lyDo: 'Ghi nhầm số tiền' });
    expect((await xem('/so-ngay?ngay=2026-12-30')).lichSu[0]).toMatchObject({ viec: 'Hủy PC-004', truocSau: 'Tiền chi 450.000 thành 0 đ', nguoi: 'Chủ gara, chủ gara' });
  });
});

describe('quên mật khẩu chốt sổ', () => {
  it('đổi bằng mã Gmail: các ngày đã chốt vẫn khóa và vẫn kiểm được, mật khẩu cũ hết dùng', async () => {
    await den30();
    const gui = (duong: string, nd: object = {}) => t.tho('POST', duong, nd, t.cookie.ke_toan);
    expect((await gui('/chot-so/quen/gui-ma')).nd).toMatchObject({ gmail: 'hoa•••@example.com', gio: '17:35' });
    const thu = t.thu.at(-1);
    expect(thu?.den).toBe('hoa.ke.toan@example.com');
    const ma = /\d{6}/.exec(thu?.noiDung ?? '')?.[0];
    expect((await gui('/chot-so/quen/dat-lai', { ma: '48219', matKhau: '1234', nhapLai: '12345' })).nd.loi).toEqual({ ma: 'Mã có 6 số', matKhau: 'Cần ít nhất 8 ký tự', nhapLai: 'Không giống ô Mật khẩu mới' });
    // Trùng mật khẩu đăng nhập thì báo trước khi mất mã.
    expect((await gui('/chot-so/quen/dat-lai', { ma, matKhau: MAT_KHAU.ke_toan, nhapLai: MAT_KHAU.ke_toan })).nd.loi).toEqual({ matKhau: 'Phải khác mật khẩu đăng nhập' });
    expect((await gui('/chot-so/quen/dat-lai', { ma, matKhau: 'mat-khau-chot-moi', nhapLai: 'mat-khau-chot-moi' })).ma).toBe(200);
    expect((await gui('/chot-so/quen/dat-lai', { ma, matKhau: 'mat-khau-chot-ba', nhapLai: 'mat-khau-chot-ba' })).nd.loi).toHaveProperty('ma');

    expect(ngayBiSua(t.db)).toEqual([]);
    expect((await xem('/so-ngay?ngay=2026-12-30')).so.trangThai).toBe('da_chot');
    expect((await goi('/chot-so/mo-khoa', { ngay: '2026-12-30', matKhau: MK, lyDo: 'Quên ghi phiếu' })).nd.loi).toEqual({ matKhau: 'Mật khẩu không đúng' });
    await lam('/chot-so/mo-khoa', { ngay: '2026-12-30', matKhau: 'mat-khau-chot-moi', lyDo: 'Quên ghi phiếu' });
    await lam('/chot-so/chot-lai', { ngay: '2026-12-30', matKhau: 'mat-khau-chot-moi' });
    expect(ngayBiSua(t.db)).toEqual([]);
    expect(t.db.select().from(b.khoaKy).all().map((k) => k.biMat === null)).toEqual([true, false]);
    // Sửa trộm ngày chốt bằng khóa cũ vẫn lộ.
    t.soSo = false;
    t.sqlite.exec("DROP TRIGGER IF EXISTS so_quy_khong_sua; UPDATE phieu_thu_chi SET so_tien = 1 WHERE ngay = '2026-12-29'");
    expect(ngayBiSua(t.db).map((x) => x.ngay)).toEqual(['2026-12-29']);
  });
});

describe('các màn cộng ra cùng một số', () => {
  it('tổng các ngày bằng tháng và năm, dịch vụ cộng phụ tùng bằng doanh thu', async () => {
    await ngay31();
    await t.lam('chu_gara', '/kho/ton-dau', { dong: [{ ma: 'PT-02', ten: 'Đèn pha', kho: 'phu_tung', dvt: 'Cái', soLuong: 5000, giaVon: 700_000 }] });
    const hang = t.db.select().from(b.matHang).get()?.id;
    await quaNgay('2027-01-04');
    // BG-001 của bản vẽ: 870.000 đ phụ tùng, 750.000 đ công, chiết khấu 5% còn 1.539.000 đ. Phụ tùng sau chiết khấu là 826.500 đ.
    const g = await lam('/bao-gia/luu', { bienSo: '99A-318.20', tenKhach: 'C. Lan', dienThoai: '0900000777', dongXe: 'Kia Morning', soKm: 30_000, loaiKhach: 'le', congTyBhId: null, soHoSo: null, dong: [{ loai: 'hang_hoa', matHangId: hang, dvt: 'Cái', soLuong: 1000, donGia: 870_000, aiTra: 'khach' }, { loai: 'dich_vu', ten: 'Thay đèn, chỉnh pha', dvt: 'Lần', soLuong: 1000, donGia: 750_000, aiTra: 'khach' }], chietKhau: 500, hieuLuc: '2027-01-15', henXong: '2027-01-05T17:00', tepIds: [], chia: null });
    const o = await xongBaoGia(g.id, '2027-01-04');
    const [k] = (await xem(`/don-ban/chi-tiet?id=${o.id}`)).khoan;
    await lam('/don-ban/thu', { donBanId: o.id, dong: [{ khoanId: k.id, cach: q.tienMat, soTien: k.con }] });
    expect(o.tong).toBe(1_539_000);
    for (const [tu, den] of [['2026-12-01', '2026-12-31'], ['2027-01-01', '2027-01-31'], ['2026-01-01', '2027-12-31']] as const) {
      const ky = tongKy(t.db, tu, den);
      let doanhThu = 0;
      let lai = 0;
      let thu = 0;
      for (let d: string = tu; d <= den && d <= '2027-02-01'; d = congNgay(d, 1)) {
        const n = tongKy(t.db, d, d);
        doanhThu += n.doanhThu;
        thu += n.thu;
        lai += laiLoKy(t.db, d, d).laiRong;
      }
      expect(ky.doanhThu).toBe(doanhThu);
      expect(ky.doanhThu).toBe(laiLoKy(t.db, tu, den).doanhThu);
      expect(ky.dichVu + ky.phuTung).toBe(ky.doanhThu);
      expect(ky.thu).toBe(thu);
      expect(laiLoKy(t.db, tu, den).laiRong).toBe(lai);
    }
    const [t12, t1, nam26, nam27] = [await xem('/tong-quan/thang?thang=2026-12'), await xem('/tong-quan/thang?thang=2027-01'), await xem('/tong-quan/nam?nam=2026'), await xem('/tong-quan/nam?nam=2027')];
    expect(t12.tong.doanhThu).toBe(12_439_000);
    expect(t12.ngay.reduce((s: number, n: { doanhThu: number }) => s + n.doanhThu, 0)).toBe(12_439_000);
    expect(nam26).toMatchObject({ tong: { doanhThu: 12_439_000 }, thang: [{ thang: '2026-12', doanhThu: 12_439_000 }], thang12Truoc: null });
    expect(nam27).toMatchObject({ tong: { doanhThu: 1_539_000, dichVu: 712_500, phuTung: 826_500 }, thang12Truoc: 12_439_000 });
    expect(t1).toMatchObject({ thangTruoc: 12_439_000, tong: { doanhThu: 1_539_000 } });
    expect(tungNgay(t.db, '2026-12-01', '2026-12-31').map((x) => x.ngay)).not.toContain('2026-12-27');
  });

  it('bộ lọc: khách bảo hiểm còn nợ, tiền mặt, chỉ phụ tùng', async () => {
    await ngay31();
    const loc = (h: string) => xem(`/tong-quan/loc?tu=2026-12-21&den=2026-12-31${h}`);
    expect(await loc('&khach=bao_hiem&tra=con_no')).toMatchObject({ doanhThu: 4_850_000, soDon: 1, daThu: 500_000, soPhieu: 1, conNo: 4_350_000, soDonNo: 1, trungBinh: 4_850_000 });
    expect(await loc('&tra=con_no')).toMatchObject({ soDon: 2, conNo: 7_000_000 });
    expect((await loc('&tra=tien_mat')).don.map((d: { tong: number }) => d.tong)).toEqual([4_850_000, 1_539_000]);
    expect(await loc('&tra=chuyen_khoan')).toMatchObject({ soDon: 1, doanhThu: 3_400_000 });
    expect(await loc('&nhom=phu_tung')).toMatchObject({ soDon: 0, trungBinh: 0 });
    expect(await loc('')).toMatchObject({ soDon: 4, doanhThu: 12_439_000 });
  });

  it('báo cáo lãi lỗ và thu chi khớp với các sổ, đầu tháng cộng thu trừ chi bằng cuối tháng', async () => {
    await ngay31();
    const ll = await xem('/bao-cao/lai-lo?thang=2026-12');
    const so = Object.fromEntries(ll.dong.map((d: { ma: string; nay: number }) => [d.ma, d.nay]));
    expect(so).toEqual({ dich_vu: 12_439_000, phu_tung: 0, doanh_thu: 12_439_000, gia_von: 0, lai_gop: 12_439_000, chi_phi: -4_230_000, luong: 0, lai_rong: 8_209_000 });
    expect(ll.khachNo).toBe(7_000_000);
    const tc = await xem('/bao-cao/thu-chi?thang=2026-12');
    expect(tc).toMatchObject({ khop: true, dauKy: 0, khac: 173_741_000, tongThu: { nay: 5_439_000 }, tongChi: { nay: 4_230_000 }, cuoiKy: 174_950_000 });
    expect(tc.chi.map((x: { ten: string; nay: number }) => [x.ten, x.nay])).toEqual([['Điện, nước', 3_180_000], ['Ăn uống', 600_000], ['Vật tư tiêu hao', 450_000]]);
    expect(await xem(`/bao-cao/thu-chi?thang=2026-12&quyId=${q.mb}`)).toMatchObject({ khop: true, tongThu: { nay: 3_400_000 }, tongChi: { nay: 0 }, cuoiKy: 50_900_000 });
    expect(cuoiNgay(t.db, cuoiThang('2026-12')).tongQuy).toBe(174_950_000);
    expect(dauThang('2026-12')).toBe('2026-12-01');
  });

  it('xuất Excel đủ 6 trang, không có giá vốn khi chọn Không', async () => {
    await ngay31();
    const tai = async (h: string) => {
      const r = await t.app.inject({ method: 'GET', url: `/api/xuat-excel?${h}`, headers: { cookie: t.cookie.ke_toan as string } });
      const so = new Excel.Workbook();
      if (r.statusCode === 200) await so.xlsx.load(r.rawPayload as unknown as ArrayBuffer);
      return { ma: r.statusCode, ten: decodeURIComponent(String(r.headers['content-disposition'] ?? '')), so, r };
    };
    const f = await tai('phan=quy,mua,ban,kho,no,luong&tu=2026-12-01&den=2026-12-31&giaVon=khong');
    expect(f.ten).toContain('GaraPro_12-2026.xlsx');
    expect(f.so.worksheets.map((s) => s.name)).toEqual(['Quỹ tiền', 'Mua hàng', 'Bán hàng', 'Kho', 'Công nợ', 'Lương']);
    const dau = (ten: string) => ((f.so.getWorksheet(ten)?.getRow(1).values ?? []) as string[]).slice(1);
    expect([...dau('Bán hàng'), ...dau('Kho')].filter((c) => /giá vốn|lãi/i.test(c))).toEqual([]);
    const ban = f.so.getWorksheet('Bán hàng');
    let tong = 0;
    ban?.eachRow((r, i) => { if (i > 1) tong += Number(r.getCell(11).value); });
    expect(tong).toBe(12_439_000);
    expect((await tai('phan=ban&tu=2026-12-01&den=2026-12-15&giaVon=co')).ten).toContain('GaraPro_01-12-2026_15-12-2026.xlsx');
    expect((await tai('phan=&tu=2026-12-31&den=2026-12-01')).r.json().loi).toEqual({ phan: 'Chọn ít nhất 1 phần', den: 'Trước ngày bắt đầu 31/12/2026', giaVon: 'Chọn Có hoặc Không' });
    for (const x of ['/tong-quan/thang/excel?thang=2026-12', '/tong-quan/nam/excel?nam=2026', '/tong-quan/loc/excel?tu=2026-12-01&den=2026-12-31', '/bao-cao/lai-lo/excel?thang=2026-12', '/bao-cao/thu-chi/excel?thang=2026-12']) expect((await t.app.inject({ method: 'GET', url: `/api${x}`, headers: { cookie: t.cookie.ke_toan as string } })).statusCode, x).toBe(200);
  });
});

describe('nhắc việc', () => {
  it('đến 17:30 mà chưa chốt, ngày cũ bỏ sót, nợ quá hạn, hàng sắp hết, lương chưa trả', async () => {
    await ngay31();
    const cau = async () => (await xem('/nhac-viec')).map((x: { cau: string }) => x.cau);
    expect(await cau()).toEqual(['Đến giờ chốt sổ hôm nay']);
    t.datGio('2026-12-31', '17:29');
    expect(await cau()).toEqual([]);

    await t.lam('chu_gara', '/kho/ton-dau', { dong: [{ ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 1000, giaVon: 1_250_000 }] });
    t.db.update(b.matHang).set({ tonToiThieu: 2000 }).run();
    t.db.insert(b.mucLuong).values([{ nhanVienId: 1, tuThang: '2026-12', soTien: 7_800_000 }, { nhanVienId: 2, tuThang: '2026-12', soTien: 9_360_000 }]).run();
    await lam('/cham-cong/luu', { ngay: '2026-12-31', dong: [{ nhanVienId: 1, loai: 'ca_ngay' }, { nhanVienId: 2, loai: 'ca_ngay' }] });
    expect(await cau()).toEqual(['Cản trước Toyota Vios chỉ còn 1 cái', 'Còn 2 người chưa trả lương tháng 12']);

    await quaNgay('2027-01-20');
    const ds = await xem('/nhac-viec');
    expect(ds.map((x: { cau: string }) => x.cau)).toEqual(['Ngày 31/12 chưa chốt sổ', 'A. Hùng nợ 2.650.000 đ đã 20 ngày', 'Bảo Việt Hưng Yên nợ 4.350.000 đ đã 20 ngày', 'Cản trước Toyota Vios chỉ còn 1 cái', 'Còn 2 người chưa trả lương tháng 12']);
    expect(ds[0]).toMatchObject({ nut: 'Chốt sổ', duong: '/chot-so?ngay=2026-12-31' });
  });
});
