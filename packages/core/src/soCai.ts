/**
 * Mỗi dòng của ba sổ gốc mang một loại. Loại quyết định dòng đó nằm ở đâu trong báo cáo lãi lỗ,
 * nên báo cáo luôn tính được bằng cách cộng các dòng, không cần sổ thứ tư.
 */
export type MucBaoCao = 'doanh_thu' | 'gia_von' | 'chi_phi' | 'thu_khac' | 'hao_hut' | 'khong';

/** Mục của một nhóm thu chi trong báo cáo, đúng ba lựa chọn ở màn Thêm nhóm. */
export const MUC_NHOM = { chi_phi: 'Chi phí vận hành', thu_khac: 'Thu nhập khác', khong: 'Không tính' } as const;
export type MucNhom = keyof typeof MUC_NHOM;
/** Mục của một dòng sổ quỹ: theo nhóm, riêng khoản chi cho một xe thì vào giá vốn của xe đó. */
export type MucQuy = MucNhom | 'gia_von';

export const LOAI_KHO = {
  dau_ky: 'khong',
  mua: 'khong',
  tra_ncc: 'khong',
  chuyen: 'khong',
  ban: 'gia_von',
  khach_tra: 'gia_von',
  xuat_xuong: 'gia_von',
  tra_xuong: 'gia_von',
  kiem_ke: 'hao_hut',
  bao_hanh: 'hao_hut',
  hong: 'hao_hut',
} as const satisfies Record<string, MucBaoCao>;
export type LoaiKho = keyof typeof LOAI_KHO;

/** Dấu của dòng công nợ khi vào báo cáo: 1 là cùng dấu, -1 là ngược dấu. */
export const LOAI_NO = {
  dau_ky: ['khong', 1],
  ban: ['doanh_thu', 1],
  khach_tra_hang: ['doanh_thu', 1],
  thu: ['khong', 1],
  hoan_tien: ['khong', 1],
  nhan_coc: ['khong', 1],
  tru_coc: ['khong', 1],
  hoan_coc: ['khong', 1],
  giu_coc: ['thu_khac', -1],
  giam_no: ['hao_hut', -1],
  chuyen_no: ['khong', 1],
  mua: ['khong', 1],
  van_chuyen: ['chi_phi', 1],
  tra: ['khong', 1],
  tra_hang_ncc: ['khong', 1],
  tra_truoc: ['khong', 1],
  dung_tra_truoc: ['khong', 1],
  ung: ['khong', 1],
  tru_luong: ['khong', 1],
} as const satisfies Record<string, readonly [MucBaoCao, 1 | -1]>;
export type LoaiNo = keyof typeof LOAI_NO;

/** phai_thu: khách nợ gara. phai_tra: gara nợ nhà cung cấp. tra_truoc: tiền gara để lại chỗ nhà cung cấp. coc: tiền khách đặt trước. ung_luong: thợ đã ứng, chưa trừ vào lương. */
export const SO_NO = { phai_thu: 'Phải thu', phai_tra: 'Phải trả', tra_truoc: 'Tiền trả trước', coc: 'Tiền cọc', ung_luong: 'Ứng lương' } as const;
export type SoNo = keyof typeof SO_NO;

export type PhatSinh = { doanhThu: number; giaVon: number; chiPhi: number; thuKhac: number; haoHut: number; luong: number };
export type LaiLo = PhatSinh & { laiGop: number; laiRong: number };

export const KHONG_PHAT_SINH: PhatSinh = { doanhThu: 0, giaVon: 0, chiPhi: 0, thuKhac: 0, haoHut: 0, luong: 0 };

type DongSo = { quy: { mucBaoCao: MucQuy; soTien: number }[]; kho: { loai: LoaiKho; giaTri: number }[]; no: { loai: LoaiNo; soTien: number }[] };

/** Cộng các dòng của ba sổ thành phát sinh trong kỳ. Dòng ngược mang dấu ngược nên phiếu đã hủy tự về 0. */
export function congPhatSinh(d: DongSo, luong = 0): PhatSinh {
  const kq: Record<Exclude<MucBaoCao, 'khong'>, number> = { doanh_thu: 0, gia_von: 0, chi_phi: 0, thu_khac: 0, hao_hut: 0 };
  // Tiền ra khỏi quỹ mang dấu trừ, vào chi phí và giá vốn thì là số dương.
  for (const x of d.quy) if (x.mucBaoCao !== 'khong') kq[x.mucBaoCao] += x.mucBaoCao === 'thu_khac' ? x.soTien : -x.soTien;
  for (const x of d.kho) {
    const muc = LOAI_KHO[x.loai];
    if (muc !== 'khong') kq[muc] -= x.giaTri;
  }
  for (const x of d.no) {
    const [muc, dau] = LOAI_NO[x.loai];
    if (muc !== 'khong') kq[muc] += dau * x.soTien;
  }
  const s = (n: number) => (n === 0 ? 0 : n);
  return { doanhThu: s(kq.doanh_thu), giaVon: s(kq.gia_von), chiPhi: s(kq.chi_phi), thuKhac: s(kq.thu_khac), haoHut: s(kq.hao_hut), luong };
}

/** Lãi ròng = doanh thu − giá vốn − chi phí vận hành − lương và phụ cấp + thu nhập khác − hao hụt, bảo hành, nợ đã giảm. */
export function tinhLaiLo(p: PhatSinh): LaiLo {
  const laiGop = p.doanhThu - p.giaVon;
  return { ...p, laiGop, laiRong: laiGop - p.chiPhi - p.luong + p.thuKhac - p.haoHut };
}

/** Chia một số tiền cho các khoản nợ, khoản đứng trước được trả trước. Trả về phần thừa nếu tiền nhiều hơn tổng nợ. */
export function chiaTien(soTien: number, con: readonly number[]): { chia: number[]; thua: number } {
  let du = soTien;
  const chia = con.map((c) => {
    const lay = Math.min(Math.max(c, 0), du);
    du -= lay;
    return lay;
  });
  return { chia, thua: du };
}

/** Giá bán gợi ý: giá vốn nhân hệ số trong Cài đặt (1,3 lưu là 1300), làm tròn lên 1.000 đ. */
export const giaBanGoiY = (giaVon: number, heSo: number) => Math.ceil((giaVon * heSo) / 1_000_000) * 1000;
