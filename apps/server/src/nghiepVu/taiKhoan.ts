import { QtDoiMatKhau, QtSuaTaiKhoan, QtTaiKhoan, TEN_VAI_TRO } from '@garapro/core';
import { and, eq, ne } from 'drizzle-orm';
import { nguoiDung } from '../db/bang.ts';
import { khongCo } from '../khung/loi.ts';
import { bamMatKhau, dungMatKhau } from '../khung/matKhau.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { cheGmail } from './maXacNhan.ts';
import { dangXuatCacMay, datMatKhau } from './phien.ts';

function kiemTrung(nc: NguCanh, tenDangNhap: string, vaiTro: 'chu_gara' | 'ke_toan', hoatDong: boolean, tru = 0) {
  const { db } = nc;
  if (db.select().from(nguoiDung).where(and(eq(nguoiDung.tenDangNhap, tenDangNhap), ne(nguoiDung.id, tru))).get()) nc.loi('tenDangNhap', 'Tên này đã có người dùng');
  // Chủ gara đã chốt: chỉ hai người dùng, một chủ gara và một kế toán.
  const cungVai = db.select().from(nguoiDung).where(and(eq(nguoiDung.vaiTro, vaiTro), eq(nguoiDung.hoatDong, true), ne(nguoiDung.id, tru))).get();
  if (hoatDong && cungVai) nc.loi('vaiTro', `Đã có tài khoản ${TEN_VAI_TRO[vaiTro].toLowerCase()} của ${cungVai.ten}. Sửa tài khoản đó, hoặc ngừng dùng trước.`);
}

xem({
  duong: '/nguoi-dung',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: (nc) =>
    nc.db.select().from(nguoiDung).all().map((n) => ({
      id: n.id,
      ten: n.ten,
      vaiTro: n.vaiTro,
      tenDangNhap: n.tenDangNhap,
      gmail: n.gmail && (nc.nguoi.vaiTro === 'chu_gara' || nc.nguoi.id === n.id ? n.gmail : cheGmail(n.gmail)),
      gmailChe: n.gmail && cheGmail(n.gmail),
      hoatDong: n.hoatDong,
    })),
});

viec({
  duong: '/nguoi-dung/tao',
  ten: 'Tạo tài khoản',
  quyen: 'chu_gara',
  schema: QtTaiKhoan,
  lam: (nc, dl) => {
    kiemTrung(nc, dl.tenDangNhap, dl.vaiTro, true);
    nc.dungNeuLoi();
    const n = nc.db
      .insert(nguoiDung)
      .values({ ten: dl.ten, vaiTro: dl.vaiTro, tenDangNhap: dl.tenDangNhap, gmail: dl.gmail, matKhau: bamMatKhau(dl.matKhau), taoLuc: nc.luc })
      .returning()
      .get();
    nc.ghi('Tạo tài khoản', { loai: 'nguoi_dung', id: n.id, truocSau: `${n.ten}, ${TEN_VAI_TRO[n.vaiTro].toLowerCase()}, tên đăng nhập ${n.tenDangNhap}` });
    return { id: n.id };
  },
});

viec({
  duong: '/nguoi-dung/sua',
  ten: 'Sửa tài khoản',
  quyen: 'chu_gara',
  schema: QtSuaTaiKhoan,
  lam: (nc, dl) => {
    const cu = nc.db.select().from(nguoiDung).where(eq(nguoiDung.id, dl.id)).get();
    if (!cu) throw khongCo('tài khoản');
    if (cu.id === nc.nguoi.id && !dl.hoatDong) nc.loi('hoatDong', 'Không tự ngừng dùng tài khoản của mình được');
    kiemTrung(nc, dl.tenDangNhap, cu.vaiTro, dl.hoatDong, cu.id);
    nc.dungNeuLoi();
    nc.db.update(nguoiDung).set({ ten: dl.ten, tenDangNhap: dl.tenDangNhap, gmail: dl.gmail, hoatDong: dl.hoatDong }).where(eq(nguoiDung.id, cu.id)).run();
    if (!dl.hoatDong) dangXuatCacMay(nc.ht, cu.id);
    const doi: string[] = [];
    if (cu.ten !== dl.ten) doi.push(`tên ${cu.ten} thành ${dl.ten}`);
    if (cu.tenDangNhap !== dl.tenDangNhap) doi.push(`tên đăng nhập ${cu.tenDangNhap} thành ${dl.tenDangNhap}`);
    if (cu.gmail !== dl.gmail) doi.push(`Gmail ${cu.gmail ? cheGmail(cu.gmail) : 'chưa có'} thành ${cheGmail(dl.gmail)}`);
    if (cu.hoatDong !== dl.hoatDong) doi.push(dl.hoatDong ? 'dùng lại' : 'ngừng dùng');
    nc.ghi('Sửa tài khoản', { loai: 'nguoi_dung', id: cu.id, truocSau: `${dl.ten}: ${doi.join(', ') || 'không đổi gì'}` });
    return { id: cu.id };
  },
});

viec({
  duong: '/doi-mat-khau',
  ten: 'Đổi mật khẩu',
  quyen: 'ca_hai',
  schema: QtDoiMatKhau,
  lam: (nc, dl) => {
    const cu = nc.db.select().from(nguoiDung).where(eq(nguoiDung.id, nc.nguoi.id)).get();
    if (!dungMatKhau(dl.hienTai, cu?.matKhau)) nc.loi('hienTai', 'Mật khẩu hiện tại không đúng');
    nc.dungNeuLoi();
    datMatKhau(nc.ht, nc.nguoi.id, dl.matKhau);
    dangXuatCacMay(nc.ht, nc.nguoi.id, nc.phienBam);
    nc.ghi('Đổi mật khẩu', { loai: 'nguoi_dung', id: nc.nguoi.id, truocSau: 'Các máy khác phải đăng nhập lại' });
  },
});

viec({
  duong: '/dang-xuat-may-khac',
  ten: 'Đăng xuất các máy khác',
  quyen: 'ca_hai',
  schema: KHONG_CO_DL,
  lam: (nc) => dangXuatCacMay(nc.ht, nc.nguoi.id, nc.phienBam),
});
