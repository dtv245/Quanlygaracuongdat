import { z } from 'zod';
import { dinhDangNgay, dinhDangNgayNgan } from '../ngay.ts';
import { cong, dinhDangTien } from '../tien.ts';
import { GIAY_TO_BH, thuaSo0 } from '../thuChi.ts';
import { chiSo, chu, chuTuyChon, KIEM_LUON, ma, matKhauDoiNgay, maTuyChon, ngay, tien, tienDuong } from './chung.ts';
import { maGiaoDich, ngayTuyChon, tepIds } from './muaKho.ts';

/** Câu báo của trang 5, trang 11 và form 1, 8 trang 8. */
export const CAU_THU = {
  daChotChi: (n: string, homNay: string | null) => `Ngày ${dinhDangNgayNgan(n)} đã chốt sổ.${homNay ? ` Chọn ${dinhDangNgayNgan(homNay)}.` : ''}`,
  quyHet: (ten: string, con: number) => `${ten} còn ${dinhDangTien(con)}. Chọn quỹ khác.`,
  quyKhongDu: (ten: string) => `${ten} không đủ. Chọn quỹ khác.`,
  chonNhom: 'Chọn nhóm để báo cáo tính đúng',
  chonNhomChi: 'Chọn nhóm chi',
  nhomDong: 'Chọn nhóm cho dòng này',
  soDong: 'Nhập số lớn hơn 0, hoặc xóa dòng',
  conThieu: (n: number) => `Còn thiếu ${dinhDangTien(n)} so với tổng tiền trả`,
  conThua: (n: number) => `Thừa ${dinhDangTien(n)} so với tổng tiền trả`,
  xeDaGiao: 'Xe này đã giao. Chọn xe khác.',
  giongPhieu: (so: string) => `Giống phiếu ${so}. Vẫn lưu?`,
  thieuAnh: 'Phiếu này chưa có ảnh chứng từ',
  banHang: 'Tiền bán hàng phải thu từ đơn bán, để không ghi hai lần',
  donChiCon: (con: number, go: number) => `Đơn này chỉ còn ${dinhDangTien(con)}.${thuaSo0(go, con) ? ' Thừa số 0?' : ''}`,
  hetNoDon: (con: number) => `Đơn này chỉ còn nợ ${dinhDangTien(con)}`,
  /** Tham số là phần tiền thừa ra so với tổng nợ. */
  nhieuHonNo: (thua: number) => `Nhiều hơn số nợ ${dinhDangTien(thua)}. Sửa lại, hoặc chọn giữ làm tiền cọc.`,
  chuaChia: (n: number) => `Còn ${dinhDangTien(n)} chưa chia`,
  chiaThua: (n: number) => `Chia thừa ${dinhDangTien(n)}`,
  truocBan: (so: string, n: string) => `Trước ngày bán của đơn ${so} (${dinhDangNgayNgan(n)})`,
  chonQuyNhan: 'Chọn quỹ nhận tiền',
  hanCu: (n: string) => `Phải sau hạn cũ ${dinhDangNgay(n)}`,
  daTraDu: 'Đơn này đã trả đủ',
  nhieuHonDangNo: (con: number) => `Nhiều hơn số đang nợ ${dinhDangTien(con)}`,
  aiChiu: 'Chọn gara chịu hay thu thêm của khách',
  thieuGiay: (ten: string) => `Chưa có file. ${ten === 'Biên bản giám định' ? 'Xin bản chụp từ giám định viên.' : 'Chụp hoặc tải file lên.'}`,
  loaiGiay: 'Chỉ nhận ảnh, PDF hoặc XML',
  loaiAnh: 'Chỉ nhận ảnh hoặc PDF',
  truocNgayBan: (n: string) => `Trước ngày bán ${dinhDangNgay(n)}`,
  trungDinhKy: 'Đã có khoản này',
  kyDaTra: (ten: string, ky: string, so: string) => `Khoản ${ten} kỳ ${ky} đã có phiếu ${so}. Vẫn lập thêm?`,
  huyGoc: 'Hủy ở chứng từ gốc để hai bên khớp nhau.',
  daChotSo: 'Ngày này đã chốt sổ.',
  cocDaDung: (o: string) => `Tiền cọc này đã dùng ở ${o}. Hủy lần đó trước.`,
  daChotHuy: (n: string) => `Ngày ${dinhDangNgayNgan(n)} đã chốt sổ. Lập phiếu điều chỉnh ngày hôm nay.`,
  chuaGhiNo: 'Đơn này chưa ghi nợ. Thu tiền hoặc ghi nợ ở đơn bán trước.',
  hoanLon: (da: number) => `Lớn hơn số khách đã trả ${dinhDangTien(da)}`,
  khongChenh: 'Bằng số đang nợ, không có phần chênh để giảm',
  laChuXe: 'Khách nợ đơn này chính là chủ xe. Chọn gara chịu.',
  nhomGiu: 'Phiếu này gắn với công nợ nên không đổi nhóm được',
  henTuMai: 'Chọn từ ngày mai trở đi',
  vuaNhac: (so: string, n: string) => `Đơn ${so} vừa nhắc ngày ${dinhDangNgayNgan(n)}. Vẫn nhắc lại?`,
  daHuy: 'Phiếu giữ lại để tra cứu.',
  saiTien: 'Sai số tiền thì hủy và lập lại.',
  tamDung: 'Khoản này đang tạm dừng.',
  coPhieuKy: 'Đã có phiếu của kỳ trước.',
  coPhieuNhom: 'Đang có phiếu dùng nhóm này.',
  noTheoDon: 'Nợ đi theo đơn bán, không xóa riêng.',
  hetPhaiThu: 'Không còn khoản nào phải thu.',
};
/** Phiếu chi từ số này trở lên thì nhắc đính kèm ảnh. */
export const MUC_NHAC_ANH = 1_000_000;

