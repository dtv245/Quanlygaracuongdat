import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { type Ban, cong, taoBan } from './ban.ts';

let m: Ban;
beforeEach(async () => void (m = await taoBan()));
afterEach(() => m.t.dong());

const MOI = { bienSo: '99A-402.71', dongXe: 'Ford Ranger', tenKhach: 'A. Tuấn', dienThoai: '0900000271', soKm: 88_150 };
const KHUNG = 'RL0AAAAAAAAAAA271';
const xe = (bienSo: string) => m.t.db.select().from(b.xe).where(eq(b.xe.bienSo, bienSo)).get();
const tra = (bienSo: string) => m.xem(`/xe/tra-bien?bienSo=${encodeURIComponent(bienSo)}`);

it('nhận xe mới chỉ cần biển số, loại xe, tên chủ xe, số điện thoại, số km. Số khung để trống vẫn lưu', async () => {
  expect(await m.lam('/tiep-nhan/nhan', MOI)).toMatchObject({ so: 'TN-001' });
  expect(xe('99A-402.71')).toMatchObject({ dongXe: 'Ford Ranger', soKm: 88_150, soKhung: null });
  const [t] = await m.xem('/tiep-nhan');
  expect(t).toMatchObject({ bienSo: '99A-402.71', dongXe: 'Ford Ranger', khach: 'A. Tuấn', dienThoai: '0900000271', soKhung: null, trangThai: 'dang_o_xuong', viec: [] });
});

it('báo đủ lỗi như bản vẽ', async () => {
  expect(await m.loi('/tiep-nhan/nhan', { bienSo: '89C-112.99', dongXe: '', tenKhach: '', dienThoai: '0988111', soKhung: 'RL4BT9F3' })).toEqual({
    dongXe: 'Chọn loại xe', tenKhach: 'Nhập tên chủ xe', dienThoai: 'Số điện thoại cần đủ 10 số', soKm: 'Nhập số km', soKhung: 'Số khung có 17 ký tự, mới nhập 8',
  });
  expect(await m.loi('/tiep-nhan/nhan', { ...MOI, soKhung: 'RL4XXXXXXXXXXXO01' })).toEqual({ soKhung: 'Số khung không có chữ I, O, Q' });
});

it('xe cũ: gõ biển là có đủ hồ sơ để điền, chỉ cần thêm số km', async () => {
  await m.lam('/tiep-nhan/nhan', { ...MOI, soKhung: KHUNG });
  const { id } = (await m.xem('/tiep-nhan'))[0];
  expect(await m.loi('/tiep-nhan/nhan', MOI)).toEqual({ bienSo: 'Xe này đang ở xưởng, phiếu TN-001' });
  m.t.db.update(b.tiepNhan).set({ trangThai: 'da_giao' }).where(eq(b.tiepNhan.id, id)).run();
  const h = await tra('99a 40271');
  expect(h).toMatchObject({ xe: { bienSo: '99A-402.71', dongXe: 'Ford Ranger', soKhung: KHUNG, soKm: 88_150 }, khach: { ten: 'A. Tuấn', dienThoai: '0900000271' }, soLanVao: 1, phieu: null, no: [], dangNo: 0 });
  const dien = { bienSo: h.xe.bienSo, dongXe: h.xe.dongXe, tenKhach: h.khach.ten, dienThoai: h.khach.dienThoai, soKhung: h.xe.soKhung };
  expect(await m.loi('/tiep-nhan/nhan', { ...dien, soKm: 8800 })).toEqual({ soKm: 'Lần trước là 88.150 km. Kiểm tra lại.' });
  await m.lam('/tiep-nhan/nhan', { ...dien, soKm: 88_900 });
  expect(xe('99A-402.71')).toMatchObject({ soKm: 88_900, soKhung: KHUNG });
});

it('sửa loại xe, thêm số khung ngay lúc nhận thì hồ sơ đổi theo và có ghi nhật ký. Để trống thì giữ số khung cũ', async () => {
  await m.lam('/khach-xe/them', { bienSo: MOI.bienSo, dongXe: 'Ford', ten: MOI.tenKhach, dienThoai: MOI.dienThoai, soKm: 88_000 });
  await m.lam('/tiep-nhan/nhan', { ...MOI, soKhung: KHUNG });
  expect(xe(MOI.bienSo)).toMatchObject({ dongXe: 'Ford Ranger', soKhung: KHUNG });
  expect(m.t.nhatKy().find((n) => n.viec === 'Sửa hồ sơ xe')?.truocSau).toBe(`99A-402.71: loại xe Ford thành Ford Ranger, số khung để trống thành ${KHUNG}`);
  m.t.db.update(b.tiepNhan).set({ trangThai: 'da_giao' }).run();
  await m.lam('/tiep-nhan/nhan', { ...MOI, soKhung: '' });
  expect(xe(MOI.bienSo)?.soKhung).toBe(KHUNG);
});

