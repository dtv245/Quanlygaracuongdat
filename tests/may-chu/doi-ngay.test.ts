import { CAU, CAU_BAN, CAU_DOI_NGAY, CAU_SO_DU, CAU_THU, lucCua } from '@garapro/core';
import { and, eq, isNull } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { baoCaoThuChi } from '../../apps/server/src/nghiepVu/baoCao.ts';
import { soDuQuy } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { demNgay } from '../../apps/server/src/nghiepVu/xeTrongGara.ts';
import { type Ban, cong, taoBan, XE } from './ban.ts';

const PIN = '246810';
const DUYET = { duyet: { matKhau: 'mat-khau-chu' } };
const MOI = { bienSo: '99A-402.71', dongXe: 'Ford Ranger', tenKhach: 'A. Tuấn', dienThoai: '0900000271' };
let m: Ban;
beforeEach(async () => void (m = await taoBan('2026-12-30T09:00:00+07:00')));
afterEach(() => m.t.dong());

const datPin = () => m.t.lam('chu_gara', '/cai-dat/mat-khau-so-du', { matKhauMoi: PIN, nhapLai: PIN });
const phieuNhan = (id: number) => m.t.db.select().from(b.tiepNhan).where(eq(b.tiepNhan.id, id)).get()!;
const xe = (bienSo: string) => m.t.db.select().from(b.xe).where(eq(b.xe.bienSo, bienSo)).get()!;
const phieu = (id: number) => m.t.db.select().from(b.phieuThuChi).where(eq(b.phieuThuChi.id, id)).get()!;
/** Số dư một quỹ ở cuối một ngày, cộng thẳng từ sổ quỹ. */
const cuoiNgay = (ngay: string, quyId: number) => m.t.db.select().from(b.soQuy).where(eq(b.soQuy.quyId, quyId)).all().filter((d) => d.ngay <= ngay).reduce((t, d) => t + d.soTien, 0);
const nhatKy = (viec: string) => m.t.nhatKy().filter((n) => n.viec === viec).at(-1);
/** Đơn 1.000.000 đ của A. Dũng, bán ngày 28/12. */
async function don28(tien = 1_000_000) {
  await m.quaNgay('2026-12-28', '08:00');
  const g = await m.lap([cong('Gò nắn tai xe trước', tien)]);
  await m.duyet(g.id);
  const o = await m.taoDon(g.id);
  const { khoan } = await m.don(o.id);
  return { ...o, khoanId: khoan[0].id as number, khachId: khoan[0].khachId as number };
}
const thuTienMat = (o: { id: number; khoanId: number }, tc: object = {}, soTien = 1_000_000) => ({ donBanId: o.id, dong: [{ khoanId: o.khoanId, cach: m.s.q.tienMat, soTien }], ...tc });
const thuNo = (o: { khoanId: number; khachId: number }, tc: object = {}) => ({ khachId: o.khachId, soTien: 1_000_000, quyId: m.s.q.tienMat, ngay: m.homNay(), maGiaoDich: null, noiDung: null, chia: [{ khoanId: o.khoanId, soTien: 1_000_000 }], xuLyThua: null, tepIds: [], ...tc });
const ghiNo = (o: { id: number; khoanId: number }) => m.lam('/don-ban/thu', { donBanId: o.id, dong: [{ khoanId: o.khoanId, cach: 'ghi_no', soTien: 1_000_000, hanTra: '2027-01-15' }] });

