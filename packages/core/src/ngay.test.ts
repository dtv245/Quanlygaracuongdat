import { describe, expect, it } from 'vitest';
import { cachNgay, congNgay, congThang, cuoiThang, dinhDangLuc, dinhDangNgayDay, dinhDangThang, docNgay, gioCua, laNgay, lucCua, ngayCua, ngayTrongThang } from './ngay.ts';

describe('ngày giờ theo Asia/Ho_Chi_Minh', () => {
  it('17 giờ UTC đã sang ngày hôm sau ở Việt Nam', () => {
    expect(ngayCua(Date.parse('2026-12-31T16:59:59Z'))).toBe('2026-12-31');
    expect(ngayCua(Date.parse('2026-12-31T17:00:00Z'))).toBe('2027-01-01');
    expect(gioCua(Date.parse('2026-12-31T17:05:00Z'))).toBe('00:05');
    expect(lucCua('2026-12-31', '17:12')).toBe(Date.parse('2026-12-31T10:12:00Z'));
  });

  it('cộng ngày, cộng tháng qua cuối năm và năm nhuận', () => {
    expect(congNgay('2026-12-31', 1)).toBe('2027-01-01');
    expect(congNgay('2026-12-30', 31)).toBe('2027-01-30');
    expect(congThang('2026-12', 1)).toBe('2027-01');
    expect(congThang('2026-01', -1)).toBe('2025-12');
    expect(ngayTrongThang('2028-02')).toBe(29);
    expect(cuoiThang('2026-02')).toBe('2026-02-28');
    expect(cachNgay('2026-12-04', '2026-12-31')).toBe(27);
  });

  it('chỉ nhận ngày có thật', () => {
    expect(laNgay('2026-02-29')).toBe(false);
    expect(laNgay('2026-2-9')).toBe(false);
    expect(docNgay('31/12/2026')).toBe('2026-12-31');
    expect(docNgay('5/1/2027')).toBe('2027-01-05');
    expect(docNgay('31/11/2026')).toBeNull();
  });

  it('viết ngày bằng tiếng Việt', () => {
    expect(dinhDangNgayDay('2026-12-31')).toBe('Thứ Năm, 31/12/2026');
    expect(dinhDangThang('2026-12')).toBe('Tháng 12/2026');
    expect(dinhDangLuc(lucCua('2026-12-31', '17:12'))).toBe('31/12, 17:12');
  });
});
