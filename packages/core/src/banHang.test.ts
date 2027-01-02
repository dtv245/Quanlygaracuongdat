import { describe, expect, it } from 'vitest';
import { baoHanhCong, baoHanhHang, BAO_HANH_SAN, cacSoTron, chamSoLe, chiaBaoHiem, chiaTheoTiLe, congThangNgay, crc16, type DongBan, ganGiamTien, giaSauGiam, giaThat, maVietQr, noiDungChuyenKhoan, PHUONG_AN, quaHaiNgay, tienBangChuChan, tienTraLai, tienTungDongBan, tinGuiBaoGia, tongBan, vietSoBaoGia } from './index.ts';

const dv = (donGia: number, aiTra: 'bao_hiem' | 'khach' = 'khach'): DongBan => ({ loai: 'dich_vu', soLuong: 1000, donGia, aiTra });
const hh = (donGia: number, aiTra: 'bao_hiem' | 'khach' = 'khach', soLuong = 1000): DongBan => ({ loai: 'hang_hoa', soLuong, donGia, aiTra });
/** Báo giá BG-142 trong bản vẽ. */
const BG142 = [dv(900_000, 'bao_hiem'), dv(1_200_000, 'bao_hiem'), hh(1_800_000, 'bao_hiem'), hh(950_000, 'bao_hiem'), dv(350_000)];

describe('Tổng báo giá, đơn bán', () => {
  it('BG-001: 870.000 + 750.000, chiết khấu 5% ra 1.539.000 đ', () => {
    expect(tongBan([dv(870_000), hh(750_000)], 500)).toEqual({ congTho: 870_000, phuTung: 750_000, tienHang: 1_620_000, chietKhau: 81_000, giamTien: 0, tong: 1_539_000 });
  });
  it('BG-142: công thợ 2.450.000 đ, phụ tùng 2.750.000 đ, tổng 5.200.000 đ', () => {
    expect(tongBan(BG142)).toMatchObject({ congTho: 2_450_000, phuTung: 2_750_000, tong: 5_200_000 });
  });
  it('form báo giá trang 8: 3.650.000 đ, chiết khấu 5% còn 3.467.500 đ', () => {
    expect(tongBan([dv(900_000), hh(1_800_000), hh(950_000)], 500)).toMatchObject({ chietKhau: 182_500, tong: 3_467_500 });
  });
  it('giảm từng dòng rồi mới chiết khấu cả phiếu', () => {
    expect(tongBan([{ ...hh(120_000, 'khach', 3000), giam: 1000 }], 500)).toMatchObject({ tienHang: 324_000, chietKhau: 16_200, tong: 307_800 });
  });
});

/** Tờ báo giá mẫu của gara, docs/man-hinh/mau-bao-gia.png: số lượng, đơn giá. */
const TO_MAU: DongBan[] = [
  ...([[4, 160_000], [1, 750_000], [2, 170_000], [2, 170_000], [1, 1_350_000], [4, 2_450_000], [1, 400_000], [1, 400_000]] as const).map(([sl, gia]) => hh(gia, 'khach', sl * 1000)),
  { ...dv(150_000), soLuong: 2000 }, dv(400_000), { ...dv(8_000_000), mienPhi: true },
];
describe('Báo giá theo mẫu của gara', () => {
  it('11 dòng, dòng cuối miễn phí 8.000.000 đ: tổng 14.720.000 đ', () => {
    expect(TO_MAU).toHaveLength(11);
    expect(tongBan(TO_MAU)).toEqual({ congTho: 700_000, phuTung: 14_020_000, tienHang: 14_720_000, chietKhau: 0, giamTien: 0, tong: 14_720_000 });
    expect(tienBangChuChan(14_720_000)).toBe('Mười bốn triệu bảy trăm hai mươi nghìn đồng chẵn');
  });
  it('giảm giá trên tổng không tính vào dòng miễn phí', () => {
    expect(tongBan(TO_MAU, 1000)).toMatchObject({ tienHang: 14_720_000, chietKhau: 1_472_000, tong: 13_248_000 });
  });
  it('dòng miễn phí không tính cho bảo hiểm, cũng không tính cho khách', () => {
    const dong = [dv(900_000, 'bao_hiem'), { ...hh(500_000, 'bao_hiem'), mienPhi: true }, { ...dv(300_000), mienPhi: true }, dv(350_000)];
    expect(chiaBaoHiem(dong, 0, 100_000)).toEqual({ tong: 1_250_000, khongTra: 350_000, phanBaoHiem: 900_000, tuTra: 100_000, baoHiem: 800_000, khach: 450_000 });
  });
  it('khách trả lại món đã tặng thì không có tiền trả lại', () => {
    expect(tienTraLai({ soLuong: 2000, donGia: 170_000, mienPhi: true }, 0, 0, 2000)).toBe(0);
  });
  it('số báo giá gồm năm, tháng, ngày và số thứ tự trong ngày', () => {
    expect([vietSoBaoGia('2026-12-20', 4), vietSoBaoGia('2027-01-05', 12), vietSoBaoGia('2027-01-05', 100)]).toEqual(['BG-261220-04', 'BG-270105-12', 'BG-270105-100']);
  });
  it('ba phương án đúng chữ trên tờ mẫu', () => {
    expect(Object.values(PHUONG_AN)).toEqual(['Thay thế', 'Sửa chữa', 'Sơn - Gò']);
  });
  it('0 đồng thì không thêm chữ chẵn', () => {
    expect(tienBangChuChan(0)).toBe('Không đồng');
  });
});

