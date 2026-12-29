import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { conNo, ghiSo, huySo, moKhoan, soDuQuy, tonKho } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { boGiu, conDungDuoc, giuCho } from '../../apps/server/src/nghiepVu/giuHang.ts';
import { laiLoKy, laiMotXe } from '../../apps/server/src/nghiepVu/laiLo.ts';
import { type Nen, taoNen } from './so.ts';
import { type MayThu, taoThu } from './thu.ts';

let t: MayThu;
let s: Nen;
beforeEach(async () => {
  t = await taoThu();
  s = taoNen(t);
});
afterEach(() => t.dong());

const NAY = '2026-12-31';
const HUY = { lyDo: 'Ghi nhầm' };

/** Đơn bán BH-142 của xe 89C-112.99: 4.850.000 đ, khách trả ngay 500.000 đ, Bảo Việt nợ 4.350.000 đ. */
function luuDonBan(ngay = NAY) {
  return s.luu((nc) => {
    const ct = s.ct('don_ban', 'BH-142');
    const goc = { so: 'phai_thu' as const, gocLoai: ct.loai, gocId: ct.id, gocSo: ct.so, ngay };
    const kDung = moKhoan(nc, { ...goc, khachId: s.k.dung });
    const kBh = moKhoan(nc, { ...goc, khachId: s.k.baoViet, hanTra: '2027-01-15' });
    ghiSo(nc, {
      ct, ngay, baoGiaId: 142, dienGiai: 'Bán cho Bảo Việt, xe 89C-112.99',
      kho: [{ matHangId: s.h.can, kho: 'phu_tung', soLuong: -1000, loai: 'ban' }, { matHangId: s.h.den, kho: 'phu_tung', soLuong: -1000, loai: 'ban' }],
      no: [{ khoanId: kDung, soTien: 500_000, loai: 'ban' }, { khoanId: kBh, soTien: 4_350_000, loai: 'ban' }, { khoanId: kDung, soTien: -500_000, loai: 'thu' }],
      quy: [{ quyId: s.q.tienMat, soTien: 500_000, nhom: 'khach_tra', doiTuong: 'A. Dũng' }],
    });
    return { ct, kDung, kBh };
  });
}

