import { congNgay, dinhDangNgayNgan, laNgay, ngayTrongThang } from './ngay.ts';
import { boDau } from './chu.ts';
import { choSoLe, type Kho, type MucDonVi, type NhomCong, timDonVi } from './danhMuc.ts';
import { cong, dinhDangTien, nhanChia, phanTram, thanhTien } from './tien.ts';

export type LoaiDong = 'dich_vu' | 'hang_hoa';
export type AiTra = 'bao_hiem' | 'khach';
export const TEN_LOAI_DONG = { dich_vu: 'Dịch vụ', hang_hoa: 'Hàng hóa' } as const;
export const TEN_AI_TRA = { bao_hiem: 'Bảo hiểm', khach: 'Khách' } as const;

/** Phương án làm của từng hạng mục, đúng chữ trên tờ báo giá của gara. */
export const PHUONG_AN = { thay_the: 'Thay thế', sua_chua: 'Sửa chữa', son_go: 'Sơn - Gò' } as const;
export type PhuongAn = keyof typeof PHUONG_AN;
/** Việc gò, sơn trong bảng giá công thì là Sơn - Gò, việc khác là Sửa chữa. */
export const phuongAnCuaNhom = (nhom: NhomCong): PhuongAn => (nhom === 'go' || nhom === 'son' ? 'son_go' : 'sua_chua');

/**
 * giam chỉ còn ở phiếu lập trước Giai đoạn 10, phiếu mới chỉ giảm trên tổng.
 * giamTien là phần của dòng này trong số tiền giảm trên tổng, tính bằng đồng, xem ganGiamTien.
 */
export type DongBan = { loai: LoaiDong; soLuong: number; donGia: number; giam?: number | null | undefined; giamTien?: number | null | undefined; mienPhi?: boolean | null | undefined; aiTra?: AiTra | null | undefined };
/** Dòng miễn phí vẫn giữ đơn giá để khách thấy được tặng bao nhiêu, nhưng tiền luôn là 0. */
export const tienDongBan = (d: Pick<DongBan, 'soLuong' | 'donGia' | 'giam' | 'mienPhi'>): number => (d.mienPhi ? 0 : thanhTien(d.soLuong, d.donGia, d.giam ?? 0));

const giamTienCua = (dong: readonly Pick<DongBan, 'giamTien'>[]): number => cong(dong, (d) => d.giamTien ?? 0);

/** Tổng báo giá, đơn bán = cộng các dòng − giảm giá theo phần trăm − giảm tiền. Không có thuế. */
export function tongBan(dong: readonly DongBan[], chietKhau = 0) {
  const congTho = cong(dong.filter((d) => d.loai === 'dich_vu'), tienDongBan);
  const phuTung = cong(dong.filter((d) => d.loai === 'hang_hoa'), tienDongBan);
  const tienHang = congTho + phuTung;
  const giam = phanTram(tienHang, chietKhau);
  const giamTien = giamTienCua(dong);
  return { congTho, phuTung, tienHang, chietKhau: giam, giamTien, tong: tienHang - giam - giamTien };
}

/** Tiền thật của từng dòng sau mọi khoản giảm. Chia theo số cộng dồn nên cộng lại đúng bằng tổng, không lệch vì làm tròn. */
export function tienTungDongBan(dong: readonly DongBan[], chietKhau: number): number[] {
  let [hang, truoc] = [0, 0];
  return dong.map((d) => {
    hang += tienDongBan(d);
    const sau = hang - phanTram(hang, chietKhau);
    const phan = sau - truoc;
    truoc = sau;
    return Math.max(0, phan - (d.giamTien ?? 0));
  });
}

/** Chia một số tiền cho các phần theo tỉ lệ. Cộng lại đúng bằng số đem chia, không phần nào nhận quá số của mình. */
export function chiaTheoTiLe(soTien: number, phan: readonly number[]): number[] {
  const tong = cong(phan, (x) => x);
  const chia = Math.min(Math.max(soTien, 0), tong);
  let [den, da] = [0, 0];
  return phan.map((x) => {
    den += x;
    const nay = (tong ? nhanChia(chia, den, tong) : 0) - da;
    da += nay;
    return nay;
  });
}