describe('Giảm tiền trên tổng, làm tròn cho khách', () => {
  const LE = [dv(333_333, 'bao_hiem'), hh(77_777), hh(1_000_001, 'bao_hiem', 1500), { ...hh(500_000), mienPhi: true }, hh(1, 'khach', 3000)];
  const tong = (x: readonly number[]) => x.reduce((a, b) => a + b, 0);
  it('3.650.000 đ giảm 5% còn 3.467.500 đ, làm tròn còn 3.460.000 đ', () => {
    const dong = [dv(900_000), hh(1_800_000), hh(950_000)];
    expect(cacSoTron(3_467_500)).toEqual([3_467_000, 3_460_000, 3_400_000]);
    expect(tongBan(ganGiamTien(dong, 500, 7_500), 500)).toEqual({ congTho: 900_000, phuTung: 2_750_000, tienHang: 3_650_000, chietKhau: 182_500, giamTien: 7_500, tong: 3_460_000 });
  });
  it('số đã tròn thì không mời làm tròn nữa, số nhỏ thì không tròn về 0', () => {
    expect([cacSoTron(3_400_000), cacSoTron(390_000), cacSoTron(1_500), cacSoTron(900), cacSoTron(0)]).toEqual([[], [300_000], [1_000], [], []]);
  });
  it('chia vào từng dòng theo giá trị, cộng lại đúng bằng số đã giảm. Dòng miễn phí không nhận phần nào', () => {
    expect(ganGiamTien([dv(900_000), hh(100_000)], 0, 100_000).map((d) => d.giamTien)).toEqual([90_000, 10_000]);
    for (const ck of [0, 333, 500, 9999]) {
      const het = tongBan(LE, ck).tong;
      for (const so of [0, 1, 7_500, het - 1, het].filter((x) => x <= het)) {
        const g = ganGiamTien(LE, ck, so);
        expect(tong(g.map((d) => d.giamTien))).toBe(so);
        expect(g[3]?.giamTien).toBe(0);
        const con = tienTungDongBan(g, ck);
        expect(Math.min(...con)).toBeGreaterThanOrEqual(0);
        expect(tong(con)).toBe(het - so);
        expect(tongBan(g, ck).tong).toBe(het - so);
      }
    }
  });
  it('không chia quá số đang có, không có gì để chia thì mọi phần là 0', () => {
    expect([chiaTheoTiLe(500, [100, 200]), chiaTheoTiLe(500, [0, 0]), chiaTheoTiLe(-5, [100])]).toEqual([[100, 200], [0, 0], [0]]);
  });
  it('bảo hiểm và khách cùng được giảm theo phần của mình, cộng lại đúng bằng tổng', () => {
    expect(chiaBaoHiem(ganGiamTien(BG142, 0, 520_000), 0, 500_000)).toEqual({ tong: 4_680_000, khongTra: 315_000, phanBaoHiem: 4_365_000, tuTra: 500_000, baoHiem: 3_865_000, khach: 815_000 });
    for (const ck of [0, 333, 9999]) {
      const het = tongBan(LE, ck).tong;
      for (const so of [1, 7_500, het - 1, het].filter((x) => x <= het)) {
        const c = chiaBaoHiem(ganGiamTien(LE, ck, so), ck, 100_000);
        expect(c.baoHiem + c.khach).toBe(het - so);
        expect(Math.min(c.baoHiem, c.khach)).toBeGreaterThanOrEqual(0);
      }
    }
  });
  it('trả lại từng cái một: mỗi cái trả đúng giá đã giảm, cộng lại bằng tiền cả dòng', () => {
    const d = { soLuong: 3000, donGia: 100_000, giamTien: 10_000 };
    const lan = [0, 1000, 2000].map((da) => tienTraLai(d, 0, da, 1000));
    expect(lan).toEqual([96_667, 96_666, 96_667]);
    expect(tong(lan)).toBe(290_000);
  });
  it('giá thật của một đơn vị để so với giá vốn đã trừ phần giảm tiền', () => {
    expect(giaThat({ soLuong: 2000, donGia: 100_000, giamTien: 10_000 }, 500)).toBe(90_000);
    expect(giaThat({ soLuong: 1000, donGia: 1_000_000, giam: 1000 }, 500)).toBe(855_000);
  });
});

