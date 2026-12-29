import { describe, expect, it } from 'vitest';
import { tienBangChu } from './docSo.ts';
import { canMua, chuanHoaDon, docDoanHang, duBaoHang, giaVonMua, lechGia, sangDonViKho, tongPhieuMua, trungDong } from './muaHang.ts';
import { loiTheoO } from './quyTac/chung.ts';
import { QtNhanHang, QtPhieuMua, QtTraHangNcc, QtXuatKho } from './quyTac/muaKho.ts';

describe('Tính tiền phiếu mua', () => {
  it('MH-120: 2 cản, 2 đèn ra 3.740.000 đ', () => {
    expect(tongPhieuMua([{ soLuong: 2000, donGia: 1_250_000 }, { soLuong: 2000, donGia: 620_000 }])).toEqual({ tienHang: 3_740_000, giamGia: 0, vanChuyen: 0, tong: 3_740_000 });
  });
  it('Hóa đơn 0002841: 5 × 302.400, 8 × 162.000, 3 × 102.600 ra 3.115.800 đ', () => {
    expect(tongPhieuMua([{ soLuong: 5000, donGia: 302_400 }, { soLuong: 8000, donGia: 162_000 }, { soLuong: 3000, donGia: 102_600 }]).tong).toBe(3_115_800);
  });
  it('giảm giá trừ vào tiền hàng, vận chuyển cộng vào nợ nhưng không vào giá vốn', () => {
    expect(tongPhieuMua([{ soLuong: 2000, donGia: 1_000_000, giam: 1000 }], 50_000)).toEqual({ tienHang: 2_000_000, giamGia: 200_000, vanChuyen: 50_000, tong: 1_850_000 });
    expect(giaVonMua(1_000_000, 1000)).toBe(900_000);
  });
  it('mua 1 can 4 lít giá 1.360.000 đ thì kho tăng 4 lít, giá vốn 340.000 đ một lít', () => {
    expect(sangDonViKho(1000, 4000)).toBe(4000);
    expect(giaVonMua(1_360_000, 0, 4000)).toBe(340_000);
  });
});

describe('Cảnh báo giá lệch', () => {
  it('cao hơn 35%, thiếu số 0, thừa số 0, lệch ít thì thôi', () => {
    expect(lechGia(1_690_000, 1_250_000, 3000)?.cau).toBe('Cao hơn lần trước 35%');
    expect(lechGia(34_000, 340_000, 3000)?.cau).toBe('Lần trước 340.000. Thiếu số 0?');
    expect(lechGia(3_400_000, 340_000, 3000)?.cau).toBe('Lần trước 340.000. Thừa số 0?');
    expect(lechGia(1_250_000, 1_200_000, 3000)).toBeNull();
    expect(lechGia(500_000, 0, 3000)).toBeNull();
  });
});

describe('Hàng cần mua', () => {
  it('đủ mức tối thiểu và đủ cho xe đang chờ, mua theo can thì làm tròn lên', () => {
    expect(canMua(1000, 2000, 1000)).toBe(2000);
    expect(canMua(0, 1000, 1000)).toBe(2000);
    expect(canMua(2000, 4000, 0, 4000)).toBe(4000);
    expect(canMua(5000, 2000, 0)).toBe(0);
  });
});

describe('Gõ cả đoạn, chia thành từng dòng', () => {
  const hang = [
    { id: 1, ma: 'PT-05', ten: 'Lọc dầu Toyota Vios' },
    { id: 2, ma: 'PT-02', ten: 'Bugi Denso Iridium' },
    { id: 3, ma: 'SN-04', ten: 'Dầu bóng 2K' },
    { id: 4, ma: 'PT-01', ten: 'Cản trước Toyota Vios' },
  ];
  it('đọc đúng ví dụ trong bản vẽ', () => {
    expect(docDoanHang('10 lọc dầu vios 85k, 4 bugi denso 150k, 2 lít dầu bóng 340k', hang).map((d) => ({ matHangId: d.matHangId, soLuong: d.soLuong, donGia: d.donGia }))).toEqual([
      { matHangId: 1, soLuong: 10_000, donGia: 85_000 },
      { matHangId: 2, soLuong: 4000, donGia: 150_000 },
      { matHangId: 3, soLuong: 2000, donGia: 340_000 },
    ]);
  });
  it('đọc số lẻ, tiền có dấu chấm, triệu, mã hàng; tên lạ thì để trống chứ không đoán', () => {
    expect(docDoanHang('0,5 lít dầu bóng 340.000đ\n1 pt-01 1,25tr; 3 kính chắn gió 2tr', hang).map((d) => [d.matHangId, d.soLuong, d.donGia])).toEqual([[3, 500, 340_000], [4, 1000, 1_250_000], [null, 3000, 2_000_000]]);
  });
});

it('đọc số tiền bằng chữ', () => {
  expect(tienBangChu(3_740_000)).toBe('Ba triệu bảy trăm bốn mươi nghìn đồng');
  expect(tienBangChu(6_150_000)).toBe('Sáu triệu một trăm năm mươi nghìn đồng');
  expect(tienBangChu(2_650_000)).toBe('Hai triệu sáu trăm năm mươi nghìn đồng');
  expect(tienBangChu(1_005_021)).toBe('Một triệu không trăm linh năm nghìn không trăm hai mươi mốt đồng');
  expect(tienBangChu(15_000)).toBe('Mười lăm nghìn đồng');
  expect(tienBangChu(2_000_000_000)).toBe('Hai tỷ đồng');
  expect(tienBangChu(0)).toBe('Không đồng');
});