describe('Bảng đồng bộ: một việc làm thay đổi những màn nào', () => {
  it('1. Khách duyệt báo giá, đặt cọc: cộng quỹ, giữ hàng, ghi tiền đặt trước, chưa tính lãi. Hủy: trả cọc, bỏ giữ hàng', () => {
    const truoc = s.chup();
    const ct = s.luu((nc) => {
      const c = s.ct('dat_coc', 'BG-139');
      const khoanId = moKhoan(nc, { so: 'coc', khachId: s.k.dung, gocLoai: 'bao_gia', gocId: 139, gocSo: 'BG-139', ngay: NAY });
      ghiSo(nc, { ct: c, ngay: NAY, baoGiaId: 139, dienGiai: 'Đặt cọc BG-139', quy: [{ quyId: s.q.tienMat, soTien: 1_920_000, nhom: 'dat_coc' }], no: [{ khoanId, soTien: 1_920_000, loai: 'nhan_coc' }] });
      giuCho(nc, 139, [{ matHangId: s.h.can, soLuong: 1000 }]);
      return c;
    });
    const sau = s.chup();
    expect(sau.quy.tienMat - truoc.quy.tienMat).toBe(1_920_000);
    expect(sau.giu.can).toBe(1000);
    expect(sau.kho).toEqual(truoc.kho);
    expect(conDungDuoc(t.db, s.h.can)).toBe(2000);
    expect(conDungDuoc(t.db, s.h.can, 139)).toBe(3000);
    expect(sau.no).toEqual({ ...truoc.no, coc: 1_920_000 });
    expect(sau.laiLo).toEqual(truoc.laiLo);
    s.luu((nc) => {
      huySo(nc, ct, HUY);
      boGiu(nc, 139);
    });
    expect(s.chup()).toEqual(truoc);
  });

  it('2. Lưu đơn bán: cộng phần thu ngay, trừ hàng, tăng phải thu, tính doanh thu và giá vốn. Hủy: trả lại cả 4 nơi', () => {
    const truoc = s.chup();
    const { ct } = luuDonBan();
    const sau = s.chup();
    expect(sau.quy.tienMat - truoc.quy.tienMat).toBe(500_000);
    expect([truoc.kho.can - sau.kho.can, truoc.kho.den - sau.kho.den]).toEqual([1000, 1000]);
    expect(sau.no.phai_thu - truoc.no.phai_thu).toBe(4_350_000);
    expect(sau.laiLo).toMatchObject({ doanhThu: 4_850_000, giaVon: 1_870_000 });
    s.luu((nc) => huySo(nc, ct, HUY));
    expect(s.chup()).toEqual(truoc);
    expect(s.phieu().at(-1)).toMatchObject({ so: 'PT-001', trangThai: 'da_huy', huyLyDo: 'Ghi nhầm', huyNguoi: 'Chủ gara' });
  });

  it('3. Khách trả nợ: cộng quỹ, phải thu giảm, không tính thêm doanh thu. Hủy: nợ tăng lại, quỹ trừ lại', () => {
    const bh02 = s.noCu('phai_thu', { khachId: s.k.baoViet }, 'BH-02', 1_800_000);
    const bh142 = s.noCu('phai_thu', { khachId: s.k.baoViet }, 'BH-142', 4_350_000);
    const truoc = s.chup();
    const { ct } = s.luu((nc) =>
      ghiSo(nc, { ngay: NAY, dienGiai: 'Bảo Việt trả nợ', quy: [{ quyId: s.q.vcb, soTien: 4_000_000, nhom: 'thu_no' }], no: [{ khoanId: bh02, soTien: -1_800_000, loai: 'thu' }, { khoanId: bh142, soTien: -2_200_000, loai: 'thu' }] }),
    );
    const sau = s.chup();
    expect(ct).toMatchObject({ loai: 'phieu', so: 'PT-001' });
    expect(sau.quy.vcb - truoc.quy.vcb).toBe(4_000_000);
    expect(sau.kho).toEqual(truoc.kho);
    expect([conNo(t.db, bh02), conNo(t.db, bh142)]).toEqual([0, 2_150_000]);
    expect(sau.laiLo).toEqual(truoc.laiLo);
    s.luu((nc) => huySo(nc, ct, HUY));
    expect(s.chup()).toEqual(truoc);
    expect([conNo(t.db, bh02), conNo(t.db, bh142)]).toEqual([1_800_000, 4_350_000]);
  });

  it.each([
    ['trả tiền cho khách', true],
    ['trừ vào nợ', false],
  ])('4. Khách trả hàng, %s: cộng hàng dùng được, giảm doanh thu và giá vốn. Hủy: đảo lại phiếu trả', (_ten, hoanTien) => {
    const { kDung, kBh } = luuDonBan();
    const truoc = s.chup();
    const ct = s.ct('tra_hang', 'TH-006');
    s.luu((nc) =>
      ghiSo(nc, {
        ct, ngay: NAY, dienGiai: 'Khách trả 1 đèn',
        kho: [{ matHangId: s.h.den, kho: 'phu_tung', soLuong: 1000, giaVon: 620_000, loai: 'khach_tra' }],
        no: hoanTien ? [{ khoanId: kDung, soTien: -950_000, loai: 'khach_tra_hang' }, { khoanId: kDung, soTien: 950_000, loai: 'hoan_tien' }] : [{ khoanId: kBh, soTien: -950_000, loai: 'khach_tra_hang' }],
        quy: hoanTien ? [{ quyId: s.q.tienMat, soTien: -950_000, nhom: 'hoan_tien' }] : [],
      }),
    );
    const sau = s.chup();
    expect(sau.quy.tienMat - truoc.quy.tienMat).toBe(hoanTien ? -950_000 : 0);
    expect(sau.kho.den - truoc.kho.den).toBe(1000);
    expect(sau.no.phai_thu - truoc.no.phai_thu).toBe(hoanTien ? 0 : -950_000);
    expect(truoc.laiLo.doanhThu - sau.laiLo.doanhThu).toBe(950_000);
    expect(truoc.laiLo.giaVon - sau.laiLo.giaVon).toBe(620_000);
    s.luu((nc) => huySo(nc, ct, HUY));
    expect(s.chup()).toEqual(truoc);
  });

  /** Mua sơn 2.600.000 đ hoặc mua cản, đèn 3.740.000 đ. */
  function mua(so: string, nccId: number, hang: { matHangId: number; soLuong: number; giaVon: number; kho: 'phu_tung' | 'son_go' }[], tong: number, traNgay: boolean) {
    const ct = s.ct('nhan_hang', so);
    s.luu((nc) => {
      const khoanId = moKhoan(nc, { so: 'phai_tra', nccId, gocLoai: 'phieu_mua', gocId: ct.id, gocSo: so, ngay: NAY });
      ghiSo(nc, {
        ct, ngay: NAY, dienGiai: `Mua hàng ${so}`,
        kho: hang.map((x) => ({ ...x, loai: 'mua' as const })),
        no: [{ khoanId, soTien: tong, loai: 'mua' }, ...(traNgay ? [{ khoanId, soTien: -tong, loai: 'tra' as const }] : [])],
        quy: traNgay ? [{ quyId: s.q.vcb, soTien: -tong, nhom: 'tra_ncc' }] : [],
      });
    });
    return ct;
  }

  it('5. Mua hàng, trả ngay: trừ tiền, cộng hàng, đổi giá vốn, nợ và lãi không đổi. Hủy: trừ kho, cộng lại quỹ', () => {
    const truoc = s.chup();
    const ct = mua('MH-101', s.n.ppg, [{ matHangId: s.h.ba, kho: 'son_go', soLuong: 8000, giaVon: 162_500 }, { matHangId: s.h.dau, kho: 'son_go', soLuong: 4000, giaVon: 325_000 }], 2_600_000, true);
    const sau = s.chup();
    expect(truoc.quy.vcb - sau.quy.vcb).toBe(2_600_000);
    expect([sau.kho.ba, sau.kho.dau]).toEqual([16_000, 6000]);
    expect(sau.giaVon).toMatchObject({ 'SN-02': 162_500, 'SN-04': 325_000 });
    expect(sau.no).toEqual(truoc.no);
    expect(sau.laiLo).toEqual(truoc.laiLo);
    s.luu((nc) => huySo(nc, ct, HUY));
    expect(s.chup()).toEqual(truoc);
  });

  it('6. Mua hàng, ghi nợ: quỹ không đổi, cộng hàng, đổi giá vốn, phải trả tăng, lãi không đổi. Hủy: trừ kho, giảm nợ', () => {
    const truoc = s.chup();
    const ct = mua('MH-120', s.n.hungPhat, [{ matHangId: s.h.can, kho: 'phu_tung', soLuong: 2000, giaVon: 1_250_000 }, { matHangId: s.h.den, kho: 'phu_tung', soLuong: 2000, giaVon: 620_000 }], 3_740_000, false);
    const sau = s.chup();
    expect(sau.quy).toEqual(truoc.quy);
    expect([sau.kho.can - truoc.kho.can, sau.kho.den - truoc.kho.den]).toEqual([2000, 2000]);
    expect(sau.no.phai_tra - truoc.no.phai_tra).toBe(3_740_000);
    expect(sau.laiLo).toEqual(truoc.laiLo);
    s.luu((nc) => huySo(nc, ct, HUY));
    expect(s.chup()).toEqual(truoc);
  });

  it('7. Trả nợ nhà cung cấp: trừ tiền, phải trả giảm, không tính thêm chi phí. Hủy: nợ tăng lại, quỹ cộng lại', () => {
    const mh102 = s.noCu('phai_tra', { nccId: s.n.hungPhat }, 'MH-102', 2_400_000);
    const mh120 = s.noCu('phai_tra', { nccId: s.n.hungPhat }, 'MH-120', 3_740_000);
    const truoc = s.chup();
    const { ct } = s.luu((nc) =>
      ghiSo(nc, { ngay: NAY, dienGiai: 'Trả nợ Hùng Phát', quy: [{ quyId: s.q.vcb, soTien: -5_000_000, nhom: 'tra_ncc' }], no: [{ khoanId: mh102, soTien: -2_400_000, loai: 'tra' }, { khoanId: mh120, soTien: -2_600_000, loai: 'tra' }] }),
    );
    const sau = s.chup();
    expect(sau.quy.vcb).toBe(91_200_000);
    expect(sau.kho).toEqual(truoc.kho);
    expect([conNo(t.db, mh102), conNo(t.db, mh120)]).toEqual([0, 1_140_000]);
    expect(sau.laiLo).toEqual(truoc.laiLo);
    s.luu((nc) => huySo(nc, ct, HUY));
    expect(s.chup()).toEqual(truoc);
  });

  it('8. Xuất kho cho xưởng: trừ hàng, tính giá vốn vào đúng xe, quỹ và nợ không đổi. Hủy: cộng lại kho', () => {
    const truoc = s.chup();
    const ct = s.ct('xuat_kho', 'XK-031');
    s.luu((nc) =>
      ghiSo(nc, {
        ct, ngay: NAY, baoGiaId: 142, dienGiai: 'Xuất cho Trần Văn Đạt',
        kho: [{ matHangId: s.h.ba, kho: 'son_go', soLuong: -2000, loai: 'xuat_xuong' }, { matHangId: s.h.dau, kho: 'son_go', soLuong: -500, loai: 'xuat_xuong' }],
      }),
    );
    const sau = s.chup();
    expect([sau.kho.ba, sau.kho.dau]).toEqual([6000, 1500]);
    expect([sau.quy, sau.no]).toEqual([truoc.quy, truoc.no]);
    expect(sau.laiLo.giaVon).toBe(470_000);
    expect(laiMotXe(t.db, 142).giaVon).toBe(470_000);
    expect(laiMotXe(t.db, 141).giaVon).toBe(0);
    s.luu((nc) => huySo(nc, ct, HUY));
    expect(s.chup()).toEqual(truoc);
  });

  it('9. Duyệt kiểm kê: chỉnh kho theo số đếm, tính chi phí hao hụt. Sửa: lập phiếu kiểm kê mới', () => {
    const truoc = s.chup();
    s.luu((nc) => ghiSo(nc, { ct: s.ct('kiem_ke', 'KK-12'), ngay: NAY, dienGiai: 'Kiểm kê KK-12', kho: [{ matHangId: s.h.ba, kho: 'son_go', soLuong: -1000, loai: 'kiem_ke' }, { matHangId: s.h.dau, kho: 'son_go', soLuong: -1000, loai: 'kiem_ke' }] }));
    const sau = s.chup();
    expect([sau.kho.ba, sau.kho.dau]).toEqual([7000, 1000]);
    expect([sau.quy, sau.no]).toEqual([truoc.quy, truoc.no]);
    expect(sau.laiLo).toMatchObject({ haoHut: 490_000, laiRong: -490_000 });
    s.luu((nc) => ghiSo(nc, { ct: s.ct('kiem_ke', 'KK-13'), ngay: NAY, dienGiai: 'Kiểm kê KK-13', kho: [{ matHangId: s.h.ba, kho: 'son_go', soLuong: 1000, loai: 'kiem_ke' }, { matHangId: s.h.dau, kho: 'son_go', soLuong: 1000, loai: 'kiem_ke' }] }));
    expect(s.chup()).toEqual(truoc);
  });

  /** Cường ứng 1.000.000 đ. */
  function ungLuong() {
    const ct = s.ct('ung_luong', 'TU-104');
    const khoanId = s.luu((nc) => {
      const id = moKhoan(nc, { so: 'ung_luong', nhanVienId: 1, gocLoai: ct.loai, gocId: ct.id, gocSo: ct.so, ngay: NAY });
      ghiSo(nc, { ct, ngay: NAY, dienGiai: 'Ứng lương Nguyễn Văn Cường', quy: [{ quyId: s.q.tienMat, soTien: -1_000_000, nhom: 'luong' }], no: [{ khoanId: id, soTien: 1_000_000, loai: 'ung' }] });
      return id;
    });
    return { ct, khoanId };
  }

  it('10. Ứng lương: trừ tiền, chờ bớt vào lương cuối tháng, không tính riêng vào lãi. Hủy: quỹ cộng lại', () => {
    const truoc = s.chup();
    const { ct } = ungLuong();
    const sau = s.chup();
    expect(truoc.quy.tienMat - sau.quy.tienMat).toBe(1_000_000);
    expect(sau.kho).toEqual(truoc.kho);
    expect(sau.no).toEqual({ ...truoc.no, ung_luong: 1_000_000 });
    expect(sau.laiLo).toEqual(truoc.laiLo);
    s.luu((nc) => huySo(nc, ct, HUY));
    expect(s.chup()).toEqual(truoc);
  });

  it('11. Chấm công, thêm phụ cấp: ba sổ không đổi, chỉ tăng chi phí lương. Sửa lại số thì chi phí về như cũ', () => {
    const truoc = s.chup();
    expect(laiLoKy(t.db, '2026-12-01', NAY, 10_940_000)).toMatchObject({ luong: 10_940_000, laiRong: truoc.laiLo.laiRong - 10_940_000 });
    expect(laiLoKy(t.db, '2026-12-01', NAY, 0)).toEqual(truoc.laiLo);
    expect(s.chup()).toEqual(truoc);
  });

  it('12. Trả lương: trừ tiền, nợ khách và nợ nhà cung cấp không đổi, không tính thêm chi phí. Hủy: quỹ cộng lại', () => {
    const { khoanId } = ungLuong();
    const truoc = s.chup();
    const ct = s.ct('tra_luong', 'Lương 12/2026');
    s.luu((nc) => ghiSo(nc, { ct, ngay: NAY, dienGiai: 'Trả lương tháng 12', quy: [{ quyId: s.q.tienMat, soTien: -9_940_000, nhom: 'luong' }], no: [{ khoanId, soTien: -1_000_000, loai: 'tru_luong' }] }));
    const sau = s.chup();
    expect(truoc.quy.tienMat - sau.quy.tienMat).toBe(9_940_000);
    expect(sau.kho).toEqual(truoc.kho);
    expect([sau.no.phai_thu, sau.no.phai_tra, sau.no.ung_luong]).toEqual([truoc.no.phai_thu, truoc.no.phai_tra, 0]);
    expect(sau.laiLo).toEqual(truoc.laiLo);
    s.luu((nc) => huySo(nc, ct, HUY));
    expect(s.chup()).toEqual(truoc);
  });

  it('13. Chuyển tiền giữa các quỹ: một trừ, một cộng, không có phiếu thu chi, không tính lãi. Hủy: đảo lại hai dòng', () => {
    const truoc = s.chup();
    const ct = s.ct('chuyen_quy', 'CQ-001');
    s.luu((nc) => ghiSo(nc, { ct, ngay: NAY, dienGiai: 'Nộp tiền mặt vào ngân hàng', quy: [{ quyId: s.q.tienMat, soTien: -20_000_000, nhom: null }, { quyId: s.q.vcb, soTien: 20_000_000, nhom: null }] }));
    const sau = s.chup();
    expect(sau.quy).toEqual({ tienMat: 5_811_000, vcb: 116_200_000 });
    expect([sau.kho, sau.no, sau.laiLo]).toEqual([truoc.kho, truoc.no, truoc.laiLo]);
    expect(s.phieu()).toHaveLength(0);
    s.luu((nc) => huySo(nc, ct, HUY));
    expect(s.chup()).toEqual(truoc);
  });
});

