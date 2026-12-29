import { z } from 'zod';
import { dinhDangNgay, dinhDangNgayNgan } from '../ngay.ts';
import { dinhDangTien } from '../tien.ts';
import { chu, chuTuyChon, email, KIEM_LUON, ma, maTuyChon, matKhauMoi, ngay, tien } from './chung.ts';

/** Câu báo của trang 13 và trang 5 form 9, 10. */
export const CAU_CHOT = {
  daChot: (n: string) => `Ngày ${dinhDangNgayNgan(n)} đã chốt rồi`,
  nhapDem: 'Nhập số tiền đếm được',
  /** Tham số là tiền đếm trừ tiền trên sổ: âm là thiếu. */
  lech: (n: number) => `Két ${n < 0 ? 'thiếu' : 'thừa'} ${dinhDangTien(Math.abs(n))}, ghi lý do`,
  nguoiDem: 'Chọn người đã đếm tiền',
  saiMatKhau: 'Mật khẩu không đúng',
  chuaChot: 'Ngày này chưa chốt',
  lyDoSua: 'Ghi lý do sửa',
  chuaDat: 'Chưa đặt mật khẩu chốt sổ. Đặt ở Cài đặt, mục Chốt sổ.',
  daDat: 'Đã đặt mật khẩu chốt sổ rồi. Bấm Quên mật khẩu để đổi.',
  khacDangNhap: 'Phải khác mật khẩu đăng nhập',
  chuaCoGmail: 'Tài khoản chưa đăng ký Gmail. Thêm ở Cài đặt, mục Người dùng.',
  khongGiong: 'Không giống ô bên trên',
};

const matKhauChot = z.string({ error: CAU_CHOT.saiMatKhau }).min(1, CAU_CHOT.saiMatKhau).max(200, CAU_CHOT.saiMatKhau);

export const QtChotSo = z.object({
  ngay: ngay(),
  tienDem: tien(CAU_CHOT.nhapDem, CAU_CHOT.nhapDem),
  /** Chỉ cần khi két lệch với sổ. */
  nguoiDemId: maTuyChon,
  lyDoLech: chuTuyChon(200),
  matKhau: matKhauChot,
});
export const QtChotLai = z.object({ ngay: ngay(), matKhau: matKhauChot });
export const QtMoKhoa = z.object({ ngay: ngay(), matKhau: matKhauChot, lyDo: chu(CAU_CHOT.lyDoSua, 5, 200) });

export const QtDatMatKhauChot = z
  .object({ nguoiId: ma('Chọn tài khoản kế toán'), matKhau: matKhauMoi, nhapLai: z.string({ error: CAU_CHOT.khongGiong }), gmail: email })
  .superRefine((v, nc) => {
    if (v.matKhau !== v.nhapLai) nc.addIssue({ code: 'custom', path: ['nhapLai'], message: CAU_CHOT.khongGiong });
  }, KIEM_LUON);
export const QtQuenMatKhauChot = z
  .object({ ma: z.string({ error: 'Mã có 6 số' }).trim().regex(/^\d{6}$/, 'Mã có 6 số'), matKhau: matKhauMoi, nhapLai: z.string({ error: 'Không giống ô Mật khẩu mới' }) })
  .superRefine((v, nc) => {
    if (v.matKhau !== v.nhapLai) nc.addIssue({ code: 'custom', path: ['nhapLai'], message: 'Không giống ô Mật khẩu mới' });
  }, KIEM_LUON);

// ---------- Tổng quan
export const LOC_NHOM = { tat_ca: 'Dịch vụ và phụ tùng', dich_vu: 'Chỉ dịch vụ', phu_tung: 'Chỉ phụ tùng' } as const;
export const LOC_KHACH = { tat_ca: 'Mọi khách', le: 'Khách lẻ', cong_ty: 'Công ty', bao_hiem: 'Bảo hiểm' } as const;
export const LOC_TRA = { tat_ca: 'Mọi cách trả tiền', tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản', con_no: 'Còn nợ' } as const;
export type LocNhom = keyof typeof LOC_NHOM;
export type LocKhach = keyof typeof LOC_KHACH;
export type LocTra = keyof typeof LOC_TRA;
const chonLoc = <T extends string>(b: Record<T, string>) => z.enum(Object.keys(b) as [T, ...T[]]).default('tat_ca' as never);
export const QtLoc = z.object({ tu: ngay(), den: ngay(), nhom: chonLoc(LOC_NHOM), khach: chonLoc(LOC_KHACH), tra: chonLoc(LOC_TRA) });

// ---------- Xuất Excel
export const PHAN_EXCEL = { quy: 'Quỹ tiền', mua: 'Mua hàng', ban: 'Bán hàng', kho: 'Kho', no: 'Công nợ', luong: 'Lương' } as const;
export type PhanExcel = keyof typeof PHAN_EXCEL;
export const QtXuatExcel = z
  .object({
    phan: z.array(z.enum(Object.keys(PHAN_EXCEL) as [PhanExcel, ...PhanExcel[]]), { error: 'Chọn ít nhất 1 phần' }).min(1, 'Chọn ít nhất 1 phần'),
    tu: ngay(),
    den: ngay(),
    giaVon: z.enum(['co', 'khong'], { error: 'Chọn Có hoặc Không' }),
  })
  .superRefine((v, nc) => {
    if (typeof v.tu === 'string' && typeof v.den === 'string' && v.den < v.tu) nc.addIssue({ code: 'custom', path: ['den'], message: `Trước ngày bắt đầu ${dinhDangNgay(v.tu)}` });
  }, KIEM_LUON);
