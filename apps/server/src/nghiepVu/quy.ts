import { boDau, CAU, CAU_SO_DU, congNgay, dauThang, dinhDangNgay, dinhDangTien, cuoiThang, QtChuyenQuy, QtDatMatKhauSoDu, QtHuy, QtQuy, QtSuaQuy, QtSuaSoDu } from '@garapro/core';
import { and, asc, between, desc, eq, isNull, lt, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { HeThong } from '../app.ts';
import { chuyenQuy, nguoiDung, phieuThuChi, quy, soQuy } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import { bamMatKhau, dungMatKhau } from '../khung/matKhau.ts';
import { KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { docCaiDat, ghiCaiDat } from './caiDat.ts';
import { doiThanh } from './chung.ts';
import { ghiSo, huySo, soDuQuy } from './ghiSo.ts';
import { kiemNgay } from './ngaySo.ts';
import { thuMatKhau } from './phien.ts';
import { capSo } from './soChungTu.ts';

const trungTen = (db: Db, ten: string, tru = 0) => db.select().from(quy).all().some((q) => q.id !== tru && boDau(q.ten) === boDau(ten));
export const layQuy = (db: Db, id: number) => db.select().from(quy).where(eq(quy.id, id)).get();

viec({
  duong: '/quy/them',
  ten: 'Thêm quỹ',
  quyen: 'ca_hai',
  schema: QtQuy,
  lam: (nc, { soDuDau, tuNgay, ...dl }) => {
    const { db } = nc;
    if (trungTen(db, dl.ten)) nc.loi('ten', CAU.trungQuy(dl.ten));
    kiemNgay(nc, tuNgay, 'tuNgay');
    nc.dungNeuLoi();
    const laNganHang = dl.loai === 'ngan_hang';
    const q = db.insert(quy).values({ ...dl, nganHang: laNganHang ? dl.nganHang : null, soTaiKhoan: laNganHang ? dl.soTaiKhoan : null, chuTaiKhoan: laNganHang ? dl.chuTaiKhoan : null }).returning().get();
    // Số dư ban đầu không phải tiền thu, nên không có phiếu và không vào báo cáo.
    if (soDuDau > 0) ghiSo(nc, { ct: { loai: 'so_du_dau', id: q.id, so: 'Số dư đầu' }, ngay: tuNgay, oNgay: 'tuNgay', dienGiai: `Số dư ban đầu ${q.ten}`, quy: [{ quyId: q.id, soTien: soDuDau, nhom: null }] });
    nc.ghi('Thêm quỹ', { loai: 'quy', id: q.id, truocSau: `${q.ten}, số dư ban đầu ${dinhDangTien(soDuDau)} từ ${dinhDangNgay(tuNgay)}` });
    return { id: q.id };
  },
});

viec({
  duong: '/quy/sua',
  ten: 'Sửa quỹ',
  quyen: 'ca_hai',
  schema: QtSuaQuy,
  lam: (nc, { id, loai: _loai, ...dl }) => {
    const cu = layQuy(nc.db, id);
    if (!cu) throw khongCo('quỹ này');
    if (trungTen(nc.db, dl.ten, id)) nc.loi('ten', CAU.trungQuy(dl.ten));
    const du = soDuQuy(nc.db, id);
    if (cu.hoatDong && !dl.hoatDong && du !== 0) nc.loi('hoatDong', `${cu.ten} còn ${dinhDangTien(du)}. Chuyển hết sang quỹ khác rồi mới ngừng dùng.`);
    nc.dungNeuLoi();
    nc.db.update(quy).set(dl).where(eq(quy.id, id)).run();
    nc.ghi('Sửa quỹ', { loai: 'quy', id, truocSau: `${cu.ten}: ${doiThanh(cu, dl, { ten: 'tên', nganHang: 'ngân hàng', soTaiKhoan: 'số tài khoản', chuTaiKhoan: 'tên chủ tài khoản', hoatDong: 'đang dùng' }) || 'không đổi gì'}` });
    return { id };
  },
});

// ---------- Mật khẩu 6 số sửa số dư quỹ
type KiemPin = { ok: true } | { o: string; loi: string };

/** Chạy trước giao dịch, để sai 5 lần thì khóa 5 phút dù việc sửa số dư bị trả lại. */
function kiemPinSoDu(ht: HeThong, dl: unknown): KiemPin {
  const mk = docCaiDat(ht.duLieu.db, 'mat_khau_so_du');
  if (!mk?.bam) return { o: 'matKhau', loi: CAU_SO_DU.chuaDat };
  const nhap = (dl as { matKhau?: unknown } | null)?.matKhau;
  if (typeof nhap !== 'string' || !/^\d{6}$/.test(nhap.trim())) return { o: 'matKhau', loi: CAU_SO_DU.dinhDang };
  try {
    let dung = false;
    thuMatKhau(ht, 'so_du', () => (dung = dungMatKhau(nhap.trim(), mk.bam)));
    return dung ? { ok: true } : { o: 'matKhau', loi: CAU_SO_DU.saiMatKhau };
  } catch (e) {
    if (e instanceof LoiNghiepVu) return { o: 'matKhau', loi: e.message };
    throw e;
  }
}

/** Đổi mật khẩu 6 số đã đặt: cần mật khẩu 6 số cũ, hoặc mật khẩu đăng nhập chủ gara nếu quên. */
function kiemDoiPinSoDu(ht: HeThong, dl: unknown): KiemPin {
  const mk = docCaiDat(ht.duLieu.db, 'mat_khau_so_du');
  if (!mk?.bam) return { ok: true };
  const d = (dl as { matKhauCu?: unknown; matKhauDangNhap?: unknown } | null) ?? {};
  const cu = typeof d.matKhauCu === 'string' ? d.matKhauCu.trim() : '';
  const dn = typeof d.matKhauDangNhap === 'string' ? d.matKhauDangNhap : '';
  if (cu) {
    try {
      let dung = false;
      thuMatKhau(ht, 'so_du', () => (dung = dungMatKhau(cu, mk.bam)));
      return dung ? { ok: true } : { o: 'matKhauCu', loi: CAU_SO_DU.saiMatKhauCu };
    } catch (e) {
      if (e instanceof LoiNghiepVu) return { o: 'matKhauCu', loi: e.message };
      throw e;
    }
  }
  if (dn) {
    const chu = ht.duLieu.db.select().from(nguoiDung).where(and(eq(nguoiDung.vaiTro, 'chu_gara'), eq(nguoiDung.hoatDong, true))).all();
    try {
      let dung = false;
      thuMatKhau(ht, 'doi_mk_so_du', () => (dung = chu.some((c) => dungMatKhau(dn, c.matKhau))));
      return dung ? { ok: true } : { o: 'matKhauDangNhap', loi: CAU_SO_DU.saiMatKhauDangNhap };
    } catch (e) {
      if (e instanceof LoiNghiepVu) return { o: 'matKhauDangNhap', loi: e.message };
      throw e;
    }
  }
  return { o: 'matKhauCu', loi: 'Nhập mật khẩu 6 số cũ, hoặc dùng mật khẩu đăng nhập chủ gara' };
}

xem({
  duong: '/quy/mat-khau-so-du',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db }) => {
    const mk = docCaiDat(db, 'mat_khau_so_du');
    return { daDat: Boolean(mk?.bam), luc: mk?.luc ?? null };
  },
});