describe('Chia tiền bảo hiểm và khách', () => {
  it('BG-142: bảo hiểm trả 4.350.000 đ, khách trả 850.000 đ gồm 500.000 đ tự trả và 350.000 đ cân chỉnh đèn', () => {
    expect(chiaBaoHiem(BG142, 0, 500_000)).toEqual({ tong: 5_200_000, khongTra: 350_000, phanBaoHiem: 4_850_000, tuTra: 500_000, baoHiem: 4_350_000, khach: 850_000 });
  });
  it('khách bỏ việc cân chỉnh đèn: bảo hiểm vẫn trả 4.350.000 đ, khách trả 500.000 đ', () => {
    expect(chiaBaoHiem(BG142.slice(0, 4), 0, 500_000)).toMatchObject({ tong: 4_850_000, baoHiem: 4_350_000, khach: 500_000 });
  });
  it('hai phần luôn cộng lại đúng bằng tổng, kể cả khi chiết khấu ra số lẻ', () => {
    for (const ck of [0, 333, 500, 1250, 9999]) {
      for (const muc of [0, 1, 500_000, 9_000_000]) {
        const c = chiaBaoHiem([dv(333_333, 'bao_hiem'), hh(77_777), hh(1_000_001, 'bao_hiem', 1500)], ck, muc);
        expect(c.baoHiem + c.khach).toBe(c.tong);
        expect(c.baoHiem).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('Trả hàng', () => {
  it('trả từng cái một cộng lại đúng bằng tiền cả dòng', () => {
    const d = { soLuong: 3000, donGia: 333_333, giam: 700 };
    const lan = [0, 1000, 2000].map((da) => tienTraLai(d, 333, da, 1000));
    expect(lan.reduce((a, b) => a + b, 0)).toBe(tienTraLai(d, 333, 0, 3000));
  });
  it('trả 1 đèn sương mù giá 950.000 đ', () => expect(tienTraLai({ soLuong: 1000, donGia: 950_000 }, 0, 0, 1000)).toBe(950_000));
});

describe('Số tháng bảo hành điền sẵn', () => {
  it('phụ tùng 6 tháng, việc sơn 12 tháng, để ở một chỗ', () => expect(BAO_HANH_SAN).toEqual({ phuTung: 6, son: 12 }));
  it('hàng ở Kho Phụ Tùng thì 6 tháng, vật tư ở Kho Sơn Gò thì 0', () => expect([baoHanhHang('phu_tung'), baoHanhHang('son_go')]).toEqual([6, 0]));
  it.each([
    ['việc sơn chưa ghi số tháng', { ten: 'Sơn tai xe trước', nhom: 'son', baoHanhThang: 0 }, 12],
    ['việc sơn đã ghi 6 tháng thì theo bảng giá công', { ten: 'Sơn tai xe trước', nhom: 'son', baoHanhThang: 6 }, 6],
    ['việc gò', { ten: 'Gò nắn tai xe trước', nhom: 'go', baoHanhThang: 0 }, 0],
    ['việc máy đã ghi 3 tháng', { ten: 'Đại tu máy', nhom: 'may', baoHanhThang: 3 }, 3],
    ['việc sơn gõ tay, chưa có trong bảng giá công', { ten: 'Sơn ba đờ sốc' }, 12],
    ['gõ tay không dấu', { ten: 'son cop sau' }, 12],
    ['việc gõ tay khác', { ten: 'Kiểm tra, cân chỉnh đèn' }, 0],
    ['tên có chữ bắt đầu giống sơn', { ten: 'Song song thước lái' }, 0],
  ] as const)('%s', (_, c, thang) => expect(baoHanhCong(c)).toBe(thang));
});

describe('Bảo hành, đơn vị, giá sau giảm', () => {
  it.each([['2026-12-31', 12, '2027-12-31'], ['2026-12-31', 6, '2027-06-30'], ['2026-12-31', 3, '2027-03-31'], ['2026-11-30', 3, '2027-02-28'], ['2027-11-30', 3, '2028-02-29']])('%s cộng %i tháng là %s', (a, n, b) => expect(congThangNgay(a, n)).toBe(b));
  it('việc tính theo lần là số tròn, theo giờ thì cho số lẻ', () => {
    expect([chamSoLe('dich_vu', 'Lần'), chamSoLe('dich_vu', 'Giờ'), chamSoLe('hang_hoa', 'Cái'), chamSoLe('hang_hoa', 'Lít')]).toEqual([false, true, false, true]);
  });
  it('giảm dòng 10% rồi chiết khấu 5%', () => expect(giaSauGiam(1_000_000, 1000, 500)).toBe(855_000));
});

describe('Chuyển khoản, lời nhắn', () => {
  it('mã VietQR đúng cấu trúc và mã kiểm tra', () => {
    expect(crc16('123456789')).toBe('29B1');
    expect(crc16('00020101021238530010A0000007270123000697041601092576788590208QRIBFTTA5303704540410005802VN62150811Chuyen tien6304')).toBe('BBB8');
    const than = '00020101021238540010A00000072701240006970436011012345678900208QRIBFTTA530370454065000005802VN62180814BH142 89C112996304';
    // Chuỗi mẫu trong tài liệu VietQR của NAPAS, bốn ký tự cuối là mã kiểm tra.
    expect(crc16('00020101021238570010A00000072701270006970403011300110123456780208QRIBFTTA530370454061800005802VN62340107NPS68690819thanh toan don hang6304')).toBe('2E2E');
    expect(maVietQr({ bin: '970436', soTaiKhoan: '1234567890', soTien: 500_000, noiDung: 'BH142 89C11299' })).toBe(than + crc16(than));
  });
  it('nội dung chuyển khoản', () => expect(noiDungChuyenKhoan('BH-142', '89C-112.99')).toBe('BH142 89C11299'));
  it('lời nhắn không có giá vốn, có phần khách trả', () => {
    expect(tinGuiBaoGia({ ten: 'A. Dũng', so: 'BG-142', bienSo: '89C-112.99', tong: 5_200_000, phanKhach: 850_000, soNgay: 15, tenGara: 'Gara Cường Đạt' })).toBe(
      'Chào A. Dũng, gara Cường Đạt gửi báo giá BG-142 cho xe 89C-112.99.\nTổng 5.200.000 đ, trong đó phần của anh/chị là 850.000 đ.\nBáo giá có hiệu lực 15 ngày. Anh/chị trả lời giúp gara đồng ý hoặc cần đổi mục nào.',
    );
  });
  it('gửi ngày 29/12 thì ngày 31/12 nhắc', () => expect([quaHaiNgay('2026-12-29', '2026-12-31'), quaHaiNgay('2026-12-30', '2026-12-31')]).toEqual([true, false]));
});