it('xe còn nợ cũ quay lại thì biết ngay số nợ và đơn nào', async () => {
  const g = await m.lap([cong('Bảo dưỡng 40.000 km', 1_800_000)]);
  await m.duyet(g.id);
  const o = await m.taoDon(g.id);
  const { khoan } = await m.don(o.id);
  await m.lam('/don-ban/thu', { donBanId: o.id, dong: [{ khoanId: khoan[0].id, cach: 'ghi_no', soTien: 1_800_000, hanTra: '2027-01-15' }] });
  expect(await tra('89C-112.99')).toMatchObject({ dangNo: 1_800_000, no: [{ so: 'BH-001', ngay: '2026-12-30', con: 1_800_000 }] });
});

it('loại khách và công ty bảo hiểm chỉ nhập ở báo giá, lần sau điền sẵn theo báo giá gần nhất của xe', async () => {
  await m.lam('/khach-xe/them', { bienSo: '89C-112.99', dongXe: 'Toyota Vios', ten: 'A. Dũng', dienThoai: '0900000112', soKm: 42_850, khachId: m.s.k.dung });
  expect(await tra('89C-112.99')).toMatchObject({ loaiKhach: 'le', congTyBhId: null });
  await m.lap([cong('Gò nắn tai xe trước', 900_000, { aiTra: 'bao_hiem' })], { loaiKhach: 'bao_hiem', congTyBhId: m.s.k.baoViet, soHoSo: 'BV-HY-2612-045' });
  expect(await tra('89C-112.99')).toMatchObject({ loaiKhach: 'bao_hiem', congTyBhId: m.s.k.baoViet });
});

it('việc cần sửa của phiếu lấy từ báo giá', async () => {
  await m.lam('/tiep-nhan/nhan', { ...MOI });
  await m.lap([cong('Gò nắn tai xe trước', 900_000), cong('Sơn tai xe trước', 1_200_000)], MOI);
  expect((await m.xem('/tiep-nhan'))[0]).toMatchObject({ viec: ['Gò nắn tai xe trước', 'Sơn tai xe trước'], henXong: '2027-01-02T17:00' });
});

it('dữ liệu cũ của các ô đã bỏ vẫn còn nguyên, không trả ra màn nào nữa', async () => {
  const { id } = await m.lam('/tiep-nhan/nhan', MOI);
  const cu = { mucXang: 'nua' as const, henTra: '2027-01-02T17:00', yeuCau: 'Thay má phanh trước', doDeLai: 'Ghế trẻ em ở hàng sau', kiemTra: ['Giấy tờ xe khách giữ'] };
  m.t.db.update(b.tiepNhan).set(cu).where(eq(b.tiepNhan.id, id)).run();
  const x = xe(MOI.bienSo)!;
  m.t.db.update(b.xe).set({ namSx: 2020, baoDuongKm: 95_000 }).where(eq(b.xe.id, x.id)).run();
  m.t.db.update(b.khach).set({ loai: 'bao_hiem', congTyBhId: m.s.k.baoViet, diaChi: 'Ân Thi, Hưng Yên' }).where(eq(b.khach.id, x.khachId)).run();
  await m.lam('/xe/luu', { id: x.id, bienSo: MOI.bienSo, dongXe: 'Ford Ranger XLS', soKm: 88_200, soKhung: '' });
  await m.lam('/khach/luu', { id: x.khachId, ten: 'A. Tuấn', dienThoai: MOI.dienThoai, diaChi: 'Ân Thi, Hưng Yên' });
  expect(m.t.db.select().from(b.tiepNhan).get()).toMatchObject(cu);
  expect(xe(MOI.bienSo)).toMatchObject({ namSx: 2020, baoDuongKm: 95_000 });
  expect(m.t.db.select().from(b.khach).where(eq(b.khach.id, x.khachId)).get()).toMatchObject({ loai: 'bao_hiem', congTyBhId: m.s.k.baoViet });
  const thay = JSON.stringify([await m.xem('/tiep-nhan'), await m.xem(`/tiep-nhan/chi-tiet?id=${id}`)]);
  expect(thay).not.toMatch(/mucXang|henTra|yeuCau|doDeLai|kiemTra|namSx|Ghế trẻ em/);
  expect((await m.t.goi('ke_toan', '/in/bien-nhan', {})).ma).toBe(404);
});
