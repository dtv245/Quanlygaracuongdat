import { boDau, CAU, congNgay, dauThang, dinhDangNgay, dinhDangTien, cuoiThang, QtChuyenQuy, QtHuy, QtQuy, QtSuaQuy } from '@garapro/core';
import { and, asc, between, desc, eq, isNull, lt, sql } from 'drizzle-orm';
import { z } from 'zod';
import { chuyenQuy, phieuThuChi, quy, soQuy } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo } from '../khung/loi.ts';
import { viec, xem } from '../khung/viec.ts';
import { doiThanh } from './chung.ts';
import { ghiSo, huySo, soDuQuy } from './ghiSo.ts';
import { kiemNgay } from './ngaySo.ts';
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