/** Chia số tiền giảm trên tổng vào từng dòng, để khách bỏ bớt việc hay trả lại một món thì vẫn biết món đó giá thật bao nhiêu. */
export function ganGiamTien<T extends DongBan>(dong: readonly T[], chietKhau: number, giamTien: number): (T & { giamTien: number })[] {
  const chua = dong.map((d) => ({ ...d, giamTien: 0 }));
  const phan = chiaTheoTiLe(giamTien, tienTungDongBan(chua, chietKhau));
  return chua.map((d, i) => ({ ...d, giamTien: phan[i] ?? 0 }));
}

/** Các số tròn nghìn, chục nghìn, trăm nghìn ngay dưới tổng, để làm tròn bớt cho khách. */
export const cacSoTron = (tong: number): number[] => [...new Set([1_000, 10_000, 100_000].map((m) => Math.floor(tong / m) * m))].filter((x) => x > 0 && x < tong);

export type BanTien = { dong: readonly DongBan[]; chietKhau: number };

/** Tổng của báo giá đã duyệt: bản chính và các phần phát sinh, mỗi phần có chiết khấu riêng. */
export function tongNhieuBan(cacBan: readonly BanTien[]) {
  const t = cacBan.map((b) => tongBan(b.dong, b.chietKhau));
  return { congTho: cong(t, (x) => x.congTho), phuTung: cong(t, (x) => x.phuTung), tienHang: cong(t, (x) => x.tienHang), chietKhau: cong(t, (x) => x.chietKhau), giamTien: cong(t, (x) => x.giamTien), tong: cong(t, (x) => x.tong) };
}

/**
 * Chia tiền giữa bảo hiểm và khách. Khách trả các dòng ghi Khách trả, cộng mức tự trả theo hợp đồng.
 * Giảm giá và giảm tiền trừ đều vào cả hai phần, phần lẻ đồng nằm ở phía bảo hiểm.
 */
export function chiaNhieuBan(cacBan: readonly BanTien[], mucTuTra: number) {
  const { tong } = tongNhieuBan(cacBan);
  const phanKhach = cong(cacBan, (b) => {
    const dong = b.dong.filter((d) => d.aiTra !== 'bao_hiem');
    const cuaKhach = cong(dong, tienDongBan);
    return cuaKhach - phanTram(cuaKhach, b.chietKhau) - giamTienCua(dong);
  });
  // Giảm gần hết đơn thì phần lẻ đồng có thể làm số này lọt ra ngoài khoảng từ 0 đến tổng.
  const khongTra = Math.min(Math.max(phanKhach, 0), tong);
  const phanBaoHiem = tong - khongTra;
  const tuTra = Math.min(Math.max(mucTuTra, 0), phanBaoHiem);
  return { tong, khongTra, phanBaoHiem, tuTra, baoHiem: phanBaoHiem - tuTra, khach: khongTra + tuTra };
}
export const chiaBaoHiem = (dong: readonly DongBan[], chietKhau: number, mucTuTra: number) => chiaNhieuBan([{ dong, chietKhau }], mucTuTra);

/** Giá thật của một đơn vị sau khi giảm dòng và chiết khấu cả phiếu, để so với giá vốn. */
export const giaSauGiam = (donGia: number, giam = 0, chietKhau = 0): number => {
  const sau = donGia - phanTram(donGia, giam);
  return sau - phanTram(sau, chietKhau);
};
/** Như trên, trừ thêm phần giảm tiền chia cho mỗi đơn vị của dòng. */
export const giaThat = (d: Pick<DongBan, 'soLuong' | 'donGia' | 'giam' | 'giamTien'>, chietKhau = 0): number => {
  const gia = giaSauGiam(d.donGia, d.giam ?? 0, chietKhau);
  return d.giamTien && d.soLuong > 0 ? Math.max(0, gia - nhanChia(d.giamTien, 1000, d.soLuong)) : gia;
};

/**
 * Tiền trả lại khi khách trả một phần của dòng: lấy phần đã trả sau lần này trừ phần đã trả trước đó,
 * nên trả nhiều lần cộng lại vẫn đúng bằng tiền của cả dòng.
 */
export function tienTraLai(d: Pick<DongBan, 'soLuong' | 'donGia' | 'giam' | 'giamTien' | 'mienPhi'>, chietKhau: number, daTra: number, traThem: number): number {
  const sauGiam = (sl: number) => {
    const t = tienDongBan({ ...d, soLuong: sl });
    return t - phanTram(t, chietKhau);
  };
  const caDong = d.giamTien ? Math.max(0, sauGiam(d.soLuong) - d.giamTien) : 0;
  const gia = (sl: number) => (d.giamTien ? nhanChia(caDong, sl, d.soLuong) : sauGiam(sl));
  return gia(daTra + traThem) - gia(daTra);
}