describe('Số mẫu trong kế hoạch, chạy qua sổ thật', () => {
  it('Xe 89C-112.99 lãi 2.510.000', () => {
    s.luu((nc) => ghiSo(nc, { ct: s.ct('xuat_kho', 'XK-031'), ngay: NAY, baoGiaId: 142, dienGiai: 'Xuất vật tư', kho: [{ matHangId: s.h.ba, kho: 'son_go', soLuong: -2000, loai: 'xuat_xuong' }, { matHangId: s.h.dau, kho: 'son_go', soLuong: -500, loai: 'xuat_xuong' }] }));
    luuDonBan();
    expect(laiMotXe(t.db, 142)).toMatchObject({ doanhThu: 4_850_000, giaVon: 2_340_000, laiRong: 2_510_000 });
  });

  it('Két ngày 31/12: đầu ngày 25.811.000, thu 2.039.000, chi 200.000 ra 27.650.000', () => {
    // Phiếu thu ghi thẳng vào sổ quỹ, không có đơn bán đi kèm, nên không so với công nợ.
    t.soSo = false;
    s.luu((nc) => ghiSo(nc, { ngay: NAY, dienGiai: 'A. Thắng thanh toán BH-140', quy: [{ quyId: s.q.tienMat, soTien: 1_539_000, nhom: 'khach_tra' }] }));
    luuDonBan();
    expect(soDuQuy(t.db, s.q.tienMat)).toBe(27_850_000);
    s.luu((nc) => ghiSo(nc, { ngay: NAY, dienGiai: 'Tiền cơm thợ', quy: [{ quyId: s.q.tienMat, soTien: -200_000, nhom: 'chi_khac' }] }));
    expect(soDuQuy(t.db, s.q.tienMat)).toBe(27_650_000);
  });
});

