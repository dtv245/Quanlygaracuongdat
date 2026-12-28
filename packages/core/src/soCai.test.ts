import { describe, expect, it } from 'vitest';
import { chiaTien, congPhatSinh, cong, giaBanGoiY, phanTram, thanhTien, tinhLaiLo, tinhLuong } from './index.ts';

describe('Số mẫu trong kế hoạch', () => {
  it('Báo giá BG-001: 870.000 + 750.000, chiết khấu 5% ra 1.539.000', () => {
    const tong = 870_000 + 750_000;
    expect(tong - phanTram(tong, 500)).toBe(1_539_000);
  });
  it('Hóa đơn 0002841: 5 × 302.400, 8 × 162.000, 3 × 102.600 ra 3.115.800', () => {
    expect(cong([[5000, 302_400], [8000, 162_000], [3000, 102_600]] as const, ([sl, gia]) => thanhTien(sl, gia))).toBe(3_115_800);
  });
  it('Lương Cường 9.940.000', () => {
    expect(tinhLuong({ luongThang: 9_360_000, soCong: 26_000, cong: [1_580_000], daUng: 1_000_000 }).conNhan).toBe(9_940_000);
  });
  it('Lương Nam 10.105.000', () => {
    expect(tinhLuong({ luongThang: 8_840_000, soCong: 26_500, cong: [1_095_000] }).conNhan).toBe(10_105_000);
  });
  it('Lương Hoa 9.110.000', () => {
    expect(tinhLuong({ luongThang: 7_800_000, soCong: 27_000, cong: [1_010_000] }).conNhan).toBe(9_110_000);
  });
  it('Bảo Việt trả 4.000.000: BH-02 hết nợ, BH-142 còn 2.150.000', () => {
    const con = [1_800_000, 4_350_000];
    const { chia, thua } = chiaTien(4_000_000, con);
    expect(chia).toEqual([1_800_000, 2_200_000]);
    expect(con.map((c, i) => c - (chia[i] as number))).toEqual([0, 2_150_000]);
    expect(thua).toBe(0);
  });
});

describe('Lương', () => {
  it('ứng quá thì tháng này nhận 0, phần thừa sang tháng sau', () => {
    expect(tinhLuong({ luongThang: 7_800_000, soCong: 5000, daUng: 2_000_000 })).toMatchObject({ theoCong: 1_500_000, conNhan: 0, ungTru: 1_500_000, ungConLai: 500_000 });
  });
  it('khoản trừ làm giảm chi phí lương', () => {
    expect(tinhLuong({ luongThang: 7_800_000, soCong: 26_000, cong: [300_000], tru: [100_000] }).chiPhi).toBe(8_000_000);
  });
});

describe('Lãi lỗ từ ba sổ', () => {
  it('Xe 89C-112.99: 4.850.000 − 1.870.000 − 470.000 ra 2.510.000', () => {
    const p = congPhatSinh({
      quy: [{ mucBaoCao: 'khong', soTien: 500_000 }],
      kho: [{ loai: 'ban', giaTri: -1_870_000 }, { loai: 'xuat_xuong', giaTri: -470_000 }, { loai: 'mua', giaTri: 3_740_000 }],
      no: [{ loai: 'ban', soTien: 4_850_000 }, { loai: 'thu', soTien: -500_000 }],
    });
    expect(tinhLaiLo(p).laiRong).toBe(2_510_000);
  });
  it('trả nhà cung cấp, ứng lương, trả lương không trừ vào lãi', () => {
    const p = congPhatSinh({ quy: [{ mucBaoCao: 'khong', soTien: -13_000_000 }], kho: [], no: [{ loai: 'tra', soTien: -5_000_000 }, { loai: 'ung', soTien: 1_000_000 }] });
    expect(tinhLaiLo(p).laiRong).toBe(0);
  });
  it('mỗi mục vào đúng dòng báo cáo, đúng dấu', () => {
    const p = congPhatSinh(
      {
        quy: [{ mucBaoCao: 'chi_phi', soTien: -3_180_000 }, { mucBaoCao: 'thu_khac', soTien: 350_000 }],
        kho: [{ loai: 'kiem_ke', giaTri: -490_000 }, { loai: 'khach_tra', giaTri: 620_000 }],
        no: [{ loai: 'giu_coc', soTien: -420_000 }, { loai: 'giam_no', soTien: -150_000 }, { loai: 'van_chuyen', soTien: 200_000 }, { loai: 'khach_tra_hang', soTien: -950_000 }],
      },
      1_000_000,
    );
    expect(p).toEqual({ doanhThu: -950_000, giaVon: -620_000, chiPhi: 3_380_000, thuKhac: 770_000, haoHut: 640_000, luong: 1_000_000 });
    expect(tinhLaiLo(p).laiRong).toBe(-950_000 + 620_000 - 3_380_000 - 1_000_000 + 770_000 - 640_000);
  });
});

it('giá bán gợi ý nhân 1,3 rồi làm tròn lên 1.000 đ', () => {
  expect(giaBanGoiY(620_000, 1300)).toBe(806_000);
  expect(giaBanGoiY(85_000, 1300)).toBe(111_000);
  expect(giaBanGoiY(0, 1300)).toBe(0);
});
it('tiền nhiều hơn tổng nợ thì báo phần thừa', () => {
  expect(chiaTien(7_000_000, [1_800_000, 4_350_000])).toEqual({ chia: [1_800_000, 4_350_000], thua: 850_000 });
});
