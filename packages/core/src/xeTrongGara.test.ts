import { describe, expect, it } from 'vitest';
import { demXe, goiYRa, KHOA_XE, tomTatKiem, type ViecCuaXe, xetChoRa } from './xeTrongGara.ts';
import { lucCua } from './ngay.ts';

const KHONG: ViecCuaXe = { dangRaTam: false, duyetChuaCoDon: false, coDon: false, donChuaThu: false, daXuat: false, baoHanh: false };
const xet = (v: Partial<ViecCuaXe>) => xetChoRa({ ...KHONG, ...v });

describe('cho xe ra, đúng bảng 11', () => {
  it('khách chưa duyệt báo giá: ra tạm hoặc khách không sửa nữa', () => {
    expect(xet({})).toEqual({ tinhTrang: 'chua_duyet', giao: 'Chưa có đơn bán. Bấm Khách không sửa nữa nếu khách lấy xe về.', khongSua: null, raTam: null });
  });
  it('khách đã duyệt mà chưa có đơn: chỉ cho ra tạm', () => {
    expect(xet({ duyetChuaCoDon: true })).toEqual({ tinhTrang: 'da_duyet', giao: 'Lập đơn bán trước. Khách đổi ý thì hủy báo giá.', khongSua: 'Lập đơn bán trước. Khách đổi ý thì hủy báo giá.', raTam: null });
  });
  it('có đơn chưa thu: chưa giao được, đơn khác đã thu cũng không gỡ được', () => {
    expect(xet({ coDon: true, donChuaThu: true })).toMatchObject({ tinhTrang: 'cho_thu', giao: 'Thu tiền, hoặc ghi nợ có hạn trả rồi mới giao xe.', khongSua: 'Đơn đã lập. Muốn bỏ thì hủy đơn trước.', raTam: null });
  });
  it('có đơn đã thu hoặc ghi nợ: giao được, không chọn được Khách không sửa nữa', () => {
    expect(xet({ coDon: true, daXuat: true })).toEqual({ tinhTrang: 'giao_duoc', giao: null, khongSua: 'Đơn đã lập. Muốn bỏ thì hủy đơn trước.', raTam: null });
  });
  it('đã có đơn nhưng còn báo giá khác khách duyệt chưa lập đơn thì chưa giao', () => {
    expect(xet({ coDon: true, duyetChuaCoDon: true }).giao).toBe(KHOA_XE.lapDon);
  });
  it('đã xuất phụ tùng mà chưa có đơn: không giao, không cho chọn Khách không sửa nữa', () => {
    const k = xet({ daXuat: true });
    expect([k.giao, k.khongSua, k.raTam]).toEqual([KHOA_XE.lapDon, KHOA_XE.daXuat, null]);
  });
  it('xe bảo hành gara chịu tiền: giao được khi không có đơn, kể cả đã xuất phụ tùng', () => {
    expect(xet({ baoHanh: true })).toEqual({ tinhTrang: 'bao_hanh', giao: null, khongSua: null, raTam: null });
    expect(xet({ baoHanh: true, daXuat: true })).toMatchObject({ giao: null, khongSua: KHOA_XE.daXuat });
    expect(xet({ baoHanh: true, duyetChuaCoDon: true }).giao).toBe(KHOA_XE.lapDon);
  });
  it('đang ra tạm: khóa hết, phải bấm Xe đã về trước', () => {
    expect(xet({ dangRaTam: true, coDon: true })).toEqual({ tinhTrang: 'ra_tam', giao: KHOA_XE.dangRaTam, khongSua: KHOA_XE.dangRaTam, raTam: KHOA_XE.dangRaTam });
  });
});

describe('đếm xe trong ngày', () => {
  const luc = (n: string, g: string) => lucCua(`2026-12-${n}`, g);
  const dem = (ds: { vaoLuc: number; raLuc: number | null }[]) => demXe(ds, luc('31', '00:00'), lucCua('2027-01-01'));
  it('hôm qua còn 6, hôm nay vào 2, ra 3 thì còn 5', () => {
    const cu = [22, 26, 27, 28, 29, 30].map((n, i) => ({ vaoLuc: luc(String(n), '09:00'), raLuc: i < 2 ? luc('31', '11:45') : null }));
    const moi = [{ vaoLuc: luc('31', '08:10'), raLuc: luc('31', '16:35') }, { vaoLuc: luc('31', '08:40'), raLuc: null }];
    expect(dem([...cu, ...moi])).toEqual({ dau: 6, vao: 2, ra: 3, con: 5 });
  });
  it('xe đã ra từ hôm trước không tính, xe ra sau ngày đang xem thì ngày đó vẫn còn', () => {
    expect(dem([{ vaoLuc: luc('20', '09:00'), raLuc: luc('30', '23:59') }, { vaoLuc: luc('20', '09:00'), raLuc: lucCua('2027-01-01', '00:00') }])).toEqual({ dau: 1, vao: 0, ra: 0, con: 1 });
  });
});

describe('kiểm xe không thấy thì có chọn sẵn là đã ra không', () => {
  const X = { bienSo: '89C-112.99', luc: 100, vuong: null };
  const LAN = { batDau: 200, daThay: 3, xeLa: [] as string[] };
  it('xe bình thường thì chọn sẵn', () => expect(goiYRa(X, LAN)).toEqual({ duoc: true, chon: true, cau: null }));
  it('chưa tính tiền xong thì không chọn được', () => expect(goiYRa({ ...X, vuong: KHOA_XE.lapDon }, LAN)).toMatchObject({ duoc: false, chon: false, cau: `Chưa tính tiền xong. ${KHOA_XE.lapDon}` }));
  it('có thể là kiểm sót thì để người kiểm tự chọn', () => {
    expect(goiYRa(X, { ...LAN, daThay: 0 })).toMatchObject({ duoc: true, chon: false });
    expect(goiYRa({ ...X, luc: 201 }, LAN)).toMatchObject({ duoc: true, chon: false });
    expect(goiYRa(X, { ...LAN, xeLa: ['30G-771.08', '89C-112.69'] })).toMatchObject({ duoc: true, chon: false, cau: 'Ngoài bãi có xe 89C-112.69, biển gần giống. Xem lại có đọc nhầm không.' });
  });
});

it('tóm tắt lần kiểm xe', () => {
  expect(tomTatKiem(['co_xe', 'co_xe', 'co_xe', 'khong_thay', 'ra_tam', 'xe_la'])).toEqual({ trongSo: 5, khop: 3, raTam: 1, khongThay: 1, xeLa: 1, lech: 2 });
});