describe('Lỗi giữa chừng thì ba sổ không đổi', () => {
  it('dòng cuối cùng lỗi thì quỹ, kho, nợ, giá vốn, phiếu và số chứng từ đều trả lại', () => {
    const truoc = [s.chup(), s.demDong()];
    expect(() =>
      s.luu((nc) =>
        ghiSo(nc, {
          ct: s.ct('nhan_hang', 'MH-1'), ngay: NAY, dienGiai: 'Mua hàng',
          quy: [{ quyId: s.q.vcb, soTien: -100_000, nhom: 'tra_ncc' }],
          kho: [{ matHangId: s.h.can, kho: 'phu_tung', soLuong: 1000, giaVon: 9_000_000, loai: 'mua' }],
          no: [{ khoanId: 999_999, soTien: 100_000, loai: 'mua' }],
        }),
      ),
    ).toThrow(/FOREIGN KEY/);
    expect([s.chup(), s.demDong()]).toEqual(truoc);
  });

  it('cho lỗi ở từng câu lệnh ghi một, cả lúc lưu và lúc hủy, lần nào sổ cũng nguyên như cũ', () => {
    const that = t.db.insert;
    const chayLoiO = (thu: number, lam: () => void) => {
      let dem = 0;
      t.db.insert = ((...a: Parameters<typeof that>) => {
        if (++dem === thu) throw new Error('Mất điện');
        return that.apply(t.db, a);
      }) as typeof that;
      try {
        lam();
        return false;
      } catch (e) {
        expect((e as Error).message).toBe('Mất điện');
        return true;
      } finally {
        t.db.insert = that;
      }
    };
    const truoc = [s.chup(), s.demDong()];
    let soLan = 0;
    while (chayLoiO(soLan + 1, () => luuDonBan())) {
      soLan++;
      expect([s.chup(), s.demDong()]).toEqual(truoc);
    }
    expect(soLan).toBeGreaterThanOrEqual(8);

    const { ct } = luuDonBan();
    const giua = [s.chup(), s.demDong()];
    let huy = 0;
    while (chayLoiO(huy + 1, () => s.luu((nc) => huySo(nc, ct, HUY)))) {
      huy++;
      expect([s.chup(), s.demDong()]).toEqual(giua);
    }
    expect(huy).toBe(6);
  });
});

