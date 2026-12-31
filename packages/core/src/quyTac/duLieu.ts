import { z } from 'zod';
import { chu, chuTuyChon, ngay } from './chung.ts';

/** Câu báo của trang 10 form 9, form 11 và trang 9. */
export const CAU_DU_LIEU = {
  khongPhaiSaoLuu: 'Không phải file sao lưu. Chọn file có đuôi .json',
  hong: 'File bị hỏng, chọn bản khác',
  goDung: 'Gõ đúng chữ KHOI PHUC',
  thieuPhan: (tep: string, phan: string) => `${tep} bị thiếu phần ${phan}. Dữ liệu hiện tại chưa bị thay đổi.`,
  banCuMayKhac: 'Bản sao lưu này do phần mềm cũ tạo trên máy khác nên không mở được ở đây. Cập nhật phần mềm trên máy đó, bấm Sao lưu ngay, rồi chọn bản mới.',
  banMoiHon: 'Bản sao lưu này do phần mềm mới hơn tạo ra. Cập nhật phần mềm rồi khôi phục lại. Dữ liệu hiện tại chưa bị thay đổi.',
  chuaCamUsb: 'Chưa cắm USB',
  chiChuGara: 'Bạn đang dùng tài khoản kế toán. Đăng nhập tài khoản chủ gara để khôi phục từ bản sao lưu.',
  saiCauTruc: 'File dữ liệu không đúng cấu trúc GaraPro',
  daCoDuLieu: 'Đã có dữ liệu. Thay thế?',
  lechKho: (n: number) => `Tồn kho lệch ${n} mặt hàng`,
};
/** Tám phần dữ liệu trong một bản sao lưu, và các bảng của từng phần. */
export const PHAN_SAO_LUU = {
  'khách và xe': ['khach', 'xe', 'chu_xe', 'tiep_nhan'],
  'danh mục': ['nha_cung_cap', 'mat_hang', 'cong_tho', 'quy', 'nhom_thu_chi'],
  'báo giá, đơn bán': ['bao_gia', 'bao_gia_dong', 'don_ban', 'don_ban_dong'],
  'mua hàng': ['phieu_mua', 'phieu_mua_dong', 'nhan_hang'],
  kho: ['the_kho', 'xuat_kho', 'kiem_ke'],
  'quỹ, thu chi': ['so_quy', 'phieu_thu_chi'],
  'công nợ': ['khoan_no', 'cong_no'],
  'nhân viên, lương': ['nhan_vien', 'cham_cong', 'ung_luong', 'tra_luong'],
} as const;

const nguon = z.union([z.object({ ma: z.string().regex(/^[\w-]{10,60}$/) }), z.object({ noi: z.enum(['noi1', 'noi2']), ten: z.string().regex(/^[\w.-]{1,120}\.json$/) })], { error: 'Chọn file sao lưu' });
export type NguonSaoLuu = z.output<typeof nguon>;
export const QtXemSaoLuu = z.object({ nguon });
export const QtKhoiPhuc = z.object({
  nguon,
  xacNhan: z.string({ error: CAU_DU_LIEU.goDung }).refine((s) => s.trim() === 'KHOI PHUC', CAU_DU_LIEU.goDung),
});
export const QtNoiSaoLuu = z.object({ noi1: chuTuyChon(240), noi2: chuTuyChon(240) }).refine((d) => !d.noi1 || !d.noi2 || d.noi1.replace(/[\\/]+$/, '').toLowerCase() !== d.noi2.replace(/[\\/]+$/, '').toLowerCase(), { path: ['noi2'], message: 'Hai nơi phải khác nhau' });

const NoiDungHtml = z.string({ error: 'Chọn file sao lưu của bản cũ' }).min(2, 'Chọn file sao lưu của bản cũ').max(20_000_000, 'File quá lớn');
export const QtDocHtml = z.object({ noiDung: NoiDungHtml, sua: z.record(z.string(), z.enum(['bo', 'giu', 'cong', 'tao', 'doi'])).default({}) });
export const QtChuyenHtml = QtDocHtml.extend({ tenTep: chu('Chọn file sao lưu của bản cũ', 1, 200), ngay: ngay() });
