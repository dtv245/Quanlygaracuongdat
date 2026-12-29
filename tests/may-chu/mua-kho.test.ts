import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { soDuQuy, tonKho } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { giuCho } from '../../apps/server/src/nghiepVu/giuHang.ts';
import { luongThang } from '../../apps/server/src/nghiepVu/mucLuong.ts';
import { type Nen, taoNen } from './so.ts';
import { MAT_KHAU, type MayThu, taoThu } from './thu.ts';

let t: MayThu;
let s: Nen;
let nv: { hoa: number; cuong: number; dat: number };
beforeEach(async () => {
  t = await taoThu();
  s = taoNen(t);
  const them = (ten: string, viTri: string) => t.db.insert(b.nhanVien).values({ ten, viTri, taoLuc: 0 }).returning().get().id;
  nv = { hoa: them('Nguyễn Thị Hoa', 'Kế toán'), cuong: them('Nguyễn Văn Cường', 'Thợ gò'), dat: them('Trần Văn Đạt', 'Thợ sơn') };
});
afterEach(() => t.dong());

const NAY = '2026-12-31';
type Dong = { matHangId: number; soLuong: number; donGia: number; dvt?: string; giam?: number };
const dongMua = (d: Dong[]) => d.map((x) => ({ dvt: 'Cái', giam: 0, ...x }));
const phieu = (tc: Record<string, unknown> = {}) => ({
  nccId: s.n.hungPhat, ngayDat: '2026-12-30', henGiao: '2026-12-30', nguoiDatId: nv.hoa, kyHieu: '1C26THP', soHoaDon: '0000512', ngayHoaDon: '2026-12-30', cachTra: 'ghi_no', hanTra: '2027-01-30', vanChuyen: 0,
  dong: dongMua([{ matHangId: s.h.can, soLuong: 2000, donGia: 1_250_000 }, { matHangId: s.h.den, soLuong: 2000, donGia: 620_000 }]),
  ...tc,
});
const taoPhieu = async (tc: Record<string, unknown> = {}): Promise<{ id: number; so: string; tong: number }> => t.lam('ke_toan', '/mua-hang/luu', phieu(tc));
const chiTiet = (id: number) => t.xem('ke_toan', `/mua-hang/chi-tiet?id=${id}`);
type NhanDong = { thucNhan?: number; loi?: number; loiGi?: string | null; donGia?: number };
async function dlNhan(id: number, dong: NhanDong[] = [], tra: Record<string, unknown> = { kieu: 'ghi_no', hanTra: '2027-01-30' }, tc: Record<string, unknown> = {}) {
  const c = await chiTiet(id);
  return { phieuMuaId: id, ngay: NAY, nguoiNhanId: nv.hoa, xuLyLoi: 'doi', dong: c.dong.map((d: { id: number; choGiao: number; donGia: number }, i: number) => ({ dongId: d.id, thucNhan: d.choGiao, loi: 0, loiGi: null, donGia: d.donGia, ...dong[i] })), tra, ...tc };
}
const nhan = async (id: number, dong?: NhanDong[], tra?: Record<string, unknown>, tc?: Record<string, unknown>) => t.lam('ke_toan', '/mua-hang/nhan', await dlNhan(id, dong, tra, tc));
const DUYET = { duyet: { matKhau: MAT_KHAU.chu_gara } };

describe('Mua 2 cản, 2 đèn ghi nợ 3.740.000 đ', () => {
  it('lưu phiếu chưa đổi kho, quỹ, nợ. Nhận hàng thì kho tăng, nợ tăng, quỹ không đổi, lãi không đổi', async () => {
    const truoc = s.chup();
    const p = await taoPhieu();
    expect(p).toMatchObject({ so: 'MH-001', tong: 3_740_000 });
    expect(s.chup()).toEqual(truoc);
    const r = await nhan(p.id);
    expect(r).toMatchObject({ tong: 3_740_000, noThem: 3_740_000, daTra: 0, trangThai: 'da_nhap', choGiao: [], phieu: [] });
    const sau = s.chup();
    expect(sau).toEqual({ ...truoc, kho: { ...truoc.kho, can: truoc.kho.can + 2000, den: truoc.kho.den + 2000 }, no: { ...truoc.no, phai_tra: 3_740_000 } });
    expect((await chiTiet(p.id)).khoan).toMatchObject({ conNo: 3_740_000, hanTra: '2027-01-30' });
  });

  it('nhận thiếu thì phần còn lại vẫn Chờ giao, nhận tiếp thì nợ cộng vào cùng phiếu', async () => {
    const p = await taoPhieu();
    const r = await nhan(p.id, [{ thucNhan: 1000 }, {}]);
    expect(r).toMatchObject({ trangThai: 'nhan_mot_phan', tong: 2_490_000, choGiao: [{ ten: 'Cản trước Toyota Vios', soLuong: 1000 }] });
    expect(tonKho(t.db, s.h.can)).toBe(4000);
    expect((await t.xem('ke_toan', '/mua-hang?thang=2026-12')).ds[0]).toMatchObject({ trangThai: 'nhan_mot_phan', tong: 3_740_000, conNo: 2_490_000 });
    expect((await t.goi('chu_gara', '/mua-hang/huy', { id: p.id, lyDo: 'Nhập trùng' })).nd.loi).toEqual({ id: 'Đã có hàng vào kho.' });
    expect(await nhan(p.id, [{}, { thucNhan: 0 }])).toMatchObject({ trangThai: 'da_nhap', tong: 1_250_000 });
    const c = await chiTiet(p.id);
    expect(c.khoan.conNo).toBe(3_740_000);
    expect(c.lanNhan).toHaveLength(2);
  });

  it('nhà cung cấp không giao nữa thì Đóng phiếu, tổng phiếu chỉ còn phần đã nhận', async () => {
    const p = await taoPhieu();
    expect((await t.goi('ke_toan', '/mua-hang/dong', { id: p.id })).ma).toBe(409);
    await nhan(p.id, [{ thucNhan: 1000 }, {}]);
    await t.lam('ke_toan', '/mua-hang/dong', { id: p.id });
    expect(await chiTiet(p.id)).toMatchObject({ phieu: { trangThai: 'da_nhap' }, tong: 2_490_000, khoan: { conNo: 2_490_000 } });
  });

  it('hóa đơn 0002841 ra 3.115.800 đ', async () => {
    const p = await taoPhieu({ soHoaDon: '0002841', dong: dongMua([{ matHangId: s.h.can, soLuong: 5000, donGia: 302_400 }, { matHangId: s.h.ba, soLuong: 8000, donGia: 162_000 }, { matHangId: s.h.den, soLuong: 3000, donGia: 102_600 }]) }).catch((e: Error) => e.message);
    expect(p).toContain('CAN_XAC_NHAN');
    const r = await t.lam('ke_toan', '/mua-hang/luu', phieu({ soHoaDon: '0002841', dong: dongMua([{ matHangId: s.h.can, soLuong: 5000, donGia: 302_400 }, { matHangId: s.h.ba, soLuong: 8000, donGia: 162_000 }, { matHangId: s.h.den, soLuong: 3000, donGia: 102_600 }]) }), { xacNhan: { 'LECH_GIA_PT-01': true, 'LECH_GIA_PT-11': true } });
    expect(r.tong).toBe(3_115_800);
  });
});