describe('số km và số khung không bắt buộc', () => {
  it('nhận xe chỉ cần biển số, loại xe, tên chủ xe, số điện thoại', async () => {
    const { id } = await m.lam('/tiep-nhan/nhan', MOI);
    expect(xe(MOI.bienSo)).toMatchObject({ soKm: null, soKhung: null });
    expect(phieuNhan(id)).toMatchObject({ soKm: null, ngay: '2026-12-30', luc: lucCua('2026-12-30', '09:00') });
    expect((await m.xem('/tiep-nhan'))[0]).toMatchObject({ bienSo: MOI.bienSo, soKm: null, soKhung: null });
    expect((await m.xem('/xe-trong-gara'))[0]).toMatchObject({ bienSo: MOI.bienSo, soKm: null });
    expect(nhatKy('Nhận xe')?.truocSau).toBe('TN-001, xe 99A-402.71, A. Tuấn, chưa ghi số km');
  });

  it('xe cũ vào lại mà không ghi số km thì hồ sơ giữ số km lần trước. Có ghi thì vẫn không được nhỏ hơn', async () => {
    const { id } = await m.lam('/tiep-nhan/nhan', { ...MOI, soKm: 88_150 });
    await m.lam('/xe-trong-gara/khong-sua', { tiepNhanId: id });
    expect(await m.loi('/tiep-nhan/nhan', { ...MOI, soKm: 8800 })).toEqual({ soKm: 'Lần trước là 88.150 km. Kiểm tra lại.' });
    const lan2 = await m.lam('/tiep-nhan/nhan', MOI);
    expect(phieuNhan(lan2.id).soKm).toBeNull();
    expect(xe(MOI.bienSo).soKm).toBe(88_150);
  });

  it('từ nhận xe tới giao xe không cần số km lúc nhận. Ghi số km ở báo giá thì phiếu nhận xe cũng có', async () => {
    const { id } = await m.lam('/tiep-nhan/nhan', { ...XE, soKm: null });
    const g = await m.lap([cong('Gò nắn tai xe trước', 900_000)], { soKm: null });
    expect((await m.bg(g.id)).baoGia.soKm).toBeNull();
    expect((await m.xem(`/in/bao-gia?id=${g.id}`)).soKm).toBeNull();
    await m.duyet(g.id);
    const o = await m.taoDon(g.id);
    const { khoan } = await m.don(o.id);
    await m.lam('/don-ban/thu', thuTienMat({ id: o.id, khoanId: khoan[0].id }, {}, 900_000));
    await m.lam('/don-ban/giao-xe', { donBanId: o.id, nguoiNhan: 'A. Dũng', soKm: 42_855, luc: '2026-12-30T09:00', phuTungCu: 'khach_bo', kiemTra: [], tepIds: [] });
    expect(phieuNhan(id).trangThai).toBe('da_giao');
    expect(xe(XE.bienSo).soKm).toBe(42_855);

    const lan2 = await m.lam('/tiep-nhan/nhan', { ...XE, soKm: null });
    await m.lap([cong('Sơn tai xe trước', 1_200_000)], { soKm: 42_900 });
    expect(phieuNhan(lan2.id).soKm).toBe(42_900);
  });
});