export const LY_DO_HUY_THU = ['Khách chuyển khoản, ghi nhầm tiền mặt', 'Ghi nhầm số tiền', 'Ghi nhầm quỹ', 'Ghi trùng', 'Khác'];
export const LOAI_CHI = { chi_phi: 'Chi phí xưởng', tra_ncc: 'Trả nhà cung cấp', ung_luong: 'Ứng lương', tra_luong: 'Trả lương', hoan_tien: 'Hoàn tiền khách', khac: 'Chi khác' } as const;
export type LoaiChi = keyof typeof LOAI_CHI;
export const LOAI_THU = { don: 'Khách trả tiền đơn', dat_coc: 'Khách đặt cọc', khac: 'Thu khác' } as const;
export type LoaiThu = keyof typeof LOAI_THU;

const lyDo = z.string({ error: 'Ghi rõ hơn, ít nhất 5 chữ cái' }).trim().min(5, 'Ghi rõ hơn, ít nhất 5 chữ cái').max(200, 'Dài quá 200 chữ cái');
const lyDoThu = z.string({ error: 'Nhập lý do thu' }).trim().min(1, 'Nhập lý do thu').min(5, 'Ghi rõ hơn, ít nhất 5 chữ cái').max(200, 'Dài quá 200 chữ cái');

// ---------- Phiếu chi
export const QtPhieuChi = z
  .object({
    loai: z.enum(['chi_phi', 'khac'], { error: 'Chọn chi cho việc gì' }),
    soTien: tienDuong(),
    quyId: ma('Chọn quỹ trả tiền'),
    ngay: ngay(),
    nhomId: maTuyChon,
    nguoiNhan: chuTuyChon(120),
    /** Khoản chi riêng cho một xe đang ở xưởng. */
    xeId: maTuyChon,
    lyDo: chuTuyChon(200),
    maGiaoDich,
    /** Một phiếu chia nhiều khoản. Để trống khi cả phiếu là một khoản. */
    dong: z.array(z.object({ nhomId: ma(CAU_THU.nhomDong), noiDung: chuTuyChon(200), soTien: tienDuong(CAU_THU.soDong) })).max(30, 'Tối đa 30 dòng').nullish().transform((v) => v ?? null),
    dinhKy: z.object({ id: ma('Chọn khoản định kỳ'), ky: z.string().regex(/^\d{4}-\d{2}$/) }).nullish().transform((v) => v ?? null),
    tepIds,
  })
  .superRefine((d, nc) => {
    const loi = (o: string, cau: string) => nc.addIssue({ code: 'custom', path: [o], message: cau });
    if (!d.dong) {
      if (!d.nhomId) loi('nhomId', d.loai === 'khac' ? CAU_THU.chonNhomChi : CAU_THU.chonNhom);
      if ((typeof d.lyDo === 'string' ? d.lyDo.trim() : '').length < 5) loi('lyDo', 'Ghi rõ hơn, ít nhất 5 chữ cái');
      return;
    }
    if (!d.nguoiNhan) loi('nguoiNhan', 'Nhập người nhận');
    if (!Array.isArray(d.dong) || typeof d.soTien !== 'number' || d.soTien <= 0) return;
    if (!d.dong.length) return loi('dong', 'Thêm ít nhất một dòng');
    const con = d.soTien - cong(d.dong, (x) => (typeof x?.soTien === 'number' ? x.soTien : 0));
    if (con !== 0) loi('dong', con > 0 ? CAU_THU.conThieu(con) : CAU_THU.conThua(-con));
  }, KIEM_LUON);