it('trùng mã trong phiếu, trùng số hóa đơn chỉ khác số 0 đứng đầu', () => {
  const dong = [{ matHangId: 1 }, { matHangId: 2 }, { matHangId: 1 }];
  expect([0, 1, 2].map((i) => trungDong(dong, i))).toEqual([3, null, null]);
  expect(chuanHoaDon('0000498')).toBe(chuanHoaDon(' 498 '));
  expect(chuanHoaDon('0')).toBe('0');
});

describe('Câu báo lỗi đúng bản vẽ', () => {
  const loi = (s: { safeParse: (v: unknown) => { success: boolean; error?: unknown } }, v: unknown) => {
    const kq = s.safeParse(v);
    return kq.success ? {} : loiTheoO(kq.error as never);
  };
  it('phiếu mua', () => {
    const dong = { matHangId: 1, dvt: 'Cái', soLuong: 1000, donGia: 1 };
    expect(loi(QtPhieuMua, { nccId: null, ngayDat: '2026-12-30', henGiao: '2026-12-29', soHoaDon: '512', ngayHoaDon: '2026-12-30', cachTra: 'ghi_no', hanTra: '2026-12-01', dong: [{ ...dong, soLuong: 0 }, { ...dong, soLuong: 1500 }, { ...dong, dvt: 'Lít', soLuong: 0, giam: 10_001 }] })).toEqual({
      nccId: 'Chọn nhà cung cấp, hoặc thêm mới',
      henGiao: 'Phải từ ngày đặt 30/12/2026 trở đi',
      hanTra: 'Hạn trả đang trước ngày hóa đơn',
      'dong.0.soLuong': 'Phải từ 1 trở lên',
      'dong.1.soLuong': 'Tính theo cái, nhập số tròn',
      'dong.2.soLuong': 'Phải lớn hơn 0',
      'dong.2.giam': 'Chỉ từ 0 đến 100%',
    });
    expect(loi(QtPhieuMua, { nccId: 1, ngayDat: '2026-12-30', henGiao: '2026-12-30', cachTra: 'ghi_no', dong: [dong] })).toEqual({ hanTra: 'Ghi nợ phải có hạn trả' });
  });
  it('nhận hàng', () => {
    expect(loi(QtNhanHang, { phieuMuaId: 1, ngay: '2026-12-30', nguoiNhanId: null, dong: [{ dongId: 1, thucNhan: 2000, loi: 1000, donGia: 620_000 }], tra: { kieu: 'ghi_no', hanTra: '2027-01-30' } })).toEqual({
      nguoiNhanId: 'Chọn người đã đếm hàng',
      'dong.0.loiGi': 'Ghi lỗi để đổi hàng với nhà cung cấp',
    });
  });
  it('trả hàng nhà cung cấp, xuất kho', () => {
    expect(loi(QtTraHangNcc, { phieuMuaId: 1, dongId: null, soLuong: 1000, lyDo: null, cachXuLy: null, ngay: '2026-12-31' })).toEqual({ dongId: 'Chọn hàng cần trả', lyDo: 'Chọn lý do trả', cachXuLy: 'Chọn đổi hàng, trừ nợ hoặc nhận lại tiền' });
    expect(loi(QtXuatKho, { nguoiNhanId: 1, dungCho: null, ngay: '2026-12-31', dong: [{ matHangId: 1, soLuong: 0 }] })).toEqual({ dungCho: 'Chọn xe, hoặc chọn Dùng chung', 'dong.0.soLuong': 'Nhập số lớn hơn 0, hoặc xóa dòng' });
  });
});

describe('dự báo hàng sắp hết', () => {
  const h = (con: number, dung: number, tc = {}) => duBaoHang({ con: con * 1000, dung: dung * 1000, toiThieu: 0, cho: 0, dangVe: 0, ...tc });
  it('số của bản vẽ: dầu bóng còn 2 lít, 30 ngày dùng 10 lít thì đủ 6 ngày, nên nhập 8 lít', () => {
    expect(h(2, 10)).toEqual({ ngayCon: 6, sapHet: true, nenNhap: 8000 });
    expect(h(6, 14)).toEqual({ ngayCon: 12, sapHet: true, nenNhap: 8000 });
  });
  it('xe đang chờ hết phần còn lại thì báo sắp hết. Đã đặt mua đủ thì không nhắc nhập thêm', () => {
    expect(h(1, 1, { cho: 1000, toiThieu: 2000 })).toEqual({ ngayCon: 0, sapHet: true, nenNhap: 2000 });
    expect(h(1, 1, { cho: 1000, toiThieu: 2000, dangVe: 2000 }).nenNhap).toBe(0);
  });
  it('hàng ít dùng, còn nhiều thì không nhắc. Chưa dùng lần nào thì không đoán ngày', () => {
    expect(h(10, 5)).toEqual({ ngayCon: 60, sapHet: false, nenNhap: 0 });
    expect(h(5, 0)).toEqual({ ngayCon: null, sapHet: false, nenNhap: 0 });
  });
});
