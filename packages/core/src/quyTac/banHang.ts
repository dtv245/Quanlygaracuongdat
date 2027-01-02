import { z } from 'zod';
import { chamSoLe, chiaBaoHiem, type DongBan, ganGiamTien, type LoaiDong, tongBan } from '../banHang.ts';
import type { MucDonVi } from '../danhMuc.ts';
import { dinhDangNgay, dinhDangNgayNgan, lucTu, ngayGioCua } from '../ngay.ts';
import { dinhDangSo, dinhDangTien } from '../tien.ts';
import { chu, chuTuyChon, dienThoai, dienThoaiDem, KIEM_LUON, ma, matKhauDoiNgay, maTuyChon, ngay, tien, tienDuong } from './chung.ts';
import { bienSo, cotXe, laSoTron, soKmTuyChon } from './danhMuc.ts';
import { maGiaoDich, ngayTuyChon, tepIds } from './muaKho.ts';

export const CAU_BAN = {
  dangOXuong: (so: string) => `Xe này đang ở xưởng, phiếu ${so}`,
  lanTruocKm: (km: string) => `Lần trước là ${km} km. Kiểm tra lại.`,
  gioQua: 'Giờ hẹn đã qua',
  gioNayQua: 'Giờ này đã qua',
  thieuGia: (lanTruoc?: number | null) => `Chưa có giá.${lanTruoc ? ` Lần trước ${dinhDangTien(lanTruoc)}.` : ''}`,
  duoiVon: (von: number) => `Thấp hơn giá vốn ${dinhDangTien(von)}`,
  thieuViec: 'Nhập tên việc, hoặc xóa dòng này',
  hoSoTrung: (xe: string) => `Số hồ sơ này đã dùng cho xe ${xe}`,
  vuotTong: (tong: number) => `Lớn hơn tổng báo giá ${dinhDangTien(tong)}`,
  vuotDon: (tong: number) => `Lớn hơn tổng đơn ${dinhDangTien(tong)}`,
  giamDonBaoHiem: 'Xe bảo hiểm thì số tiền đã chốt ở báo giá. Muốn bớt cho khách thì bấm Giảm nợ ở màn Công nợ.',
  chiDuyet: (sl: string, dvt: string) => `Khách chỉ duyệt ${sl} ${dvt.toLowerCase()}. Cần thêm thì báo phát sinh.`,
  duyetNhieuHon: (sl: string, dvt: string) => `Khách đã duyệt ${sl} ${dvt.toLowerCase()}. Tổng đơn phải bằng tổng khách duyệt.`,
  quaHan: (tien: number, don: string) => `còn ${dinhDangTien(tien)} quá hạn ở đơn ${don}, vẫn ghi nợ được.`,
  hanTruocBan: (n: string) => `Hạn trả ${dinhDangNgay(n)} đang trước ngày bán`,
  khachThieu: (dua: number, thieu: number) => `Khách đưa ${dinhDangTien(dua)}, còn thiếu ${dinhDangTien(thieu)}`,
  thoiThieu: (thoi: number, ten: string, con: number) => `Cần thối ${dinhDangTien(thoi)} nhưng quỹ ${ten.toLowerCase()} chỉ còn ${dinhDangTien(con)}`,
  phaiTra: (ten: string, so: number) => `${ten} phải trả ${dinhDangTien(so)}`,
  xuLyThua: (n: number) => `Chọn cách xử lý ${dinhDangTien(n)} thừa`,
  cocThieu: (con: number, can: number) => `Cọc còn ${dinhDangTien(con)}, không trừ được ${dinhDangTien(can)}`,
  cocKhac: (bg: string, don: string) => `Cọc này của báo giá ${bg}, đơn đang mở là ${don}`,
  noKhongSdt: 'Khách lẻ chưa có điện thoại thì không cho nợ',
  vangLaiKhongNo: 'Khách vãng lai không ghi nợ được. Muốn cho nợ thì chọn khách có tên và số điện thoại.',
  vangLaiTraDu: (tong: number) => `Khách vãng lai trả đủ ngay ${dinhDangTien(tong)}`,
  cocLon: (n: number) => `Lớn hơn giá trị báo giá ${dinhDangTien(n)}`,
  khauTruLon: (n: number) => `Lớn hơn số đã nhận ${dinhDangTien(n)}`,
  kmGiao: (km: string) => `Nhỏ hơn lúc nhận ${km} km`,
  truocGioThu: (luc: string) => `Trước giờ thu tiền ${luc}`,
  chuaToiGio: 'Giờ này chưa tới',
  khachKhac: 'Khác chủ xe thì phải có điện thoại người nhận',
  xeCuaAi: (ten: string) => `Xe này của ${ten}. Đổi chủ thì bấm Đổi chủ xe ở màn Khách và xe.`,
  hetHieuLuc: (n: string) => `Báo giá đã hết hiệu lực ngày ${dinhDangNgay(n)}. Xem lại giá rồi gửi lại cho khách.`,
  coTraHang: (so: string) => `Đơn này đã có phiếu trả hàng ${so}. Hủy phiếu đó trước.`,
  thieuDon: (tong: number, moi: number) => `Tổng đơn ${dinhDangSo(tong)}, mới có ${dinhDangSo(moi)}. ${moi < tong ? 'Còn thiếu' : 'Thừa'} ${dinhDangTien(Math.abs(tong - moi))}.`,
  phatSinhCho: 'Khách chưa trả lời phần phát sinh. Ghi nhận khách đồng ý hoặc từ chối trước.',
  chuaGiaoDuoc: 'Thu nốt hoặc ghi nợ có hạn trả rồi mới giao xe',
  donChiBan: (sl: string, dvt: string) => `Đơn chỉ bán ${sl} ${dvt.toLowerCase()}`,
  daChotBan: (n: string) => `Ngày ${dinhDangNgayNgan(n)} đã chốt sổ, chọn ngày khác`,
  phatSinhGio: 'Phải sau giờ hiện tại và đủ thêm 1 giờ làm',
};

