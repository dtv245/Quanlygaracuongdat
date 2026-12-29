import { z } from 'zod';
import { dinhDangNgayNgan } from '../ngay.ts';
import { chu, chuTuyChon, KIEM_LUON, ma, maTuyChon, ngay, tien, tienDuong } from './chung.ts';

/** Tên thường gọi: chữ cuối của họ tên. */
export const tenGoi = (ten: string): string => ten.trim().split(/\s+/).at(-1) ?? ten;
/** "2026-12" → "tháng 12", dùng trong câu báo. */
export const vietThang = (thang: string): string => `tháng ${Number(thang.slice(5))}`;

/** Câu báo ở các màn Nhân viên, lấy nguyên văn trong bản vẽ. */
export const CAU_LUONG = {
  coCong: 'Đã có ngày công. Bấm Cho nghỉ việc để ẩn đi.',
  coPhieu: 'Đã có tên trong phiếu. Bấm Cho nghỉ việc để ẩn đi.',
  saiSoUng: 'Sai số tiền thì hủy và lập lại.',
  daTruUng: 'Đã trừ vào lương tháng này.',
  chuaTra: 'Trả lương xong mới in phiếu.',
  huyTraTruoc: 'Bấm Hủy trả trước, tiền sẽ về lại quỹ.',
  chonCong: 'Chọn cả ngày, nửa ngày hoặc nghỉ',
  trungKhoan: (ten: string) => `Đã có khoản ${ten}`,
  hetTien: 'Không còn tiền phải trả',
  daNhan: (ten: string, thang: string) => `${tenGoi(ten)} đã nhận lương ${vietThang(thang)}`,
  khoaThang: (ten: string, thang: string, nay: string) => `Không sửa được ngày công và phụ cấp ${vietThang(thang)} của ${tenGoi(ten)}. Phần chênh lệch có thể thêm thành một khoản ở ${vietThang(nay)}.`,
  nguoiNayDaNhan: (thang: string) => `Người này đã nhận lương ${vietThang(thang)}`,
  nghiPhep: (ten: string, ng: string) => `${tenGoi(ten)} nghỉ phép ngày ${dinhDangNgayNgan(ng)}`,
  dangNghiPhep: (ten: string, ng: string) => `${tenGoi(ten)} đang nghỉ phép ngày ${dinhDangNgayNgan(ng)}`,
  chonQuyTra: 'Chọn quỹ trả lương',
  bangDaDoi: 'Bảng lương vừa đổi. Xem lại số còn nhận rồi trả.',
  soCong: 'Nhập từ 0 đến 31 công, chẵn nửa công',
};

export const thang = (thongBao = 'Chọn tháng') => z.string({ error: thongBao }).regex(/^\d{4}-(0[1-9]|1[0-2])$/, thongBao);

// ---------- Chấm công
export const LOAI_CONG = { ca_ngay: 'Cả ngày', nua_ngay: 'Nửa ngày', nghi: 'Nghỉ' } as const;
export type LoaiCong = keyof typeof LOAI_CONG;
export const KY_HIEU_CONG: Record<LoaiCong, string> = { ca_ngay: '1', nua_ngay: '½', nghi: 'N' };
export const QtChamCong = z.object({
  ngay: ngay(),
  dong: z
    /** loai "bo" là bỏ chấm, ô trở lại trống. */
    .array(z.object({ nhanVienId: ma('Chọn nhân viên'), loai: z.enum(['ca_ngay', 'nua_ngay', 'nghi', 'bo'], { error: CAU_LUONG.chonCong }), ghiChu: chuTuyChon(200) }))
    .min(1, 'Chưa có nhân viên nào')
    .max(200),
});