describe('Ngày đã chốt', () => {
  it('không ghi được vào ngày đã chốt, câu báo có ngày', () => {
    s.chot('2026-12-30');
    const truoc = [s.chup(), s.demDong()];
    expect(() => luuDonBan('2026-12-30')).toThrow('Ngày 30/12 đã chốt sổ');
    expect([s.chup(), s.demDong()]).toEqual(truoc);
    luuDonBan('2026-12-29');
  });

  it('không hủy được phiếu của ngày đã chốt, mở khóa thì hủy được', () => {
    const { ct } = luuDonBan('2026-12-30');
    s.chot('2026-12-30');
    const truoc = [s.chup(), s.demDong()];
    expect(() => s.luu((nc) => huySo(nc, ct, HUY))).toThrow('Ngày 30/12 đã chốt sổ. Lập phiếu điều chỉnh ngày hôm nay.');
    expect([s.chup(), s.demDong()]).toEqual(truoc);
    s.chot('2026-12-30', 'dang_sua');
    s.luu((nc) => huySo(nc, ct, HUY));
  });

  it('gọi thẳng cơ sở dữ liệu cũng không ghi được vào ngày đã chốt', () => {
    s.chot('2026-12-30');
    const chung = { ngay: '2026-12-30', luc: 0, nguoiId: 1, ctLoai: 'x', ctId: 1, ctSo: 'x', dienGiai: 'x' };
    expect(() => t.db.insert(b.soQuy).values({ ...chung, quyId: s.q.vcb, soTien: 1, mucBaoCao: 'khong' }).run()).toThrow('Ngày này đã chốt sổ');
    expect(() => t.db.insert(b.theKho).values({ ...chung, matHangId: s.h.can, kho: 'phu_tung', soLuong: 1, giaVon: 0, giaTri: 0, loai: 'mua' }).run()).toThrow('Ngày này đã chốt sổ');
    const khoanId = s.luu((nc) => moKhoan(nc, { so: 'phai_thu', khachId: s.k.dung, gocLoai: 'x', gocId: 1, gocSo: 'x', ngay: NAY }));
    expect(() => t.db.insert(b.congNo).values({ ...chung, khoanId, soTien: 1, loai: 'ban' }).run()).toThrow('Ngày này đã chốt sổ');
  });

  it('không ghi trước cho ngày chưa tới', () => {
    expect(() => luuDonBan('2027-01-01')).toThrow('Ngày này chưa tới');
  });
});