/** Ngày và giờ theo giờ Việt Nam: "2026-12-31T17:00" */
export const ngayGio = (thieu: string) => z.string({ error: thieu }).regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, thieu);
const soKm = z.number({ error: 'Nhập số km trên đồng hồ' }).int('Nhập số km trên đồng hồ').min(0, 'Không nhập số âm').max(5_000_000, 'Số km quá lớn');
const dungSai = z.boolean().default(false);
const thang = z.number({ error: 'Nhập từ 0 đến 36 tháng' }).int('Nhập từ 0 đến 36 tháng').min(0, 'Nhập từ 0 đến 36 tháng').max(36, 'Nhập từ 0 đến 36 tháng').nullish().transform((v) => v ?? 0);

/** Biển số, chủ xe và số điện thoại trên báo giá. Xe chưa có hồ sơ thì thêm loại xe để lập hồ sơ mới. */
const cotXeKhach = {
  bienSo,
  tenKhach: chu('Nhập tên chủ xe', 2, 120),
  dienThoai: dienThoaiDem,
  dongXe: chuTuyChon(60),
  soKm: soKmTuyChon,
  /** Xe đã thay đồng hồ nên số km nhỏ hơn lần trước. */
  thayDongHo: dungSai,
};

// ---------- Tiếp nhận xe
const gioVao = ngayGio('Nhập giờ xe vào').refine((s) => { const l = lucTu(s); return !Number.isNaN(l) && ngayGioCua(l) === s; }, 'Không có ngày này');
/** Chỉ hỏi thông tin xe. Loại khách, công ty bảo hiểm và việc cần sửa nhập ở báo giá. */
export const QtTiepNhan = z.object({
  nhapId: maTuyChon, ...cotXe, tenKhach: chu('Nhập tên chủ xe', 2, 120), dienThoai, thayDongHo: dungSai,
  /** Giờ xe vào khi khác lúc bấm Nhận xe. Để trống là vào lúc này. */
  luc: gioVao.nullish().transform((v) => v ?? null),
  matKhau: matKhauDoiNgay,
});
export const QtSuaGioVao = z.object({ id: ma('Chọn phiếu tiếp nhận'), luc: gioVao, matKhau: matKhauDoiNgay });

export const AI_CHIU = { gara: 'Gara', ncc: 'Nhà cung cấp', khach: 'Khách' } as const;
export const QtNhanBaoHanh = z.object({
  xeId: ma('Chọn xe'),
  donBanId: ma('Chọn đơn gốc'),
  donBanDongId: ma('Chọn việc hoặc món bị lỗi'),
  loiGi: chu('Ghi rõ hơn, ít nhất 5 chữ cái', 5, 300),
  aiChiu: z.enum(['gara', 'ncc', 'khach'], { error: 'Chọn gara, nhà cung cấp hoặc khách' }),
  /** Ảnh tình trạng xe không bắt buộc ở mọi form. */
  tepIds,
});

