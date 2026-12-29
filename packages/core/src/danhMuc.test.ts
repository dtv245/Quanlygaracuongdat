import { describe, expect, it } from 'vitest';
import { bienGanGiong, chuanBienSo, docDanTonDau, ganGiong, khopTim } from './index.ts';

describe('Biển số', () => {
  it.each([
    ['89c 11299', '89C-112.99'], ['89C-112.99', '89C-112.99'], ['30g77108', '30G-771.08'], ['29LD-1234', '29LD-1234'],
    ['89C-112', null], ['C89-11299', null], ['', null], ['89C-1129999', null],
  ])('%s thành %s', (vao, ra) => expect(chuanBienSo(vao)).toBe(ra));
});

describe('Biển gần giống', () => {
  const ds = [{ bienSo: '89C-112.99' }, { bienSo: '29LD-1234' }];
  it.each([
    ['89C-112.69', '89C-112.99'], ['89D-112.99', '89C-112.99'], ['89C-112.99', null], ['89C-112.66', null], ['89C-1199', '89C-112.99'], ['29LD-123.45', '29LD-1234'],
    ['89C-9911', null], ['30G-771.08', null],
  ])('%s gần với %s', (vao, ra) => expect(bienGanGiong(vao, ds)?.bienSo ?? null).toBe(ra));
});

describe('Dán tồn kho từ Excel', () => {
  it('bỏ dòng tiêu đề, dòng trống, đọc số kiểu Việt và kiểu Anh', () => {
    const chu = 'Mã hàng\tTên hàng\tKho\tĐơn vị tính\tSố lượng\tGiá vốn\r\npt-02\tBugi Denso Iridium\tPhụ tùng\tcái\t10\t150.000\r\n\t\t\t\t\t\r\nSN-04\tDầu bóng 2K\tKho Sơn Gò\tLít\t2,5\t340,000\n';
    expect(docDanTonDau(chu)).toEqual([
      { ma: 'PT-02', ten: 'Bugi Denso Iridium', kho: 'phu_tung', dvt: 'Cái', soLuong: 10_000, giaVon: 150_000 },
      { ma: 'SN-04', ten: 'Dầu bóng 2K', kho: 'son_go', dvt: 'Lít', soLuong: 2500, giaVon: 340_000 },
    ]);
  });
  it('ô không phải số thì để trống cho người dùng sửa, không tự đoán', () => {
    expect(docDanTonDau('PT-02\tBugi\tkhác\t\tmười\tkhông rõ')).toEqual([{ ma: 'PT-02', ten: 'Bugi', kho: null, dvt: null, soLuong: null, giaVon: null }]);
  });
});

it('tìm không cần gõ dấu, bỏ gạch và chấm của biển số', () => {
  expect(khopTim('89C-112.99 Anh Dũng', '11299 dung')).toBe(true);
  expect(khopTim('89C-112.99 Anh Dũng', 'hung')).toBe(false);
});

it('hai tên hàng gần giống', () => {
  expect(ganGiong('Cản trước Toyota Vios', 'can truoc vios')).toBe(true);
  expect(ganGiong('Cản trước Toyota Vios', 'Cản sau Toyota Vios')).toBe(false);
});