/** Cộng số tháng vào một ngày. 31/12 cộng 6 tháng là 30/06, vì tháng 6 không có ngày 31. */
export function congThangNgay(ngay: string, so: number): string {
  const [n, t, d] = ngay.split('-').map(Number) as [number, number, number];
  const dau = new Date(Date.UTC(n, t - 1 + so, 1)).toISOString().slice(0, 7);
  return `${dau}-${String(Math.min(d, ngayTrongThang(dau))).padStart(2, '0')}`;
}

/** Số tháng bảo hành điền sẵn khi lập phiếu. Hai số này theo điều khoản trên tờ báo giá, muốn đổi thì sửa ở đây. */
export const BAO_HANH_SAN = { phuTung: 6, son: 12 } as const;
/** Vật tư sơn ở Kho Sơn Gò không phải phụ tùng nên không tự điền. */
export const baoHanhHang = (kho: Kho): number => (kho === 'phu_tung' ? BAO_HANH_SAN.phuTung : 0);
/** Bảng giá công đã ghi số tháng thì theo đó. Chưa ghi thì việc sơn lấy số điền sẵn. Việc gõ tay không có nhóm nên nhìn tên việc. */
export const baoHanhCong = (c: { ten?: string | undefined; nhom?: NhomCong | undefined; baoHanhThang?: number | undefined }): number =>
  c.baoHanhThang || ((c.nhom ? c.nhom === 'son' : /^son(\s|$)/.test(boDau(c.ten ?? '').trim())) ? BAO_HANH_SAN.son : 0);

export const DVT_CONG: Record<string, boolean> = { Lần: false, Công: true, Giờ: true, Cái: false, Bộ: false, Quả: false, Xe: false, Lít: true };
/** Tiền công tính theo lần, cái là số tròn, theo giờ thì cho số lẻ. */
export const chamSoLe = (loai: LoaiDong, dvt: string, ds?: readonly MucDonVi[]): boolean =>
  ds ? (timDonVi(dvt, ds)?.choSoLe ?? true) : (loai === 'dich_vu' ? (DVT_CONG[dvt] ?? true) : choSoLe(dvt));

export const KIEM_KHI_GIAO = ['Rửa xe, dọn khoang', 'Khách đã xem phần gò và sơn', 'Trả phụ tùng cũ cho khách', 'Trả giấy tờ và chìa khóa'];

/** Trạng thái người dùng nhìn thấy của một báo giá, tính từ hàng giữ và đơn bán. */
export const TRANG_THAI_BG = {
  nhap: 'Nháp',
  cho_duyet: 'Chờ khách duyệt',
  da_duyet: 'Khách đã duyệt',
  cho_hang: 'Chờ hàng',
  cho_thu: 'Chờ thu tiền',
  da_xong: 'Đã xong',
  tu_choi: 'Khách từ chối',
  da_huy: 'Đã hủy',
} as const;
export type TrangThaiBg = keyof typeof TRANG_THAI_BG;

export const TRANG_THAI_DON = { cho_thu: 'Chờ thu tiền', con_no: 'Còn nợ', thu_du: 'Đã thu đủ', da_huy: 'Đã hủy' } as const;
export type TrangThaiDon = keyof typeof TRANG_THAI_DON;

export const CACH_XAC_NHAN = { zalo: 'Tin nhắn Zalo', dien_thoai: 'Gọi điện thoại', ky_giay: 'Ký trên báo giá' } as const;
export type CachXacNhan = keyof typeof CACH_XAC_NHAN;
export const KHI_BO = { tra_het: 'Trả lại hết', tru_phu_tung: 'Trả lại sau khi trừ phụ tùng đã đặt', khong_tra: 'Không trả lại' } as const;
export type KhiBo = keyof typeof KHI_BO;

