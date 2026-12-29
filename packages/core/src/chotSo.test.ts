import { describe, expect, it } from 'vitest';
import { giaiThichChi, giaiThichLai, phanTramDoi, timKhoanQuen, tongDem, vachBieuDo } from './chotSo.ts';
import { loiTheoO } from './quyTac/chung.ts';
import { CAU_CHOT, QtXuatExcel } from './quyTac/chotSo.ts';

describe('đếm két', () => {
  it('đúng bảng mệnh giá trong bản vẽ: 27.650.000 đ', () => {
    expect(tongDem({ 500_000: 40, 200_000: 25, 100_000: 18, 50_000: 12, 20_000: 10, 10_000: 5 })).toBe(27_650_000);
    expect(tongDem({})).toBe(0);
  });
  it('câu báo két thiếu, két thừa', () => {
    expect(CAU_CHOT.lech(-200_000)).toBe('Két thiếu 200.000 đ, ghi lý do');
    expect(CAU_CHOT.lech(50_000)).toBe('Két thừa 50.000 đ, ghi lý do');
  });
});

describe('khoản chi hay có mà hôm nay chưa ghi', () => {
  const com = (ngay: number, soTien = 200_000) => ({ ngay: `2026-12-${ngay}`, noiDung: `Tiền cơm thợ ngày ${ngay}/12`, soTien });
  const lat = [com(26), com(28), com(29), com(30), { ngay: '2026-12-30', noiDung: 'Mua giấy ráp', soTien: 450_000 }];
  it('ngày nào cũng có tiền cơm thợ mà hôm nay chưa có', () => {
    expect(timKhoanQuen('2026-12-31', lat, 200_000)).toEqual({ noiDung: 'Tiền cơm thợ', soTien: 200_000, soNgay: 4, tongNgay: 4 });
  });
  it('hôm nay đã ghi rồi, hoặc chưa đủ thành thói quen thì không gợi ý', () => {
    expect(timKhoanQuen('2026-12-31', [...lat, { ngay: '2026-12-31', noiDung: 'Tiền cơm thợ', soTien: 200_000 }], 200_000)).toBeNull();
    expect(timKhoanQuen('2026-12-31', [com(29), com(30)], 200_000)).toBeNull();
    expect(timKhoanQuen('2026-12-31', [], 200_000)).toBeNull();
  });
});

describe('so với kỳ trước', () => {
  it('phần trăm viết như bản vẽ', () => {
    expect(phanTramDoi(154_600_000, 143_500_000)).toBe('+7,7%');
    expect(phanTramDoi(84_500_000, 118_200_000)).toBe('-28,5%');
    expect(phanTramDoi(5_000_000, 5_000_000)).toBe('0%');
    expect(phanTramDoi(1, 0)).toBeNull();
    // Lỗ ít hơn tháng trước là tốt lên.
    expect(phanTramDoi(-50, -100)).toBe('+50,0%');
  });
  it('lãi tháng 12 tăng 1.675.000 đ vì đâu', () => {
    const muc = [
      { ten: 'Doanh thu phụ tùng', nay: 58_200_000, truoc: 52_500_000, dau: 1 as const },
      { ten: 'Doanh thu dịch vụ', nay: 96_400_000, truoc: 91_000_000, dau: 1 as const },
      { ten: 'Giá vốn', nay: 41_300_000, truoc: 38_700_000, dau: -1 as const },
      { ten: 'Lương nhân viên', nay: 57_075_000, truoc: 51_200_000, dau: -1 as const },
    ];
    expect(giaiThichLai(41_375_000, 39_700_000, muc, 'tháng 11')).toBe('Lãi tăng 1.675.000 đ so với tháng 11. Nguyên nhân chính là doanh thu phụ tùng tăng 5.700.000 đ và doanh thu dịch vụ tăng 5.400.000 đ, trong khi lương nhân viên tăng 5.875.000 đ.');
    expect(giaiThichLai(10, 10, muc, 'tháng 11')).toBe('Lãi bằng tháng 11.');
  });
  it('chi tháng 12 tăng 3.950.000 đ vì đâu', () => {
    const nhom = [{ ten: 'Trả nhà cung cấp', nay: 38_600_000, truoc: 36_200_000 }, { ten: 'Lương tháng trước', nay: 47_200_000, truoc: 46_100_000 }, { ten: 'Ứng lương', nay: 3_500_000, truoc: 4_000_000 }];
    expect(giaiThichChi(104_150_000, 100_200_000, nhom, 'tháng 12')).toBe('Chi tháng 12 tăng 3.950.000 đ. Phần lớn là trả nhà cung cấp, tăng 2.400.000 đ, và lương tháng trước, tăng 1.100.000 đ.');
  });
});

it('vạch trục của biểu đồ là số tròn và phủ hết cột cao nhất', () => {
  expect(vachBieuDo(9_039_000)).toEqual([0, 2e6, 4e6, 6e6, 8e6, 10e6]);
  expect(vachBieuDo(154_600_000)).toEqual([0, 50e6, 100e6, 150e6, 200e6]);
  expect(vachBieuDo(0)).toEqual([0, 1]);
});

it('xuất Excel: chưa chọn phần, ngày ngược, chưa chọn giá vốn', () => {
  const kq = QtXuatExcel.safeParse({ phan: [], tu: '2026-12-31', den: '2026-12-01', giaVon: null });
  expect(kq.success ? {} : loiTheoO(kq.error)).toEqual({ phan: 'Chọn ít nhất 1 phần', den: 'Trước ngày bắt đầu 31/12/2026', giaVon: 'Chọn Có hoặc Không' });
});