// ---------- Báo giá
export const LOAI_KHACH_BAN = ['le', 'cong_ty', 'bao_hiem'] as const;
const taoDongBaoGia = (donVi?: readonly MucDonVi[]) =>
  z
    .object({
      /** Dòng đã có từ trước, để so bản mới với bản cũ. */
      gocId: maTuyChon,
      loai: z.enum(['dich_vu', 'hang_hoa']),
      congThoId: maTuyChon,
      matHangId: maTuyChon,
      ten: z.string().trim().max(200, 'Dài quá 200 chữ cái').nullish().transform((v) => v ?? ''),
      dvt: chu('Chọn đơn vị', 1, 20),
      soLuong: z.number({ error: 'Nhập số lượng' }).int('Nhập số lượng').max(1e10, 'Số lượng quá lớn'),
      donGia: tien('Chưa có giá.', 'Giá không được âm'),
      /** Giảm từng dòng đã bỏ. Máy chủ chỉ nhận khi dòng đó có sẵn trong phiếu cũ, để số tiền cũ không đổi. */
      giam: z.number({ error: 'Chỉ từ 0 đến 100%' }).int('Chỉ từ 0 đến 100%').min(0, 'Chỉ từ 0 đến 100%').max(10_000, 'Chỉ từ 0 đến 100%').nullish().transform((v) => v ?? 0),
      phuongAn: z.enum(['thay_the', 'sua_chua', 'son_go'], { error: 'Chọn phương án' }),
      xuatXu: chuTuyChon(60),
      mienPhi: dungSai,
      aiTra: z.enum(['bao_hiem', 'khach'], { error: 'Chọn ai trả' }).nullish().transform((v) => v ?? null),
      baoHanhThang: thang,
    })
    .superRefine((d, nc) => {
      if (d.loai === 'hang_hoa' && !d.matHangId) nc.addIssue({ code: 'custom', path: ['matHangId'], message: 'Chọn mã hàng' });
      if (d.loai === 'dich_vu' && (typeof d.ten !== 'string' || d.ten.trim().length < 2)) nc.addIssue({ code: 'custom', path: ['ten'], message: CAU_BAN.thieuViec });
      if (d.donGia === 0) nc.addIssue({ code: 'custom', path: ['donGia'], message: CAU_BAN.thieuGia() });
      kiemSoLuong(d, nc, donVi);
    }, KIEM_LUON);

function kiemSoLuong(d: { loai?: unknown; dvt?: unknown; soLuong?: unknown }, nc: z.RefinementCtx, donVi?: readonly MucDonVi[]) {
  if (typeof d.soLuong !== 'number') return;
  const dvt = typeof d.dvt === 'string' ? d.dvt : '';
  const le = !dvt || chamSoLe(d.loai as LoaiDong, dvt, donVi);
  const cau = d.soLuong <= 0 ? (dvt && le ? 'Phải lớn hơn 0' : 'Phải từ 1 trở lên') : !le && !laSoTron(d.soLuong) ? `Tính theo ${dvt.toLowerCase()}, nhập số tròn` : null;
  if (cau) nc.addIssue({ code: 'custom', path: ['soLuong'], message: cau });
}
const chietKhau = z.number({ error: 'Chỉ từ 0 đến 100%' }).int('Chỉ từ 0 đến 100%').min(0, 'Chỉ từ 0 đến 100%').max(10_000, 'Chỉ từ 0 đến 100%').nullish().transform((v) => v ?? 0);
/** Số tiền giảm trên tổng, tính bằng đồng. Làm tròn cho khách cũng là giảm tiền. */
const giamTien = tien('Nhập 0 nếu không giảm', 'Không nhập số âm').nullish().transform((v) => v ?? 0);
/** Các dòng đã đủ số để tính tổng chưa. Quy tắc này chạy cả khi form còn ô sai. */
const duTinh = (dong: unknown): dong is DongBan[] => Array.isArray(dong) && dong.every((x) => Number.isSafeInteger(x?.soLuong) && Number.isSafeInteger(x?.donGia) && x.soLuong >= 0 && x.donGia >= 0);
function kiemGiamTien(d: { dong?: unknown; chietKhau?: unknown; giamTien?: unknown }, nc: z.RefinementCtx, cau: (tong: number) => string) {
  const ck = d.chietKhau ?? 0;
  if (typeof d.giamTien !== 'number' || d.giamTien <= 0 || !duTinh(d.dong) || typeof ck !== 'number' || ck < 0 || ck > 10_000) return;
  const { tong } = tongBan(d.dong, ck);
  if (d.giamTien > tong) nc.addIssue({ code: 'custom', path: ['giamTien'], message: cau(tong) });
}