/** Hoàn lại một phần tiền khách đã trả cho đơn. Gara chịu thì trừ vào lãi, không thì đơn lại còn phải thu. */
export const QtHoanDon = z.object({
  khoanId: ma('Chọn đơn cần hoàn tiền'),
  soTien: tienDuong(),
  quyId: ma('Chọn quỹ trả tiền'),
  maGiaoDich,
  aiChiu: z.enum(['gara', 'khach'], { error: CAU_THU.aiChiu }),
  lyDo,
  tepIds,
});

// ---------- Phiếu thu
export const QtThuKhac = z.object({
  nhomId: ma('Chọn nhóm thu'),
  ngay: ngay(),
  matKhau: matKhauDoiNgay,
  soTien: tienDuong('Nhập số lớn hơn 0'),
  quyId: ma(CAU_THU.chonQuyNhan),
  maGiaoDich,
  nguoiNop: chuTuyChon(120),
  lyDo: lyDoThu,
  tepIds,
});
export const QtThuMotDon = z.object({
  khoanId: ma('Chọn đơn khách trả'),
  soTien: tienDuong(),
  quyId: ma(CAU_THU.chonQuyNhan),
  ngay: ngay(),
  matKhau: matKhauDoiNgay,
  maGiaoDich,
  nguoiNop: chuTuyChon(120),
  lyDo: lyDoThu,
  tepIds,
});

// ---------- Sửa phiếu đã ghi: chỉ lý do, nhóm, người nhận và ảnh
export const QtSuaPhieu = z.object({
  id: ma('Chọn phiếu'),
  doiTuong: chuTuyChon(120),
  lyDo,
  dong: z.array(z.object({ id: ma('Chọn dòng'), nhomId: ma(CAU_THU.chonNhom), noiDung: chuTuyChon(200) })).min(1),
});
export const QtThemAnh = z.object({ id: ma('Chọn phiếu'), tepIds: z.array(z.number().int().positive()).min(1, 'Chọn ảnh').max(20, 'Tối đa 20 ảnh') });

/** Đổi ngày của phiếu thu đã ghi. Số tiền và quỹ giữ nguyên. */
export const QtDoiNgayThu = z.object({ id: ma('Chọn phiếu'), ngay: ngay(), matKhau: matKhauDoiNgay });

// ---------- Khoản định kỳ
export const QtDinhKy = z.object({
  id: maTuyChon,
  ten: chu('Nhập tên khoản chi, từ 3 chữ cái', 3, 120),
  nhomId: ma(CAU_THU.chonNhomChi),
  soTien: tien('Nhập số từ 0. Để trống nếu mỗi tháng một khác.', 'Nhập số từ 0. Để trống nếu mỗi tháng một khác.').nullish().transform((v) => v ?? null),
  lapLai: z.enum(['thang', 'quy', 'nam'], { error: 'Chọn hằng tháng, quý hoặc năm' }),
  ngayTra: z.number({ error: 'Nhập ngày từ 1 đến 31' }).int('Nhập ngày từ 1 đến 31').min(1, 'Nhập ngày từ 1 đến 31').max(31, 'Nhập ngày từ 1 đến 31'),
  nhacTruoc: z.number({ error: 'Nhập từ 0 đến 15 ngày' }).int('Nhập từ 0 đến 15 ngày').min(0, 'Nhập từ 0 đến 15 ngày').max(15, 'Nhập từ 0 đến 15 ngày'),
  quyId: ma('Chọn quỹ'),
  nguoiNhan: chuTuyChon(120),
  /** Tháng trả lần đầu của khoản hằng quý, hằng năm. Hằng tháng thì tự tính. */
  kyDau: z.string().regex(/^\d{4}-\d{2}$/).nullish().transform((v) => v ?? null),
});
export const QtDinhKyDung = z.object({ id: ma('Chọn khoản định kỳ'), hoatDong: z.boolean() });