describe('giờ xe vào', () => {
  it('để nguyên giờ hiện tại thì không hỏi mật khẩu. Đổi giờ thì phải đúng mật khẩu 6 số', async () => {
    const lui = { ...MOI, luc: '2026-12-27T15:30' };
    expect(await m.loi('/tiep-nhan/nhan', { ...lui, matKhau: PIN })).toEqual({ matKhau: CAU_SO_DU.chuaDat });
    await datPin();
    expect(await m.loi('/tiep-nhan/nhan', lui)).toEqual({ matKhau: CAU_SO_DU.dinhDang });
    expect(await m.loi('/tiep-nhan/nhan', { ...lui, matKhau: '111111' })).toEqual({ matKhau: CAU_SO_DU.saiMatKhau });
    expect(m.t.db.select().from(b.tiepNhan).all()).toHaveLength(0);

    const { id } = await m.lam('/tiep-nhan/nhan', { ...lui, matKhau: PIN });
    expect(phieuNhan(id)).toMatchObject({ ngay: '2026-12-27', luc: lucCua('2026-12-27', '15:30') });
    expect(demNgay(m.t.db, '2026-12-27')).toMatchObject({ vao: 1, con: 1 });
    expect(demNgay(m.t.db, '2026-12-30')).toMatchObject({ vao: 0, con: 1 });
    expect(nhatKy('Nhận xe')?.truocSau).toBe('TN-001, xe 99A-402.71, A. Tuấn, chưa ghi số km. Xe vào lúc 27/12/2026, 15:30');
    expect(JSON.stringify(m.t.nhatKy())).not.toContain(PIN);
    await m.lam('/tiep-nhan/nhan', XE);
  });

  it('không nhận giờ chưa tới, không để hai lần vào của một xe chồng lên nhau', async () => {
    await datPin();
    expect(await m.loi('/tiep-nhan/nhan', { ...MOI, luc: '2026-12-30T10:00', matKhau: PIN })).toEqual({ luc: CAU_BAN.chuaToiGio });
    await m.quaNgay('2026-12-20');
    const { id } = await m.lam('/tiep-nhan/nhan', MOI);
    await m.quaNgay('2026-12-25');
    await m.lam('/xe-trong-gara/khong-sua', { tiepNhanId: id });
    await m.quaNgay('2026-12-30');
    expect(await m.loi('/tiep-nhan/nhan', { ...MOI, luc: '2026-12-23T08:00', matKhau: PIN })).toEqual({ luc: CAU_DOI_NGAY.dangOGara('TN-001') });
    const lan2 = await m.lam('/tiep-nhan/nhan', { ...MOI, luc: '2026-12-26T08:00', matKhau: PIN });
    expect(await m.loi('/tiep-nhan/sua-gio-vao', { id: lan2.id, luc: '2026-12-24T08:00', matKhau: PIN })).toEqual({ luc: CAU_DOI_NGAY.dangOGara('TN-001') });
  });

  it('sửa giờ vào của phiếu đã nhận, cả phiếu xe đã ra', async () => {
    const { id } = await m.lam('/tiep-nhan/nhan', MOI);
    const sua = (luc: string, matKhau: string | null = PIN) => ({ id, luc, matKhau });
    expect(await m.loi('/tiep-nhan/sua-gio-vao', sua('2026-12-28T08:00'))).toEqual({ matKhau: CAU_SO_DU.chuaDat });
    await datPin();
    expect(await m.loi('/tiep-nhan/sua-gio-vao', sua('2026-12-28T08:00', null))).toEqual({ matKhau: CAU_SO_DU.dinhDang });
    expect(await m.loi('/tiep-nhan/sua-gio-vao', sua('2026-12-30T09:00'))).toEqual({ luc: CAU_DOI_NGAY.nhuCu });
    expect(await m.loi('/tiep-nhan/sua-gio-vao', sua('2026-12-31T09:00'))).toEqual({ luc: CAU_BAN.chuaToiGio });
    expect(phieuNhan(id).luc).toBe(lucCua('2026-12-30', '09:00'));

    await m.lam('/tiep-nhan/sua-gio-vao', sua('2026-12-28T08:00'));
    expect(phieuNhan(id)).toMatchObject({ ngay: '2026-12-28', luc: lucCua('2026-12-28', '08:00'), trangThai: 'dang_o_xuong' });
    expect(nhatKy('Sửa giờ vào')?.truocSau).toBe('TN-001, xe 99A-402.71: vào lúc 30/12/2026, 09:00 thành 28/12/2026, 08:00');
    expect(JSON.stringify(m.t.nhatKy())).not.toContain(PIN);

    await m.lam('/xe-trong-gara/khong-sua', { tiepNhanId: id });
    m.t.troi(3_600_000);
    expect(await m.loi('/tiep-nhan/sua-gio-vao', sua('2026-12-30T09:30'))).toEqual({ luc: CAU_DOI_NGAY.sauGioRa('30/12, 09:00') });
    await m.lam('/tiep-nhan/sua-gio-vao', sua('2026-12-27T08:00'));
    expect(demNgay(m.t.db, '2026-12-27')).toMatchObject({ vao: 1 });
    expect(demNgay(m.t.db, '2026-12-30')).toMatchObject({ vao: 0, ra: 1, con: 0 });
  });

  it('nhập phiếu muộn, giao xe ghi theo giờ thật: sửa giờ vào xong thì giờ ra trở về đúng giờ đã giao', async () => {
    await m.quaNgay('2026-12-28', '08:00');
    const g = await m.lap([cong('Gò nắn tai xe trước', 900_000)]);
    await m.duyet(g.id);
    const o = await m.taoDon(g.id);
    const { khoan } = await m.don(o.id);
    await m.lam('/don-ban/thu', thuTienMat({ id: o.id, khoanId: khoan[0].id }, {}, 900_000));
    await m.quaNgay('2026-12-30');
    await datPin();
    const { id } = await m.lam('/tiep-nhan/nhan', { ...XE, soKm: null });
    m.t.db.update(b.baoGia).set({ tiepNhanId: id }).where(eq(b.baoGia.id, g.id)).run();
    await m.lam('/don-ban/giao-xe', { donBanId: o.id, nguoiNhan: 'A. Dũng', soKm: 42_855, luc: '2026-12-29T16:00', phuTungCu: 'khach_bo', kiemTra: [], tepIds: [] });
    expect(phieuNhan(id)).toMatchObject({ trangThai: 'da_giao', dongLuc: lucCua('2026-12-30', '09:00') });
    await m.lam('/tiep-nhan/sua-gio-vao', { id, luc: '2026-12-27T08:00', matKhau: PIN });
    expect(phieuNhan(id)).toMatchObject({ luc: lucCua('2026-12-27', '08:00'), dongLuc: lucCua('2026-12-29', '16:00') });
    expect(demNgay(m.t.db, '2026-12-29')).toMatchObject({ vao: 0, ra: 1, con: 0 });
  });

  it('giờ vào phải trước lúc xe ra tạm', async () => {
    const { id } = await m.lam('/tiep-nhan/nhan', MOI);
    await datPin();
    m.t.troi(3_600_000);
    await m.lam('/xe-trong-gara/ra-tam', { tiepNhanId: id, nguoiLai: 'Nguyễn Văn Cường', henVe: '2026-12-30T17:00' });
    m.t.troi(3_600_000);
    expect(await m.loi('/tiep-nhan/sua-gio-vao', { id, luc: '2026-12-30T10:30', matKhau: PIN })).toEqual({ luc: CAU_DOI_NGAY.sauGioRa('30/12, 10:00') });
  });

  it('sai mật khẩu 5 lần thì khóa 5 phút, chung số lần với sửa số dư', async () => {
    await datPin();
    const { id } = await m.lam('/tiep-nhan/nhan', MOI);
    for (let i = 0; i < 5; i++) expect((await m.loi('/tiep-nhan/sua-gio-vao', { id, luc: '2026-12-28T08:00', matKhau: '000000' })).matKhau).toBe(CAU_SO_DU.saiMatKhau);
    expect((await m.loi('/tiep-nhan/sua-gio-vao', { id, luc: '2026-12-28T08:00', matKhau: PIN })).matKhau).toContain('5 phút');
    expect((await m.loi('/quy/sua-so-du', { id: m.s.q.tienMat, soDuMoi: 1, lyDo: 'Thử lúc đang khóa', matKhau: PIN })).matKhau).toContain('5 phút');
  });
});

