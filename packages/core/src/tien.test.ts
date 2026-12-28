import { describe, expect, it } from 'vitest';
import { chiaLamTron, dinhDangPhanTram, dinhDangSoLuong, dinhDangTien, docSoLuong, docTien, nhanChia, phanTram, thanhTien } from './tien.ts';

describe('tiền là số nguyên, đơn vị đồng', () => {
  it('thành tiền một dòng bằng số lượng nhân đơn giá, trừ phần giảm', () => {
    expect(thanhTien(5000, 302_400)).toBe(1_512_000);
    expect(thanhTien(500, 340_000)).toBe(170_000);
    expect(thanhTien(3700, 190_000)).toBe(703_000);
    expect(thanhTien(1000, 1_620_000, 500)).toBe(1_539_000);
  });

  it('làm tròn đến đồng, đúng nửa đồng thì tròn lên, số âm đối xứng', () => {
    expect(thanhTien(500, 1)).toBe(1);
    expect(thanhTien(499, 1)).toBe(0);
    expect(thanhTien(-500, 1)).toBe(-1);
    expect(chiaLamTron(1n, 3n)).toBe(0);
    expect(chiaLamTron(-2n, 3n)).toBe(-1);
    expect(Object.is(chiaLamTron(-1n, 3n), 0)).toBe(true);
  });

  it('không sai số khi số rất lớn, vượt 2^53 trong lúc nhân', () => {
    expect(thanhTien(999_999_999, 999_999_999)).toBe(999_999_998_000_000);
    expect(() => thanhTien(1.5, 1000)).toThrow('Số lượng phải là số nguyên');
  });

  it('phần trăm và chia tỉ lệ', () => {
    expect(phanTram(1_620_000, 500)).toBe(81_000);
    expect(phanTram(3_650_000, 500)).toBe(182_500);
    expect(nhanChia(8_840_000, 265, 260)).toBe(9_010_000);
  });

  it('viết và đọc số tiền theo kiểu Việt Nam', () => {
    expect(dinhDangTien(1_539_000)).toBe('1.539.000 đ');
    expect(dinhDangTien(-81_000)).toBe('-81.000 đ');
    expect(dinhDangTien(0)).toBe('0 đ');
    expect(docTien('1.539.000 đ')).toBe(1_539_000);
    expect(docTien('450000')).toBe(450_000);
    expect(docTien('-620.000')).toBe(-620_000);
    for (const sai of ['', 'abc', '1,5', '1.53', '12.34.567']) expect(docTien(sai)).toBeNull();
  });
});

describe('số lượng lưu thành số nguyên nhân 1.000', () => {
  it('đọc và viết số lẻ', () => {
    expect(docSoLuong('0,5')).toBe(500);
    expect(docSoLuong('0.5')).toBe(500);
    expect(docSoLuong('3,7')).toBe(3700);
    expect(docSoLuong('1.234,5')).toBe(1_234_500);
    expect(docSoLuong('0.500')).toBe(500);
    expect(docSoLuong('8')).toBe(8000);
    for (const sai of ['', 'hai', '1,2345', '1,']) expect(docSoLuong(sai)).toBeNull();
    expect(dinhDangSoLuong(500)).toBe('0,5');
    expect(dinhDangSoLuong(8000)).toBe('8');
    expect(dinhDangSoLuong(1_234_500)).toBe('1.234,5');
    expect(dinhDangSoLuong(-1500)).toBe('-1,5');
    expect(dinhDangPhanTram(500)).toBe('5');
    expect(dinhDangPhanTram(1250)).toBe('12,5');
  });
});