// ---------- Công nợ khách
const dongChia = z.array(z.object({ khoanId: ma('Chọn đơn'), soTien: z.number().int().min(0, 'Không nhập số âm').nullish().transform((v) => v ?? 0) }));
export const XU_LY_THUA = { tra_lai: 'Trả lại khách', giu_coc: 'Giữ làm tiền cọc' } as const;
export const QtThuNo = z.object({
  khachId: ma('Chọn khách, hoặc thêm khách mới'),
  soTien: tienDuong(),
  quyId: ma(CAU_THU.chonQuyNhan),
  ngay: ngay(),
  matKhau: matKhauDoiNgay,
  maGiaoDich,
  noiDung: chuTuyChon(120),
  chia: dongChia,
  xuLyThua: z.enum(['tra_lai', 'giu_coc']).nullish().transform((v) => v ?? null),
  tepIds,
});
export const QtDoiHan = z.object({ khoanId: ma('Chọn đơn'), hanMoi: ngay('Nhập hạn mới'), lyDo: chu('Chọn lý do', 2, 120), nguoiDongY: chuTuyChon(120) });
export const QtGiamNo = z
  .object({
    khoanId: ma('Chọn đơn'),
    soDuyet: tien('Nhập số được duyệt trả', 'Không nhập số âm'),
    aiChiu: z.enum(['gara', 'chu_xe'], { error: CAU_THU.aiChiu }),
    lyDo: chu('Chọn lý do', 2, 120),
    /** Hạn trả của chủ xe, khi phần chênh chuyển sang chủ xe. */
    hanTra: ngayTuyChon,
    tepIds,
  })
  .superRefine((d, nc) => {
    if (d.aiChiu === 'chu_xe' && !d.hanTra) nc.addIssue({ code: 'custom', path: ['hanTra'], message: 'Có ghi nợ thì phải có hạn trả' });
  }, KIEM_LUON);

const dienThoaiBan = z.string({ error: 'Số điện thoại cần đủ 10 hoặc 11 số' }).transform(chiSo).refine((s) => /^0\d{9,10}$/.test(s), 'Số điện thoại cần đủ 10 hoặc 11 số');
export const QtNhacNo = z.object({
  khachId: ma('Chọn khách, hoặc thêm khách mới'),
  nguoiNhan: chu('Nhập tên người phụ trách bồi thường', 2, 120),
  dienThoai: dienThoaiBan,
  khoanIds: z.array(z.number().int().positive(), { error: 'Chọn đơn cần nhắc' }).min(1, 'Chọn đơn cần nhắc'),
  noiDung: chu('Nhập nội dung tin', 5, 1000),
});
export const QtHenNhac = z.object({ khachId: ma('Chọn khách, hoặc thêm khách mới'), khoanIds: z.array(z.number().int().positive()).min(1, 'Chọn đơn cần nhắc'), ngay: ngay('Chọn ngày nhắc') });
export const QtHoSoBh = z.object({
  hoSoId: ma('Chọn hồ sơ'),
  giay: z.array(z.object({ ten: chu('Nhập tên giấy tờ', 2, 120), tepId: maTuyChon, ngay: ngayTuyChon })).max(20),
}).superRefine((d, nc) => {
  if (!Array.isArray(d.giay)) return;
  d.giay.forEach((g, i) => {
    if (g?.tepId && !g.ngay) nc.addIssue({ code: 'custom', path: ['giay', i, 'ngay'], message: 'Nhập ngày trên giấy' });
    if (!g?.tepId && g?.ngay) nc.addIssue({ code: 'custom', path: ['giay', i, 'tepId'], message: CAU_THU.thieuGiay(String(g.ten)) });
  });
}, KIEM_LUON);
export const QtGiayToBh = z.object({ khachId: ma('Chọn công ty bảo hiểm'), giayTo: z.array(chu('Nhập tên giấy tờ', 2, 120)).min(1, 'Cần ít nhất 1 giấy tờ').max(20, 'Tối đa 20 giấy tờ') });
export const giayToCua = (k: { giayTo?: string[] | null | undefined } | undefined): string[] => (k?.giayTo?.length ? k.giayTo : GIAY_TO_BH);
export const QtViecNho = z.object({ id: ma('Chọn việc') });
export const QtBoSungHoSo = z.object({ khoanId: ma('Chọn đơn') });
