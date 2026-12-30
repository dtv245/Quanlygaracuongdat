import { gioCua, loiTheoO, ngayCua, QtDangNhap, QtDatLaiMatKhau, QtGuiMa, QtQuenMatKhauChot, QtTaiKhoan } from '@garapro/core';
import { and, count, eq } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';
import type { HeThong } from '../app.ts';
import { nguoiDung, nhapSai } from '../db/bang.ts';
import { LoiNghiepVu, LoiO } from '../khung/loi.ts';
import { bamMatKhau } from '../khung/matKhau.ts';
import { NguCanh } from '../khung/nguCanh.ts';
import { diaChiMang } from '../khung/mang.ts';
import { kiemQuyen } from '../khung/viec.ts';
import { docCaiDat } from '../nghiepVu/caiDat.ts';
import { datLaiMatKhauChot, kiemMatKhauChot } from '../nghiepVu/chotSo.ts';
import { dungMa, guiMa } from '../nghiepVu/maXacNhan.ts';
import { dangNhap, dangXuatCacMay, datMatKhau, HAN_PHIEN, nguoiTuYeuCau, taoPhien, TEN_COOKIE, xoaPhien } from '../nghiepVu/phien.ts';
import { datKhoaSaoLuu } from '../nghiepVu/saoLuu.ts';
import { PHIEN_BAN } from '../phienBan.ts';

function doc<S extends z.ZodType>(schema: S, dl: unknown): z.output<S> {
  const kq = schema.safeParse(dl);
  if (!kq.success) throw new LoiO(loiTheoO(kq.error));
  return kq.data;
}

/** Tên máy đang dùng, để nhật ký ghi được đăng nhập từ đâu. */
export function tenMay(req: FastifyRequest): string {
  const ua = req.headers['user-agent'] ?? '';
  const loai = /iPhone|iPad/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Điện thoại Android' : /Windows/.test(ua) ? 'Máy tính Windows' : 'Máy tính';
  return `${loai}, ${req.ip.replace('::ffff:', '')}`;
}

export const laMayChinh = (req: FastifyRequest) => /^(127\.|::1$|::ffff:127\.)/.test(req.ip);

function ganPhien(tra: FastifyReply, ma: string) {
  tra.setCookie(TEN_COOKIE, ma, { path: '/', httpOnly: true, sameSite: 'strict', maxAge: HAN_PHIEN / 1000 });
}

