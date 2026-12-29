import { congNgay, congThang, cuoiThang, dauThang, dinhDangNgay, dinhDangThang, gioCua, LOAI_KHACH, LOC_KHACH, LOC_NHOM, LOC_TRA, ngay, ngayCua, phanTramDoi, QtLoc, thang, thangCua, thuCua } from '@garapro/core';
import { z } from 'zod';
import type { Db } from '../db/mo.ts';
import { taoExcel } from '../khung/excel.ts';
import { taiVe, xem } from '../khung/viec.ts';
import { quyTac } from './caiDat.ts';
import { soCuaNgay, trangThaiCacNgay } from './chotSo.ts';
import { laiLoKy } from './laiLo.ts';
import { congNgayLai, locDon, type SoMotNgay, tongKy, tungNgay } from './soLieu.ts';

const nam = z.string().regex(/^\d{4}$/, 'Chọn năm');

/** Ngày đầu tiên có số liệu, để tháng bắt đầu dùng không bị coi là quên chốt các ngày trước đó. */
const ngayDau = (db: Db): string | null =>
  (db.$client.prepare('SELECT min(n) n FROM (SELECT min(ngay) n FROM so_quy UNION ALL SELECT min(ngay) FROM cong_no UNION ALL SELECT min(ngay) FROM the_kho)').get() as { n: string | null }).n;

xem({
  duong: '/tong-quan/ngay',
  quyen: 'ca_hai',
  hoi: z.object({ ngay: ngay() }),
  lam: ({ db }, h) => {
    const tu = congNgay(h.ngay, -13);
    const co = new Map(tungNgay(db, tu, h.ngay).map((x) => [x.ngay, x.doanhThu]));
    const bieuDo = Array.from({ length: 14 }, (_, i) => congNgay(tu, i)).map((n) => ({ ngay: n, doanhThu: co.get(n) ?? 0 }));
    return { ...soCuaNgay(db, h.ngay), homTruoc: bieuDo.at(-2)?.doanhThu ?? 0, bieuDo };
  },
});

const TRONG: Omit<SoMotNgay, 'ngay'> = { soDon: 0, doanhThu: 0, dichVu: 0, phuTung: 0, thu: 0, soPhieuThu: 0, chi: 0, soPhieuChi: 0 };
/** Sổ từng ngày của một tháng: ngày làm việc, và cả ngày nghỉ nếu có phát sinh. */
function soThang(db: Db, t: string, homNay: string) {
  const [tu, den] = [dauThang(t), cuoiThang(t)];
  const cacNgay = tungNgay(db, tu, den);
  const co = new Map(cacNgay.map((x) => [x.ngay, x]));
  const so = new Map(trangThaiCacNgay(db, tu, den).map((x) => [x.ngay, x]));
  const { ngayNghi } = quyTac(db);
  const dau = ngayDau(db);
  const ngay: (SoMotNgay & { so: { trangThai: 'da_chot' | 'dang_sua'; luc: number; soLanSua: number } | null })[] = [];
  for (let n = tu; n <= den && n <= homNay; n = congNgay(n, 1)) {
    if (!co.has(n) && !so.has(n) && (ngayNghi.includes(thuCua(n)) || !dau || n < dau)) continue;
    const s = so.get(n);
    ngay.push({ ...(co.get(n) ?? { ngay: n, ...TRONG }), so: s ? { trangThai: s.trangThai, luc: s.luc, soLanSua: s.soLanSua } : null });
  }
  return { ngay: ngay.toReversed(), tong: congNgayLai(cacNgay), daChot: ngay.filter((n) => n.so?.trangThai === 'da_chot').length, ngayLam: ngay.length };
}
xem({
  duong: '/tong-quan/thang',
  quyen: 'ca_hai',
  hoi: z.object({ thang: thang() }),
  lam: ({ db, homNay }, h) => {
    const truoc = congThang(h.thang, -1);
    return { thang: h.thang, ...soThang(db, h.thang, homNay), laiRong: laiLoKy(db, dauThang(h.thang), cuoiThang(h.thang)).laiRong, thangTruoc: tongKy(db, dauThang(truoc), cuoiThang(truoc)).doanhThu };
  },
});

/** Từng tháng của một năm, chỉ những tháng đã qua và có số liệu. */
function soNam(db: Db, n: string, homNay: string) {
  const cacNgay = tungNgay(db, `${n}-01-01`, `${n}-12-31`);
  const theo = Map.groupBy(cacNgay, (x) => thangCua(x.ngay));
  const dau = thangCua(ngayDau(db) ?? homNay);
  const thang = Array.from({ length: 12 }, (_, i) => `${n}-${String(i + 1).padStart(2, '0')}`).filter((t) => t >= dau && t <= thangCua(homNay)).map((t) => ({ thang: t, ...congNgayLai(theo.get(t) ?? []) }));
  const truoc = `${Number(n) - 1}-12`;
  return { nam: n, thang, tong: congNgayLai(cacNgay), thang12Truoc: truoc >= dau ? tongKy(db, dauThang(truoc), cuoiThang(truoc)).doanhThu : null };
}
xem({ duong: '/tong-quan/nam', quyen: 'ca_hai', hoi: z.object({ nam }), lam: ({ db, homNay }, h) => soNam(db, h.nam, homNay) });
xem({ duong: '/tong-quan/loc', quyen: 'ca_hai', hoi: QtLoc, lam: ({ db }, h) => ({ ...h, ...locDon(db, h) }) });

