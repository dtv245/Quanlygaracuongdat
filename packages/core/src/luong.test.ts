import { describe, expect, it } from 'vitest';
import { docCauChamCong, keCauChamCong } from './chamCong.ts';
import { chiaLuongTheoNgay, congCuaNgay, luongTheoCong, tienKhoan, ungCuaThang } from './luong.ts';
import { QtSuaOLuong } from './quyTac/luong.ts';

const XUONG = ['Nguyễn Văn Cường', 'Trần Văn Đạt', 'Lê Hữu Nam', 'Phạm Văn Hải', 'Đỗ Quang Minh', 'Nguyễn Thị Hoa'].map((ten, i) => ({ id: i + 1, ten }));
const doc = (cau: string, homNay = '2026-12-31', nguoi = XUONG) => docCauChamCong(cau, nguoi, homNay);
const loai = (cau: string) => doc(cau).dong.map((d) => d.loai);

describe('chấm công bằng một câu', () => {
  it('Hôm nay Hải nghỉ, còn lại đi đủ', () => {
    for (const cau of ['Hôm nay Hải nghỉ, còn lại đi đủ', 'hom nay hai nghi con lai di du', 'Hải nghỉ phép những người còn lại đi làm đầy đủ.']) {
      expect(doc(cau)).toMatchObject({ ngay: '2026-12-31', loi: null, conLai: 'ca_ngay' });
      expect(loai(cau)).toEqual(['ca_ngay', 'ca_ngay', 'ca_ngay', 'nghi', 'ca_ngay', 'ca_ngay']);
    }
  });
  it('đọc lại điều máy hiểu trước khi lưu', () => {
    const ke = (cau: string) => keCauChamCong(doc(cau), XUONG);
    expect(ke('Hôm nay Hải nghỉ, còn lại đi đủ')).toBe('ngày 31/12, Phạm Văn Hải nghỉ, 5 người còn lại làm cả ngày');
    expect(ke('hôm qua cả xưởng đi đủ')).toBe('ngày 30/12, cả 6 người làm cả ngày');
    expect(ke('Nam làm nửa ngày')).toBe('ngày 31/12, Lê Hữu Nam làm nửa ngày');
  });
  it('nhiều người, nửa ngày, ngày khác', () => {
    expect(loai('Đạt, Minh nghỉ, Nam làm nửa ngày, còn lại đi đủ')).toEqual(['ca_ngay', 'nghi', 'nua_ngay', 'ca_ngay', 'nghi', 'ca_ngay']);
    expect(doc('hom qua hai va minh nghi').dong).toEqual([{ nhanVienId: 4, loai: 'nghi' }, { nhanVienId: 5, loai: 'nghi' }]);
    expect(doc('hôm qua Hải nghỉ').ngay).toBe('2026-12-30');
    expect(doc('Ngày 18/12 Nam nghỉ nửa ngày')).toMatchObject({ ngay: '2026-12-18', dong: [{ nhanVienId: 3, loai: 'nua_ngay' }] });
    expect(doc('31/12 Hải nghỉ', '2027-01-02').ngay).toBe('2026-12-31');
    expect(loai('Hôm nay cả xưởng đi đủ')).toEqual(Array(6).fill('ca_ngay'));
  });
  it('tên giống chữ thường: Lâm khác làm', () => {
    const nguoi = [...XUONG, { id: 7, ten: 'Vũ Tùng Lâm' }];
    expect(doc('Lâm nghỉ, còn lại đi làm', '2026-12-31', nguoi)).toMatchObject({ loi: null, conLai: 'ca_ngay' });
    expect(doc('lam nghi', '2026-12-31', nguoi).dong).toEqual([{ nhanVienId: 7, loai: 'nghi' }]);
    expect(doc('Hải làm nửa ngày', '2026-12-31', nguoi).dong).toEqual([{ nhanVienId: 4, loai: 'nua_ngay' }]);
  });
  it('không hiểu thì nói rõ, không đoán', () => {
    expect(doc('Hôm nay Tuấn nghỉ').loi).toBe('Chưa hiểu chữ "tuấn". Ví dụ: Hôm nay Hải nghỉ, còn lại đi đủ.');
    for (const cau of ['', 'Hôm nay nghỉ', 'Hôm nay Hải', 'Hải nghỉ, còn lại']) expect(doc(cau)).toMatchObject({ dong: [], loi: 'Ghi rõ ai nghỉ, ai đi làm. Ví dụ: Hôm nay Hải nghỉ, còn lại đi đủ.' });
    expect(doc('Hải nghỉ, Hải đi đủ').loi).toContain('Phạm Văn Hải bị ghi hai lần khác nhau');
    expect(doc('30/02 Hải nghỉ').loi).toBe('Không có ngày này');
    const hai = [...XUONG, { id: 7, ten: 'Vũ Đình Hải' }];
    expect(doc('Hải nghỉ', '2026-12-31', hai).loi).toBe('Có 2 người tên Hải. Ghi rõ cả họ tên.');
    expect(doc('Phạm Văn Hải nghỉ', '2026-12-31', hai).dong).toEqual([{ nhanVienId: 4, loai: 'nghi' }]);
  });
});