describe('Trùng số hóa đơn', () => {
  it('nhập trùng thì bị chặn, kể cả khác số 0 đầu hoặc chưa ghi ký hiệu. Nhà cung cấp khác, ký hiệu khác thì được', async () => {
    const p = await taoPhieu();
    const cau = { soHoaDon: 'Hóa đơn 0000512 đã nhập ở phiếu MH-001' };
    const thu = async (tc: Record<string, unknown>) => (await t.goi('ke_toan', '/mua-hang/luu', phieu(tc))).nd.loi;
    expect(await thu({})).toEqual(cau);
    expect(await thu({ kyHieu: null })).toEqual(cau);
    expect(await thu({ soHoaDon: '512' })).toEqual({ soHoaDon: 'Hóa đơn 512 đã nhập ở phiếu MH-001' });
    expect(await thu({ id: p.id })).toBeUndefined();
    expect(await thu({ nccId: s.n.ppg })).toBeUndefined();
    expect(await thu({ kyHieu: '2C26THP' })).toBeUndefined();
  });
  it('phiếu cũ đã hủy thì nhập lại được', async () => {
    const p = await taoPhieu();
    await t.lam('chu_gara', '/mua-hang/huy', { id: p.id, lyDo: 'Nhập trùng' });
    expect((await taoPhieu()).so).toBe('MH-002');
  });
});

describe('Kiểm tra phiếu mua trên máy chủ', () => {
  it('trùng mã, chưa tới ngày, đơn vị lạ', async () => {
    const r = await t.goi('ke_toan', '/mua-hang/luu', phieu({ ngayDat: '2027-01-02', henGiao: '2027-01-02', hanTra: '2027-02-02', dong: dongMua([{ matHangId: s.h.can, soLuong: 1000, donGia: 1_250_000 }, { matHangId: s.h.den, soLuong: 1000, donGia: 620_000, dvt: 'Thùng' }, { matHangId: s.h.can, soLuong: 1000, donGia: 1_250_000 }]) }));
    expect(r.nd.loi).toEqual({ ngayDat: 'Ngày này chưa tới', 'dong.0.matHangId': 'PT-01 đã có ở dòng 3, gộp lại', 'dong.1.dvt': 'Chọn đơn vị' });
  });
  it('giá lệch quá 30% thì hỏi lại, xác nhận rồi thì lưu và ghi nhật ký', async () => {
    const dl = phieu({ dong: dongMua([{ matHangId: s.h.can, soLuong: 1000, donGia: 1_690_000 }]) });
    const r = await t.goi('ke_toan', '/mua-hang/luu', dl);
    expect(r).toMatchObject({ ma: 409, nd: { canhBao: [{ ma: 'LECH_GIA_PT-01', o: 'dong.0.donGia', ngan: 'Cao hơn lần trước 35%', tieuDe: 'Giá nhập tăng 35%', nutTiep: 'Giá đúng, lưu tiếp', nutLui: 'Sửa giá' }] } });
    await t.lam('ke_toan', '/mua-hang/luu', dl, { xacNhan: { 'LECH_GIA_PT-01': true } });
    expect(t.nhatKy().some((n) => n.viec === 'Vẫn làm tiếp: Giá nhập tăng 35%')).toBe(true);
  });
  it('vượt hạn mức nợ của nhà cung cấp thì cảnh báo', async () => {
    t.sqlite.prepare('UPDATE nha_cung_cap SET han_muc_no = 2240000 WHERE id = ?').run(s.n.hungPhat);
    expect((await t.goi('ke_toan', '/mua-hang/luu', phieu())).nd.canhBao[0].ngan).toBe('Vượt hạn mức 1.500.000 đ, vẫn mua nợ?');
  });
  it('đã nhận hàng thì không sửa được phiếu', async () => {
    const p = await taoPhieu();
    await nhan(p.id);
    expect((await t.goi('ke_toan', '/mua-hang/luu', phieu({ id: p.id }))).nd.thongBao).toBe('Muốn sửa thì hủy phiếu khi hàng còn nguyên.');
  });
});