describe('Quỹ, kho và nợ không xuống dưới 0', () => {
  const chi = (soTien: number, ngay = NAY) => s.luu((nc) => ghiSo(nc, { ngay, dienGiai: 'Chi', quy: [{ quyId: s.q.tienMat, soTien: -soTien, nhom: 'chi_khac' }] }));
  const xuat = (sl: number, ngay = NAY) => s.luu((nc) => ghiSo(nc, { ct: s.ct('xuat_kho', 'XK'), ngay, dienGiai: 'Xuất', kho: [{ matHangId: s.h.ba, kho: 'son_go', soLuong: -sl, loai: 'xuat_xuong' }] }));

  it('quỹ không đủ tiền thì chặn, báo còn bao nhiêu và thiếu bao nhiêu', () => {
    expect(() => chi(30_000_000)).toThrow('Tiền mặt còn 25.811.000 đ, thiếu 4.189.000 đ');
    chi(25_811_000);
    expect(soDuQuy(t.db, s.q.tienMat)).toBe(0);
    expect(() => chi(1)).toThrow('Tiền mặt còn 0 đ, thiếu 1 đ');
  });

  it('ghi lùi ngày mà làm một ngày sau đó bị âm thì cũng chặn', () => {
    chi(25_000_000, '2026-12-20');
    s.luu((nc) => ghiSo(nc, { ngay: '2026-12-25', dienGiai: 'Thu', quy: [{ quyId: s.q.tienMat, soTien: 10_000_000, nhom: 'thu_khac' }] }));
    expect(() => chi(5_000_000, '2026-12-10')).toThrow('Tiền mặt còn 811.000 đ, thiếu 4.189.000 đ');
    expect(() => chi(1, '2026-11-30')).toThrow('Tiền mặt còn 0 đ');
    chi(5_000_000, '2026-12-25');
  });

  it('kho không đủ hàng thì chặn, kể cả số lẻ và lùi ngày', () => {
    expect(() => xuat(10_000)).toThrow('Kho còn 8, thiếu 2');
    xuat(7500, '2026-12-20');
    expect(() => xuat(1000, '2026-12-10')).toThrow('Kho còn 0,5, thiếu 0,5');
    xuat(500);
    expect(tonKho(t.db, s.h.ba)).toBe(0);
  });

  it('mỗi kho đếm riêng, chuyển kho không làm đổi tổng tồn và giá vốn', () => {
    s.luu((nc) => ghiSo(nc, { ct: s.ct('chuyen_kho', 'CK-1'), ngay: NAY, dienGiai: 'Chuyển', kho: [{ matHangId: s.h.ba, kho: 'son_go', soLuong: -3000, loai: 'chuyen' }, { matHangId: s.h.ba, kho: 'phu_tung', soLuong: 3000, loai: 'chuyen' }] }));
    expect([tonKho(t.db, s.h.ba, 'son_go'), tonKho(t.db, s.h.ba, 'phu_tung'), tonKho(t.db, s.h.ba)]).toEqual([5000, 3000, 8000]);
    expect(() => xuat(6000)).toThrow('Kho còn 5, thiếu 1');
    expect(s.chup().laiLo.laiRong).toBe(0);
  });

  it('không thu quá số khách nợ, không trả quá số gara nợ', () => {
    const thu = s.noCu('phai_thu', { khachId: s.k.baoViet }, 'BH-02', 1_800_000);
    const tra = s.noCu('phai_tra', { nccId: s.n.hungPhat }, 'MH-102', 2_400_000);
    expect(() => s.luu((nc) => ghiSo(nc, { ngay: NAY, dienGiai: 'Thu', quy: [{ quyId: s.q.vcb, soTien: 2_000_000, nhom: 'thu_no' }], no: [{ khoanId: thu, soTien: -2_000_000, loai: 'thu' }] }))).toThrow('Đơn này chỉ còn nợ 1.800.000 đ');
    expect(() => s.luu((nc) => ghiSo(nc, { ngay: NAY, dienGiai: 'Trả', quy: [{ quyId: s.q.vcb, soTien: -3_000_000, nhom: 'tra_ncc' }], no: [{ khoanId: tra, soTien: -3_000_000, loai: 'tra' }] }))).toThrow('Phiếu này chỉ còn nợ 2.400.000 đ');
  });

  it('hủy phiếu thu mà tiền đã chi mất, hủy phiếu mua mà hàng đã dùng thì chặn', () => {
    const thu = s.luu((nc) => ghiSo(nc, { ngay: NAY, dienGiai: 'Thu', quy: [{ quyId: s.q.tienMat, soTien: 1_000_000, nhom: 'thu_khac' }] }));
    chi(26_000_000);
    expect(() => s.luu((nc) => huySo(nc, thu.ct, HUY))).toThrow('Tiền mặt còn 811.000 đ, thiếu 189.000 đ');
    const ct = s.ct('nhan_hang', 'MH-9');
    s.luu((nc) => ghiSo(nc, { ct, ngay: NAY, dienGiai: 'Mua', kho: [{ matHangId: s.h.ba, kho: 'son_go', soLuong: 2000, giaVon: 150_000, loai: 'mua' }] }));
    xuat(9000);
    expect(() => s.luu((nc) => huySo(nc, ct, { ...HUY, loiKho: (_con, thieu) => `Đã bán ${thieu / 1000} cái của phiếu này. Dùng Trả hàng thay cho hủy.` }))).toThrow('Đã bán 1 cái của phiếu này. Dùng Trả hàng thay cho hủy.');
  });

  it('hủy đơn bán khi khoản nợ đã được trả thì phải hủy phiếu thu trước', () => {
    const { ct, kBh } = luuDonBan();
    const thu = s.luu((nc) => ghiSo(nc, { ngay: NAY, dienGiai: 'Thu nợ', quy: [{ quyId: s.q.vcb, soTien: 1_000_000, nhom: 'thu_no' }], no: [{ khoanId: kBh, soTien: -1_000_000, loai: 'thu' }] }));
    expect(() => s.luu((nc) => huySo(nc, ct, HUY))).toThrow('BH-142 đã thu, trả 1.000.000 đ');
    s.luu((nc) => huySo(nc, thu.ct, HUY));
    s.luu((nc) => huySo(nc, ct, HUY));
  });
});