viec({
  duong: '/cai-dat/mat-khau-so-du',
  ten: 'Đặt mật khẩu sửa số dư',
  quyen: 'chu_gara',
  schema: QtDatMatKhauSoDu,
  truoc: kiemDoiPinSoDu,
  lam: (nc, dl) => {
    const k = nc.truoc as KiemPin | undefined;
    if (k && 'loi' in k) nc.loi(k.o, k.loi);
    nc.dungNeuLoi();
    const daCo = Boolean(docCaiDat(nc.db, 'mat_khau_so_du')?.bam);
    ghiCaiDat(nc.db, 'mat_khau_so_du', { bam: bamMatKhau(dl.matKhauMoi), luc: nc.luc, nguoiId: nc.nguoi.id }, nc.luc);
    nc.ghi(daCo ? 'Đổi mật khẩu sửa số dư' : 'Đặt mật khẩu sửa số dư', { loai: 'cai_dat', truocSau: 'Mật khẩu 6 số dùng để xác nhận khi sửa số dư quỹ' });
    return { daDat: true, luc: nc.luc };
  },
});

viec({
  duong: '/quy/sua-so-du',
  ten: 'Sửa số dư quỹ',
  quyen: 'ca_hai',
  schema: QtSuaSoDu,
  truoc: kiemPinSoDu,
  lam: (nc, dl) => {
    const k = nc.truoc as KiemPin | undefined;
    if (k && 'loi' in k) nc.loi(k.o, k.loi);
    const cu = layQuy(nc.db, dl.id);
    if (!cu) throw khongCo('quỹ này');
    const soCu = soDuQuy(nc.db, cu.id);
    const chenh = dl.soDuMoi - soCu;
    if (chenh === 0) nc.loi('soDuMoi', CAU_SO_DU.khongDoi);
    kiemNgay(nc, nc.homNay, 'soDuMoi');
    nc.dungNeuLoi();
    // Điều chỉnh số dư không phải thu chi, nên không tạo phiếu thu chi và không làm lệch báo cáo lãi lỗ.
    ghiSo(nc, {
      ct: { loai: 'sua_so_du', id: cu.id, so: 'Sửa số dư' },
      ngay: nc.homNay,
      oNgay: 'soDuMoi',
      dienGiai: `Sửa số dư ${cu.ten}: ${dinhDangTien(soCu)} thành ${dinhDangTien(dl.soDuMoi)}. ${dl.lyDo}`,
      quy: [{ quyId: cu.id, soTien: chenh, nhom: null, o: 'soDuMoi' }],
    });
    nc.ghi('Sửa số dư quỹ', { loai: 'quy', id: cu.id, truocSau: `${cu.ten}: ${dinhDangTien(soCu)} thành ${dinhDangTien(dl.soDuMoi)}`, lyDo: dl.lyDo });
    return { id: cu.id, ten: cu.ten, soDuCu: soCu, soDuMoi: dl.soDuMoi, chenh };
  },
});