describe('ngày thu tiền', () => {
  it('thu tiền đơn bán ở ngày khác hôm nay phải có mật khẩu 6 số, tiền vào quỹ đúng ngày đó, giao xe được từ ngày đó', async () => {
    const o = await don28();
    await m.quaNgay('2026-12-30');
    const dau = soDuQuy(m.t.db, m.s.q.tienMat);
    const lui = thuTienMat(o, { ngay: '2026-12-29' });
    expect(await m.loi('/don-ban/thu', lui)).toEqual({ matKhau: CAU_SO_DU.chuaDat });
    await datPin();
    expect(await m.loi('/don-ban/thu', { ...lui, matKhau: '999999' })).toEqual({ matKhau: CAU_SO_DU.saiMatKhau });
    expect(await m.loi('/don-ban/thu', { ...lui, ngay: '2026-12-27', matKhau: PIN })).toEqual({ ngay: CAU_THU.truocBan(o.so, '2026-12-28') });
    expect(await m.loi('/don-ban/thu', { ...lui, ngay: '2026-12-31', matKhau: PIN })).toEqual({ ngay: CAU.chuaToi });
    expect(soDuQuy(m.t.db, m.s.q.tienMat)).toBe(dau);

    const kq = await m.lam('/don-ban/thu', { ...lui, matKhau: PIN });
    expect(phieu(kq.phieu[0].id)).toMatchObject({ ngay: '2026-12-29', soTien: 1_000_000 });
    expect([cuoiNgay('2026-12-28', m.s.q.tienMat), cuoiNgay('2026-12-29', m.s.q.tienMat), cuoiNgay('2026-12-30', m.s.q.tienMat)]).toEqual([dau, dau + 1_000_000, dau + 1_000_000]);
    expect(nhatKy('Thu tiền đơn bán')?.truocSau).toContain('ngày thu 29/12/2026');
    const giao = { donBanId: o.id, nguoiNhan: 'A. Dũng', soKm: 42_855, phuTungCu: 'khach_bo', kiemTra: [], tepIds: [] };
    expect(await m.loi('/don-ban/giao-xe', { ...giao, luc: '2026-12-28T16:00' })).toHaveProperty('luc');
    await m.lam('/don-ban/giao-xe', { ...giao, luc: '2026-12-29T16:00' });
  });

  it('thu hôm nay thì không hỏi mật khẩu, kể cả khi gửi kèm ngày hôm nay', async () => {
    const o = await don28();
    await m.quaNgay('2026-12-30');
    const kq = await m.lam('/don-ban/thu', thuTienMat(o, { ngay: '2026-12-30' }));
    expect(phieu(kq.phieu[0].id).ngay).toBe('2026-12-30');
  });

  it('thu nợ, thu một đơn, thu khác, nhận cọc ở ngày khác hôm nay đều phải có mật khẩu 6 số', async () => {
    const o = await don28();
    await ghiNo(o);
    await m.quaNgay('2026-12-30');
    await datPin();
    const nhom = m.t.db.select().from(b.nhomThuChi).where(eq(b.nhomThuChi.ten, 'Bán phế liệu')).get()!.id;
    const g = await m.lap([cong('Sơn cửa xe', 2_000_000)]);
    await m.duyet(g.id);
    const chung = { quyId: m.s.q.tienMat, ngay: '2026-12-29', maGiaoDich: null, tepIds: [] };
    const cac = [
      ['/cong-no/thu', thuNo(o, { ngay: '2026-12-29' })],
      ['/thu-chi/thu-don', { ...chung, khoanId: o.khoanId, soTien: 300_000, nguoiNop: null, lyDo: 'Trả tiền đơn' }],
      ['/thu-chi/thu', { ...chung, nhomId: nhom, soTien: 350_000, nguoiNop: null, lyDo: 'Bán cản cũ, vỏ kim loại hỏng' }],
      ['/coc/nhan', { ...chung, baoGiaId: g.id, soTien: 500_000, khiBo: 'tra_het' }],
    ] as const;
    for (const [duong, dl] of cac) expect(await m.loi(duong, dl), duong).toEqual({ matKhau: CAU_SO_DU.dinhDang });
    for (const [duong, dl] of cac.slice(1)) {
      const kq = await m.lam(duong, { ...dl, matKhau: PIN });
      expect(phieu(kq.id ?? kq.phieuId).ngay, duong).toBe('2026-12-29');
    }
    // Phiếu chi vẫn ghi lùi ngày như trước, không hỏi mật khẩu.
    const anUong = m.t.db.select().from(b.nhomThuChi).where(eq(b.nhomThuChi.ten, 'Ăn uống')).get()!.id;
    await m.lam('/thu-chi/chi', { ...chung, loai: 'chi_phi', soTien: 100_000, nhomId: anUong, nguoiNhan: null, xeId: null, lyDo: 'Tiền cơm thợ ngày 29/12', dong: null, dinhKy: null });
  });

  it('trả lại tiền thừa phải chờ duyệt: việc chờ duyệt không giữ mật khẩu 6 số, duyệt xong vẫn đúng ngày đã chọn', async () => {
    const o = await don28();
    await ghiNo(o);
    await m.quaNgay('2026-12-30');
    await datPin();
    const dl = thuNo(o, { ngay: '2026-12-29', soTien: 1_200_000, xuLyThua: 'tra_lai', matKhau: PIN });
    const { choDuyet } = await m.lam('/cong-no/thu', dl, { duyet: { cho: true } });
    expect(JSON.stringify(m.t.db.select().from(b.yeuCauDuyet).all())).not.toContain(PIN);
    await m.quaNgay('2026-12-31');
    const { ketQua } = await m.t.lam('chu_gara', '/yeu-cau-duyet/duyet', { id: choDuyet });
    expect(phieu(ketQua.id)).toMatchObject({ ngay: '2026-12-29', soTien: 1_200_000 });
  });
});