describe('Nhận hàng', () => {
  it('nhận nhiều hơn đặt, trước ngày đặt, chưa chọn người đếm', async () => {
    const p = await taoPhieu();
    const r = await t.goi('ke_toan', '/mua-hang/nhan', await dlNhan(p.id, [{ thucNhan: 3000 }], undefined, { ngay: '2026-12-29' }));
    expect(r.nd.loi).toEqual({ ngay: 'Trước ngày đặt 30/12/2026', 'dong.0.thucNhan': 'Chỉ đặt 2 cái. Trả lại 1, hoặc sửa phiếu mua.' });
  });
  it('hàng lỗi chờ đổi: chưa tính tiền, vẫn Chờ giao. Trả lại: bỏ khỏi phiếu', async () => {
    const p = await taoPhieu();
    const r = await nhan(p.id, [{}, { loi: 1000, loiGi: 'Vỡ góc' }]);
    expect(r).toMatchObject({ tong: 3_120_000, noThem: 3_120_000, trangThai: 'nhan_mot_phan', choGiao: [{ ten: 'Đèn sương mù trái Vios', soLuong: 1000 }] });
    expect(tonKho(t.db, s.h.den)).toBe(3000);
    await nhan(p.id);
    expect((await chiTiet(p.id)).khoan.conNo).toBe(3_740_000);

    const p2 = await taoPhieu({ soHoaDon: '0000513' });
    expect(await nhan(p2.id, [{}, { loi: 1000, loiGi: 'Vỡ góc' }], undefined, { xuLyLoi: 'tra' })).toMatchObject({ tong: 3_120_000, trangThai: 'da_nhap' });
    expect((await chiTiet(p2.id)).tong).toBe(3_120_000);
  });
  it('mua sơn trả ngay 2.600.000 đ: quỹ giảm, lãi không đổi, không còn nợ', async () => {
    const truoc = s.chup();
    const p = await taoPhieu({ nccId: s.n.ppg, soHoaDon: null, ngayHoaDon: null, kyHieu: null, cachTra: s.q.tienMat, hanTra: null, dong: dongMua([{ matHangId: s.h.ba, soLuong: 8000, donGia: 155_000 }, { matHangId: s.h.dau, soLuong: 4000, donGia: 340_000, dvt: 'Lít' }]) });
    expect(p.tong).toBe(2_600_000);
    const r = await nhan(p.id, [], { kieu: 'tra_ngay', cach: s.q.tienMat });
    expect(r).toMatchObject({ daTra: 2_600_000, noThem: 0, phieu: ['PC-001'] });
    const sau = s.chup();
    expect(truoc.quy.tienMat - sau.quy.tienMat).toBe(2_600_000);
    expect(sau.no).toEqual(truoc.no);
    expect(sau.laiLo).toEqual(truoc.laiLo);
  });
  it('trả một phần: phần còn lại thành nợ có hạn trả. Quỹ không đủ, thiếu hoặc trùng mã giao dịch thì chặn', async () => {
    const p = await taoPhieu();
    const thu = async (tra: Record<string, unknown>) => (await t.goi('ke_toan', '/mua-hang/nhan', await dlNhan(p.id, [], tra))).nd.loi;
    expect(await thu({ kieu: 'mot_phan', cach: s.q.vcb, soTien: 1_000_000, hanTra: '2027-01-30' })).toEqual({ 'tra.maGiaoDich': 'Nhập mã giao dịch chuyển khoản' });
    s.luu((nc) => nc.db.insert(b.quy).values({ ten: 'Két phụ', loai: 'tien_mat' }).run());
    expect(await thu({ kieu: 'tra_ngay', cach: 3 })).toEqual({ 'tra.cach': 'Còn 0 đ. Chọn quỹ khác.' });
    expect(await nhan(p.id, [], { kieu: 'mot_phan', cach: s.q.vcb, soTien: 1_000_000, maGiaoDich: 'ft26365 001', hanTra: '2027-01-30' })).toMatchObject({ daTra: 1_000_000, noThem: 2_740_000 });
    const p2 = await taoPhieu({ soHoaDon: '513' });
    expect((await t.goi('ke_toan', '/mua-hang/nhan', await dlNhan(p2.id, [], { kieu: 'tra_ngay', cach: s.q.vcb, maGiaoDich: 'FT26365001' }))).nd.loi).toEqual({ 'tra.maGiaoDich': 'Mã này đã ghi ở phiếu PC-001' });
  });
  it('mua theo can: kho tăng theo lít, giá vốn tính trên một lít. Vận chuyển vào nợ và chi phí, không vào giá vốn', async () => {
    await t.lam('ke_toan', '/mat-hang/quy-doi', { matHangId: s.h.dau, dvtMua: 'Can', heSo: 4000, giaMua: 1_360_000 });
    const truoc = s.chup();
    const p = await taoPhieu({ nccId: s.n.ppg, vanChuyen: 50_000, dong: dongMua([{ matHangId: s.h.dau, soLuong: 2000, donGia: 1_400_000, dvt: 'Can' }]) });
    await nhan(p.id);
    const sau = s.chup();
    expect(sau.kho.dau - truoc.kho.dau).toBe(8000);
    expect(sau.giaVon['SN-04']).toBe(350_000);
    expect(sau.no.phai_tra).toBe(2_850_000);
    expect(truoc.laiLo.laiRong - sau.laiLo.laiRong).toBe(50_000);
  });
  it('một dòng lỗi thì không ghi gì cả', async () => {
    const p = await taoPhieu();
    const truoc = s.demDong();
    s.chot(NAY);
    expect((await t.goi('ke_toan', '/mua-hang/nhan', await dlNhan(p.id))).nd.loi).toEqual({ ngay: 'Ngày 31/12 đã chốt sổ' });
    expect(s.demDong()).toEqual(truoc);
  });
  it('nhập nhanh: tạo phiếu và nhập kho một lần, báo lỗi đúng ô của màn nhập nhanh', async () => {
    const dl = { nccId: s.n.hungPhat, ngayDat: NAY, cachTra: s.q.vcb, hanTra: null, maGiaoDich: null, dong: dongMua([{ matHangId: s.h.can, soLuong: 1000, donGia: 1_250_000 }]) };
    const truoc = s.demDong();
    expect((await t.goi('ke_toan', '/mua-hang/nhap-nhanh', dl)).nd.loi).toEqual({ maGiaoDich: 'Nhập mã giao dịch chuyển khoản' });
    expect(s.demDong()).toEqual(truoc);
    expect(await t.lam('ke_toan', '/mua-hang/nhap-nhanh', { ...dl, cachTra: s.q.tienMat })).toMatchObject({ so: 'MH-001', tong: 1_250_000, daTra: 1_250_000, trangThai: 'da_nhap' });
    expect(tonKho(t.db, s.h.can)).toBe(4000);
  });
});