viec({
  duong: '/quy/chuyen',
  ten: 'Chuyển tiền giữa các quỹ',
  quyen: 'ca_hai',
  schema: QtChuyenQuy,
  lam: (nc, dl) => {
    const { db } = nc;
    const tu = layQuy(db, dl.tuQuyId);
    const den = layQuy(db, dl.denQuyId);
    if (!tu?.hoatDong) nc.loi('tuQuyId', 'Chọn quỹ chuyển đi');
    if (!den?.hoatDong) nc.loi('denQuyId', 'Chọn quỹ nhận tiền');
    nc.dungNeuLoi();
    if (!tu || !den) throw khongCo('quỹ này');
    const so = capSo(db, 'CQ');
    const c = db.insert(chuyenQuy).values({ so, ngay: nc.homNay, luc: nc.luc, nguoiId: nc.nguoi.id, ...dl }).returning().get();
    ghiSo(nc, {
      ct: { loai: 'chuyen_quy', id: c.id, so },
      ngay: nc.homNay,
      oNgay: '',
      dienGiai: dl.lyDo,
      quy: [
        { quyId: tu.id, soTien: -dl.soTien, nhom: null, o: 'soTien', dienGiai: `Chuyển sang ${den.ten}: ${dl.lyDo}` },
        { quyId: den.id, soTien: dl.soTien, nhom: null, dienGiai: `Nhận từ ${tu.ten}: ${dl.lyDo}` },
        ...(dl.phi > 0 ? [{ quyId: tu.id, soTien: -dl.phi, nhom: 'phi_ngan_hang', o: 'soTien', dienGiai: `Phí chuyển tiền ${so}` }] : []),
      ],
    });
    nc.ghi('Chuyển quỹ', { loai: 'chuyen_quy', id: c.id, truocSau: `${so}, ${dinhDangTien(dl.soTien)} từ ${tu.ten} sang ${den.ten}`, lyDo: dl.lyDo });
    return { id: c.id, so, tu: { ten: tu.ten, con: soDuQuy(db, tu.id) }, den: { ten: den.ten, con: soDuQuy(db, den.id) } };
  },
});