describe('công của một ngày', () => {
  it('chủ nhật 27/12: cả ngày 1,5 công, nửa ngày 0,75 công, nghỉ 0 công', () => {
    expect(congCuaNgay('2026-12-27', 'ca_ngay', 500)).toEqual({ soCong: 1500, congThem: 500 });
    expect(congCuaNgay('2026-12-27', 'nua_ngay', 500)).toEqual({ soCong: 750, congThem: 250 });
    expect(congCuaNgay('2026-12-27', 'nghi', 500)).toEqual({ soCong: 0, congThem: 0 });
  });
  it('thứ Hai đến thứ Bảy giữ như cũ: 1 công và 0,5 công', () => {
    for (const d of [21, 22, 23, 24, 25, 26]) {
      expect(congCuaNgay(`2026-12-${d}`, 'ca_ngay', 500)).toEqual({ soCong: 1000, congThem: 0 });
      expect(congCuaNgay(`2026-12-${d}`, 'nua_ngay', 500)).toEqual({ soCong: 500, congThem: 0 });
    }
  });
  it('lương 7.800.000 đ: một chủ nhật cả ngày được 450.000 đ, nửa ngày được 225.000 đ', () => {
    expect(luongTheoCong(7_800_000, 1500)).toBe(450_000);
    expect(luongTheoCong(7_800_000, 750)).toBe(225_000);
  });
  it('sửa tay ngày công: nhận số lẻ 0,25 của chủ nhật, tháng 31 ngày có 5 chủ nhật làm đủ là 33,5 công', () => {
    const sua = (giaTri: number) => QtSuaOLuong.safeParse({ nhanVienId: 1, thang: '2026-12', o: 'cong', khoanId: null, giaTri }).success;
    expect([26_750, 27_500, 33_500].map(sua)).toEqual([true, true, true]);
    expect([26_200, 33_750].map(sua)).toEqual([false, false]);
  });
});

describe('khoản lương', () => {
  it('ăn trưa 30.000 đ theo ngày: 26,5 công là 795.000 đ, xăng xe cả tháng giữ nguyên', () => {
    expect(tienKhoan({ theo: 'ngay', soTien: 30_000 }, 26_500)).toBe(795_000);
    expect(tienKhoan({ theo: 'thang', soTien: 300_000 }, 20_000)).toBe(300_000);
  });
  it('chia lương ra từng ngày thì cộng lại đúng bằng lương tháng', () => {
    const v = { theoNgay: 9_805_003, caThang: 300_001, congCaThang: 26_500 };
    const cong: number[] = Array.from({ length: 31 }, (_, i) => ([5, 12, 19, 26].includes(i) ? 0 : i === 17 ? 500 : 1000));
    expect(cong.reduce((a, b) => a + b, 0)).toBe(26_500);
    let luy = 0;
    const den = cong.map((c, i) => chiaLuongTheoNgay(v, (luy += c), i + 1, 31));
    expect(den.at(-1)).toBe(10_105_004);
    expect(den.every((x, i) => i === 0 || x > (den[i - 1] as number))).toBe(true);
    expect(chiaLuongTheoNgay({ ...v, congCaThang: 0 }, 0, 31, 31)).toBe(10_105_004);
    expect(chiaLuongTheoNgay(v, 0, 0, 31)).toBe(0);
  });
});

describe('tiền ứng phải trừ của một tháng', () => {
  const p = (khoanId: number, thang: string, con: number) => ({ khoanId, thang, con });
  const tru = (ds: ReturnType<typeof p>[], thang: string, luong: Record<string, number>) => ungCuaThang(ds, thang, (t) => luong[t] ?? 0).map((x) => [x.khoanId, x.con]);
  it('tháng nào trừ tháng đó', () => {
    expect(tru([p(1, '2026-11', 500), p(2, '2026-12', 700)], '2026-12', { '2026-11': 9000 })).toEqual([[2, 700]]);
  });
  it('ứng quá lương thì phần thừa sang tháng sau, phiếu cũ trừ trước', () => {
    expect(tru([p(1, '2026-11', 500), p(2, '2026-11', 800), p(3, '2027-01', 100)], '2027-01', { '2026-11': 600, '2026-12': 200 })).toEqual([[2, 500], [3, 100]]);
  });
  it('tháng cũ đã trả lương mà phiếu còn dư thì dư đó trừ tiếp', () => {
    expect(tru([p(1, '2026-11', 300)], '2026-12', {})).toEqual([[1, 300]]);
  });
});