describe('Trả tiền', () => {
  it('trả một phiếu từ nhiều quỹ, phần thiếu ghi nợ. Chưa chia đủ thì chặn', async () => {
    const p = await taoPhieu();
    await nhan(p.id);
    const dl = (dong: unknown[]) => ({ phieuMuaId: p.id, dong });
    expect((await t.goi('ke_toan', '/mua-hang/tra-tien', dl([{ cach: s.q.tienMat, soTien: 3_140_000 }]))).nd.loi).toEqual({ dong: 'Còn thiếu 600.000 đ' });
    expect((await t.goi('ke_toan', '/mua-hang/tra-tien', dl([{ cach: s.q.tienMat, soTien: 4_140_000 }]))).nd.loi).toEqual({ dong: 'Chia thừa 400.000 đ' });
    const r = await t.lam('ke_toan', '/mua-hang/tra-tien', dl([{ cach: s.q.tienMat, soTien: 2_000_000 }, { cach: s.q.vcb, soTien: 1_140_000, maGiaoDich: 'FT1' }, { cach: 'ghi_no', soTien: 600_000, hanTra: '2027-02-15' }]));
    expect(r).toMatchObject({ daTra: 3_140_000, conNo: 600_000, phieu: ['PC-001', 'PC-002'] });
    expect((await chiTiet(p.id)).khoan).toMatchObject({ conNo: 600_000, hanTra: '2027-02-15' });
  });
  it('trả nhà cung cấp 5.000.000 đ: MH đến hạn trước hết nợ, phiếu sau còn 1.140.000 đ, chi phí không tăng', async () => {
    const cu = s.noCu('phai_tra', { nccId: s.n.hungPhat }, 'MH-102', 2_400_000);
    const p = await taoPhieu();
    await nhan(p.id);
    const khoan = (await chiTiet(p.id)).khoan.id;
    const truoc = s.chup();
    const dl = { nccId: s.n.hungPhat, soTien: 5_000_000, quyId: s.q.vcb, ngay: NAY, maGiaoDich: 'FT2', chia: [{ khoanId: cu, soTien: 2_400_000 }, { khoanId: khoan, soTien: 2_600_000 }] };
    const loi = async (tc: Record<string, unknown>) => (await t.goi('ke_toan', '/ncc/tra-tien', { ...dl, ...tc })).nd.loi;
    expect(await loi({ soTien: 7_000_000 })).toEqual({ soTien: 'Nhiều hơn số đang nợ 6.140.000 đ', chia: 'Còn 2.000.000 đ chưa chia' });
    expect(await loi({ chia: [{ khoanId: cu, soTien: 2_800_000 }, { khoanId: khoan, soTien: 2_600_000 }] })).toEqual({ 'chia.0.soTien': 'Phiếu này chỉ còn nợ 2.400.000 đ', chia: 'Chia thừa 400.000 đ' });
    s.luu((nc) => nc.db.insert(b.quy).values({ ten: 'BIDV', loai: 'ngan_hang' }).run());
    expect(await loi({ quyId: 3 })).toEqual({ quyId: 'BIDV còn 0 đ, không đủ' });
    expect(await t.lam('ke_toan', '/ncc/tra-tien', dl)).toMatchObject({ so: 'PC-001', conNo: 1_140_000, conQuy: 91_200_000 });
    const sau = s.chup();
    expect(sau.no.phai_tra).toBe(1_140_000);
    expect(sau.laiLo).toEqual(truoc.laiLo);
    expect(await t.xem('ke_toan', `/ncc/doi-chieu?id=${s.n.hungPhat}&tu=2026-12-30&den=2026-12-31`)).toMatchObject({
      dauKy: 2_400_000, cuoiKy: 1_140_000, dong: [{ so: 'MH-001', tang: 3_740_000, giam: 0 }, { so: 'PC-001', tang: 0, giam: 5_000_000 }],
    });
  });
});