/** Phần chỉ có ở khách bảo hiểm: mức tự trả, người duyệt giá, giấy bảo lãnh. */
const ChiaTien = z.object({ mucTuTra: tien('Nhập 0 nếu không có', 'Không nhập số âm'), giamDinh: chuTuyChon(80), dienThoaiGiamDinh: z.string().nullish().transform((s) => s?.trim() || null).pipe(z.union([z.null(), dienThoaiDem])), tepIds });

export const taoQtBaoGia = (donVi?: readonly MucDonVi[]) =>
  z
    .object({
      id: maTuyChon,
      nhapId: maTuyChon,
      tiepNhanId: maTuyChon,
      ...cotXeKhach,
      loaiKhach: z.enum(LOAI_KHACH_BAN, { error: 'Chọn loại khách' }),
      congTyBhId: maTuyChon,
      soHoSo: chuTuyChon(60),
      dong: z.array(taoDongBaoGia(donVi)).min(1, 'Báo giá chưa có hạng mục nào').max(200),
      chietKhau,
      giamTien,
      /** Báo giá có hiệu lực mấy ngày, tính từ ngày lập. */
      hieuLucNgay: z.number({ error: 'Từ 1 ngày trở lên' }).int('Từ 1 ngày trở lên').min(1, 'Từ 1 ngày trở lên').max(365, 'Nhập từ 1 đến 365 ngày'),
      /** Hai ô này chỉ in trên báo giá, không ghi vào hồ sơ xe. */
      diaChi: chuTuyChon(200),
      tinhTrang: chuTuyChon(200),
      henXong: ngayGio('Chọn giờ hẹn xong'),
      ghiChuNoiBo: chuTuyChon(500),
      ghiChuKhach: chuTuyChon(500),
      nhacKm: maTuyChon,
      chia: ChiaTien.nullish().transform((v) => v ?? { mucTuTra: 0, giamDinh: null, dienThoaiGiamDinh: null, tepIds: [] }),
      tepIds,
    })
    .superRefine((d, nc) => {
      kiemGiamTien(d, nc, CAU_BAN.vuotTong);
      if (d.loaiKhach !== 'bao_hiem') return;
      if (!d.congTyBhId) nc.addIssue({ code: 'custom', path: ['congTyBhId'], message: 'Chọn công ty bảo hiểm' });
      if (!d.soHoSo) nc.addIssue({ code: 'custom', path: ['soHoSo'], message: 'Khách bảo hiểm phải có số hồ sơ' });
      if (!Array.isArray(d.dong)) return;
      d.dong.forEach((x, i) => !x?.aiTra && nc.addIssue({ code: 'custom', path: ['dong', i, 'aiTra'], message: 'Chọn ai trả' }));
      if (duTinh(d.dong) && typeof d.chia?.mucTuTra === 'number') {
        const { phanBaoHiem, tong } = chiaBaoHiem(ganGiamTien(d.dong as DongBan[], d.chietKhau ?? 0, d.giamTien ?? 0), d.chietKhau ?? 0, 0);
        if (d.chia.mucTuTra > phanBaoHiem) nc.addIssue({ code: 'custom', path: ['chia', 'mucTuTra'], message: d.chia.mucTuTra > tong ? CAU_BAN.vuotTong(tong) : `Lớn hơn phần bảo hiểm ${dinhDangTien(phanBaoHiem)}` });
      }
    }, KIEM_LUON);
export const QtBaoGia = taoQtBaoGia();

/** Popup Chia tiền bảo hiểm và khách. tong, khongTra chỉ để kiểm, không sửa ở đây. */
export const QtChiaBaoHiem = z
  .object({
    tong: z.number().int(),
    khongTra: z.number().int(),
    mucTuTra: tien('Nhập 0 nếu bảo hiểm trả hết', 'Không nhập số âm'),
    giamDinh: chu('Nhập tên người duyệt bên bảo hiểm', 2, 80),
    dienThoaiGiamDinh: z.string({ error: 'Số điện thoại cần đủ 10 số' }).transform((s) => s.replace(/[\s.-]/g, '')).refine((s) => /^0\d{9}$/.test(s), 'Số điện thoại cần đủ 10 số'),
    tepIds,
  })
  .superRefine((d, nc) => {
    if (typeof d.mucTuTra !== 'number') return;
    if (d.mucTuTra > d.tong) nc.addIssue({ code: 'custom', path: ['mucTuTra'], message: CAU_BAN.vuotTong(d.tong) });
    else if (d.mucTuTra > d.tong - d.khongTra) nc.addIssue({ code: 'custom', path: ['mucTuTra'], message: `Lớn hơn phần bảo hiểm ${dinhDangTien(d.tong - d.khongTra)}` });
  }, KIEM_LUON);