/** Câu giải thích khi rê chuột vào nút bị khóa, đúng bảng 18 của trang 3. */
export const VI_SAO_KHOA = {
  khachDongY: 'Khách chưa nhận được báo giá.',
  chuaDuyet: 'Chưa biết khách làm hạng mục nào.',
  daChotGia: 'Giá đã chốt với khách.',
  thieuHang: 'Thiếu phụ tùng để xuất.',
  chuaThu: 'Chưa thu tiền hoặc chưa ghi nợ có hạn trả.',
  daGhiSo: 'Đơn đã ghi sổ. Sai thì hủy đơn trong ngày hoặc trả hàng.',
  hetPhaiThu: 'Không còn khoản nào phải thu.',
  daHuy: 'Phiếu giữ lại để tra cứu.',
} as const;

// ---------- Mã QR chuyển khoản
const muc = (ma: string, giaTri: string) => `${ma}${String(giaTri.length).padStart(2, '0')}${giaTri}`;
/** CRC-16/CCITT-FALSE, dùng cho 4 ký tự cuối của mã QR ngân hàng. */
export function crc16(s: string): string {
  let c = 0xffff;
  for (const k of s) {
    c ^= k.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}

/** Nội dung mã QR nhận tiền theo chuẩn VietQR (EMVCo, dịch vụ chuyển nhanh đến tài khoản). */
export function maVietQr({ bin, soTaiKhoan, soTien, noiDung }: { bin: string; soTaiKhoan: string; soTien: number; noiDung: string }): string {
  const nd = boDau(noiDung).toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 25);
  const than = [
    muc('00', '01'),
    muc('01', '12'),
    muc('38', muc('00', 'A000000727') + muc('01', muc('00', bin) + muc('01', soTaiKhoan)) + muc('02', 'QRIBFTTA')),
    muc('53', '704'),
    muc('54', String(soTien)),
    muc('58', 'VN'),
    ...(nd ? [muc('62', muc('08', nd))] : []),
    '6304',
  ].join('');
  return than + crc16(than);
}

/** "BH-142", "89C-112.99" → "BH142 89C11299" */
export const noiDungChuyenKhoan = (so: string, bienSo?: string | null): string => [so, bienSo].filter(Boolean).map((s) => (s as string).replace(/[^A-Za-z0-9]/g, '')).join(' ');

// ---------- Lời nhắn soạn sẵn
type TinBaoGia = { ten: string; so: string; bienSo?: string | null | undefined; tong: number; phanKhach?: number | null; /** Số ngày báo giá còn hiệu lực, tính từ ngày lập. */ soNgay: number; tenGara: string };
/** Lời nhắn gửi báo giá. Người dùng sửa được, phần mềm chỉ mở Zalo chứ không tự gửi. */
export const tinGuiBaoGia = (t: TinBaoGia): string =>
  `Chào ${t.ten}, ${thuongGara(t.tenGara)} gửi báo giá ${t.so}${t.bienSo ? ` cho xe ${t.bienSo}` : ''}.\nTổng ${dinhDangTien(t.tong)}${t.phanKhach != null && t.phanKhach !== t.tong ? `, trong đó phần của anh/chị là ${dinhDangTien(t.phanKhach)}` : ''}.\nBáo giá có hiệu lực ${t.soNgay} ngày. Anh/chị trả lời giúp gara đồng ý hoặc cần đổi mục nào.`;
export const tinHoiBaoGia = (t: { ten: string; so: string; bienSo?: string | null | undefined; ngayGui: string; tenGara: string }): string =>
  `Chào ${t.ten}, ${thuongGara(t.tenGara)} đã gửi báo giá ${t.so}${t.bienSo ? ` cho xe ${t.bienSo}` : ''} ngày ${dinhDangNgayNgan(t.ngayGui)}. Anh/chị xem giúp và trả lời gara nhé.`;
export const tinPhatSinh = (t: { ten: string; so: string; moTa: string; them: number; tong: number; tenGara: string }): string =>
  `Chào ${t.ten}, ${thuongGara(t.tenGara)} báo thêm cho phiếu ${t.so}: ${t.moTa}\nPhát sinh ${dinhDangTien(t.them)}, tổng mới ${dinhDangTien(t.tong)}. Anh/chị đồng ý thì gara mới làm.`;
/** "Gara Cường Đạt" thành "gara Cường Đạt" để đặt giữa câu. */
export const thuongGara = (s: string) => (/^gara\b/i.test(s) ? `gara${s.slice(4)}` : s);

/** Báo giá gửi từ 2 ngày mà khách chưa trả lời thì nhắc. */
export const quaHaiNgay = (ngayGui: string, homNay: string): boolean => laNgay(ngayGui) && congNgay(ngayGui, 2) <= homNay;