// ---------- Khoản cộng, khoản trừ
export const DAU_KHOAN = { cong: 'Cộng vào lương', tru: 'Trừ vào lương' } as const;
export const THEO_KHOAN = { thang: 'Cả tháng', ngay: 'Theo ngày đi làm' } as const;
export type DauKhoan = keyof typeof DAU_KHOAN;
export type TheoKhoan = keyof typeof THEO_KHOAN;
const theoKhoan = z.enum(['thang', 'ngay'], { error: 'Chọn cả tháng hay theo ngày đi làm' });
const soTienKhoan = z.number({ error: 'Chỉ nhập số' }).int('Chỉ nhập số').positive('Phải lớn hơn 0').max(1e9, 'Số tiền quá lớn');
const tenKhoan = chu('Nhập tên khoản', 2, 60);
export const QtKhoanLuong = z.object({
  id: maTuyChon,
  thang: thang(),
  ten: tenKhoan,
  dau: z.enum(['cong', 'tru'], { error: 'Chọn cộng hay trừ' }),
  theo: theoKhoan,
  soTien: soTienKhoan,
  nhanVienIds: z.array(z.number().int().positive(), { error: 'Chọn ít nhất 1 người' }).min(1, 'Chọn ít nhất 1 người').max(200),
  dungCho: z.enum(['thang_nay', 'moi_thang'], { error: 'Chọn tháng áp dụng' }),
});
export const QtXoaKhoanLuong = z.object({ id: ma('Chọn khoản'), thang: thang() });
/** Phụ cấp mỗi tháng, nhập ngay trong hồ sơ nhân viên. */
export const QtPhuCap = z.object({ ten: tenKhoan, theo: theoKhoan, soTien: soTienKhoan });

// ---------- Bảng lương
/** Sửa thẳng một ô. Ngày công nhân 1.000. Để trống là về số tự tính. */
export const QtSuaOLuong = z
  .object({ nhanVienId: ma('Chọn nhân viên'), thang: thang(), o: z.enum(['cong', 'luong', 'khoan']), khoanId: maTuyChon, giaTri: z.number({ error: 'Chỉ nhập số' }).int('Chỉ nhập số').min(0, 'Không được âm').max(1e9, 'Số tiền quá lớn').nullable() })
  .superRefine((d, nc) => {
    if (d.o === 'cong' && d.giaTri !== null && (d.giaTri > 31_000 || d.giaTri % 500 !== 0)) nc.addIssue({ code: 'custom', path: ['giaTri'], message: CAU_LUONG.soCong });
    if (d.o === 'luong' && d.giaTri === null) nc.addIssue({ code: 'custom', path: ['giaTri'], message: 'Nhập lương tháng' });
    if (d.o === 'khoan' && !d.khoanId) nc.addIssue({ code: 'custom', path: ['khoanId'], message: 'Chọn khoản' });
  }, KIEM_LUON);
export const QtTraLuong = z
  .object({
    thang: thang(),
    dong: z
      /** conNhan là số đang thấy trên màn hình, để không trả nhầm khi bảng vừa đổi. */
      .array(z.object({ nhanVienId: ma('Chọn nhân viên'), conNhan: tien('Chỉ nhập số', CAU_LUONG.hetTien), quyId: maTuyChon }), { error: 'Chọn người được trả lương' })
      .min(1, 'Chọn người được trả lương')
      .max(200),
  })
  .superRefine((d, nc) => {
    if (!Array.isArray(d.dong)) return;
    d.dong.forEach((x, i) => {
      if (x?.conNhan > 0 && !x.quyId) nc.addIssue({ code: 'custom', path: ['dong', i, 'quyId'], message: CAU_LUONG.chonQuyTra });
    });
  }, KIEM_LUON);
export const LY_DO_HUY_TRA = ['Sai ngày công', 'Sai phụ cấp hoặc khoản trừ', 'Trả nhầm người', 'Trả nhầm quỹ', 'Lý do khác'];

// ---------- Ứng lương
export const QtUngLuong = z.object({
  nhanVienId: ma('Chọn nhân viên'),
  soTien: tienDuong('Phải lớn hơn 0'),
  quyId: ma('Chọn quỹ trả tiền'),
  ngay: ngay(),
  ghiChu: chuTuyChon(200),
});
export const LY_DO_HUY_UNG = ['Ghi sai số tiền', 'Ghi nhầm người', 'Ghi nhầm quỹ', 'Thợ không ứng nữa', 'Lý do khác'];
export const QtGhiChuUng = z.object({ id: ma('Chọn phiếu ứng'), ghiChu: chuTuyChon(200) });
export const QtNghiViec = z.object({ id: ma('Chọn nhân viên') });
