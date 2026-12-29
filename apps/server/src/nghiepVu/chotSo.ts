import {
  CAU, CAU_CHOT, congNgay, cuoiThang, dauThang, dinhDangNgay, dinhDangNgayNgan, dinhDangTien as tien, gioCua, ngay, QtChotLai, QtChotSo, QtDatMatKhauChot, QtMoKhoa, TEN_VAI_TRO, thang, timKhoanQuen,
} from '@garapro/core';
import { and, asc, between, desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { banNhap, nguoiDung, nhanVien, nhatKy, nhomThuChi, quy, soNgay } from '../db/bang.ts';
import type { HeThong } from '../app.ts';
import type { Db } from '../db/mo.ts';
import { LoiNghiepVu, LoiO } from '../khung/loi.ts';
import { dungMatKhau } from '../khung/matKhau.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { choBiSua, chupNgay, laySoNgay, moBanChup, ndMoKhoa, type SoNgay, soTrongBanChup } from './banChup.ts';
import { quyTac } from './caiDat.ts';
import { ghiSo } from './ghiSo.ts';
import { khoaDangDung, kyTen, moKhoaKy, type MoKhoaKy, taoKhoaKy } from './khoaKySo.ts';
import { kiemTraSo } from './kiemTraSo.ts';
import { kiemXeTrongNgay } from './kiemXe.ts';
import { cheGmail } from './maXacNhan.ts';
import { maNgay } from './ngaySo.ts';
import { cuoiNgay, donTrongKy, ketTrongNgay, tienKet, tongKy, traHangTrongKy } from './soLieu.ts';
import { soThuChi } from './thuChiXem.ts';

/** Khóa ký mở được từ mật khẩu. Sai thì báo ở ô mật khẩu cùng lúc với các ô khác. */
function layKhoa(nc: NguCanh): { ky: Extract<MoKhoaKy, { id: number }>['ky']; id: number } | null {
  const k = nc.truoc as MoKhoaKy | undefined;
  if (!k) return null;
  if ('loi' in k) {
    nc.loi('matKhau', k.loi);
    return null;
  }
  return k;
}
const ghiNgay = (nc: NguCanh, viecLam: string, ng: string, truocSau: string, lyDo?: string | null) => nc.ghi(viecLam, { loai: 'so_ngay', id: maNgay(ng), truocSau, lyDo: lyDo ?? null });

/** Sổ gốc không khớp nhau thì không chốt, vì chốt là khóa luôn cái sai. */
function kiemTruocKhiChot(nc: NguCanh, ng: string): void {
  const sai = kiemTraSo(nc.db, nc.homNay).filter((m) => m.chan && !m.khop);
  if (sai.length) throw new LoiNghiepVu('SO_LECH', `${sai.map((m) => `${m.ten}: ${m.ketQua.toLowerCase()}, ${m.chiTiet}`).join('. ')}. Mở Báo cáo, Kiểm tra sổ sách để xem.`, { tieuDe: 'Sổ chưa khớp, chưa chốt được' });
  const nhap = nhapTrongNgay(nc.db, ng);
  if (nhap.length) nc.canhBao({ ma: 'CON_NHAP', tieuDe: `Còn ${nhap.length} phiếu nháp`, noiDung: `${nhap.map((n) => n.ten).join(', ')} chưa lưu vào sổ. Chốt rồi thì không ghi vào ngày ${dinhDangNgayNgan(ng)} được nữa.`, nutTiep: 'Vẫn chốt sổ', nutLui: 'Xem lại' });
}
const LOAI_NHAP_CO_TIEN = ['don_ban', 'ban_le'];
const nhapTrongNgay = (db: Db, ng: string) => db.select({ id: banNhap.id, loai: banNhap.loai, ten: banNhap.ten }).from(banNhap).where(and(eq(banNhap.ngay, ng), inArray(banNhap.loai, LOAI_NHAP_CO_TIEN))).all();

viec({
  duong: '/chot-so/chot',
  ten: 'Chốt sổ',
  quyen: 'ke_toan',
  schema: QtChotSo,
  truoc: moKhoaKy,
  lam: (nc, dl) => {
    const { db } = nc;
    const khoa = layKhoa(nc);
    const cu = laySoNgay(db, dl.ngay);
    if (dl.ngay > nc.homNay) nc.loi('ngay', CAU.chuaToi);
    else if (cu) nc.loi('ngay', CAU_CHOT.daChot(dl.ngay));
    const so = tienKet(db, dl.ngay);
    const lech = dl.tienDem - so;
    const nguoi = dl.nguoiDemId ? db.select().from(nhanVien).where(eq(nhanVien.id, dl.nguoiDemId)).get() : undefined;
    if (lech) {
      if (!dl.lyDoLech || dl.lyDoLech.length < 5) nc.loi('lyDoLech', CAU_CHOT.lech(lech));
      if (!nguoi) nc.loi('nguoiDemId', CAU_CHOT.nguoiDem);
    }
    nc.dungNeuLoi();
    kiemTruocKhiChot(nc, dl.ngay);
    const lyDoLech = lech ? dl.lyDoLech : null;
    let phieu: string | undefined;
    if (lech) {
      // Ghi phần lệch để tiền trên sổ bằng tiền thật trong két, ngày mai đếm lại không lệch tiếp.
      const q = db.select().from(quy).where(eq(quy.loai, 'tien_mat')).orderBy(asc(quy.id)).get();
      if (!q) throw new LoiNghiepVu('KHONG_CO_QUY', 'Chưa có quỹ tiền mặt. Thêm ở màn Quỹ tiền.');
      phieu = ghiSo(nc, { ngay: dl.ngay, dienGiai: `Két ${lech < 0 ? 'thiếu' : 'thừa'} khi đếm ngày ${dinhDangNgayNgan(dl.ngay)}: ${lyDoLech}`, quy: [{ quyId: q.id, soTien: lech, nhom: lech < 0 ? 'chi_khac' : 'thu_khac', doiTuong: nguoi?.ten, o: 'tienDem' }] }).phieu[0]?.so;
    }
    const chot = { luc: nc.luc, nguoi: nc.nguoi.ten, tienDem: dl.tienDem, tienSo: so, nguoiDem: nguoi?.ten ?? nc.nguoi.ten, lyDoLech, soLanSua: 0 };
    db.insert(soNgay).values({ ngay: dl.ngay, trangThai: 'da_chot', ...chot, ...(khoa ? chupNgay(db, dl.ngay, chot, khoa) : {}) }).run();
    ghiNgay(nc, 'Chốt sổ', dl.ngay, lech ? `Két ${lech < 0 ? 'thiếu' : 'thừa'} ${tien(Math.abs(lech))}, ghi ${phieu} vào ${lech < 0 ? 'chi khác' : 'thu khác'}` : `Két khớp, ${tien(dl.tienDem)}`, lyDoLech);
    return { ngay: dl.ngay, lech, phieu: phieu ?? null, ket: dl.tienDem };
  },
});

viec({
  duong: '/chot-so/mo-khoa',
  ten: 'Mở khóa sổ',
  quyen: 'ke_toan',
  schema: QtMoKhoa,
  truoc: moKhoaKy,
  lam: (nc, dl) => {
    const { db } = nc;
    const khoa = layKhoa(nc);
    const cu = laySoNgay(db, dl.ngay);
    if (cu?.trangThai !== 'da_chot') nc.loi('ngay', CAU_CHOT.chuaChot);
    nc.dungNeuLoi();
    const mo = { moLuc: nc.luc, moNguoi: nc.nguoi.ten, moLyDo: dl.lyDo };
    db.update(soNgay).set({ trangThai: 'dang_sua', ...mo, moChuKy: khoa ? kyTen(khoa.ky, ndMoKhoa({ ngay: dl.ngay, ...mo })) : null, moKhoaId: khoa?.id ?? null }).where(eq(soNgay.ngay, dl.ngay)).run();
    ghiNgay(nc, 'Mở khóa sổ', dl.ngay, `Sổ ngày ${dinhDangNgay(dl.ngay)}`, dl.lyDo);
    return { ngay: dl.ngay };
  },
});

viec({
  duong: '/chot-so/chot-lai',
  ten: 'Chốt lại sổ',
  quyen: 'ke_toan',
  schema: QtChotLai,
  truoc: moKhoaKy,
  lam: (nc, dl) => {
    const { db } = nc;
    const khoa = layKhoa(nc);
    const cu = laySoNgay(db, dl.ngay);
    if (cu?.trangThai !== 'dang_sua') nc.loi('ngay', cu ? CAU_CHOT.daChot(dl.ngay) : CAU_CHOT.chuaChot);
    nc.dungNeuLoi();
    if (!cu) return {};
    kiemTruocKhiChot(nc, dl.ngay);
    // Tiền của ngày cũ không đếm lại được, nên giữ số đã đếm hôm đó.
    const chot = { luc: nc.luc, nguoi: nc.nguoi.ten, tienDem: cu.tienDem, tienSo: cu.tienSo, nguoiDem: cu.nguoiDem, lyDoLech: cu.lyDoLech, soLanSua: cu.soLanSua + 1 };
    db.update(soNgay).set({ trangThai: 'da_chot', ...chot, moLuc: null, moNguoi: null, moLyDo: null, moChuKy: null, moKhoaId: null, ...(khoa ? chupNgay(db, dl.ngay, chot, khoa) : {}) }).where(eq(soNgay.ngay, dl.ngay)).run();
    ghiNgay(nc, 'Chốt lại sổ', dl.ngay, `Tiền mặt cuối ngày ${tien(tienKet(db, dl.ngay))}`);
    return { ngay: dl.ngay };
  },
});

// ---------- Mật khẩu chốt sổ
viec({
  duong: '/chot-so/dat-mat-khau',
  ten: 'Đặt mật khẩu chốt sổ',
  quyen: 'ke_toan',
  schema: QtDatMatKhauChot,
  lam: (nc, dl) => {
    const n = nc.db.select().from(nguoiDung).where(eq(nguoiDung.id, nc.nguoi.id)).get();
    if (khoaDangDung(nc.db)) throw new LoiNghiepVu('DA_DAT', CAU_CHOT.daDat);
    if (dl.nguoiId !== nc.nguoi.id) nc.loi('nguoiId', 'Chọn tài khoản kế toán');
    if (n?.gmail !== dl.gmail) nc.loi('gmail', CAU_CHOT.chuaCoGmail);
    if (dungMatKhau(dl.matKhau, n?.matKhau)) nc.loi('matKhau', CAU_CHOT.khacDangNhap);
    nc.dungNeuLoi();
    taoKhoaKy(nc.db, nc.nguoi.id, dl.matKhau, nc.luc);
    nc.ghi('Đặt mật khẩu chốt sổ', { loai: 'nguoi_dung', id: nc.nguoi.id, truocSau: 'Dùng để chốt sổ và mở khóa sổ' });
  },
});
export function kiemMatKhauChot(ht: HeThong, nguoiId: number, matKhau: string): void {
  if (dungMatKhau(matKhau, ht.duLieu.db.select().from(nguoiDung).where(eq(nguoiDung.id, nguoiId)).get()?.matKhau)) throw new LoiO({ matKhau: CAU_CHOT.khacDangNhap });
}
/** Đổi mật khẩu bằng mã Gmail. Các ngày đã chốt giữ nguyên, vẫn kiểm được bằng khóa công khai cũ. */
export function datLaiMatKhauChot(nc: NguCanh, matKhau: string): void {
  taoKhoaKy(nc.db, nc.nguoi.id, matKhau, nc.luc);
  nc.ghi('Đặt lại mật khẩu chốt sổ bằng mã Gmail', { loai: 'nguoi_dung', id: nc.nguoi.id, truocSau: 'Sổ các ngày đã chốt giữ nguyên, vẫn khóa' });
}

// ---------- Xem
/** Trạng thái sổ của từng ngày trong tháng, để hiện hình khóa trên lịch. */
xem({ duong: '/chot-so/lich', quyen: 'ca_hai', hoi: z.object({ thang: thang() }), lam: ({ db }, h) => trangThaiCacNgay(db, dauThang(h.thang), cuoiThang(h.thang)) });
export const trangThaiCacNgay = (db: Db, tu: string, den: string) => db.select({ ngay: soNgay.ngay, trangThai: soNgay.trangThai, luc: soNgay.luc, soLanSua: soNgay.soLanSua }).from(soNgay).where(between(soNgay.ngay, tu, den)).orderBy(asc(soNgay.ngay)).all();

const tomSo = (d: SoNgay | undefined) => d && { trangThai: d.trangThai, luc: d.luc, nguoi: d.nguoi, tienDem: d.tienDem, tienSo: d.tienSo, nguoiDem: d.nguoiDem, lyDoLech: d.lyDoLech, soLanSua: d.soLanSua, moLuc: d.moLuc, moNguoi: d.moNguoi, moLyDo: d.moLyDo };

/** Mọi thứ của một ngày, dùng chung cho Tổng quan, Sổ ngày và Chốt sổ. */
export function soCuaNgay(db: Db, ng: string) {
  const don = donTrongKy(db, ng, ng);
  const no = don.filter((d) => d.conNo > 0);
  return {
    ngay: ng, so: tomSo(laySoNgay(db, ng)) ?? null, ...tongKy(db, ng, ng), ghiNo: no.reduce((t, d) => t + d.conNo, 0), soDonNo: no.length, cuoi: cuoiNgay(db, ng), don, traHang: traHangTrongKy(db, ng, ng),
    phieu: soThuChi(db, { tu: ng, den: ng }).ds.filter((p) => p.trangThai === 'da_ghi').map(({ id, so, chieu, luc, dienGiai, quy: q, soTien }) => ({ id, so, chieu, luc, dienGiai, quy: q, soTien })),
  };
}

xem({
  duong: '/so-ngay',
  quyen: 'ca_hai',
  hoi: z.object({ ngay: ngay() }),
  lam: ({ db }, h) => {
    const d = laySoNgay(db, h.ngay);
    const mo = d && moBanChup(db, d);
    const vaiTro = new Map(db.select().from(nguoiDung).all().map((n) => [n.id, TEN_VAI_TRO[n.vaiTro].toLowerCase()]));
    return {
      ...soCuaNgay(db, h.ngay),
      ket: ketTrongNgay(db, h.ngay),
      /** Khi đang mở để sửa: số của ngày lúc chốt, để so trước và sau. */
      truocKhiSua: d?.trangThai === 'dang_sua' && mo ? { ...soTrongBanChup(mo.chup), ket: (d.tienDem ?? 0) } : null,
      biSua: d ? choBiSua(db, d) : [],
      lichSu: db.select().from(nhatKy).where(and(eq(nhatKy.loai, 'so_ngay'), eq(nhatKy.doiTuongId, maNgay(h.ngay)))).orderBy(desc(nhatKy.id)).all().map((x) => ({ id: x.id, luc: x.luc, nguoi: [x.nguoi, vaiTro.get(x.nguoiId ?? 0)].filter(Boolean).join(', '), viec: x.viec, truocSau: x.truocSau, lyDo: x.lyDo })),
    };
  },
});

/** Màn chốt sổ: tiền phải có trong két, các mục đã kiểm tra, khoản chi có thể quên ghi. */
xem({
  duong: '/chot-so',
  quyen: 'ca_hai',
  hoi: z.object({ ngay: ngay() }),
  lam: (nc, h) => {
    const { db } = nc;
    const ket = ketTrongNgay(db, h.ngay);
    const chiTienMat = db.$client.prepare("SELECT p.ngay, p.dien_giai noiDung, p.so_tien soTien, p.nhom_id nhomId, p.quy_id quyId FROM phieu_thu_chi p JOIN quy q ON q.id = p.quy_id WHERE p.chieu = 'chi' AND p.trang_thai = 'da_ghi' AND p.nguon_loai = 'phieu' AND q.loai = 'tien_mat' AND p.ngay BETWEEN ? AND ? ORDER BY p.ngay").all(congNgay(h.ngay, -14), h.ngay) as { ngay: string; noiDung: string; soTien: number; nhomId: number; quyId: number }[];
    const goiY = (thieu: number) => {
      const q = timKhoanQuen(h.ngay, chiTienMat, thieu);
      const mau = q && chiTienMat.findLast((p) => p.noiDung.startsWith(q.noiDung));
      return q && mau ? { ...q, nhomId: mau.nhomId, nhom: db.select().from(nhomThuChi).where(eq(nhomThuChi.id, mau.nhomId)).get()?.ten ?? '', quyId: mau.quyId } : null;
    };
    return {
      ...soCuaNgay(db, h.ngay), ket, daDat: Boolean(khoaDangDung(db)), nhap: nhapTrongNgay(db, h.ngay), khoanQuen: goiY(0),
      /** Ngày đã qua mà chưa chốt, để kế toán không bỏ sót. */
      chuaChot: ngayChuaChot(db, nc.homNay).filter((n) => n !== h.ngay),
      kiemTra: kiemTraSo(db, nc.homNay),
      /** Chỉ để xem. Chưa kiểm hoặc còn lệch vẫn chốt được. */
      kiemXe: kiemXeTrongNgay(db, h.ngay),
      nguoiDemGoiY: db.select().from(nhanVien).where(and(eq(nhanVien.ten, nc.nguoi.ten), eq(nhanVien.hoatDong, true))).get()?.id ?? null,
    };
  },
});

/** Các ngày có phát sinh hoặc là ngày làm việc, từ ngày chốt đầu tiên trở đi, mà chưa chốt. Chưa chốt lần nào thì không nhắc ngày cũ. */
export function ngayChuaChot(db: Db, homNay: string): string[] {
  const dau = db.select().from(soNgay).orderBy(asc(soNgay.ngay)).get()?.ngay;
  if (!dau) return [];
  const co = new Set(db.select({ n: soNgay.ngay }).from(soNgay).all().map((x) => x.n));
  const phatSinh = new Set((db.$client.prepare('SELECT DISTINCT ngay FROM so_quy WHERE ngay > ? UNION SELECT DISTINCT ngay FROM cong_no WHERE ngay > ? UNION SELECT DISTINCT ngay FROM the_kho WHERE ngay > ?').all(dau, dau, dau) as { ngay: string }[]).map((x) => x.ngay));
  return [...phatSinh].filter((n) => !co.has(n) && n < homNay).toSorted();
}

/** Trạng thái mật khẩu chốt sổ, cho màn Cài đặt. */
xem({
  duong: '/chot-so/mat-khau',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: (nc) => {
    const k = khoaDangDung(nc.db);
    const n = nc.db.select().from(nguoiDung).where(and(eq(nguoiDung.vaiTro, 'ke_toan'), eq(nguoiDung.hoatDong, true))).get();
    return { daDat: Boolean(k), luc: k?.luc ?? null, gio: k ? gioCua(k.luc) : null, keToan: n ? { id: n.id, ten: n.ten, gmail: n.gmail && (n.id === nc.nguoi.id ? n.gmail : cheGmail(n.gmail)), gmailChe: n.gmail && cheGmail(n.gmail) } : null, ngayNghi: quyTac(nc.db).ngayNghi };
  },
});
