import { describe, expect, it } from 'vitest';
import { batDauChup, buocChup, CACH_DAU, CAU_CHUP, type CachChup, type KhungHinh, type LoaiChup, type TrangThaiChup } from './mayChup.ts';

const TOT: KhungHinh = { thay: true, ro: true, yen: true };
const TRONG: KhungHinh = { thay: false, ro: false, yen: true };
/** Chạy đoạn phim giả, mỗi khung cách nhau 125 ms. Trả các lúc máy tự chụp và lúc đầu tiên có lời nhắc. */
function chay(loai: LoaiChup, cach: CachChup, phim: [giay: number, khung: KhungHinh, canh?: string][], cachKhung = 125) {
  let t: TrangThaiChup = batDauChup(0);
  let luc = 0;
  const chup: number[] = [];
  let nhac: number | null = null;
  let canhDaChup: string | null = null;
  for (const [giay, khung, canh = 'mot'] of phim) {
    for (const het = luc + giay * 1000; luc < het; luc += cachKhung) {
      const k = buocChup(t, { ...khung, doiCanh: canhDaChup !== null && canh !== canhDaChup }, luc, loai, cach);
      t = k.t;
      if (k.chup) { chup.push(luc); canhDaChup = canh; }
      if (k.nhac && nhac === null) nhac = luc;
    }
  }
  return { chup, nhac, t };
}

describe('Lúc nào máy tự chụp', () => {
  it('lần đầu hóa đơn và biển số để Tự động, ảnh xe để Thủ công', () => {
    expect(CACH_DAU).toEqual({ hoa_don: 'tu_dong', bien_so: 'tu_dong', anh_xe: 'thu_cong' });
  });

  it.each(['hoa_don', 'bien_so'] as const)('%s: thấy đủ, rõ và giữ yên 1 giây thì chụp đúng một lần, để yên thêm 30 giây cũng không chụp nữa', (loai) => {
    const { chup, nhac } = chay(loai, 'tu_dong', [[2, TRONG], [32, TOT]]);
    expect(chup).toEqual([3000]);
    expect(nhac).toBeNull();
  });

  it('quét biển số liên tục: chụp xong chờ chuyển sang xe khác mới chụp tiếp, đứng yên một chỗ thì không chụp lại', () => {
    let t = batDauChup(0);
    const chup: number[] = [];
    for (let luc = 0; luc < 12_000; luc += 125) {
      const k = buocChup(t, { ...TOT, doiCanh: luc >= 6000 && luc < 6500 }, luc, 'bien_so', 'tu_dong', true);
      t = k.t;
      if (k.chup) chup.push(luc);
    }
    expect(chup).toEqual([1000, 7000]);
  });

  it('chưa đủ 1 giây đã rung tay, hết rõ hoặc mất góc thì đếm lại từ đầu', () => {
    for (const hong of [{ ...TOT, yen: false }, { ...TOT, ro: false }, { ...TOT, thay: false }]) {
      expect(chay('hoa_don', 'tu_dong', [[0.875, TOT], [0.125, hong], [0.875, TOT], [0.125, hong], [0.875, TOT]]).chup).toEqual([]);
      expect(chay('hoa_don', 'tu_dong', [[0.875, TOT], [0.125, hong], [1.25, TOT]]).chup).toEqual([2000]);
    }
  });

  it('không thấy gì, mờ, hoặc thiếu góc suốt thì không tự chụp, sau đúng 10 giây có lời nhắc', () => {
    for (const khung of [TRONG, { thay: true, ro: false, yen: true }, { thay: false, ro: true, yen: true }, { thay: true, ro: true, yen: false }]) {
      const { chup, nhac } = chay('hoa_don', 'tu_dong', [[20, khung]]);
      expect(chup).toEqual([]);
      expect(nhac).toBe(10_000);
    }
  });

  it('để Thủ công thì không bao giờ tự chụp và không nhắc', () => {
    for (const loai of ['hoa_don', 'bien_so', 'anh_xe'] as const) expect(chay(loai, 'thu_cong', [[30, TOT]])).toMatchObject({ chup: [], nhac: null });
  });

  it('đổi từ Thủ công sang Tự động thì đếm 10 giây và 1 giây từ lúc đổi', () => {
    const { t } = chay('hoa_don', 'thu_cong', [[30, TOT]]);
    const k = buocChup(t, TOT, 30_000, 'hoa_don', 'tu_dong');
    expect(k).toMatchObject({ chup: false, nhac: false });
    expect(buocChup(k.t, TRONG, 30_125, 'hoa_don', 'tu_dong').nhac).toBe(false);
  });

  it('ảnh xe để Tự động: giữ yên là chụp, phải chuyển máy sang chỗ khác mới chụp tấm nữa', () => {
    const dangChuyen: KhungHinh = { thay: true, ro: false, yen: false };
    expect(chay('anh_xe', 'tu_dong', [[20, TOT, 'dau xe']]).chup).toEqual([1000]);
    expect(chay('anh_xe', 'tu_dong', [[2, TOT, 'dau xe'], [1, dangChuyen, 'dang chuyen'], [5, TOT, 'duoi xe']]).chup).toEqual([1000, 4000]);
  });

  it('máy bị treo giữa chừng, hai khung cách nhau quá xa thì không tính là đã giữ yên', () => {
    expect(chay('hoa_don', 'tu_dong', [[2.5, TOT]], 1000).chup).toEqual([]);
  });

  it('câu trên khung lấy đúng trong bản vẽ', () => {
    expect([CAU_CHUP.hoa_don.dat, CAU_CHUP.bien_so.dat, CAU_CHUP.tay]).toEqual(['Đủ 4 góc, giữ yên', 'Thấy biển số, giữ yên', 'Bấm nút tròn để chụp']);
  });
});