describe('Trả hàng nhà cung cấp', () => {
  const traHang = (p: number, dongId: number, tc: Record<string, unknown> = {}) => ({ phieuMuaId: p, dongId, soLuong: 1000, lyDo: 'Hàng lỗi', cachXuLy: 'tru_no', ngay: NAY, ...tc });
  it('trừ vào nợ: kho giảm, nợ giảm. Hủy phiếu trả thì trở lại như trước', async () => {
    const p = await taoPhieu();
    await nhan(p.id);
    const [can] = (await chiTiet(p.id)).dong;
    const truoc = s.chup();
    const loi = async (tc: Record<string, unknown>) => (await t.goi('ke_toan', '/mua-hang/tra-hang', traHang(p.id, can.id, tc))).nd.loi;
    expect(await loi({ soLuong: 3000 })).toEqual({ soLuong: 'Phiếu này chỉ nhập 2 cái' });
    expect(await loi({ ngay: '2026-12-30' })).toEqual({ ngay: 'Trước ngày nhập hàng 31/12/2026' });
    const r = await t.lam('ke_toan', '/mua-hang/tra-hang', traHang(p.id, can.id));
    expect(r).toMatchObject({ so: 'TM-001', soTien: 1_250_000, no: { truoc: 3_740_000, sau: 2_490_000 } });
    expect(tonKho(t.db, s.h.can)).toBe(4000);
    expect(await loi({ soLuong: 2000 })).toEqual({ soLuong: 'Phiếu này chỉ còn 1 cái chưa trả' });
    expect((await t.goi('chu_gara', '/mua-hang/huy', { id: p.id, lyDo: 'Nhập trùng' })).nd.loi).toEqual({ id: 'Phiếu này đã trả hàng ở TM-001. Hủy phiếu đó trước.' });
    await t.lam('chu_gara', '/mua-hang/huy-tra-hang', { id: r.id, lyDo: 'Trả nhầm' });
    expect(s.chup()).toEqual(truoc);
  });
  it('đổi hàng: kho giảm, nợ giữ nguyên, phiếu chờ giao lại. Nhận hàng đổi về không tính tiền nữa', async () => {
    const p = await taoPhieu();
    await nhan(p.id);
    const truoc = s.chup();
    const c = await chiTiet(p.id);
    await t.lam('ke_toan', '/mua-hang/tra-hang', traHang(p.id, c.dong[0].id, { cachXuLy: 'doi' }));
    expect(await chiTiet(p.id)).toMatchObject({ phieu: { trangThai: 'nhan_mot_phan' }, tong: 3_740_000, khoan: { conNo: 3_740_000 } });
    expect((await t.goi('ke_toan', '/mua-hang/dong', { id: p.id })).nd.thongBao).toContain('Nhà cung cấp chưa đổi 1 cản trước Toyota Vios');
    expect(await nhan(p.id, [{}, { thucNhan: 0 }])).toMatchObject({ tong: 0, noThem: 0, trangThai: 'da_nhap' });
    expect(s.chup()).toEqual(truoc);
  });
  it('nhận lại tiền: quỹ tăng, có phiếu thu, lãi không đổi', async () => {
    const p = await taoPhieu();
    await nhan(p.id, [], { kieu: 'tra_ngay', cach: s.q.tienMat });
    const truoc = s.chup();
    const c = await chiTiet(p.id);
    await t.lam('ke_toan', '/mua-hang/tra-hang', traHang(p.id, c.dong[1].id, { cachXuLy: 'nhan_tien', quyId: s.q.tienMat }));
    const sau = s.chup();
    expect(sau.quy.tienMat - truoc.quy.tienMat).toBe(620_000);
    expect(sau.laiLo).toEqual(truoc.laiLo);
    expect(s.phieu().at(-1)).toMatchObject({ so: 'PT-001', chieu: 'thu', soTien: 620_000 });
  });
  it('phiếu chưa nhập kho thì chưa trả được', async () => {
    const p = await taoPhieu();
    const c = await chiTiet(p.id);
    expect((await t.goi('ke_toan', '/mua-hang/tra-hang', traHang(p.id, c.dong[0].id))).nd.loi).toEqual({ phieuMuaId: 'Phiếu này chưa nhập kho' });
  });
});

describe('Hủy phiếu mua', () => {
  it('kế toán phải chờ duyệt. Hủy xong kho, nợ, giá vốn trở lại như trước', async () => {
    const truoc = s.chup();
    const p = await taoPhieu({ dong: dongMua([{ matHangId: s.h.can, soLuong: 2000, donGia: 1_300_000 }]) });
    await nhan(p.id);
    expect(s.chup().giaVon['PT-01']).toBe(1_300_000);
    expect((await t.goi('ke_toan', '/mua-hang/huy', { id: p.id, lyDo: 'Nhập trùng' })).ma).toBe(403);
    await t.lam('ke_toan', '/mua-hang/huy', { id: p.id, lyDo: 'Nhập trùng' }, DUYET);
    expect(s.chup()).toEqual(truoc);
    expect((await chiTiet(p.id)).phieu).toMatchObject({ trangThai: 'da_huy', huyLyDo: 'Nhập trùng' });
    expect((await t.goi('chu_gara', '/mua-hang/huy', { id: p.id, lyDo: 'Nhập trùng' })).nd.loi).toEqual({ id: 'MH-001 đã hủy rồi' });
  });
  it('hàng đã bán thì không hủy được', async () => {
    const p = await taoPhieu();
    await nhan(p.id);
    await t.lam('ke_toan', '/kho/xuat', { nguoiNhanId: nv.cuong, dungCho: 'chung', ngay: NAY, dong: [{ matHangId: s.h.can, soLuong: 4000 }] });
    expect((await t.goi('chu_gara', '/mua-hang/huy', { id: p.id, lyDo: 'Nhập trùng' })).nd.loi).toEqual({ id: 'Đã bán 1 cái của phiếu này. Dùng Trả hàng thay cho hủy.' });
  });
  it('đã trả tiền: chọn đúng quỹ cũ thì phiếu chi thành Đã hủy', async () => {
    const truoc = s.chup();
    const p = await taoPhieu();
    await nhan(p.id, [], { kieu: 'mot_phan', cach: s.q.tienMat, soTien: 1_000_000, hanTra: '2027-01-30' });
    const khoan = (await chiTiet(p.id)).khoan.id;
    await t.lam('ke_toan', '/ncc/tra-tien', { nccId: s.n.hungPhat, soTien: 740_000, quyId: s.q.tienMat, ngay: NAY, chia: [{ khoanId: khoan, soTien: 740_000 }] });
    expect((await t.goi('chu_gara', '/mua-hang/huy', { id: p.id, lyDo: 'Nhập trùng' })).nd.loi).toEqual({ tienDaTra: 'Chọn quỹ nhận lại tiền, hoặc giữ làm tiền trả trước' });
    await t.lam('chu_gara', '/mua-hang/huy', { id: p.id, lyDo: 'Nhập trùng', tienDaTra: s.q.tienMat });
    expect(s.chup()).toEqual(truoc);
    expect(s.phieu().map((x) => x.trangThai)).toEqual(['da_huy', 'da_huy']);
  });
  it('nhận tiền vào quỹ khác thì ghi phiếu thu hôm nay. Giữ làm tiền trả trước thì dùng được cho phiếu sau', async () => {
    const truoc = s.chup();
    const p = await taoPhieu();
    await nhan(p.id, [], { kieu: 'tra_ngay', cach: s.q.tienMat });
    await t.lam('chu_gara', '/mua-hang/huy', { id: p.id, lyDo: 'Nhập trùng', tienDaTra: s.q.vcb });
    expect(s.chup()).toEqual({ ...truoc, quy: { tienMat: truoc.quy.tienMat - 3_740_000, vcb: truoc.quy.vcb + 3_740_000 } });

    const p2 = await taoPhieu();
    await nhan(p2.id, [], { kieu: 'tra_ngay', cach: s.q.vcb, maGiaoDich: 'FT9' });
    await t.lam('chu_gara', '/mua-hang/huy', { id: p2.id, lyDo: 'Nhập trùng', tienDaTra: 'tra_truoc' });
    expect(s.chup()).toMatchObject({ kho: truoc.kho, no: { phai_tra: 0, tra_truoc: 3_740_000 }, laiLo: truoc.laiLo });

    const p3 = await taoPhieu({ cachTra: 'tra_truoc', hanTra: null, vanChuyen: 60_000 });
    expect((await t.goi('ke_toan', '/mua-hang/nhan', await dlNhan(p3.id, [], { kieu: 'tra_ngay', cach: 'tra_truoc' }))).nd.loi).toEqual({ 'tra.cach': 'Tiền trả trước còn 3.740.000 đ' });
    const quy = s.chup().quy;
    await nhan(p3.id, [], { kieu: 'mot_phan', cach: 'tra_truoc', soTien: 3_740_000, hanTra: '2027-01-30' });
    expect(s.chup()).toMatchObject({ quy, no: { phai_tra: 60_000, tra_truoc: 0 } });
    // Hủy phiếu trả bằng tiền trả trước: tiền trả trước còn nguyên để dùng cho phiếu khác.
    await t.lam('chu_gara', '/mua-hang/huy', { id: p3.id, lyDo: 'Nhập trùng' });
    expect(s.chup()).toMatchObject({ kho: truoc.kho, no: { phai_tra: 0, tra_truoc: 3_740_000 }, laiLo: truoc.laiLo });
  });
});

