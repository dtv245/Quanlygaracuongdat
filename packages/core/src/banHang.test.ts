import { describe, expect, it } from 'vitest';
import { chamSoLe, chiaBaoHiem, congThangNgay, crc16, type DongBan, giaSauGiam, maVietQr, noiDungChuyenKhoan, quaHaiNgay, tienTraLai, tinGuiBaoGia, tongBan } from './index.ts';

const dv = (donGia: number, aiTra: 'bao_hiem' | 'khach' = 'khach'): DongBan => ({ loai: 'dich_vu', soLuong: 1000, donGia, aiTra });
const hh = (donGia: number, aiTra: 'bao_hiem' | 'khach' = 'khach', soLuong = 1000): DongBan => ({ loai: 'hang_hoa', soLuong, donGia, aiTra });
/** Báo giá BG-142 trong bản vẽ. */
const BG142 = [dv(900_000, 'bao_hiem'), dv(1_200_000, 'bao_hiem'), hh(1_800_000, 'bao_hiem'), hh(950_000, 'bao_hiem'), dv(350_000)];

describe('Tổng báo giá, đơn bán', () => {
  it('BG-001: 870.000 + 750.000, chiết khấu 5% ra 1.539.000 đ', () => {
    expect(tongBan([dv(870_000), hh(750_000)], 500)).toEqual({ congTho: 870_000, phuTung: 750_000, tienHang: 1_620_000, chietKhau: 81_000, tong: 1_539_000 });
  });
  it('BG-142: công thợ 2.450.000 đ, phụ tùng 2.750.000 đ, tổng 5.200.000 đ', () => {
    expect(tongBan(BG142)).toMatchObject({ congTho: 2_450_000, phuTung: 2_750_000, tong: 5_200_000 });
  });
  it('form báo giá trang 8: 3.650.000 đ, chiết khấu 5% còn 3.467.500 đ', () => {
    expect(tongBan([dv(900_000), hh(1_800_000), hh(950_000)], 500)).toMatchObject({ chietKhau: 182_500, tong: 3_467_500 });
  });
  it('giảm từng dòng rồi mới chiết khấu cả phiếu', () => {
    expect(tongBan([{ ...hh(120_000, 'khach', 3000), giam: 1000 }], 500)).toMatchObject({ tienHang: 324_000, chietKhau: 16_200, tong: 307_800 });
  });
});

describe('Chia tiền bảo hiểm và khách', () => {
  it('BG-142: bảo hiểm trả 4.350.000 đ, khách trả 850.000 đ gồm 500.000 đ tự trả và 350.000 đ cân chỉnh đèn', () => {
    expect(chiaBaoHiem(BG142, 0, 500_000)).toEqual({ tong: 5_200_000, khongTra: 350_000, phanBaoHiem: 4_850_000, tuTra: 500_000, baoHiem: 4_350_000, khach: 850_000 });
  });
  it('khách bỏ việc cân chỉnh đèn: bảo hiểm vẫn trả 4.350.000 đ, khách trả 500.000 đ', () => {
    expect(chiaBaoHiem(BG142.slice(0, 4), 0, 500_000)).toMatchObject({ tong: 4_850_000, baoHiem: 4_350_000, khach: 500_000 });
  });
  it('hai phần luôn cộng lại đúng bằng tổng, kể cả khi chiết khấu ra số lẻ', () => {
    for (const ck of [0, 333, 500, 1250, 9999]) {
      for (const muc of [0, 1, 500_000, 9_000_000]) {
        const c = chiaBaoHiem([dv(333_333, 'bao_hiem'), hh(77_777), hh(1_000_001, 'bao_hiem', 1500)], ck, muc);
        expect(c.baoHiem + c.khach).toBe(c.tong);
        expect(c.baoHiem).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('Trả hàng', () => {
  it('trả từng cái một cộng lại đúng bằng tiền cả dòng', () => {
    const d = { soLuong: 3000, donGia: 333_333, giam: 700 };
    const lan = [0, 1000, 2000].map((da) => tienTraLai(d, 333, da, 1000));
    expect(lan.reduce((a, b) => a + b, 0)).toBe(tienTraLai(d, 333, 0, 3000));
  });
  it('trả 1 đèn sương mù giá 950.000 đ', () => expect(tienTraLai({ soLuong: 1000, donGia: 950_000 }, 0, 0, 1000)).toBe(950_000));
});

describe('Bảo hành, đơn vị, giá sau giảm', () => {
  it.each([['2026-12-31', 6, '2027-06-30'], ['2026-12-31', 3, '2027-03-31'], ['2026-11-30', 3, '2027-02-28'], ['2027-11-30', 3, '2028-02-29']])('%s cộng %i tháng là %s', (a, n, b) => expect(congThangNgay(a, n)).toBe(b));
  it('việc tính theo lần là số tròn, theo giờ thì cho số lẻ', () => {
    expect([chamSoLe('dich_vu', 'Lần'), chamSoLe('dich_vu', 'Giờ'), chamSoLe('hang_hoa', 'Cái'), chamSoLe('hang_hoa', 'Lít')]).toEqual([false, true, false, true]);
  });
  it('giảm dòng 10% rồi chiết khấu 5%', () => expect(giaSauGiam(1_000_000, 1000, 500)).toBe(855_000));
});

describe('Chuyển khoản, lời nhắn', () => {
  it('mã VietQR đúng cấu trúc và mã kiểm tra', () => {
    expect(crc16('123456789')).toBe('29B1');
    expect(crc16('00020101021238530010A0000007270123000697041601092576788590208QRIBFTTA5303704540410005802VN62150811Chuyen tien6304')).toBe('BBB8');
    const than = '00020101021238540010A00000072701240006970436011012345678900208QRIBFTTA530370454065000005802VN62180814BH142 89C112996304';
    // Chuỗi mẫu trong tài liệu VietQR của NAPAS, bốn ký tự cuối là mã kiểm tra.
    expect(crc16('00020101021238570010A00000072701270006970403011300110123456780208QRIBFTTA530370454061800005802VN62340107NPS68690819thanh toan don hang6304')).toBe('2E2E');
    expect(maVietQr({ bin: '970436', soTaiKhoan: '1234567890', soTien: 500_000, noiDung: 'BH142 89C11299' })).toBe(than + crc16(than));
  });
  it('nội dung chuyển khoản', () => expect(noiDungChuyenKhoan('BH-142', '89C-112.99')).toBe('BH142 89C11299'));
  it('lời nhắn không có giá vốn, có phần khách trả', () => {
    expect(tinGuiBaoGia({ ten: 'A. Dũng', so: 'BG-142', bienSo: '89C-112.99', tong: 5_200_000, phanKhach: 850_000, hieuLuc: '2027-01-15', tenGara: 'Gara Cường Đạt' })).toBe(
      'Chào A. Dũng, gara Cường Đạt gửi báo giá BG-142 cho xe 89C-112.99.\nTổng 5.200.000 đ, trong đó phần của anh/chị là 850.000 đ.\nBáo giá có hiệu lực đến 15/01/2027. Anh/chị trả lời giúp gara đồng ý hoặc cần đổi mục nào.',
    );
  });
  it('gửi ngày 29/12 thì ngày 31/12 nhắc', () => expect([quaHaiNgay('2026-12-29', '2026-12-31'), quaHaiNgay('2026-12-30', '2026-12-31')]).toEqual([true, false]));
});
