import { cong, congThang, cuoiThang, dauThang, dinhDangThang, giaiThichChi, giaiThichLai, type LaiLo, phanTramDoi, thang, vietThang } from '@garapro/core';
import { z } from 'zod';
import type { Db } from '../db/mo.ts';
import { taoExcel } from '../khung/excel.ts';
import { KHONG_CO_DL, taiVe, xem } from '../khung/viec.ts';
import { kiemTraSo } from './kiemTraSo.ts';
import { laiLoKy } from './laiLo.ts';
import { cuoiNgay, tongKy } from './soLieu.ts';

type DongBc = { ma: string; ten: string; nay: number; truoc: number; doi: string | null; dam?: boolean };
const dong = (ma: string, ten: string, nay: number, truoc: number, dam?: boolean): DongBc => ({ ma, ten, nay, truoc, doi: phanTramDoi(nay, truoc), ...(dam ? { dam } : {}) });

// ---------- Lãi lỗ
export function baoCaoLaiLo(db: Db, t: string) {
  const truocT = congThang(t, -1);
  const doc = (x: string) => ({ ...laiLoKy(db, dauThang(x), cuoiThang(x)), ...tongKy(db, dauThang(x), cuoiThang(x)) });
  const [n, c] = [doc(t), doc(truocT)];
  const co = (lay: (x: LaiLo) => number) => lay(n) !== 0 || lay(c) !== 0;
  const cacDong = [
    dong('dich_vu', 'Doanh thu dịch vụ, công thợ sơn gò', n.dichVu, c.dichVu),
    dong('phu_tung', 'Doanh thu phụ tùng, vật tư', n.phuTung, c.phuTung),
    dong('doanh_thu', 'Tổng doanh thu', n.doanhThu, c.doanhThu, true),
    dong('gia_von', 'Giá vốn hàng bán', -n.giaVon, -c.giaVon),
    dong('lai_gop', 'Lợi nhuận gộp', n.laiGop, c.laiGop, true),
    dong('chi_phi', 'Chi phí vận hành, điện nước, chi xưởng', -n.chiPhi, -c.chiPhi),
    dong('luong', 'Lương nhân viên', -n.luong, -c.luong),
    ...(co((x) => x.haoHut) ? [dong('hao_hut', 'Hao hụt kho, bảo hành, giảm nợ', -n.haoHut, -c.haoHut)] : []),
    ...(co((x) => x.thuKhac) ? [dong('thu_khac', 'Thu nhập khác', n.thuKhac, c.thuKhac)] : []),
    dong('lai_rong', 'Lợi nhuận ròng', n.laiRong, c.laiRong, true),
  ];
  // Chi phí viết bằng số âm thì chi nhiều hơn là "+5%", đúng như bản vẽ.
  for (const d of cacDong) if (['gia_von', 'chi_phi', 'luong', 'hao_hut'].includes(d.ma)) d.doi = phanTramDoi(-d.nay, -d.truoc);
  const giaiThich = giaiThichLai(n.laiRong, c.laiRong, [
    { ten: 'Doanh thu dịch vụ', nay: n.dichVu, truoc: c.dichVu, dau: 1 }, { ten: 'Doanh thu phụ tùng', nay: n.phuTung, truoc: c.phuTung, dau: 1 }, { ten: 'Thu nhập khác', nay: n.thuKhac, truoc: c.thuKhac, dau: 1 },
    { ten: 'Giá vốn', nay: n.giaVon, truoc: c.giaVon, dau: -1 }, { ten: 'Chi phí vận hành', nay: n.chiPhi, truoc: c.chiPhi, dau: -1 }, { ten: 'Lương nhân viên', nay: n.luong, truoc: c.luong, dau: -1 }, { ten: 'Hao hụt', nay: n.haoHut, truoc: c.haoHut, dau: -1 },
  ], vietThang(truocT));
  return { thang: t, thangTruoc: truocT, doanhThu: n.doanhThu, giaVon: n.giaVon, chiPhi: n.chiPhi, luong: n.luong, laiRong: n.laiRong, doiLai: phanTramDoi(n.laiRong, c.laiRong), dong: cacDong, giaiThich, khachNo: cuoiNgay(db, cuoiThang(t)).khachNo };
}
xem({ duong: '/bao-cao/lai-lo', quyen: 'ca_hai', hoi: z.object({ thang: thang() }), lam: ({ db }, h) => baoCaoLaiLo(db, h.thang) });