describe('Kho nội bộ', () => {
  /** Xe đang ở xưởng: chỉ xe đã nhận mới được xuất vật tư. */
  const xe = () => {
    const id = t.db.insert(b.xe).values({ bienSo: '89C-112.99', dongXe: 'Toyota Vios', khachId: s.k.dung, taoLuc: 0 }).returning().get().id;
    t.db.insert(b.tiepNhan).values({ so: 'TN-001', ngay: NAY, xeId: id, khachId: s.k.dung, soKm: 42_850, yeuCau: 'Gò, sơn tai xe trước', kiemTra: [], luc: 0, nguoiId: 1 }).run();
    return id;
  };
  it('XK: 2 bả và 0,5 lít dầu bóng cho xe 89C-112.99 là 470.000 đ. Trả lại 0,2 lít thì giá vốn giảm 68.000 đ', async () => {
    const xeId = xe();
    const x = await t.lam('ke_toan', '/kho/xuat', { nguoiNhanId: nv.dat, dungCho: `xe:${xeId}`, ngay: NAY, dong: [{ matHangId: s.h.ba, soLuong: 2000 }, { matHangId: s.h.dau, soLuong: 500 }] });
    expect(x).toMatchObject({ so: 'XK-001', giaVon: 470_000 });
    expect(s.chup()).toMatchObject({ kho: { ba: 6000, dau: 1500 }, laiLo: { giaVon: 470_000 } });
    const c = await t.xem('ke_toan', `/kho/phieu-xuat/chi-tiet?id=${x.id}`);
    const dl = { xuatKhoId: x.id, dongId: c.dong[1].id, soLuong: 200, tinhTrang: 'dung_duoc', nguoiTraId: nv.dat };
    expect((await t.goi('ke_toan', '/kho/tra-lai', { ...dl, soLuong: 1000 })).nd.loi).toEqual({ soLuong: 'Phiếu chỉ xuất 0,5 lít' });
    expect(await t.lam('ke_toan', '/kho/tra-lai', dl)).toMatchObject({ so: 'NK-001', giamGiaVon: 68_000, ton: 1700 });
    expect(s.chup().laiLo.giaVon).toBe(402_000);
    await t.lam('ke_toan', '/kho/tra-lai', { ...dl, soLuong: 300, tinhTrang: 'hong' });
    expect(s.chup()).toMatchObject({ kho: { dau: 1700 }, laiLo: { giaVon: 402_000 } });
    expect((await t.goi('ke_toan', '/kho/tra-lai', { ...dl, soLuong: 100 })).nd.loi).toEqual({ soLuong: 'Phiếu chỉ còn 0 lít chưa trả' });
  });
  it('không xuất quá số còn, không lấy hàng giữ cho xe khác, không để hai dòng cùng mã. Hủy thì hàng về kho', async () => {
    const xuat = (dong: unknown[], dungCho = 'chung') => ({ nguoiNhanId: nv.dat, dungCho, ngay: NAY, dong });
    const loi = async (dl: unknown) => (await t.goi('ke_toan', '/kho/xuat', dl)).nd.loi;
    expect(await loi(xuat([{ matHangId: s.h.ba, soLuong: 10_000 }]))).toEqual({ 'dong.0.soLuong': 'Kho còn 8, thiếu 2' });
    s.luu((nc) => giuCho(nc, 139, [{ matHangId: s.h.can, soLuong: 2000 }]));
    expect(await loi(xuat([{ matHangId: s.h.can, soLuong: 2000 }]))).toEqual({ 'dong.0.soLuong': 'Kho còn 3, đang giữ 2 cho xe khác' });
    expect(await loi(xuat([{ matHangId: s.h.ba, soLuong: 1000 }, { matHangId: s.h.ba, soLuong: 1000 }], 'xe:99'))).toEqual({ dungCho: 'Chọn xe, hoặc chọn Dùng chung', 'dong.0.matHangId': 'SN-02 đã có ở dòng 2, gộp lại' });
    const truoc = s.chup();
    const x = await t.lam('ke_toan', '/kho/xuat', xuat([{ matHangId: s.h.ba, soLuong: 1000 }]));
    await t.lam('chu_gara', '/kho/huy-xuat', { id: x.id, lyDo: 'Ghi nhầm' });
    expect(s.chup()).toEqual(truoc);
  });
  it('chuyển kho: tổng tồn không đổi. Hàng nằm hai kho thì xuất lấy kho chính trước', async () => {
    const dl = { tuKho: 'son_go', denKho: 'phu_tung', matHangId: s.h.ba, soLuong: 3000, nguoiChuyenId: nv.dat };
    expect((await t.goi('ke_toan', '/kho/chuyen', { ...dl, soLuong: 10_000 })).nd.loi).toEqual({ soLuong: 'Kho Sơn Gò còn 8 cái, thiếu 2' });
    const truoc = s.chup();
    await t.lam('ke_toan', '/kho/chuyen', dl);
    expect(s.chup()).toEqual(truoc);
    await t.lam('ke_toan', '/kho/xuat', { nguoiNhanId: nv.dat, dungCho: 'chung', ngay: NAY, dong: [{ matHangId: s.h.ba, soLuong: 6000 }] });
    expect([tonKho(t.db, s.h.ba, 'son_go'), tonKho(t.db, s.h.ba, 'phu_tung')]).toEqual([0, 2000]);
  });
  it('giá bán mới chỉ áp dụng từ ngày đã chọn. Sửa giá ở mặt hàng sau đó cũng có hiệu lực ngay', async () => {
    const gia = async () => (await t.xem('ke_toan', '/danh-muc')).matHang.find((m: { id: number }) => m.id === s.h.can).giaBan;
    const dl = { matHangId: s.h.can, giaMoi: 1_900_000, tuNgay: '2027-01-01', lyDo: 'Giá nhập tăng 50.000 đ' };
    expect((await t.goi('ke_toan', '/mat-hang/gia-ban', { ...dl, tuNgay: '2026-12-30' })).nd.loi).toEqual({ tuNgay: 'Chọn từ hôm nay trở đi' });
    expect((await t.goi('ke_toan', '/mat-hang/gia-ban', { ...dl, giaMoi: 190_000 })).nd.canhBao[0].ngan).toBe('Thấp hơn giá vốn 1.250.000 đ. Thiếu số 0?');
    await t.lam('ke_toan', '/mat-hang/gia-ban', dl);
    expect(await gia()).toBe(1_800_000);
    t.datGio('2027-01-01');
    expect(await gia()).toBe(1_900_000);
    const m = t.db.select().from(b.matHang).all().find((x) => x.id === s.h.can);
    await t.lam('ke_toan', '/mat-hang/luu', { id: s.h.can, ma: 'PT-01', ten: m?.ten, kho: 'phu_tung', dvt: 'Cái', giaVon: m?.giaVon, giaBan: 1_950_000, tonToiThieu: 0, viTri: null, hoatDong: true });
    expect(await gia()).toBe(1_950_000);
  });
  it('thẻ kho: tồn sau mỗi lần cộng đúng, phiếu đã hủy không hiện', async () => {
    const p = await taoPhieu();
    await nhan(p.id);
    const x = await t.lam('ke_toan', '/kho/xuat', { nguoiNhanId: nv.dat, dungCho: 'chung', ngay: NAY, dong: [{ matHangId: s.h.can, soLuong: 1000 }] });
    const the = await t.xem('ke_toan', `/kho/the?id=${s.h.can}`);
    expect(the.dong.map((d: { so: string; ton: number }) => [d.so, d.ton])).toEqual([['Tồn đầu', 3000], ['MH-001', 5000], ['XK-001', 4000]]);
    await t.lam('chu_gara', '/kho/huy-xuat', { id: x.id, lyDo: 'Ghi nhầm' });
    expect((await t.xem('ke_toan', `/kho/the?id=${s.h.can}`)).dong).toHaveLength(2);
  });
  it('hàng cần mua: đủ mức tối thiểu và đủ cho xe chờ, trừ phần đã đặt', async () => {
    t.sqlite.prepare('UPDATE mat_hang SET ton_toi_thieu = 4000 WHERE id = ?').run(s.h.can);
    s.luu((nc) => giuCho(nc, 139, [{ matHangId: s.h.den, soLuong: 3000 }]));
    const can = () => t.xem('ke_toan', '/mua-hang/can-mua');
    expect((await can()).map((x: { ma: string; muaThem: number }) => [x.ma, x.muaThem])).toEqual([['PT-01', 1000], ['PT-11', 1000]]);
    await taoPhieu();
    expect(await can()).toEqual([]);
  });
});