/** Popup Thêm công thợ trong màn Lập báo giá. */
export const QtThemCong = z.object({
  phuongAn: z.enum(['thay_the', 'sua_chua', 'son_go'], { error: 'Chọn phương án' }),
  ten: z.string({ error: 'Nhập tên việc' }).trim(),
  donGia: tienDuong('Phải lớn hơn 0'),
  baoHanhThang: thang,
}).superRefine((d, nc) => {
  if (typeof d.ten === 'string' && d.ten.length < 5) nc.addIssue({ code: 'custom', path: ['ten'], message: d.phuongAn === 'son_go' ? 'Ghi rõ sơn chỗ nào, từ 5 ký tự' : 'Ghi rõ hơn, từ 5 ký tự' });
}, KIEM_LUON);

export const LY_DO_SUA_BG = ['Khách xin bớt giá', 'Khách đổi hạng mục', 'Gara tính nhầm giá', 'Giá phụ tùng thay đổi', 'Khác'];
export const taoQtBanMoi = (donVi?: readonly MucDonVi[]) =>
  z.object({
    id: ma('Chọn báo giá'),
    dong: z.array(taoDongBaoGia(donVi)).min(1, 'Báo giá chưa có hạng mục nào').max(200),
    chietKhau,
    giamTien,
    lyDo: chu('Chọn lý do. Lý do này lưu vào nhật ký.', 3, 200),
    ghiChuKhach: chuTuyChon(500),
  }).superRefine((d, nc) => kiemGiamTien(d, nc, CAU_BAN.vuotTong), KIEM_LUON);
export const QtBanMoi = taoQtBanMoi();

export const QtGuiBaoGia = z.object({ id: ma('Chọn báo giá'), banId: maTuyChon, nguoiNhan: z.array(z.string().max(120)).default([]) });
export const LY_DO_TU_CHOI = ['Giá cao', 'Khách sửa chỗ khác', 'Khách chưa muốn sửa', 'Bảo hiểm không duyệt', 'Khác'];
export const QtTuChoi = z.object({ id: ma('Chọn báo giá'), banId: maTuyChon, lyDo: chu('Chọn vì sao khách từ chối', 2, 200), ghiChu: chuTuyChon(300) });

export const LY_DO_BO = ['Khách không cần làm', 'Khách để lần sau', 'Khách làm chỗ khác', 'Bảo hiểm không duyệt'];
export const QtDuyet = z
  .object({
    id: ma('Chọn báo giá'),
    banId: ma('Chọn bản báo giá'),
    dong: z.array(z.object({ id: ma('Chọn hạng mục'), dongY: z.boolean(), lyDoBo: chuTuyChon(120) }).superRefine((d, nc) => {
      if (d.dongY === false && !d.lyDoBo) nc.addIssue({ code: 'custom', path: ['lyDoBo'], message: 'Chọn vì sao khách không làm' });
    }, KIEM_LUON)).min(1),
    cach: z.enum(['zalo', 'dien_thoai', 'ky_giay'], { error: 'Chọn cách khách xác nhận' }),
    nguoi: chu('Ghi tên người đã đồng ý', 2, 80),
    luc: ngayGio('Nhập giờ khách trả lời'),
    henXong: ngayGio('Chọn giờ hẹn xong'),
    tepIds,
    /** Nhận cọc luôn trong lần này. Để 0 là không cọc. */
    coc: z.object({ soTien: tien('Nhập 0 nếu không cọc', 'Không nhập số âm').nullish().transform((v) => v ?? 0), quyId: maTuyChon, maGiaoDich, khiBo: z.enum(['tra_het', 'tru_phu_tung', 'khong_tra']).nullish().transform((v) => v ?? null) }).nullish().transform((v) => v ?? null),
  })
  .superRefine((d, nc) => {
    if (typeof d.coc?.soTien === 'number' && d.coc.soTien > 0) {
      if (!d.coc.quyId) nc.addIssue({ code: 'custom', path: ['coc', 'quyId'], message: 'Chọn quỹ nhận tiền' });
      if (!d.coc.khiBo) nc.addIssue({ code: 'custom', path: ['coc', 'khiBo'], message: 'Chọn trước để tránh cãi nhau' });
    }
    if (Array.isArray(d.dong) && d.dong.length && d.dong.every((x) => x?.dongY === false)) nc.addIssue({ code: 'custom', path: ['dong'], message: 'Phải chọn ít nhất một hạng mục' });
    if (d.cach !== 'dien_thoai' && !d.tepIds?.length) nc.addIssue({ code: 'custom', path: ['tepIds'], message: d.cach === 'ky_giay' ? 'Thêm ảnh báo giá có chữ ký' : 'Thêm ảnh chụp tin nhắn làm bằng chứng' });
  }, KIEM_LUON);