viec({
  duong: '/quy/huy-chuyen',
  ten: 'Hủy chuyển quỹ',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const c = nc.db.select().from(chuyenQuy).where(eq(chuyenQuy.id, id)).get();
    if (!c) throw khongCo('phiếu này');
    const [tu, den] = [layQuy(nc.db, c.tuQuyId)?.ten ?? '', layQuy(nc.db, c.denQuyId)?.ten ?? ''];
    const doi = `${dinhDangTien(c.soTien)} từ ${den} về ${tu}`;
    huySo(nc, { loai: 'chuyen_quy', id, so: c.so }, { lyDo, o: 'id' });
    nc.db.update(chuyenQuy).set({ trangThai: 'da_huy' }).where(eq(chuyenQuy.id, id)).run();
    nc.canDuyet(`Hủy ${c.so}, trả ${doi}. Lý do: ${lyDo}.`);
    nc.ghi(`Hủy ${c.so}`, { loai: 'chuyen_quy', id, truocSau: `Trả ${doi}`, lyDo: [lyDo, ghiChu].filter(Boolean).join('. ') });
    return { so: c.so };
  },
});

/** Bỏ các dòng đã được thay bằng dòng khác khi sửa nhóm, lý do của phiếu. */
const CHUA_SUA = sql.raw('NOT EXISTS (SELECT 1 FROM so_quy d WHERE d.dao_cua = so_quy.id AND d.do_sua = 1)');

/** Nhật ký dòng tiền: mỗi phiếu thu chi hoặc lần chuyển quỹ là một dòng. */
xem({
  duong: '/quy/dong-tien',
  quyen: 'ca_hai',
  hoi: z.object({ thang: z.string().regex(/^\d{4}-\d{2}$/), quyId: z.coerce.number().int().optional() }),
  lam: ({ db }, { thang, quyId }) => {
    const [tu, den] = [dauThang(thang), cuoiThang(thang)];
    const cua = quyId ? eq(soQuy.quyId, quyId) : undefined;
    const dauKy = db.select({ s: sql<number>`coalesce(sum(${soQuy.soTien}), 0)` }).from(soQuy).where(and(cua, lt(soQuy.ngay, tu))).get()?.s ?? 0;
    // Một phiếu chia nhiều khoản có nhiều dòng trong sổ, ở đây gộp lại thành một dòng cho mỗi phiếu.
    const dong = db
      .select({
        id: sql<number>`min(${soQuy.id})`, ngay: soQuy.ngay, luc: sql<number>`min(${soQuy.luc})`, quy: quy.ten, loaiQuy: quy.loai, soTien: sql<number>`sum(${soQuy.soTien})`, dienGiai: sql<string>`coalesce(${phieuThuChi.dienGiai}, ${soQuy.dienGiai})`,
        ctLoai: soQuy.ctLoai, ctId: soQuy.ctId, ctSo: soQuy.ctSo, phieu: phieuThuChi.so, phieuId: soQuy.phieuId,
        daHuy: sql<number>`max(EXISTS (SELECT 1 FROM so_quy d WHERE d.dao_cua = ${soQuy.id}))`,
      })
      .from(soQuy)
      .innerJoin(quy, eq(quy.id, soQuy.quyId))
      .leftJoin(phieuThuChi, eq(phieuThuChi.id, soQuy.phieuId))
      .where(and(cua, isNull(soQuy.daoCua), between(soQuy.ngay, tu, den), CHUA_SUA))
      .groupBy(sql`coalesce(${soQuy.phieuId}, -${soQuy.id})`)
      .orderBy(desc(soQuy.ngay), sql`min(${soQuy.id}) DESC`)
      .all()
      .map((d) => ({ ...d, daHuy: Boolean(d.daHuy) }));
    return { dauKy, dong };
  },
});

/** Số dư từng quỹ ở cuối một ngày. */
export const soDuCuoiNgay = (db: Db, ngay: string) =>
  db.select({ id: quy.id, ten: quy.ten, loai: quy.loai, soDu: sql<number>`coalesce((SELECT sum(so_tien) FROM so_quy WHERE quy_id = ${quy.id} AND ngay < ${congNgay(ngay, 1)}), 0)` }).from(quy).orderBy(asc(quy.id)).all();