describe('Kiểm kê', () => {
  const tao = (tc: Record<string, unknown> = {}) => t.lam('ke_toan', '/kiem-ke/tao', { kho: 'ca_hai', demGi: 'tat_ca', hang: [], ngay: NAY, nguoiDemId: nv.cuong, anSo: true, ...tc });
  const xemDot = (id: number) => t.xem('ke_toan', `/kiem-ke/chi-tiet?id=${id}`);
  type DongDem = { id: number; ma: string; trenSo: number | null; lech: number | null };
  it('ẩn số trên sổ, đếm đủ, lệch phải có lý do, chỉ chủ gara duyệt. Duyệt xong kho đổi, ghi vào hao hụt', async () => {
    const k = await tao();
    const dot = await xemDot(k.id);
    expect(dot.dong.map((d: DongDem) => [d.ma, d.trenSo])).toEqual([['PT-01', null], ['PT-11', null], ['SN-02', null], ['SN-04', null]]);
    const id = Object.fromEntries(dot.dong.map((d: DongDem) => [d.ma, d.id]));
    const dem = (dong: unknown[]) => t.lam('ke_toan', '/kiem-ke/dem', { id: k.id, dong });
    await dem([{ id: id['PT-01'], demDuoc: 3000 }, { id: id['PT-11'], demDuoc: 1000 }, { id: id['SN-02'], demDuoc: 8000 }]);
    expect((await t.goi('ke_toan', '/kiem-ke/gui', { id: k.id })).nd.loi).toEqual({ 'dong.1.lyDo': 'Lệch thì phải ghi lý do', 'dong.3.demDuoc': 'Chưa đếm. Hết hàng thì nhập 0.' });
    // Bán trong lúc đếm: số trên sổ đã chụp nên không thành lệch.
    await t.lam('ke_toan', '/kho/xuat', { nguoiNhanId: nv.dat, dungCho: 'chung', ngay: NAY, dong: [{ matHangId: s.h.can, soLuong: 1000 }] });
    await dem([{ id: id['PT-11'], demDuoc: 1000, lyDo: 'Lắp thử cho khách, chưa ghi' }, { id: id['SN-04'], demDuoc: 1000, lyDo: 'Hao hụt khi pha' }]);
    const truoc = s.chup();
    await t.lam('ke_toan', '/kiem-ke/gui', { id: k.id });
    expect(s.chup()).toEqual(truoc);
    expect((await t.goi('ke_toan', '/kiem-ke/dem', { id: k.id, dong: [] })).nd.thongBao).toBe('Đang chờ chủ gara.');
    expect((await t.goi('ke_toan', '/kiem-ke/duyet', { id: k.id })).ma).toBe(403);
    expect(await t.lam('chu_gara', '/kiem-ke/duyet', { id: k.id })).toMatchObject({ soLech: 2, giaTri: -960_000 });
    const sau = s.chup();
    expect(sau.kho).toEqual({ can: 2000, den: 1000, ba: 8000, dau: 1000 });
    expect(sau.laiLo.haoHut).toBe(960_000);
    expect((await t.goi('chu_gara', '/kiem-ke/duyet', { id: k.id })).nd.thongBao).toBe('Kho đã đổi. Sai thì lập đợt mới.');
  });
  it('đếm lệch thì chỉ ra báo giá đang giữ hàng mà chưa bán, và phiếu mua chưa bấm Nhận hàng', async () => {
    const xeId = t.db.insert(b.xe).values({ bienSo: '89C-112.99', dongXe: 'Toyota Vios', khachId: s.k.dung, taoLuc: 0 } as typeof b.xe.$inferInsert).returning().get().id;
    const bg = t.db.insert(b.baoGia).values({ so: 'BG-138', ngay: '2026-12-29', xeId, khachId: s.k.dung, loaiKhach: 'le', soKm: 1, hieuLuc: NAY, henXong: `${NAY}T17:00`, trangThai: 'da_duyet', luc: 0, nguoiId: 1 } as typeof b.baoGia.$inferInsert).returning().get();
    s.luu((nc) => giuCho(nc, bg.id, [{ matHangId: s.h.can, soLuong: 1000 }]));
    await taoPhieu();
    const k = await tao({ kho: 'phu_tung', anSo: false });
    const dot = await xemDot(k.id);
    expect(dot.quenGhi).toEqual([]);
    const id = Object.fromEntries(dot.dong.map((d: DongDem) => [d.ma, d.id]));
    await t.lam('ke_toan', '/kiem-ke/dem', { id: k.id, dong: [{ id: id['PT-01'], demDuoc: 2000, lyDo: 'Chưa rõ' }, { id: id['PT-11'], demDuoc: 4000, lyDo: 'Chưa rõ' }] });
    expect((await xemDot(k.id)).quenGhi).toEqual([
      'BG-138 đang giữ 1 cái cản trước Toyota Vios nhưng chưa có đơn bán. Có thể thợ đã lắp mà chưa ghi. Kiểm tra trước khi trừ 1 cái cản trước Toyota Vios.',
      'MH-001 còn chờ giao 2 cái đèn sương mù trái Vios. Có thể hàng đã về mà chưa bấm Nhận hàng. Kiểm tra trước khi cộng 2 cái đèn sương mù trái Vios.',
    ]);
  });
  it('một lúc chỉ một đợt, đợt sau không được đếm trước đợt đã chỉnh', async () => {
    const k = await tao({ demGi: 'chon', hang: [s.h.can], ngay: '2026-12-29' });
    expect((await t.goi('ke_toan', '/kiem-ke/tao', { kho: 'phu_tung', ngay: NAY, nguoiDemId: nv.cuong, anSo: false })).ma).toBe(409);
    const dot = await xemDot(k.id);
    expect(dot.dong).toHaveLength(1);
    await t.lam('ke_toan', '/kiem-ke/dem', { id: k.id, dong: [{ id: dot.dong[0].id, demDuoc: 3000 }] });
    await t.lam('chu_gara', '/kiem-ke/duyet', { id: k.id });
    expect((await t.goi('ke_toan', '/kiem-ke/tao', { kho: 'phu_tung', ngay: '2026-12-28', nguoiDemId: nv.cuong, anSo: false })).nd.loi).toEqual({ ngay: 'Đợt KK-001 đã chỉnh kho ngày 29/12. Chọn từ 29/12.' });
    const k2 = await tao({ kho: 'phu_tung', anSo: false });
    expect((await xemDot(k2.id)).dong[0].trenSo).toBe(3000);
    await t.lam('ke_toan', '/kiem-ke/huy', { id: k2.id });
    expect(tonKho(t.db, s.h.can)).toBe(3000);
  });
});

describe('Nhân viên', () => {
  it('đổi lương tháng này không làm đổi các tháng trước. Lương gõ thiếu số 0 thì hỏi lại', async () => {
    const dl = { ten: 'Vũ Đình Long', dienThoai: '0988123456', viTri: 'Thợ máy', ngayVao: '2026-11-04', luongThang: 8_840_000, nhanQua: 'tien_mat' };
    expect((await t.goi('ke_toan', '/nhan-vien/luu', { ...dl, luongThang: 8840 })).nd.canhBao[0].ngan).toBe('Có phải 8.840.000 đ?');
    const { id } = await t.lam('ke_toan', '/nhan-vien/luu', dl);
    await t.lam('ke_toan', '/nhan-vien/luu', { ...dl, id, luongThang: 9_500_000 });
    expect(['2026-10', '2026-11', '2026-12', '2027-01'].map((x) => luongThang(t.db, id, x))).toEqual([8_840_000, 8_840_000, 9_500_000, 9_500_000]);
    expect(soDuQuy(t.db, s.q.tienMat)).toBe(25_811_000);
  });
});