export const taoQtPhatSinh = (donVi?: readonly MucDonVi[]) =>
  z.object({
    id: ma('Chọn báo giá'),
    dong: z.array(taoDongBaoGia(donVi)).min(1, 'Thêm ít nhất 1 việc hoặc hàng').max(100),
    nguoiPhatHienId: ma('Chọn người phát hiện'),
    henXong: ngayGio('Chọn giờ hẹn mới'),
    moTa: chu('Ghi rõ vì sao phát sinh, ít nhất 10 chữ cái', 10, 500),
    tepIds,
  });
export const QtPhatSinh = taoQtPhatSinh();

export const QtDoiHang = z.object({ id: ma('Chọn báo giá'), dongId: ma('Chọn hàng cần đổi'), matHangId: ma('Chọn mã hàng') });
export const LY_DO_HUY_BG = ['Khách không làm nữa', 'Lập nhầm', 'Lập lại phiếu khác', 'Khác'];

// ---------- Đặt cọc, hoàn tiền
export const QtDatCoc = z.object({
  baoGiaId: ma('Chọn báo giá'),
  soTien: tienDuong('Phải lớn hơn 0'),
  quyId: ma('Chọn quỹ nhận tiền'),
  maGiaoDich,
  ngay: ngay(),
  matKhau: matKhauDoiNgay,
  khiBo: z.enum(['tra_het', 'tru_phu_tung', 'khong_tra'], { error: 'Chọn trước để tránh cãi nhau' }),
});
export const QtHoanCoc = z.object({
  khoanId: ma('Chọn phiếu cọc'),
  khauTru: tien('Nhập 0 nếu trả hết', 'Không nhập số âm').nullish().transform((v) => v ?? 0),
  quyId: maTuyChon,
  maGiaoDich,
  lyDo: chu('Ghi rõ hơn, ít nhất 5 chữ cái', 5, 300),
});

// ---------- Đơn bán
/** Cách thu: id của quỹ, quẹt thẻ, ghi nợ, hoặc trừ vào một khoản cọc. */
export const cachThu = z.union([z.number().int().positive(), z.enum(['the', 'ghi_no']), z.string().regex(/^coc:\d+$/)], { error: 'Chọn cách trả' });
export type CachThu = z.output<typeof cachThu>;

export const QtDonTuBaoGia = z.object({
  nhapId: maTuyChon,
  baoGiaId: ma('Chọn báo giá'),
  ngay: ngay(),
  dong: z.array(z.object({ id: ma('Chọn hạng mục'), soLuong: z.number({ error: 'Nhập số lượng' }).int('Nhập số lượng').min(0, 'Không nhập số âm').max(1e10, 'Số lượng quá lớn') })).default([]),
  /** Bớt thêm lúc lập đơn, ngoài phần đã giảm ở báo giá. */
  giamTien,
  ghiChu: chuTuyChon(500),
});

/** Mọi lần bán cho khách vãng lai ghi vào một hồ sơ chung, không có số điện thoại. */
export const TEN_VANG_LAI = 'Khách vãng lai';
export const laVangLai = (k: { ten: string; dienThoai: string | null } | null | undefined): boolean => k?.ten === TEN_VANG_LAI && !k.dienThoai;