// ---------- Excel
const TIEN = '#,##0';
taiVe({
  duong: '/tong-quan/thang/excel',
  quyen: 'ca_hai',
  hoi: z.object({ thang: thang() }),
  lam: ({ db, homNay }, h) => {
    const s = soThang(db, h.thang, homNay);
    return taoExcel(`So tung ngay ${h.thang}.xlsx`, [{
      ten: dinhDangThang(h.thang),
      cot: [{ ten: 'Ngày', rong: 12 }, { ten: 'Số đơn', rong: 9 }, ...['Doanh thu', 'Tiền thu', 'Tiền chi'].map((ten) => ({ ten, rong: 16, kieu: TIEN })), { ten: 'Sổ ngày', rong: 30 }],
      dong: [
        ...s.ngay.toReversed().map((n) => [dinhDangNgay(n.ngay), n.soDon, n.doanhThu, n.thu, n.chi, n.so ? `${n.so.trangThai === 'da_chot' ? `Đã chốt sổ ${gioCua(n.so.luc)}` : 'Đang mở để sửa'}${n.so.soLanSua ? `, sửa ${n.so.soLanSua} lần` : ''}` : 'Chưa chốt sổ']),
        ['Tổng', s.tong.soDon, s.tong.doanhThu, s.tong.thu, s.tong.chi, `Đã chốt ${s.daChot} trên ${s.ngayLam} ngày làm việc`],
      ],
    }]);
  },
});
taiVe({
  duong: '/tong-quan/nam/excel',
  quyen: 'ca_hai',
  hoi: z.object({ nam }),
  lam: ({ db, homNay }, h) => {
    const s = soNam(db, h.nam, homNay);
    return taoExcel(`Doanh thu nam ${h.nam}.xlsx`, [{
      ten: `Năm ${h.nam}`,
      cot: [{ ten: 'Tháng', rong: 14 }, ...['Dịch vụ', 'Phụ tùng', 'Doanh thu'].map((ten) => ({ ten, rong: 18, kieu: TIEN })), { ten: 'So với tháng trước', rong: 20 }],
      dong: [...s.thang.map((t, i) => [dinhDangThang(t.thang), t.dichVu, t.phuTung, t.doanhThu, phanTramDoi(t.doanhThu, s.thang[i - 1]?.doanhThu ?? s.thang12Truoc ?? 0) ?? 'Chưa có số']), ['Cả năm', s.tong.dichVu, s.tong.phuTung, s.tong.doanhThu, '']],
    }]);
  },
});
taiVe({
  duong: '/tong-quan/loc/excel',
  quyen: 'ca_hai',
  hoi: QtLoc,
  lam: ({ db }, h) => {
    const s = locDon(db, h);
    return taoExcel(`Don ban ${h.tu} den ${h.den}.xlsx`, [
      {
        ten: 'Đơn khớp bộ lọc',
        cot: [{ ten: 'Ngày', rong: 12 }, { ten: 'Giờ', rong: 8 }, { ten: 'Đơn', rong: 10 }, { ten: 'Biển số', rong: 13 }, { ten: 'Khách', rong: 30 }, { ten: 'Loại khách', rong: 12 }, ...['Doanh thu', 'Đã thu', 'Còn nợ'].map((ten) => ({ ten, rong: 16, kieu: TIEN }))],
        dong: [...s.don.map((d) => [dinhDangNgay(d.ngay), ngayCua(d.luc) === d.ngay ? gioCua(d.luc) : '', d.so, d.bienSo ?? '', [d.khach, d.congTy].filter(Boolean).join(', '), LOAI_KHACH[d.loaiKhach], d.doanhThu, d.daThu, d.conNo]), ['Tổng', '', `${s.soDon} đơn`, '', '', '', s.doanhThu, s.daThu, s.conNo]],
      },
      { ten: 'Bộ lọc', cot: [{ ten: 'Lọc theo', rong: 20 }, { ten: 'Chọn', rong: 34 }], dong: [['Khoảng ngày', `${dinhDangNgay(h.tu)} đến ${dinhDangNgay(h.den)}`], ['Doanh thu', LOC_NHOM[h.nhom]], ['Khách', LOC_KHACH[h.khach]], ['Trả tiền', LOC_TRA[h.tra]]] },
    ]);
  },
});