// ---------- Thu chi
const hoiThuChi = z.object({ thang: thang(), quyId: z.coerce.number().int().positive().optional() });
/** Tiền thật vào ra trong tháng, cộng từ sổ quỹ. Phiếu đã hủy có dòng ngược nên tự về 0. */
export function baoCaoThuChi(db: Db, t: string, quyId?: number) {
  const truocT = congThang(t, -1);
  const loc = quyId ? `AND s.quy_id = ${quyId}` : '';
  const doc = (x: string) =>
    db.$client.prepare(`SELECT CASE WHEN n.ma = 'luong' THEN s.ct_loai ELSE 'n' || n.id END ma, CASE WHEN s.ct_loai = 'ung_luong' THEN 'Ứng lương' WHEN s.ct_loai = 'tra_luong' THEN 'Trả lương' ELSE n.ten END ten, n.ten nhom, n.chieu, sum(s.so_tien) tien
      FROM so_quy s JOIN nhom_thu_chi n ON n.id = s.nhom_id WHERE s.ngay BETWEEN ? AND ? ${loc} GROUP BY 1`).all(dauThang(x), cuoiThang(x)) as { ma: string; ten: string; nhom: string; chieu: 'thu' | 'chi'; tien: number }[];
  const [nay, cu] = [doc(t), doc(truocT)];
  const gop = (chieu: 'thu' | 'chi') => {
    const d = chieu === 'thu' ? 1 : -1;
    const ma = [...new Set([...nay, ...cu].filter((x) => x.chieu === chieu).map((x) => x.ma))];
    return ma.map((m) => {
      const [a, b] = [nay.find((x) => x.ma === m), cu.find((x) => x.ma === m)];
      const [x, y] = [(a?.tien ?? 0) * d, (b?.tien ?? 0) * d];
      return { ma: m, ten: a?.ten ?? b?.ten ?? '', nhom: a?.nhom ?? b?.nhom ?? '', nay: x, truoc: y, doi: phanTramDoi(x, y) };
    }).filter((x) => x.nay !== 0 || x.truoc !== 0).toSorted((a, b) => b.nay - a.nay || b.truoc - a.truoc);
  };
  const du = (den: string, dau: string) => (db.$client.prepare(`SELECT coalesce(sum(s.so_tien), 0) s FROM so_quy s WHERE s.ngay ${dau} ? ${loc}`).get(den) as { s: number }).s;
  const [thu, chi] = [gop('thu'), gop('chi')];
  const tong = (ds: { nay: number; truoc: number }[]) => ({ nay: cong(ds, (x) => x.nay), truoc: cong(ds, (x) => x.truoc) });
  const [tt, tc] = [tong(thu), tong(chi)];
  // Chuyển quỹ và số dư ban đầu làm tiền trong quỹ đổi mà không phải thu chi.
  const khac = (db.$client.prepare(`SELECT coalesce(sum(s.so_tien), 0) s FROM so_quy s WHERE s.phieu_id IS NULL AND s.ngay BETWEEN ? AND ? ${loc}`).get(dauThang(t), cuoiThang(t)) as { s: number }).s;
  const [dauKy, cuoiKy] = [du(dauThang(t), '<'), du(cuoiThang(t), '<=')];
  return {
    thang: t, thangTruoc: truocT, dauKy, cuoiKy, khac, khop: dauKy + tt.nay - tc.nay + khac === cuoiKy,
    thu, chi, tongThu: { ...tt, doi: phanTramDoi(tt.nay, tt.truoc) }, tongChi: { ...tc, doi: phanTramDoi(tc.nay, tc.truoc) }, giaiThich: `${giaiThichChi(tc.nay, tc.truoc, chi, vietThang(t))} Tổng thu trừ tổng chi không phải là lãi, vì còn khách nợ và hàng tồn kho. Xem lãi ở màn Báo cáo lãi lỗ.`,
  };
}
xem({ duong: '/bao-cao/thu-chi', quyen: 'ca_hai', hoi: hoiThuChi, lam: ({ db }, h) => baoCaoThuChi(db, h.thang, h.quyId) });

xem({ duong: '/bao-cao/kiem-tra', quyen: 'ca_hai', hoi: KHONG_CO_DL, lam: ({ db, homNay, luc }) => ({ luc, muc: kiemTraSo(db, homNay) }) });

// ---------- Excel
const cotBc = (t: string, truoc: string, dau: string) => [{ ten: dau, rong: 44 }, ...[t, truoc].map((x) => ({ ten: dinhDangThang(x), rong: 18, kieu: '#,##0' })), { ten: 'Thay đổi', rong: 14 }];
taiVe({
  duong: '/bao-cao/lai-lo/excel',
  quyen: 'ca_hai',
  hoi: z.object({ thang: thang() }),
  lam: ({ db }, h) => {
    const b = baoCaoLaiLo(db, h.thang);
    return taoExcel(`Lai lo ${h.thang}.xlsx`, [{ ten: 'Lãi lỗ', cot: cotBc(b.thang, b.thangTruoc, 'Khoản mục'), dong: b.dong.map((d) => [d.ten, d.nay, d.truoc, d.doi ?? '']) }]);
  },
});
taiVe({
  duong: '/bao-cao/thu-chi/excel',
  quyen: 'ca_hai',
  hoi: hoiThuChi,
  lam: ({ db }, h) => {
    const b = baoCaoThuChi(db, h.thang, h.quyId);
    const trang = (ten: string, ds: typeof b.thu, t: typeof b.tongThu) => ({ ten, cot: cotBc(b.thang, b.thangTruoc, 'Nhóm'), dong: [...ds.map((d) => [d.ten, d.nay, d.truoc, d.doi ?? '']), ['Tổng', t.nay, t.truoc, t.doi ?? '']] });
    return taoExcel(`Thu chi ${h.thang}.xlsx`, [
      trang('Tiền thu', b.thu, b.tongThu), trang('Tiền chi', b.chi, b.tongChi),
      { ten: 'Tổng', cot: [{ ten: dinhDangThang(b.thang), rong: 34 }, { ten: 'Số tiền', rong: 18, kieu: '#,##0' }], dong: [['Đầu tháng', b.dauKy], ['Tổng thu', b.tongThu.nay], ['Tổng chi', -b.tongChi.nay], ['Chuyển quỹ, số dư ban đầu', b.khac], ['Cuối tháng', b.cuoiKy]] },
    ]);
  },
});
