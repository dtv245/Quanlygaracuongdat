import { COT_TON_DAU, ganGiong } from '@garapro/core';
import Excel from 'exceljs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { congNo, khach, matHang, nhatKy, soQuy } from '../../apps/server/src/db/bang.ts';
import { KIEU_EXCEL } from '../../apps/server/src/khung/excel.ts';
import { soDuQuy, tonKho } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { laiLoKy } from '../../apps/server/src/nghiepVu/laiLo.ts';
import { type MayThu, taoThu } from './thu.ts';

let t: MayThu;
beforeEach(async () => void (t = await taoThu()));
afterEach(() => t.dong());

const KT = 'ke_toan' as const;
const loi = async (duong: string, dl: object) => (await t.goi(KT, duong, dl)).nd.loi as Record<string, string>;
const canhBao = async (duong: string, dl: object) => ((await t.goi(KT, duong, dl)).nd.canhBao as { ma: string; ngan: string }[]).map((c) => c.ngan);
const phatSinhLai = () => laiLoKy(t.db, '2020-01-01', '2030-12-31').laiRong;

const PPG = { ten: 'NPP Sơn PPG Chính Hãng', maSoThue: '0900000009', dienThoai: '0900000201', email: 'hoadon@example.com', nhomHang: ['Sơn', 'Vật tư sơn'], soNgayNo: 30, hanMucNo: 20_000_000, nganHang: 'Vietcombank', soTaiKhoan: '0011000000' };
const DUNG = { ten: 'A. Dũng', dienThoai: '0900000112', loai: 'le', bienSo: '89C-112.99', dongXe: 'Toyota Vios', namSx: 2020 };
const CAN = { ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', giaVon: 1_250_000, giaBan: 1_800_000 };
const TIEN_MAT = { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 27_850_000, tuNgay: '2026-12-31' };
const VCB = { loai: 'ngan_hang', ten: 'Vietcombank', nganHang: 'Vietcombank', soTaiKhoan: '0011000001', chuTaiKhoan: 'Gara Cường Đạt', soDuDau: 96_200_000, tuNgay: '2026-12-01' };

describe('Nhà cung cấp', () => {
  it('báo đủ 7 lỗi như bản vẽ', async () => {
    expect(await loi('/ncc/luu', { ten: '', maSoThue: '090000009', dienThoai: '0912 33', email: 'ppg.gmail.com', nhomHang: [], soNgayNo: -5, hanMucNo: 20_000_000, nganHang: 'Vietcombank', soTaiKhoan: '00110A' })).toEqual({
      ten: 'Nhập tên nhà cung cấp',
      maSoThue: 'Mới có 9 số. Cần 10, 12 hoặc 13 số.',
      dienThoai: 'Số điện thoại cần đủ 10 số',
      email: 'Thiếu dấu @. Ví dụ: ten@gmail.com',
      nhomHang: 'Chọn ít nhất 1 nhóm',
      soNgayNo: 'Nhập từ 0 đến 180 ngày',
      soTaiKhoan: 'Chỉ gồm chữ số',
    });
  });

  it('chọn ngân hàng thì phải có số tài khoản, mã số thuế không trùng', async () => {
    expect(await loi('/ncc/luu', { ...PPG, soTaiKhoan: '' })).toEqual({ soTaiKhoan: 'Nhập số tài khoản' });
    await t.lam(KT, '/ncc/luu', PPG);
    expect(await loi('/ncc/luu', { ...PPG, ten: 'Khác' })).toEqual({ maSoThue: 'Mã này đang là của NPP Sơn PPG Chính Hãng' });
  });

  it('sửa thì nhật ký ghi trước và sau', async () => {
    const { id } = await t.lam(KT, '/ncc/luu', PPG);
    await t.lam(KT, '/ncc/luu', { ...PPG, id, soNgayNo: 45, hanMucNo: null });
    expect(t.nhatKy().at(-1)).toMatchObject({ viec: 'Sửa nhà cung cấp', truocSau: 'NPP Sơn PPG Chính Hãng: số ngày cho nợ 30 thành 45, hạn mức nợ 20.000.000 đ thành để trống' });
  });

  it('còn nợ thì không xóa được, chỉ được Ngừng dùng. Chưa dùng thì xóa được', async () => {
    const { id } = await t.lam(KT, '/ncc/luu', PPG);
    await t.lam(KT, '/cong-no/no-dau', { ben: 'ncc', nccId: id, soTien: 6_140_000, ngay: '2026-12-01', hanTra: '2027-01-02' });
    const r = await t.goi(KT, '/ncc/xoa', { id });
    expect(r.nd).toMatchObject({ tieuDe: 'Chưa xóa được NPP Sơn PPG Chính Hãng', thongBao: 'Gara còn nợ nhà cung cấp này 6.140.000 đ, 1 phiếu. Nếu không mua nữa, hãy chọn Ngừng dùng. Lịch sử vẫn được giữ.' });
    const { id: moi } = await t.lam(KT, '/ncc/luu', { ...PPG, maSoThue: null, ten: 'Nhập nhầm' });
    await t.lam(KT, '/ncc/xoa', { id: moi });
    expect((await t.xem(KT, '/ncc')).map((n: { id: number }) => n.id)).toEqual([id]);
  });
});

describe('Khách và xe', () => {
  it('báo đủ lỗi như bản vẽ, biển số đang có chủ thì chỉ cách đổi chủ', async () => {
    await t.lam(KT, '/khach-xe/them', { ...DUNG, ten: 'A. Thắng', dienThoai: '0900000345', bienSo: '89A-345.67' });
    expect(await loi('/khach-xe/them', { ten: '', dienThoai: '0988111', bienSo: '89A-345.67', dongXe: '', namSx: 2062, soKhung: 'RL4BT9F3', loai: 'bao_hiem' })).toEqual({
      ten: 'Nhập tên khách',
      dienThoai: 'Số điện thoại cần đủ 10 số',
      dongXe: 'Chọn dòng xe',
      soKhung: 'Số khung có 17 ký tự, mới nhập 8',
      congTyBhId: 'Khách bảo hiểm thì phải chọn công ty',
    });
    expect(await loi('/khach-xe/them', { ...DUNG, bienSo: '89a 34567', namSx: 2062 })).toEqual({ bienSo: 'Biển này đang thuộc A. Thắng. Mở hồ sơ hoặc đổi chủ xe.', namSx: 'Từ 1980 đến 2027' });
    expect(await loi('/khach-xe/them', { ...DUNG, bienSo: '89C-112', soKhung: 'RL4XXXXXXXXXXXO01' })).toEqual({ bienSo: 'Thiếu số. Ví dụ đúng: 89C-112.99', soKhung: 'Số khung không có chữ I, O, Q' });
  });

  it('số điện thoại đã có thì chỉ ra hồ sơ cũ, dùng hồ sơ đó để thêm xe thứ hai', async () => {
    const { khachId } = await t.lam(KT, '/khach-xe/them', DUNG);
    const hai = { ...DUNG, bienSo: '30G-771.08', dongXe: 'Honda City' };
    expect(await loi('/khach-xe/them', hai)).toEqual({ dienThoai: 'Số này đang là của A. Dũng. Mở hồ sơ đã có.' });
    await t.lam(KT, '/khach-xe/them', { ...hai, khachId });
    const ds = await t.xem(KT, '/khach');
    expect(ds).toHaveLength(1);
    expect(ds[0].xe.map((x: { bienSo: string }) => x.bienSo)).toEqual(['30G-771.08', '89C-112.99']);
  });

  it('đổi chủ xe: báo lỗi đúng ô, giữ lịch sử các đời chủ', async () => {
    const { xeId, khachId } = await t.lam(KT, '/khach-xe/them', DUNG);
    const { id: hanh } = await t.lam(KT, '/khach/luu', { ten: 'C. Hạnh', dienThoai: '0900000518', loai: 'le' });
    expect(await loi('/xe/doi-chu', { xeId, khachId, tuNgay: '2027-01-10', noCu: 'chu_cu' })).toEqual({ khachId: 'Phải khác chủ cũ', tuNgay: 'Ngày này chưa tới' });
    expect(await loi('/xe/doi-chu', { xeId, khachId: hanh, tuNgay: '2026-12-31' })).toEqual({ noCu: 'Chọn ai trả phần nợ cũ' });
    await t.lam(KT, '/xe/doi-chu', { xeId, khachId: hanh, tuNgay: '2026-12-31', noCu: 'chu_cu' });
    const ct = await t.xem(KT, `/xe/chi-tiet?id=${xeId}`);
    expect(ct.chu.ten).toBe('C. Hạnh');
    expect(ct.cacChu.map((c: { ten: string; denNgay: string | null }) => [c.ten, c.denNgay])).toEqual([['C. Hạnh', null], ['A. Dũng', '2026-12-31']]);
  });

  it.each([['chu_cu', 3_200_000, 0], ['chu_moi', 0, 3_200_000]] as const)('đổi chủ, nợ cũ do %s trả thì tổng phải thu và lãi không đổi', async (noCu, conCu, conMoi) => {
    const { xeId, khachId } = await t.lam(KT, '/khach-xe/them', DUNG);
    const { id: hanh } = await t.lam(KT, '/khach/luu', { ten: 'C. Hạnh', dienThoai: '0900000518', loai: 'le' });
    await t.lam(KT, '/cong-no/no-dau', { ben: 'khach', khachId, xeId, soTien: 3_200_000, ngay: '2026-11-20', hanTra: '2027-01-20' });
    await t.lam(KT, '/xe/doi-chu', { xeId, khachId: hanh, tuNgay: '2026-12-31', noCu });
    const ds = (await t.xem(KT, '/khach')) as { id: number; dangNo: number }[];
    expect([ds.find((k) => k.id === khachId)?.dangNo, ds.find((k) => k.id === hanh)?.dangNo]).toEqual([conCu, conMoi]);
    expect(phatSinhLai()).toBe(0);
  });

  it('gộp khách trùng: xe và công nợ dồn về hồ sơ giữ lại, nhật ký giữ cả hai hồ sơ cũ', async () => {
    const a = await t.lam(KT, '/khach-xe/them', DUNG);
    const b = await t.lam(KT, '/khach-xe/them', { ...DUNG, ten: 'Anh Dũng Vios', dienThoai: '0900000113', bienSo: '89A-477.20' });
    for (const [khachId, soTien] of [[a.khachId, 1_000_000], [b.khachId, 500_000]]) await t.lam(KT, '/cong-no/no-dau', { ben: 'khach', khachId, soTien, ngay: '2026-12-01', hanTra: '2027-01-01' });
    expect(await loi('/khach/gop', { giuId: a.khachId, gopId: a.khachId })).toEqual({ gopId: 'Đang chọn cùng một khách', dienThoai: 'Chọn số điện thoại đúng' });
    expect(await loi('/khach/gop', { giuId: a.khachId, gopId: b.khachId, dienThoai: '0999999999' })).toEqual({ dienThoai: 'Chọn số điện thoại đúng' });
    const truoc = t.db.select().from(congNo).all();
    await t.lam(KT, '/khach/gop', { giuId: a.khachId, gopId: b.khachId, dienThoai: '0900000113', diaChi: 'Ân Thi, Hưng Yên' });
    const ds = await t.xem(KT, '/khach');
    expect(ds).toHaveLength(1);
    expect(ds[0]).toMatchObject({ ten: 'A. Dũng', dienThoai: '0900000113', diaChi: 'Ân Thi, Hưng Yên', dangNo: 1_500_000 });
    expect(ds[0].xe).toHaveLength(2);
    expect(t.db.select().from(congNo).all()).toEqual(truoc);
    expect(t.nhatKy().at(-1)?.truocSau).toBe('Giữ lại: A. Dũng, 0900.000.112, không có địa chỉ. Gộp vào: Anh Dũng Vios, 0900.000.113, không có địa chỉ');
    // Số của hồ sơ đã gộp không còn bị coi là đang có người dùng.
    expect(t.db.select().from(khach).all().filter((k) => k.gopVaoId)).toHaveLength(1);
  });
});

describe('Mặt hàng', () => {
  it('báo đủ lỗi như bản vẽ', async () => {
    await t.lam(KT, '/mat-hang/luu', CAN);
    expect(await loi('/mat-hang/luu', { ma: 'pt-01', ten: 'Đèn khác hẳn', kho: 'phu_tung', dvt: 'Cái', giaVon: 1, giaBan: 2 })).toEqual({ ma: 'PT-01 đang là cản trước Toyota Vios' });
    expect(await loi('/mat-hang/luu', { ma: 'P1', ten: '', giaVon: -620_000, giaBan: 600_000, tonToiThieu: -2 })).toEqual({
      ma: 'Mã gồm 2 chữ, gạch ngang, số. Ví dụ: PT-12', ten: 'Nhập tên hàng', kho: 'Chọn kho', dvt: 'Chọn đơn vị tính', giaVon: 'Giá không được âm', tonToiThieu: 'Không được âm',
    });
  });

  it('giá bán thấp hơn giá vốn và tên gần giống thì hỏi lại, xác nhận thì lưu được', async () => {
    await t.lam(KT, '/mat-hang/luu', CAN);
    const moi = { ...CAN, ma: 'PT-09', ten: 'Cản trước Toyota Vios đời 2020', giaBan: 600_000 };
    expect(await canhBao('/mat-hang/luu', moi)).toEqual(['Gần giống PT-01, Cản trước Toyota Vios', 'Thấp hơn giá vốn, bán sẽ lỗ']);
    await t.lam(KT, '/mat-hang/luu', moi, { xacNhan: { GAN_GIONG: true, BAN_LO: true } });
    expect(ganGiong('Cản trước Toyota Vios', 'Cản sau Toyota Vios')).toBe(false);
    expect(ganGiong('Đèn sương mù trái Vios', 'Đèn sương mù phải Vios')).toBe(false);
    expect(ganGiong('Giấy ráp P240', 'giay rap p240')).toBe(true);
  });

  it('đã có phiếu thì không đổi đơn vị, kho và giá vốn', async () => {
    const m = { ma: 'SN-04', ten: 'Dầu bóng 2K', kho: 'son_go', dvt: 'Lít', giaVon: 340_000 };
    await t.lam(KT, '/kho/ton-dau', { dong: [{ ...m, soLuong: 2000 }] });
    const { id, giaBan } = t.db.select().from(matHang).get() as { id: number; giaBan: number };
    expect(giaBan).toBe(442_000);
    expect(await loi('/mat-hang/luu', { ...m, id, giaBan, dvt: 'Can', kho: 'phu_tung', giaVon: 1 })).toEqual({ dvt: 'Đã có phiếu thì không đổi được', kho: 'Đã có phiếu thì không đổi được. Dùng Chuyển kho.', giaVon: 'Không sửa tay được' });
    await t.lam(KT, '/mat-hang/luu', { ...m, id, giaBan: 450_000, viTri: 'Kệ B1', tonToiThieu: 4000 });
    expect(t.nhatKy().at(-1)?.truocSau).toBe('SN-04: giá bán 442.000 đ thành 450.000 đ, tồn tối thiểu để trống thành 4, vị trí để trống thành Kệ B1');
    expect((await t.goi(KT, '/mat-hang/xoa', { id })).nd.tieuDe).toBe('Chưa xóa được SN-04, Dầu bóng 2K');
  });

  it('đơn vị mua và đơn vị kho: 1 can 4 lít giá 1.360.000 ra 340.000 một lít', async () => {
    const { id } = await t.lam(KT, '/mat-hang/luu', { ma: 'SN-04', ten: 'Dầu bóng 2K', kho: 'son_go', dvt: 'Lít', giaVon: 340_000, giaBan: 442_000 });
    expect(await loi('/mat-hang/quy-doi', { matHangId: id, dvtMua: 'Lít', heSo: 0, giaMua: 136_000 })).toEqual({ heSo: 'Phải lớn hơn 0' });
    expect(await loi('/mat-hang/quy-doi', { matHangId: id, dvtMua: 'Lít', heSo: 4000, giaMua: 1_360_000 })).toEqual({ dvtMua: 'Phải khác đơn vị trong kho' });
    expect(await canhBao('/mat-hang/quy-doi', { matHangId: id, dvtMua: 'Can', heSo: 4000, giaMua: 136_000 })).toEqual(['Tính ra 34.000 đ một lít, lần trước 340.000 đ']);
    expect(await t.lam(KT, '/mat-hang/quy-doi', { matHangId: id, dvtMua: 'Can', heSo: 4000, giaMua: 1_360_000 })).toEqual({ giaMot: 340_000 });
  });
});

describe('Nhập tồn kho ban đầu', () => {
  const dong = [
    { ma: 'PT-02', ten: 'Bugi Denso Iridium', kho: 'phu_tung', dvt: 'Cái', soLuong: 10_000, giaVon: 150_000 },
    { ma: 'PT-05', ten: 'Lọc dầu Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 6000, giaVon: 85_000 },
    { ma: 'SN-04', ten: 'Dầu bóng 2K', kho: 'son_go', dvt: 'Lít', soLuong: 2000, giaVon: 340_000 },
  ];

  it('báo lỗi từng dòng như bản vẽ', async () => {
    const [a, b, c] = dong as [object, object, object];
    expect(await loi('/kho/ton-dau', { dong: [{ ...a, soLuong: -10_000 }, { ...b, ma: 'PT-02' }, { ...c, giaVon: null }] })).toEqual({
      'dong.0.soLuong': 'Không nhập số âm', 'dong.1.ma': 'Trùng dòng 1', 'dong.2.giaVon': 'Nhập giá vốn, không biết thì nhập 0',
    });
    expect(await loi('/kho/ton-dau', { dong: [{ ...a, soLuong: 500 }] })).toEqual({ 'dong.0.soLuong': 'Cái, bộ, hộp là số tròn' });
  });

  it('ghi đúng 2.690.000 đ, quỹ, công nợ và lãi không đổi, nhập lại mã đã có thì chặn', async () => {
    expect(await t.lam(KT, '/kho/ton-dau', { dong })).toEqual({ soMatHang: 3, giaTri: 2_690_000 });
    const m = t.db.select().from(matHang).all();
    expect(m.map((x) => tonKho(t.db, x.id))).toEqual([10_000, 6000, 2000]);
    expect([t.db.select().from(soQuy).all(), t.db.select().from(congNo).all()]).toEqual([[], []]);
    expect(phatSinhLai()).toBe(0);
    expect(await loi('/kho/ton-dau', { dong: [dong[0]] })).toEqual({ 'dong.0.ma': 'PT-02 đang là bugi Denso Iridium' });
  });

  it('mã đã tạo mà chưa có phiếu thì vẫn nhập tồn được, giá vốn 0 thì cảnh báo', async () => {
    await t.lam(KT, '/mat-hang/luu', { ...dong[0], giaBan: 200_000, soLuong: undefined });
    expect(await canhBao('/kho/ton-dau', { dong: [{ ...dong[0], giaVon: 0 }] })).toEqual(['Bằng 0 thì lãi sẽ bị tính cao']);
    await t.lam(KT, '/kho/ton-dau', { dong: [dong[0]] });
    expect(t.db.select().from(matHang).all()).toHaveLength(1);
  });

  it('lưu nháp rồi ghi chính thức thì bản nháp mất', async () => {
    const { id } = await t.lam(KT, '/nhap/luu', { loai: 'ton_dau', ten: 'Tồn kho ban đầu, 3 dòng', duLieu: { dong } });
    expect(await t.xem(KT, '/nhap?loai=ton_dau')).toHaveLength(1);
    await t.lam(KT, '/kho/ton-dau', { nhapId: id, dong });
    expect(await t.xem(KT, '/nhap?loai=ton_dau')).toHaveLength(0);
  });
});

describe('Quỹ tiền', () => {
  it('thêm quỹ: báo đủ 6 lỗi như bản vẽ', async () => {
    await t.lam(KT, '/quy/them', VCB);
    expect(await loi('/quy/them', { loai: 'ngan_hang', ten: 'Vietcombank', soTaiKhoan: '2400-A5', tuNgay: '2027-12-31' })).toEqual({
      nganHang: 'Chọn ngân hàng', soTaiKhoan: 'Chỉ gồm chữ số', chuTaiKhoan: 'Nhập tên để in trên mã QR', soDuDau: 'Nhập 0 nếu tài khoản mới mở',
    });
    expect(await loi('/quy/them', { ...VCB, soTaiKhoan: '2400000000000', tuNgay: '2027-12-31' })).toEqual({ ten: 'Tên này đã có. Ví dụ: Vietcombank 2', tuNgay: 'Ngày này chưa tới' });
  });

  it('số dư ban đầu không tính vào doanh thu hay chi phí, tên chủ tài khoản thành chữ in hoa không dấu', async () => {
    const { id } = await t.lam(KT, '/quy/them', VCB);
    expect(soDuQuy(t.db, id)).toBe(96_200_000);
    expect(phatSinhLai()).toBe(0);
    expect((await t.xem(KT, '/danh-muc')).quy[0]).toMatchObject({ chuTaiKhoan: 'GARA CUONG DAT', soDu: 96_200_000 });
  });

  async function haiQuy() {
    const a = (await t.lam(KT, '/quy/them', TIEN_MAT)).id as number;
    const b = (await t.lam(KT, '/quy/them', VCB)).id as number;
    return [a, b] as const;
  }

  it('chuyển quỹ: báo lỗi như bản vẽ', async () => {
    const [a, b] = await haiQuy();
    expect(await loi('/quy/chuyen', { tuQuyId: a, denQuyId: a, soTien: 30_000_000, phi: -1, lyDo: '' })).toEqual({ denQuyId: 'Phải khác quỹ chuyển đi', phi: 'Phí không được âm', lyDo: 'Nhập lý do chuyển' });
    expect(await loi('/quy/chuyen', { tuQuyId: a, denQuyId: b, soTien: 30_000_000, lyDo: 'Nộp tiền mặt vào ngân hàng' })).toEqual({ soTien: 'Tiền mặt còn 27.850.000 đ, thiếu 2.150.000 đ' });
  });

  it('chuyển 20.000.000 đ: tiền mặt còn 7.850.000, Vietcombank 116.200.000, không có phiếu, không tính lãi', async () => {
    const [a, b] = await haiQuy();
    const kq = await t.lam(KT, '/quy/chuyen', { tuQuyId: a, denQuyId: b, soTien: 20_000_000, phi: 0, lyDo: 'Nộp tiền mặt vào ngân hàng' });
    expect(kq).toMatchObject({ so: 'CQ-001', tu: { ten: 'Tiền mặt', con: 7_850_000 }, den: { ten: 'Vietcombank', con: 116_200_000 } });
    expect(phatSinhLai()).toBe(0);
    const { dong } = await t.xem(KT, '/quy/dong-tien?thang=2026-12');
    expect(dong.filter((d: { phieu: string | null }) => d.phieu)).toEqual([]);
  });

  it('phí ngân hàng ghi riêng thành phiếu chi, vào chi phí. Kế toán hủy thì chờ duyệt, hủy xong quỹ về như cũ', async () => {
    const [a, b] = await haiQuy();
    const { id } = await t.lam(KT, '/quy/chuyen', { tuQuyId: b, denQuyId: a, soTien: 5_000_000, phi: 11_000, lyDo: 'Rút tiền mặt' });
    expect([soDuQuy(t.db, a), soDuQuy(t.db, b)]).toEqual([32_850_000, 91_189_000]);
    expect(phatSinhLai()).toBe(-11_000);
    const huy = { id, lyDo: 'Ghi nhầm số tiền' };
    const r = await t.goi(KT, '/quy/huy-chuyen', huy);
    expect([r.ma, r.nd.canDuyet]).toEqual([403, ['Hủy CQ-001, trả 5.000.000 đ từ Tiền mặt về Vietcombank. Lý do: Ghi nhầm số tiền.']]);
    expect(soDuQuy(t.db, a)).toBe(32_850_000);
    const { choDuyet } = await t.lam(KT, '/quy/huy-chuyen', huy, { duyet: { cho: true } });
    await t.lam('chu_gara', '/yeu-cau-duyet/duyet', { id: choDuyet });
    expect([soDuQuy(t.db, a), soDuQuy(t.db, b), phatSinhLai()]).toEqual([27_850_000, 96_200_000, 0]);
    expect((await t.goi('chu_gara', '/quy/huy-chuyen', huy)).nd.thongBao).toBe('CQ-001 đã hủy rồi');
  });

  it('còn tiền thì không ngừng dùng quỹ được', async () => {
    const [a] = await haiQuy();
    expect(await loi('/quy/sua', { id: a, loai: 'tien_mat', ten: 'Tiền mặt', hoatDong: false })).toEqual({ hoatDong: 'Tiền mặt còn 27.850.000 đ. Chuyển hết sang quỹ khác rồi mới ngừng dùng.' });
  });
});

describe('Nợ cũ khi bắt đầu dùng', () => {
  it('báo lỗi như bản vẽ', async () => {
    expect(await loi('/cong-no/no-dau', { soTien: 0, ngay: '2027-01-15', hanTra: '2026-11-01' })).toEqual({
      ben: 'Chọn khách nợ gara hay gara nợ nhà cung cấp', khachId: 'Chọn khách, hoặc thêm khách mới', soTien: 'Phải lớn hơn 0', hanTra: 'Trước ngày bắt đầu nợ',
    });
    const { id } = await t.lam(KT, '/khach/luu', { ten: 'A. Bình', dienThoai: '0900000310', loai: 'le' });
    expect(await loi('/cong-no/no-dau', { ben: 'khach', khachId: id, soTien: 1, ngay: '2027-01-15', hanTra: '2027-01-20' })).toEqual({ ngay: 'Ngày này chưa tới' });
  });

  it('khách nợ tăng 3.200.000, doanh thu không đổi, hủy thì hết nợ', async () => {
    const { khachId, xeId } = await t.lam(KT, '/khach-xe/them', { ...DUNG, ten: 'A. Bình', bienSo: '89A-477.20' });
    const { id } = await t.lam(KT, '/cong-no/no-dau', { ben: 'khach', khachId, xeId, soTien: 3_200_000, ngay: '2026-11-20', hanTra: '2027-01-20', ghiChu: 'Còn nợ tiền sơn xe tháng 11.' });
    expect(await t.xem(KT, '/cong-no')).toMatchObject([{ so: 'phai_thu', ten: 'A. Bình', bienSo: '89A-477.20', con: 3_200_000, hanTra: '2027-01-20' }]);
    expect(laiLoKy(t.db, '2020-01-01', '2030-12-31')).toMatchObject({ doanhThu: 0, laiRong: 0 });
    await t.lam('chu_gara', '/cong-no/huy-no-dau', { id, lyDo: 'Ghi nhầm số tiền' });
    expect(await t.xem(KT, '/cong-no')).toEqual([]);
  });
});

describe('Công thợ, gói mẫu, nhóm thu chi', () => {
  const VIEC = { ten: 'Sơn tai xe trước', nhom: 'son', donGia: 1_200_000, baoHanhThang: 6 };
  it('bảng giá công báo lỗi như bản vẽ', async () => {
    await t.lam(KT, '/cong-tho/luu', VIEC);
    expect(await loi('/cong-tho/luu', { ten: 'Sơn tai xe trước', donGia: 0, baoHanhThang: 72 })).toEqual({ nhom: 'Chọn nhóm', donGia: 'Phải lớn hơn 0', baoHanhThang: 'Nhập từ 0 đến 36 tháng' });
    expect(await loi('/cong-tho/luu', { ...VIEC, ten: 'son tai xe truoc' })).toEqual({ ten: 'Đã có việc này, giá 1.200.000 đ' });
  });

  it('gói mẫu 3 dòng ra 973.000 đ, món trong gói không xóa được', async () => {
    const { id: cong } = await t.lam(KT, '/cong-tho/luu', { ten: 'Thay dầu, lọc dầu', nhom: 'may', donGia: 150_000 });
    const { id: loc } = await t.lam(KT, '/mat-hang/luu', { ma: 'PT-05', ten: 'Lọc dầu Toyota Vios', kho: 'phu_tung', dvt: 'Cái', giaVon: 85_000, giaBan: 120_000 });
    const { id: dau } = await t.lam(KT, '/mat-hang/luu', { ma: 'PT-06', ten: 'Dầu máy, theo lít', kho: 'phu_tung', dvt: 'Lít', giaVon: 140_000, giaBan: 190_000 });
    const dong = [{ loai: 'dich_vu', congThoId: cong, soLuong: 1000, donGia: 150_000 }, { loai: 'hang_hoa', matHangId: loc, soLuong: 1000, donGia: 120_000 }, { loai: 'hang_hoa', matHangId: dau, soLuong: 3700, donGia: 190_000 }];
    expect(await loi('/goi-mau/luu', { ten: '', dong: [dong[0], { ...dong[1], matHangId: null }, { ...dong[2], soLuong: 0 }] })).toEqual({ ten: 'Nhập tên gói', 'dong.1.matHangId': 'Chọn mã hàng', 'dong.2.soLuong': 'Phải lớn hơn 0' });
    await t.lam(KT, '/goi-mau/luu', { ten: 'Bảo dưỡng 5.000 km, Vios', dongXe: 'Toyota Vios', nhacKm: 5000, dong });
    expect(t.nhatKy().at(-1)?.truocSau).toBe('Bảo dưỡng 5.000 km, Vios, 3 dòng, 973.000 đ');
    expect((await t.goi(KT, '/mat-hang/xoa', { id: loc })).nd.ma).toBe('CHUA_XOA_DUOC');
  });

  it('nhóm thu chi: chủ gara sửa, kế toán không, nhóm có sẵn không sửa được', async () => {
    expect((await t.goi(KT, '/nhom/luu', { ten: 'Quảng cáo', chieu: 'chi', mucBaoCao: 'chi_phi' })).ma).toBe(403);
    const r = await t.goi('chu_gara', '/nhom/luu', { ten: 'Ăn uống' });
    expect(r.nd.loi).toEqual({ chieu: 'Chọn thu hay chi', mucBaoCao: 'Chọn dòng báo cáo' });
    expect((await t.goi('chu_gara', '/nhom/luu', { ten: 'Ăn uống', chieu: 'chi', mucBaoCao: 'chi_phi' })).nd.loi).toEqual({ ten: 'Đã có nhóm này' });
    await t.lam('chu_gara', '/nhom/luu', { ten: 'Quảng cáo', chieu: 'chi', mucBaoCao: 'chi_phi', viDu: 'Biển hiệu, tờ rơi' });
    const ds = (await t.xem(KT, '/nhom?thang=2026-12')) as { id: number; ten: string; coSan: boolean }[];
    const san = ds.find((n) => n.ten === 'Trả nhà cung cấp');
    expect(san?.coSan).toBe(true);
    expect((await t.goi('chu_gara', '/nhom/luu', { id: san?.id, ten: 'Đổi tên', chieu: 'chi', mucBaoCao: 'chi_phi' })).nd.ma).toBe('CO_SAN');
  });
});

it('mọi việc của danh mục đều vào nhật ký với tên người làm', async () => {
  await t.lam(KT, '/khach-xe/them', DUNG);
  await t.lam(KT, '/quy/them', TIEN_MAT);
  expect(t.db.select().from(nhatKy).all().slice(-2).map((d) => [d.nguoi, d.viec, d.truocSau])).toEqual([
    ['Nguyễn Thị Hoa', 'Thêm khách và xe', 'A. Dũng, 89C-112.99, Toyota Vios'],
    ['Nguyễn Thị Hoa', 'Thêm quỹ', 'Tiền mặt, số dư ban đầu 27.850.000 đ từ 31/12/2026'],
  ]);
});

it('tải được file mẫu tồn kho, đúng thứ tự cột để dán lại', async () => {
  const r = await t.app.inject({ url: '/api/kho/mau-ton-dau', headers: { cookie: t.cookie.ke_toan as string } });
  expect([r.statusCode, r.headers['content-type']]).toEqual([200, KIEU_EXCEL]);
  const so = new Excel.Workbook();
  await so.xlsx.load(r.rawPayload as never);
  expect(so.worksheets[0]?.getRow(1).values).toEqual([undefined, ...COT_TON_DAU]);
  expect((await t.app.inject({ url: '/api/kho/mau-ton-dau' })).statusCode).toBe(401);
});
