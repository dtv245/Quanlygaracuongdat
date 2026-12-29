import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { docHtml, type KetQuaHtml, soVoiHtml, tachKhach, tongHtml } from './chuyenHtml.ts';

/** Dữ liệu mẫu lấy thẳng từ file HTML cũ trong kho mã, đúng như nút Sao lưu của nó ghi ra. */
const nguon = readFileSync(new URL('../../../docs/ban-cu/garapro.html', import.meta.url), 'utf8');
const mau = () => JSON.parse(JSON.stringify(runInNewContext(`(${/const defaultData = (\{[\s\S]*?\n {4}\});/.exec(nguon)?.[1]})`)));
const doc = (sua: (d: ReturnType<typeof mau>) => void = () => undefined, cach = {}) => { const d = mau(); sua(d); return docHtml(d, cach) as KetQuaHtml; };
const loi = (k: KetQuaHtml) => k.muc.flatMap((m) => m.loi.map((l) => l.cau));

describe('đọc file sao lưu của bản HTML', () => {
  it('dữ liệu mẫu: quỹ, kho, công nợ đúng bằng số bản cũ hiện trên màn', () => {
    const k = doc();
    expect(loi(k)).toEqual([]);
    expect(k.quy).toEqual([{ ten: 'Tiền mặt', loai: 'tien_mat', soDu: 19_550_000 }, { ten: 'Vietcombank', loai: 'ngan_hang', soDu: 80_000_000 }, { ten: 'MB Bank', loai: 'ngan_hang', soDu: 35_000_000 }]);
    expect(k.hang.map((h) => [h.ma, h.kho, h.ton, h.giaVon])).toEqual([['PT-01', 'phu_tung', 1000, 1_200_000], ['PT-02', 'phu_tung', 10_000, 150_000], ['SN-01', 'son_go', 5000, 280_000], ['SN-02', 'son_go', 8000, 150_000]]);
    expect(k.phaiThu).toEqual([{ so: 'BH-02', ngay: '2026-12-04', ten: 'Bảo Việt Hưng Yên', bienSo: '89C-112.99', laBaoHiem: true, soTien: 1_800_000, noiDung: 'Cản trước Toyota Vios' }]);
    expect(k.phaiTra).toMatchObject([{ so: 'MH-102', ten: 'Phụ Tùng Hùng Phát', soTien: 2_400_000 }]);
    expect(tongHtml(k)).toEqual({ quy: 134_550_000, phaiThu: 1_800_000, phaiTra: 2_400_000, soMon: 4 });
    expect(k.nhanVien[0]).toEqual({ ten: 'Nguyễn Văn Cường', viTri: 'Thợ gò', dienThoai: '0988111222', tamUng: 1_000_000 });
    expect(k.xe).toEqual([{ bienSo: '89A-345.67', dongXe: 'Toyota Vios 2021', ten: 'A. Thắng' }]);
    expect(k.phieu).toHaveLength(4 + 2 + 1 + 2);
  });

  it('không đúng cấu trúc thì trả null', () => {
    for (const x of [null, 5, [], {}, { soquy: [] }, { kho: [] }, 'abc']) expect(docHtml(x)).toBeNull();
  });

  it('mã trùng, bán mã không có trong kho: báo đúng câu của bản vẽ, chọn cách xử lý xong thì hết lỗi', () => {
    const sua = (d: ReturnType<typeof mau>) => {
      d.kho.push({ kho: 'Kho Sơn Gò', ma: 'SN-02', ten: 'Bả Matit loại mới', dvt: 'Cái', nhap: 3, xuat: 0, ton: 3, dongia: 160_000 });
      d.banhang.push({ id: 'BH-12', ngay: '2026-12-05', doituong: 'Khách lẻ', khach: 'C. Lan', loai: 'Hàng hóa', maHangKho: 'PT-09', ten: 'Gương', sl: 1, dongia: 500_000, tong: 500_000, tt: 'Tiền mặt' });
    };
    const k = doc(sua);
    expect(loi(k)).toEqual(['Dòng 5: mã SN-02 bị trùng. Chọn dòng giữ lại.', 'Dòng 3: bán PT-09 nhưng kho không có mã này. Tạo mã, hoặc bỏ dòng.']);
    expect(k.muc.find((m) => m.ma === 'kho')).toMatchObject({ soDong: 5, docDuoc: 4 });
    const ton = (cach: object) => { const x = doc(sua, { 'ban:2': 'tao', ...cach }); expect(loi(x)).toEqual([]); return [x.hang.find((h) => h.ma === 'SN-02')?.ton, x.hang.find((h) => h.ma === 'PT-09')?.giaBan]; };
    expect(ton({ 'kho:4': 'bo' })).toEqual([8000, 500_000]);
    expect(ton({ 'kho:4': 'giu' })).toEqual([3000, 500_000]);
    expect(ton({ 'kho:4': 'cong' })).toEqual([11_000, 500_000]);
    expect(doc(sua, { 'kho:4': 'bo', 'ban:2': 'bo' }).phieu.some((p) => p.so === 'BH-12')).toBe(false);
  });

  it('đơn ghi nợ thì không cho bỏ, vì bỏ là mất khoản nợ', () => {
    const sua = (d: ReturnType<typeof mau>) => void (d.banhang[1].maHangKho = 'PT-77');
    expect(doc(sua).muc.find((m) => m.ma === 'ban')?.loi).toEqual([{ khoa: 'ban:1', cau: 'Dòng 2: bán PT-77 nhưng kho không có mã này. Tạo mã.', cach: ['tao'] }]);
    expect(doc(sua, { 'ban:1': 'bo' }).phaiThu).toHaveLength(1);
    expect(loi(doc(sua, { 'ban:1': 'bo' }))).toHaveLength(1);
  });

  it('quỹ âm, tồn âm, mã sai dạng, tiền hỏng', () => {
    const k = doc((d) => {
      d.soquy.push({ ngay: '2026-12-05', kenh: 'BIDV', loai: 'Chi', lydo: 'Chi', tien: 500_000 }, { kenh: 'Tiền mặt', loai: 'Thu', lydo: 'Hỏng', tien: 'abc' });
      d.kho.push({ kho: 'Kho Sơn Gò', ma: 'keo 2k', ten: 'Keo', dvt: 'chai', ton: 2, dongia: 90_000 }, { ma: 'PT-30', ten: 'X', ton: -2, dongia: 1 });
    });
    expect(loi(k)).toEqual(['Dòng 6: số tiền không đúng.', 'BIDV đang âm 500.000 đ. Sửa ở bản cũ rồi sao lưu lại.', 'Dòng 5: mã KEO 2K không đúng dạng hai chữ cái, gạch, số. Đổi thành SN-03?', 'Dòng 6: PT-30 đang âm 2. Sửa ở bản cũ rồi sao lưu lại.']);
    expect(k.hang.find((h) => h.maCu === 'KEO 2K')).toMatchObject({ ma: 'SN-03', dvt: 'Chai', ton: 2000 });
  });

  it.each([['89A-345.67 (A. Thắng)', 'A. Thắng', '89A-345.67'], ['A. Thắng (89a34567)', 'A. Thắng', '89A-345.67'], ['Chị Lan', 'Chị Lan', null], ['30G-771.08', '30G-771.08', '30G-771.08'], ['PTI (Hưng Yên)', 'PTI', null]])('tách khách %s', (s, ten, bienSo) => expect(tachKhach(s)).toEqual({ ten, bienSo }));

  it('so bản cũ với phần mềm mới, chỉ ra đúng chỗ lệch', () => {
    const k = doc();
    const moi = { quy: [{ ten: 'Tiền mặt', soDu: 19_550_000 }, { ten: 'Vietcombank', soDu: 79_000_000 }, { ten: 'MB Bank', soDu: 35_000_000 }], hang: k.hang.map((h) => ({ ma: h.ma, ten: h.ten, ton: h.ton })), phaiThu: [{ ten: 'Bảo Việt Hưng Yên', soTien: 1_800_000 }], phaiTra: [] };
    const s = soVoiHtml(k, moi);
    expect(s.quy).toEqual({ cu: 134_550_000, moi: 133_550_000, lech: [{ ten: 'Vietcombank', cu: 80_000_000, moi: 79_000_000 }] });
    expect([s.kho.lech, s.phaiThu.lech]).toEqual([[], []]);
    expect(s.phaiTra.lech).toEqual([{ ten: 'Phụ Tùng Hùng Phát', cu: 2_400_000, moi: 0 }]);
  });
});