describe('Hủy phiếu', () => {
  it('dòng ngược cùng ngày nghiệp vụ với phiếu cũ, giờ ghi là lúc hủy', () => {
    const { ct } = luuDonBan('2026-12-28');
    t.datGio('2026-12-31', '18:00');
    s.luu((nc) => huySo(nc, ct, HUY));
    const dong = t.db.select().from(b.soQuy).all().filter((d) => d.ctLoai === 'don_ban');
    expect(dong.map((d) => [d.ngay, d.soTien])).toEqual([['2026-12-28', 500_000], ['2026-12-28', -500_000]]);
    expect(dong[1]?.daoCua).toBe(dong[0]?.id);
    expect(dong[1]?.luc).toBeGreaterThan(dong[0]?.luc as number);
  });

  it('hủy lần hai thì báo đã hủy, sổ không đổi thêm', () => {
    const { ct } = luuDonBan();
    s.luu((nc) => huySo(nc, ct, HUY));
    const truoc = [s.chup(), s.demDong()];
    expect(() => s.luu((nc) => huySo(nc, ct, HUY))).toThrow('BH-142 đã hủy rồi');
    expect([s.chup(), s.demDong()]).toEqual(truoc);
  });

  it('số phiếu đã hủy không dùng lại', () => {
    const { ct } = luuDonBan();
    s.luu((nc) => huySo(nc, ct, HUY));
    luuDonBan();
    expect(s.phieu().map((p) => [p.so, p.trangThai])).toEqual([['PT-001', 'da_huy'], ['PT-002', 'da_ghi']]);
  });

  it('hủy phiếu mua mới nhất thì giá vốn về giá của phiếu trước đó', () => {
    const mua = (so: string, ngay: string, giaVon: number) => {
      const ct = s.ct('nhan_hang', so);
      s.luu((nc) => ghiSo(nc, { ct, ngay, dienGiai: 'Mua', kho: [{ matHangId: s.h.can, kho: 'phu_tung', soLuong: 1000, giaVon, loai: 'mua' }] }));
      return ct;
    };
    const gia = () => s.chup().giaVon['PT-01'];
    const a = mua('MH-1', '2026-12-10', 1_200_000);
    const c = mua('MH-2', '2026-12-20', 1_300_000);
    expect(gia()).toBe(1_300_000);
    mua('MH-0', '2026-12-05', 1_100_000);
    expect(gia()).toBe(1_300_000);
    s.luu((nc) => huySo(nc, c, HUY));
    expect(gia()).toBe(1_200_000);
    s.luu((nc) => huySo(nc, a, HUY));
    expect(gia()).toBe(1_100_000);
  });

  it('giá vốn đã chép vào dòng bán thì không đổi khi giá nhập đổi sau đó', () => {
    luuDonBan();
    s.luu((nc) => ghiSo(nc, { ct: s.ct('nhan_hang', 'MH-3'), ngay: NAY, dienGiai: 'Mua', kho: [{ matHangId: s.h.can, kho: 'phu_tung', soLuong: 1000, giaVon: 2_000_000, loai: 'mua' }] }));
    expect(s.chup().laiLo.giaVon).toBe(1_870_000);
  });
});

describe('Ba sổ gốc chỉ thêm dòng', () => {
  it.each(['so_quy', 'the_kho', 'cong_no'])('%s không sửa, không xóa được', (bang) => {
    luuDonBan();
    expect(() => t.sqlite.prepare(`UPDATE ${bang} SET luc = 1`).run()).toThrow('không sửa được');
    expect(() => t.sqlite.prepare(`DELETE FROM ${bang}`).run()).toThrow('không xóa được');
  });

  it('chỉ file ghiSo.ts được ghi vào ba sổ', () => {
    const goc = join(import.meta.dirname, '../../apps/server/src');
    const viPham = readdirSync(goc, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.ts'))
      .filter((f) => /insert\(\s*(soQuy|theKho|congNo)\s*\)|insert\s+into\s+(so_quy|the_kho|cong_no)\b/i.test(readFileSync(join(goc, f), 'utf8')));
    expect(viPham).toEqual([join('nghiepVu', 'ghiSo.ts')]);
  });
});