export const taoQtDonLe = (donVi?: readonly MucDonVi[]) =>
  z
    .object({
      nhapId: maTuyChon,
      /** Khách mua rồi đi, không lấy tên, số điện thoại và biển số. */
      vangLai: dungSai,
      khachId: maTuyChon,
      xeId: maTuyChon,
      loaiKhach: z.enum(['le', 'cong_ty'], { error: 'Chọn loại khách' }),
      ngay: ngay(),
      dong: z
        .array(
          z
            .object({ loai: z.enum(['dich_vu', 'hang_hoa']), congThoId: maTuyChon, matHangId: maTuyChon, ten: z.string().trim().max(200).nullish().transform((v) => v ?? ''), dvt: chu('Chọn đơn vị', 1, 20), soLuong: z.number({ error: 'Nhập số lượng' }).int('Nhập số lượng').max(1e10, 'Số lượng quá lớn'), donGia: tienDuong('Phải lớn hơn 0'), baoHanhThang: thang })
            .superRefine((d, nc) => {
              if (d.loai === 'hang_hoa' && !d.matHangId) nc.addIssue({ code: 'custom', path: ['matHangId'], message: 'Chọn mã hàng' });
              if (d.loai === 'dich_vu' && (typeof d.ten !== 'string' || d.ten.trim().length < 2)) nc.addIssue({ code: 'custom', path: ['ten'], message: 'Nhập tên công việc' });
              kiemSoLuong(d, nc, donVi);
            }, KIEM_LUON),
        )
        .min(1, 'Thêm ít nhất 1 dòng')
        .max(200),
      giamTien,
      thuNgay: tien('Nhập 0 nếu chưa thu', 'Không nhập số âm').nullish().transform((v) => v ?? 0),
      quyId: maTuyChon,
      maGiaoDich,
      ghiNo: tien('Nhập 0 nếu không nợ', 'Không nhập số âm').nullish().transform((v) => v ?? 0),
      hanTra: ngayTuyChon,
      ghiChu: chuTuyChon(500),
    })
    .superRefine((d, nc) => {
      kiemGiamTien(d, nc, CAU_BAN.vuotDon);
      if (!d.vangLai && !d.khachId) nc.addIssue({ code: 'custom', path: ['khachId'], message: 'Chọn khách, hoặc thêm khách mới' });
      if (d.vangLai && typeof d.ghiNo === 'number' && d.ghiNo > 0) nc.addIssue({ code: 'custom', path: ['ghiNo'], message: CAU_BAN.vangLaiKhongNo });
      if (typeof d.thuNgay === 'number' && d.thuNgay > 0 && !d.quyId) nc.addIssue({ code: 'custom', path: ['quyId'], message: 'Chọn quỹ nhận tiền' });
      if (typeof d.ghiNo === 'number' && d.ghiNo > 0) {
        if (!d.hanTra) nc.addIssue({ code: 'custom', path: ['hanTra'], message: 'Có ghi nợ thì phải có hạn trả' });
        else if (d.ngay && d.hanTra < d.ngay) nc.addIssue({ code: 'custom', path: ['hanTra'], message: CAU_BAN.hanTruocBan(d.hanTra) });
      }
    }, KIEM_LUON);
export const QtDonLe = taoQtDonLe();

export const QtThuDon = z.object({
  donBanId: ma('Chọn đơn bán'),
  /** Để trống là thu hôm nay. */
  ngay: ngayTuyChon,
  matKhau: matKhauDoiNgay,
  dong: z
    .array(
      z.object({ khoanId: ma('Chọn người trả'), cach: cachThu, soTien: tienDuong('Phải lớn hơn 0'), maGiaoDich, khachDua: z.number().int().min(0, 'Không nhập số âm').nullish().transform((v) => v ?? null), hanTra: ngayTuyChon }).superRefine((d, nc) => {
        if (d.cach === 'ghi_no' && !d.hanTra) nc.addIssue({ code: 'custom', path: ['hanTra'], message: 'Ghi nợ phải có hạn trả' });
        if (d.cach === 'the' && !d.maGiaoDich) nc.addIssue({ code: 'custom', path: ['maGiaoDich'], message: 'Nhập mã chuẩn chi in trên hóa đơn thẻ' });
      }, KIEM_LUON),
    )
    .min(1, 'Chọn cách trả'),
  xuLyThua: z.enum(['giu_coc', 'tra_lai']).nullish().transform((v) => v ?? null),
});

export const LY_DO_HUY_DON = ['Khách đổi ý', 'Ghi nhầm hàng, giá', 'Ghi nhầm khách', 'Ghi trùng', 'Khác'];