describe('đổi ngày thu của phiếu đã ghi', () => {
  const doi = (id: number, ngay: string, matKhau: string | null = PIN) => ({ id, ngay, matKhau });

  it('phiếu thu của đơn bán: quỹ từng ngày và báo cáo tháng chuyển theo, số dư và công nợ hiện tại không đổi', async () => {
    const o = await don28();
    await m.quaNgay('2027-01-02');
    const { phieu: [p] } = await m.lam('/don-ban/thu', thuTienMat(o));
    const sau = soDuQuy(m.t.db, m.s.q.tienMat);
    expect(await m.loi('/thu-chi/doi-ngay', doi(p.id, '2026-12-29'))).toEqual({ matKhau: CAU_SO_DU.chuaDat });
    await datPin();
    expect(await m.loi('/thu-chi/doi-ngay', doi(p.id, '2026-12-29', '000000'))).toEqual({ matKhau: CAU_SO_DU.saiMatKhau });
    expect(await m.loi('/thu-chi/doi-ngay', doi(p.id, '2027-01-02'))).toEqual({ ngay: CAU_DOI_NGAY.nhuCu });
    expect(await m.loi('/thu-chi/doi-ngay', doi(p.id, '2026-12-27'))).toEqual({ ngay: CAU_THU.truocBan(o.so, '2026-12-28') });
    expect(await m.loi('/thu-chi/doi-ngay', doi(p.id, '2027-01-03'))).toEqual({ ngay: CAU.chuaToi });

    await m.lam('/thu-chi/doi-ngay', doi(p.id, '2026-12-29'));
    expect(phieu(p.id)).toMatchObject({ ngay: '2026-12-29', soTien: 1_000_000, trangThai: 'da_ghi' });
    expect(soDuQuy(m.t.db, m.s.q.tienMat)).toBe(sau);
    expect([cuoiNgay('2026-12-28', m.s.q.tienMat), cuoiNgay('2026-12-29', m.s.q.tienMat), cuoiNgay('2027-01-02', m.s.q.tienMat)]).toEqual([sau - 1_000_000, sau, sau]);
    expect(baoCaoThuChi(m.t.db, '2026-12')).toMatchObject({ khop: true });
    expect(baoCaoThuChi(m.t.db, '2026-12').thu.find((x) => x.ten === 'Khách trả tiền đơn')?.nay).toBe(1_000_000);
    expect(baoCaoThuChi(m.t.db, '2027-01')).toMatchObject({ khop: true, tongThu: { nay: 0 } });
    expect(nhatKy('Đổi ngày thu')?.truocSau).toBe(`${p.so}: từ 02/01/2027 thành 29/12/2026`);
    expect(JSON.stringify(m.t.nhatKy())).not.toContain(PIN);

    // Sổ của từng ngày, nhật ký dòng tiền và đơn bán chỉ thấy một phiếu, ở ngày mới.
    expect((await m.xem('/so-ngay?ngay=2027-01-02')).phieu).toEqual([]);
    expect((await m.xem('/so-ngay?ngay=2026-12-29')).phieu).toHaveLength(1);
    const dong = (await m.xem('/quy/dong-tien?thang=2026-12')).dong.filter((d: { phieu: string }) => d.phieu === p.so);
    expect(dong).toMatchObject([{ ngay: '2026-12-29', soTien: 1_000_000, daHuy: false }]);
    expect((await m.xem('/quy/dong-tien?thang=2027-01')).dong).toEqual([]);
    expect(await m.don(o.id)).toMatchObject({ trangThai: 'thu_du', conNo: 0, phieu: [{ so: p.so, ngay: '2026-12-29', soTien: 1_000_000 }] });
    // Hủy lần thu sau khi đổi ngày vẫn đưa quỹ về như trước.
    await m.lam('/don-ban/huy-thu', { id: o.id, lyDo: 'Thu nhầm', ghiChu: '' }, DUYET);
    expect(soDuQuy(m.t.db, m.s.q.tienMat)).toBe(sau - 1_000_000);
    expect((await m.don(o.id)).trangThai).toBe('cho_thu');
  });

  it('giao xe ở ngày cũ được sau khi đổi ngày thu', async () => {
    const o = await don28();
    await m.quaNgay('2027-01-02');
    await datPin();
    const { phieu: [p] } = await m.lam('/don-ban/thu', thuTienMat(o));
    const giao = { donBanId: o.id, nguoiNhan: 'A. Dũng', soKm: 42_855, luc: '2026-12-29T16:00', phuTungCu: 'khach_bo', kiemTra: [], tepIds: [] };
    expect(await m.loi('/don-ban/giao-xe', giao)).toHaveProperty('luc');
    await m.lam('/thu-chi/doi-ngay', doi(p.id, '2026-12-29'));
    await m.lam('/don-ban/giao-xe', giao);
  });

  it('phiếu thu nợ có trả lại tiền thừa: phiếu thu, phiếu chi và công nợ cùng chuyển ngày, hủy phiếu chỉ kể mỗi đơn một lần', async () => {
    const o = await don28();
    await ghiNo(o);
    await m.quaNgay('2026-12-30');
    await datPin();
    const { id, phieu: ds } = await m.lam('/cong-no/thu', thuNo(o, { soTien: 1_200_000, xuLyThua: 'tra_lai' }), DUYET);
    expect(ds).toHaveLength(2);
    const sau = soDuQuy(m.t.db, m.s.q.tienMat);
    await m.lam('/thu-chi/doi-ngay', doi(id, '2026-12-29'));
    expect(ds.map((p: { id: number }) => phieu(p.id).ngay)).toEqual(['2026-12-29', '2026-12-29']);
    expect([cuoiNgay('2026-12-28', m.s.q.tienMat), cuoiNgay('2026-12-29', m.s.q.tienMat), soDuQuy(m.t.db, m.s.q.tienMat)]).toEqual([sau - 1_000_000, sau, sau]);
    const con = m.t.db.select().from(b.congNo).where(and(eq(b.congNo.ctLoai, 'phieu'), eq(b.congNo.ctId, id), isNull(b.congNo.daoCua))).all();
    expect(con.at(-1)).toMatchObject({ ngay: '2026-12-29', soTien: -1_000_000, loai: 'thu' });
    const ct = await m.xem(`/thu-chi/chi-tiet?id=${id}`);
    expect(ct.thayDoi.filter((c: string) => c.includes(o.so))).toHaveLength(1);
    expect((await m.xem(`/cong-no/khach?id=${o.khachId}`)).lichSu.filter((l: { cau: string }) => l.cau.startsWith('Trả'))).toHaveLength(1);
    expect((await m.don(o.id)).phieu).toMatchObject([{ soTien: 1_000_000 }]);
    await m.lam('/thu-chi/huy', { id, lyDo: 'Ghi nhầm', ghiChu: '' }, DUYET);
    expect(soDuQuy(m.t.db, m.s.q.tienMat)).toBe(sau - 1_000_000);
    expect(nhatKy(`Hủy phiếu ${ds[0].so}`)?.truocSau?.match(/nợ lại/g)).toHaveLength(1);
  });

  it('đơn bán lẻ thu tiền ngay: đổi ngày thu thì doanh thu và ngày bán đứng yên', async () => {
    await m.quaNgay('2026-12-28');
    await datPin();
    const truoc = soDuQuy(m.t.db, m.s.q.tienMat);
    const o = await m.lam('/don-ban/ban-le', { khachId: m.s.k.dung, xeId: null, loaiKhach: 'le', ngay: '2026-12-28', dong: [{ loai: 'dich_vu', ten: 'Rửa xe', dvt: 'Lần', soLuong: 1000, donGia: 100_000 }], thuNgay: 100_000, quyId: m.s.q.tienMat, maGiaoDich: null, ghiNo: 0, hanTra: null });
    await m.quaNgay('2026-12-30');
    const [p] = (await m.don(o.id)).phieu;
    await m.lam('/thu-chi/doi-ngay', doi(p.id, '2026-12-29'));
    expect([cuoiNgay('2026-12-28', m.s.q.tienMat), cuoiNgay('2026-12-29', m.s.q.tienMat)]).toEqual([truoc, truoc + 100_000]);
    expect(await m.xem('/so-ngay?ngay=2026-12-28')).toMatchObject({ doanhThu: 100_000, phieu: [] });
    expect(await m.xem('/so-ngay?ngay=2026-12-29')).toMatchObject({ doanhThu: 0 });
  });

  it('phiếu cọc không chuyển sang sau ngày đã trừ cọc, quỹ không được âm ở ngày nào', async () => {
    await m.quaNgay('2026-12-28', '08:00');
    await datPin();
    const g = await m.lap([cong('Sơn cửa xe', 2_000_000)]);
    await m.duyet(g.id);
    const c = await m.lam('/coc/nhan', { baoGiaId: g.id, soTien: 500_000, quyId: m.s.q.tienMat, maGiaoDich: null, ngay: '2026-12-28', khiBo: 'tra_het' });
    const o = await m.taoDon(g.id);
    const k = (await m.don(o.id)).khoan[0].id;
    await m.quaNgay('2026-12-29');
    await m.lam('/don-ban/thu', { donBanId: o.id, dong: [{ khoanId: k, cach: `coc:${c.khoanId}`, soTien: 500_000 }, { khoanId: k, cach: m.s.q.tienMat, soTien: 1_500_000 }] });
    await m.quaNgay('2026-12-30');
    expect(await m.loi('/thu-chi/doi-ngay', doi(c.phieuId, '2026-12-30'))).toEqual({ ngay: CAU_DOI_NGAY.sauKhiDung('2026-12-29') });
    await m.lam('/thu-chi/doi-ngay', doi(c.phieuId, '2026-12-27'));
    expect(phieu(c.phieuId).ngay).toBe('2026-12-27');
    expect(m.t.db.select().from(b.khoanNo).where(eq(b.khoanNo.id, c.khoanId)).get()?.ngay).toBe('2026-12-27');

    // Két chỉ có tiền nhờ phiếu thu này, đã chi hết trong ngày thì không dời phiếu sang ngày sau được.
    const quyMoi = (await m.lam('/quy/them', { loai: 'ngan_hang', ten: 'BIDV', nganHang: 'BIDV', soTaiKhoan: '0099', chuTaiKhoan: 'GARA', soDuDau: 0, tuNgay: '2026-12-01' })).id;
    const nhom = (ten: string) => m.t.db.select().from(b.nhomThuChi).where(eq(b.nhomThuChi.ten, ten)).get()!.id;
    const p = await m.lam('/thu-chi/thu', { nhomId: nhom('Bán phế liệu'), ngay: '2026-12-28', soTien: 400_000, quyId: quyMoi, maGiaoDich: 'FT01', nguoiNop: null, lyDo: 'Bán cản cũ, vỏ kim loại hỏng', tepIds: [], matKhau: PIN });
    await m.lam('/thu-chi/chi', { loai: 'chi_phi', soTien: 400_000, quyId: quyMoi, ngay: '2026-12-29', nhomId: nhom('Ăn uống'), nguoiNhan: null, xeId: null, lyDo: 'Tiền cơm thợ ngày 29/12', maGiaoDich: null, dong: null, dinhKy: null, tepIds: [] });
    expect(await m.loi('/thu-chi/doi-ngay', doi(p.id, '2026-12-30'))).toEqual({ ngay: 'BIDV còn 0 đ, thiếu 400.000 đ' });
    await m.lam('/thu-chi/doi-ngay', doi(p.id, '2026-12-29'));
  });

  it('không đổi được phiếu chi, phiếu đã hủy, và ngày đã chốt sổ ở cả hai đầu', async () => {
    const o = await don28();
    await m.quaNgay('2026-12-30');
    await datPin();
    const { phieu: [p] } = await m.lam('/don-ban/thu', thuTienMat(o));
    const chot = (ngay: string) => m.t.db.insert(b.soNgay).values({ ngay, trangThai: 'da_chot', luc: 0, nguoi: 'Nguyễn Thị Hoa', tienDem: cuoiNgay(ngay, m.s.q.tienMat), tienSo: cuoiNgay(ngay, m.s.q.tienMat), nguoiDem: 'Nguyễn Thị Hoa', soLanSua: 0 }).run();
    chot('2026-12-29');
    expect(await m.loi('/thu-chi/doi-ngay', doi(p.id, '2026-12-29'))).toEqual({ ngay: 'Ngày 29/12 đã chốt sổ' });
    chot('2026-12-30');
    expect((await m.t.goi('ke_toan', '/thu-chi/doi-ngay', doi(p.id, '2026-12-28'))).nd.thongBao).toBe(CAU_THU.daChotSo);
    m.t.db.delete(b.soNgay).run();
    const nhom = m.t.db.select().from(b.nhomThuChi).where(eq(b.nhomThuChi.ten, 'Ăn uống')).get()!.id;
    const c = await m.lam('/thu-chi/chi', { loai: 'chi_phi', soTien: 100_000, quyId: m.s.q.tienMat, ngay: '2026-12-30', nhomId: nhom, nguoiNhan: null, xeId: null, lyDo: 'Tiền cơm thợ ngày 30/12', maGiaoDich: null, dong: null, dinhKy: null, tepIds: [] });
    expect((await m.t.goi('ke_toan', '/thu-chi/doi-ngay', doi(c.id, '2026-12-28'))).nd.thongBao).toBe(CAU_DOI_NGAY.chiPhieuThu);
    await m.lam('/don-ban/huy-thu', { id: o.id, lyDo: 'Thu nhầm', ghiChu: '' }, DUYET);
    expect((await m.t.goi('ke_toan', '/thu-chi/doi-ngay', doi(p.id, '2026-12-28'))).nd.thongBao).toBe(CAU_THU.daHuy);
  });
});
