import { describe, expect, it } from 'vitest';
import { chiaTuoiNo, denLucNhac, kyDauTien, kyDungLai, kyToi, lyDoChamTra, ngayCuaKy, thuaSo0, tinNhacNo, vietKy, vietLap } from './thuChi.ts';

describe('kỳ trả của khoản định kỳ', () => {
  it('tháng ngắn thì lấy ngày cuối tháng', () => {
    expect(['2026-12', '2027-02', '2028-02', '2027-04'].map((k) => ngayCuaKy(k, 31))).toEqual(['2026-12-31', '2027-02-28', '2028-02-29', '2027-04-30']);
    expect(ngayCuaKy('2027-02', 5)).toBe('2027-02-05');
  });
  it('kỳ đầu là tháng này nếu ngày trả chưa qua, không thì tháng sau', () => {
    expect(kyDauTien('2026-12-31', 5)).toBe('2027-01');
    expect(kyDauTien('2026-12-31', 31)).toBe('2026-12');
    expect(kyDauTien('2026-12-05', 5)).toBe('2026-12');
  });
  it('kỳ tới là kỳ sớm nhất chưa có phiếu, đúng nhịp tháng, quý, năm', () => {
    expect(kyToi({ kyDau: '2026-11', lapLai: 'thang' }, new Set(['2026-11', '2026-12']))).toBe('2027-01');
    // Hủy phiếu tháng 11 thì tháng 11 lại chưa trả.
    expect(kyToi({ kyDau: '2026-11', lapLai: 'thang' }, new Set(['2026-12']))).toBe('2026-11');
    expect(kyToi({ kyDau: '2026-11', lapLai: 'quy' }, new Set(['2026-11']))).toBe('2027-02');
    expect(kyToi({ kyDau: '2026-06', lapLai: 'nam' }, new Set(['2026-06']))).toBe('2027-06');
    expect(kyDungLai({ kyDau: '2026-01', lapLai: 'quy', ngayTra: 5 }, '2026-08-10')).toBe('2026-10');
  });
  it('nhắc trước đúng số ngày, tạm dừng hoặc hẹn mai thì thôi', () => {
    const d = { hoatDong: true, ngay: '2027-01-05', nhacTruoc: 5, nhacTu: null };
    expect([denLucNhac(d, '2026-12-30'), denLucNhac(d, '2026-12-31'), denLucNhac(d, '2027-01-20')]).toEqual([false, true, true]);
    expect([denLucNhac({ ...d, nhacTu: '2027-01-01' }, '2026-12-31'), denLucNhac({ ...d, hoatDong: false }, '2027-01-05')]).toEqual([false, false]);
  });
  it('viết ra câu như bản vẽ', () => {
    expect([vietLap({ lapLai: 'thang', ngayTra: 5, kyDau: '2027-01' }), vietLap({ lapLai: 'thang', ngayTra: 31, kyDau: '2027-01' }), vietLap({ lapLai: 'nam', ngayTra: 5, kyDau: '2027-06' })]).toEqual(['Ngày 05 hằng tháng', 'Cuối tháng', 'Ngày 05/06 hằng năm']);
    expect([vietKy('2026-12', 'thang'), vietKy('2026-12', 'nam')]).toEqual(['tháng 12', 'năm 2026']);
  });
});

describe('công nợ khách', () => {
  it('chia nợ theo số ngày quá hạn: 30 ngày vẫn là dưới 30, 31 ngày là trên 30', () => {
    const k = (con: number, hanTra: string | null) => ({ con, hanTra });
    const t = chiaTuoiNo([k(1_800_000, '2026-12-19'), k(4_350_000, '2027-01-15'), k(100, '2026-12-01'), k(10, '2026-11-30'), k(5, null), k(0, '2026-01-01'), k(7, '2026-12-31')], '2026-12-31');
    expect([t.chuaDenHan.tong, t.duoi30.tong, t.tren30.tong]).toEqual([4_350_012, 1_800_100, 10]);
    expect(t.tatCa.tong).toBe(t.chuaDenHan.tong + t.duoi30.tong + t.tren30.tong);
  });
  it('đoán gõ thừa số 0', () => {
    expect([thuaSo0(26_500_000, 2_650_000), thuaSo0(2_700_000, 2_650_000), thuaSo0(500_000_000, 2_650_000)]).toEqual([true, false, false]);
  });
  it('tin nhắc nợ có số tiền, đơn, biển số, hạn trả như bản vẽ', () => {
    const d = { so: 'BH-02', bienSo: '89C-112.99', con: 1_800_000, hanTra: '2026-12-19' };
    expect(tinNhacNo({ don: [d], tenGara: 'Gara Cường Đạt', baoHiem: true })).toBe('Chào anh chị, gara Cường Đạt xin nhắc khoản 1.800.000 đ của đơn BH-02, xe 89C-112.99, hạn ngày 19/12/2026.\nNếu hồ sơ còn thiếu giấy tờ, anh chị báo giúp gara để bổ sung.');
    expect(tinNhacNo({ don: [d, { ...d, so: 'BH-142', con: 4_350_000 }], tenGara: 'Gara Cường Đạt', baoHiem: false })).toContain('xin nhắc 2 khoản, tổng 6.150.000 đ:\n- 1.800.000 đ của đơn BH-02');
  });
  it('chỉ nói lý do chậm trả khi đơn đã quá hạn và hồ sơ còn thiếu', () => {
    const d = { so: 'BH-02', hanTra: '2026-12-19', con: 1_800_000, thieu: ['Biên bản giám định'] };
    expect(lyDoChamTra([d], 'Bảo Việt', '2026-12-31')?.cau).toBe('Đơn BH-02 chưa có biên bản giám định, có thể vì vậy Bảo Việt chưa chuyển tiền. Bổ sung giấy này trước rồi nhắc lại.');
    expect([lyDoChamTra([{ ...d, thieu: [] }], 'Bảo Việt', '2026-12-31'), lyDoChamTra([d], 'Bảo Việt', '2026-12-19'), lyDoChamTra([{ ...d, thieu: null }], 'Bảo Việt', '2026-12-31')]).toEqual([null, null, null]);
  });
});