// ---------- Trả hàng
export const TINH_TRANG_HANG_TRA = { dung_duoc: 'Còn dùng được, nhập lại kho', loi: 'Lỗi, trả nhà cung cấp', hong: 'Hỏng, bỏ đi' } as const;
export type TinhTrangHangTra = keyof typeof TINH_TRANG_HANG_TRA;
export const CACH_TRA_HANG = { doi: 'Đổi cái mới, không thu tiền', tru_no: 'Trừ vào nợ', hoan_tien: 'Hoàn tiền' } as const;
export type CachTraHang = keyof typeof CACH_TRA_HANG;
export const LY_DO_TRA_HANG = ['Hàng lỗi, trong hạn bảo hành', 'Khách không cần nữa', 'Giao sai hàng', 'Khác'];
export const QtTraHang = z
  .object({
    donBanId: ma('Chọn đơn bán'),
    dong: z
      .array(
        z.object({ id: ma('Chọn hàng'), soLuong: z.number().int().min(0, 'Không nhập số âm').max(1e10, 'Số lượng quá lớn').nullish().transform((v) => v ?? 0), tinhTrang: z.enum(['dung_duoc', 'loi', 'hong']).nullish().transform((v) => v ?? null), laViec: dungSai }).superRefine((d, nc) => {
          if (typeof d.soLuong === 'number' && d.soLuong > 0 && !d.laViec && !d.tinhTrang) nc.addIssue({ code: 'custom', path: ['tinhTrang'], message: 'Chọn để biết có nhập lại kho không' });
        }, KIEM_LUON),
      )
      .min(1),
    lyDo: chu('Chọn lý do trả', 2, 200),
    cachXuLy: z.enum(['doi', 'tru_no', 'hoan_tien'], { error: 'Chọn cách xử lý' }),
    nccId: maTuyChon,
    quyId: maTuyChon,
    maGiaoDich,
    tepIds,
  })
  .superRefine((d, nc) => {
    if (Array.isArray(d.dong) && d.dong.length && d.dong.every((x) => !x?.soLuong)) nc.addIssue({ code: 'custom', path: ['dong', 0, 'soLuong'], message: 'Nhập số khách trả lại' });
    if (d.cachXuLy === 'hoan_tien' && !d.quyId) nc.addIssue({ code: 'custom', path: ['quyId'], message: 'Chọn quỹ trả tiền' });
    if (Array.isArray(d.dong) && d.dong.some((x) => x?.tinhTrang === 'loi' && x.soLuong) && !d.nccId) nc.addIssue({ code: 'custom', path: ['nccId'], message: 'Chọn nhà cung cấp' });
  }, KIEM_LUON);

export const XU_LY_HANG_LOI = { doi: 'Đã đổi cái mới', tru_no: 'Trừ vào nợ', nhan_tien: 'Nhận lại tiền', bo: 'Nhà cung cấp không nhận, bỏ đi' } as const;
export type XuLyHangLoi = keyof typeof XU_LY_HANG_LOI;
export const QtHangLoi = z
  .object({ id: ma('Chọn món lỗi'), cach: z.enum(['doi', 'tru_no', 'nhan_tien', 'bo'], { error: 'Chọn cách xử lý' }), khoanId: maTuyChon, quyId: maTuyChon })
  .superRefine((d, nc) => {
    if (d.cach === 'tru_no' && !d.khoanId) nc.addIssue({ code: 'custom', path: ['khoanId'], message: 'Chọn phiếu mua còn nợ' });
    if (d.cach === 'nhan_tien' && !d.quyId) nc.addIssue({ code: 'custom', path: ['quyId'], message: 'Chọn quỹ nhận tiền' });
  }, KIEM_LUON);

// ---------- Giao xe
export const PHU_TUNG_CU = { tra_khach: 'Đã trả khách', khach_bo: 'Khách bỏ lại', bao_hiem_thu: 'Bảo hiểm thu hồi' } as const;
export type PhuTungCu = keyof typeof PHU_TUNG_CU;
export const QtGiaoXe = z.object({
  donBanId: ma('Chọn đơn bán'),
  nguoiNhan: chu('Nhập tên người nhận', 2, 80),
  dienThoaiNhan: z.string().nullish().transform((s) => s?.trim() || null).pipe(z.union([z.null(), dienThoaiDem])),
  soKm: soKm.nullish().transform((v) => v ?? null),
  luc: ngayGio('Nhập giờ giao xe'),
  phuTungCu: z.enum(['tra_khach', 'khach_bo', 'bao_hiem_thu'], { error: 'Chọn đã trả hay khách bỏ lại' }),
  kiemTra: z.array(z.string().max(80)).max(20).default([]),
  tepIds,
});