/** Các đường mở được khi chưa đăng nhập. */
export function duongCongKhai(app: FastifyInstance, ht: HeThong): void {
  const { db, sqlite } = ht.duLieu;
  const chuaCoAi = () => db.select({ n: count() }).from(nguoiDung).get()?.n === 0;
  const timNguoi = (tenDangNhap: string) => {
    const n = db.select().from(nguoiDung).where(and(eq(nguoiDung.tenDangNhap, tenDangNhap), eq(nguoiDung.hoatDong, true))).get();
    if (!n) throw new LoiO({ tenDangNhap: 'Không có tài khoản này' });
    return n;
  };

  app.get('/api/he-thong', async (req) => {
    const gara = docCaiDat(db, 'gara');
    const luc = ht.dongHo();
    const chung = { phienBan: PHIEN_BAN, luc, homNay: ngayCua(luc), gara: gara && { ten: gara.ten, diaChi: gara.diaChi }, chuaCaiDat: chuaCoAi(), nguoi: null };
    try {
      // Điện thoại, logo, khổ giấy cần cho các mẫu in, chỉ trả cho người đã đăng nhập.
      return { ...chung, nguoi: nguoiTuYeuCau(ht, req).nguoi, gara };
    } catch {
      return chung;
    }
  });

  app.get('/api/dia-chi-mang', async (req) => {
    nguoiTuYeuCau(ht, req);
    const chiMayNay = /^(127\.|localhost$|::1$)/.test(ht.cauHinh.diaChi);
    return {
      diaChi: diaChiMang().map((ip) => `http://${ip}:${ht.cauHinh.cong}`),
      chiMayNay,
    };
  });

  app.post('/api/cai-dat-lan-dau', async (req, tra) => {
    if (!laMayChinh(req)) throw new LoiNghiepVu('KHONG_PHAI_MAY_CHINH', 'Mở phần mềm trên máy chính để tạo tài khoản chủ gara', {}, 403);
    const dl = doc(QtTaiKhoan, { ...(req.body as object), vaiTro: 'chu_gara' });
    const matKhau = bamMatKhau(dl.matKhau);
    const id = sqlite.transaction(() => {
      if (!chuaCoAi()) throw new LoiNghiepVu('DA_CAI_DAT', 'Phần mềm đã có tài khoản chủ gara. Đăng nhập để dùng.');
      const n = db.insert(nguoiDung).values({ ten: dl.ten, vaiTro: 'chu_gara', tenDangNhap: dl.tenDangNhap, gmail: dl.gmail, matKhau, taoLuc: ht.dongHo() }).returning().get();
      datKhoaSaoLuu(ht, n.id, dl.matKhau);
      new NguCanh({ ht, nguoi: { id: n.id, ten: n.ten, vaiTro: n.vaiTro } }).ghi('Tạo tài khoản chủ gara', { loai: 'nguoi_dung', id: n.id, truocSau: n.tenDangNhap });
      return n.id;
    })();
    ganPhien(tra, taoPhien(ht, id, tenMay(req)));
    return { id };
  });

  app.post('/api/dang-nhap', async (req, tra) => {
    const dl = doc(QtDangNhap, req.body);
    const { ma, nguoi } = dangNhap(ht, dl.tenDangNhap, dl.matKhau, tenMay(req));
    ganPhien(tra, ma);
    return { nguoi };
  });

  app.post('/api/dang-xuat', async (req, tra) => {
    const { nguoi, bam } = nguoiTuYeuCau(ht, req);
    xoaPhien(ht, bam);
    new NguCanh({ ht, nguoi }).ghi('Đăng xuất', { loai: 'nguoi_dung', id: nguoi.id });
    tra.clearCookie(TEN_COOKIE, { path: '/' });
    return {};
  });

  app.post('/api/quen-mat-khau/gui-ma', async (req) => {
    const n = timNguoi(doc(QtGuiMa, req.body).tenDangNhap);
    const { gmail, luc } = await guiMa(ht, n, 'dang_nhap');
    new NguCanh({ ht, nguoi: { id: n.id, ten: n.ten, vaiTro: n.vaiTro } }).ghi('Xin mã đặt lại mật khẩu', { loai: 'nguoi_dung', id: n.id, truocSau: tenMay(req) });
    return { gmail, gio: gioCua(luc) };
  });

  app.post('/api/quen-mat-khau/dat-lai', async (req) => {
    const dl = doc(QtDatLaiMatKhau, req.body);
    const n = timNguoi(dl.tenDangNhap);
    dungMa(ht, n.id, 'dang_nhap', dl.ma);
    sqlite.transaction(() => {
      datMatKhau(ht, n.id, dl.matKhau);
      dangXuatCacMay(ht, n.id);
      db.delete(nhapSai).where(eq(nhapSai.khoa, `dang_nhap:${n.tenDangNhap}`)).run();
      new NguCanh({ ht, nguoi: { id: n.id, ten: n.ten, vaiTro: n.vaiTro } }).ghi('Đặt lại mật khẩu bằng mã Gmail', { loai: 'nguoi_dung', id: n.id, truocSau: tenMay(req) });
    })();
    return {};
  });

  // Quên mật khẩu chốt sổ. Phải đăng nhập bằng tài khoản kế toán, mã gửi về Gmail của chính tài khoản đó.
  const keToan = (req: FastifyRequest) => {
    const { nguoi } = nguoiTuYeuCau(ht, req);
    kiemQuyen(nguoi, 'ke_toan');
    return nguoi;
  };
  app.post('/api/chot-so/quen/gui-ma', async (req) => {
    const nguoi = keToan(req);
    const n = db.select().from(nguoiDung).where(eq(nguoiDung.id, nguoi.id)).get();
    const { gmail, luc } = await guiMa(ht, n as typeof nguoiDung.$inferSelect, 'chot_so');
    new NguCanh({ ht, nguoi }).ghi('Xin mã đặt lại mật khẩu chốt sổ', { loai: 'nguoi_dung', id: nguoi.id, truocSau: tenMay(req) });
    return { gmail, gio: gioCua(luc) };
  });
  app.post('/api/chot-so/quen/dat-lai', async (req) => {
    const nguoi = keToan(req);
    const dl = doc(QtQuenMatKhauChot, req.body);
    // Kiểm mật khẩu mới trước khi dùng mã, vì mã chỉ dùng được một lần.
    kiemMatKhauChot(ht, nguoi.id, dl.matKhau);
    dungMa(ht, nguoi.id, 'chot_so', dl.ma);
    sqlite.transaction(() => {
      datLaiMatKhauChot(new NguCanh({ ht, nguoi }), dl.matKhau);
      db.delete(nhapSai).where(eq(nhapSai.khoa, 'chot_so')).run();
    })();
    return {};
  });
}
