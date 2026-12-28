import { z } from 'zod';
import { chu, email, KIEM_LUON, matKhauMoi } from './chung.ts';

export const tenDangNhap = z
  .string({ error: 'Không dùng dấu và khoảng trắng' })
  .trim()
  .regex(/^[a-z0-9]{3,30}$/, 'Không dùng dấu và khoảng trắng');

const vaiTro = z.enum(['chu_gara', 'ke_toan'], { error: 'Chọn vai trò' });

function giongNhau(truong: string, thongBao: string) {
  return (v: { matKhau: string; nhapLai: string }, nc: z.RefinementCtx) => {
    if (v.matKhau !== v.nhapLai) nc.addIssue({ code: 'custom', path: [truong], message: thongBao });
  };
}

export const QtDangNhap = z.object({
  tenDangNhap: z.string({ error: 'Tên không có khoảng trắng. Ví dụ: hoakt' }).trim().regex(/^[a-z0-9]+$/, 'Tên không có khoảng trắng. Ví dụ: hoakt'),
  matKhau: z.string({ error: 'Nhập mật khẩu' }).min(1, 'Nhập mật khẩu'),
});

export const QtTaiKhoan = z
  .object({ ten: chu('Chọn người dùng', 2, 80), vaiTro, tenDangNhap, gmail: email, matKhau: matKhauMoi, nhapLai: z.string({ error: 'Chưa giống mật khẩu ở trên' }) })
  .superRefine(giongNhau('nhapLai', 'Chưa giống mật khẩu ở trên'), KIEM_LUON);

export const QtSuaTaiKhoan = z.object({
  id: z.number().int(),
  ten: chu('Chọn người dùng', 2, 80),
  tenDangNhap,
  gmail: email,
  hoatDong: z.boolean(),
});

export const QtDoiMatKhau = z
  .object({ hienTai: z.string({ error: 'Mật khẩu hiện tại không đúng' }).min(1, 'Mật khẩu hiện tại không đúng'), matKhau: matKhauMoi, nhapLai: z.string({ error: 'Chưa giống ô bên cạnh' }) })
  .superRefine((v, nc) => {
    if (v.matKhau === v.hienTai) nc.addIssue({ code: 'custom', path: ['matKhau'], message: 'Phải khác mật khẩu cũ' });
    if (v.matKhau !== v.nhapLai) nc.addIssue({ code: 'custom', path: ['nhapLai'], message: 'Chưa giống ô bên cạnh' });
  }, KIEM_LUON);

export const QtGuiMa = z.object({ tenDangNhap: QtDangNhap.shape.tenDangNhap });

export const QtDatLaiMatKhau = z
  .object({
    tenDangNhap: QtDangNhap.shape.tenDangNhap,
    ma: z.string({ error: 'Mã có 6 số' }).trim().regex(/^\d{6}$/, 'Mã có 6 số'),
    matKhau: matKhauMoi,
    nhapLai: z.string({ error: 'Không giống ô Mật khẩu mới' }),
  })
  .superRefine(giongNhau('nhapLai', 'Không giống ô Mật khẩu mới'), KIEM_LUON);
