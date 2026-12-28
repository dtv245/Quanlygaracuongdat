import {
  boDau, CAU_BAN, chuanBienSo, dinhDangLuc, dinhDangNgay, dinhDangNgayGio, dinhDangSo, GOC_CHUP, type GocChup, lucTu, MUC_XANG, QtIdHoi, QtNhanBaoHanh, QtTiepNhan, QtTraXe,
} from '@garapro/core';
import { and, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { baoGia, baoHanh, donBan, donBanDong, giaoXe, khach, nhanBaoHanh, nhanVien, phanCong, tepDinhKem, tiepNhan, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import { viec, xem } from '../khung/viec.ts';
import { xeVaKhach } from './khachXe.ts';
import { xoaNhap } from './nhap.ts';
import { capSo } from './soChungTu.ts';
import { ganTep, tepCua } from './tep.ts';

export const layTiepNhan = (db: Db, id: number) => {
  const t = db.select().from(tiepNhan).where(eq(tiepNhan.id, id)).get();
  if (!t) throw khongCo('phiếu tiếp nhận này');
  return t;
};
/** Phiếu đang mở của một xe. Có phiếu này nghĩa là xe đang ở xưởng. */
export const phieuDangMo = (db: Db, xeId: number) => db.select().from(tiepNhan).where(and(eq(tiepNhan.xeId, xeId), eq(tiepNhan.trangThai, 'dang_o_xuong'))).get();
/** Lần xe quay lại bảo hành mà gara hoặc nhà cung cấp chịu tiền: vật tư dùng thêm vào chi phí bảo hành. */
export const baoHanhDangLam = (db: Db, xeId: number) => {
  const t = phieuDangMo(db, xeId);
  const b = t && db.select().from(nhanBaoHanh).where(eq(nhanBaoHanh.tiepNhanId, t.id)).get();
  return b && b.aiChiu !== 'khach' ? b : undefined;
};

viec({
  duong: '/tiep-nhan/nhan',
  ten: 'Nhận xe',
  quyen: 'ca_hai',
  schema: QtTiepNhan,
  lam: (nc, dl) => {
    const { db } = nc;
    const cu = db.select().from(xe).where(eq(xe.bienSo, dl.bienSo)).get();
    const mo = cu && phieuDangMo(db, cu.id);
    if (mo) nc.loi('bienSo', CAU_BAN.dangOXuong(mo.so));
    if (lucTu(dl.henTra) <= nc.luc) nc.loi('henTra', CAU_BAN.gioQua);
    const { xe: x, khach: k } = xeVaKhach(nc, dl);
    const so = capSo(db, 'TN');
    const t = db.insert(tiepNhan).values({ so, ngay: nc.homNay, xeId: x.id, khachId: k.id, soKm: dl.soKm, mucXang: dl.mucXang, henTra: dl.henTra, yeuCau: dl.yeuCau, doDeLai: dl.doDeLai, kiemTra: dl.kiemTra, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    for (const goc of Object.keys(GOC_CHUP) as GocChup[]) ganTep(nc, [dl.anh[goc] as number], 'tiep_nhan', t.id, goc);
    ganTep(nc, dl.anhHong, 'tiep_nhan', t.id, 'hong');
    if (dl.nhapId) xoaNhap(nc, dl.nhapId);
    nc.ghi('Nhận xe', { loai: 'tiep_nhan', id: t.id, truocSau: `${so}, xe ${x.bienSo}, ${k.ten}, ${dinhDangSo(dl.soKm)} km, ${MUC_XANG[dl.mucXang].toLowerCase()}, hẹn trả ${dinhDangNgayGio(dl.henTra)}` });
    return { id: t.id, so };
  },
});

viec({
  duong: '/tiep-nhan/nhan-bao-hanh',
  ten: 'Nhận xe bảo hành',
  quyen: 'ca_hai',
  schema: QtNhanBaoHanh,
  lam: (nc, dl) => {
    const { db } = nc;
    const x = db.select().from(xe).where(eq(xe.id, dl.xeId)).get();
    if (!x) throw khongCo('xe này');
    const mo = phieuDangMo(db, x.id);
    if (mo) nc.loi('xeId', CAU_BAN.dangOXuong(mo.so));
    const don = db.select().from(donBan).where(and(eq(donBan.id, dl.donBanId), eq(donBan.xeId, x.id), eq(donBan.trangThai, 'da_ghi'))).get();
    if (!don) nc.loi('donBanId', 'Chọn đơn gốc');
    const d = db.select().from(donBanDong).where(and(eq(donBanDong.id, dl.donBanDongId), eq(donBanDong.donBanId, dl.donBanId))).get();
    if (!d) nc.loi('donBanDongId', 'Chọn việc hoặc món bị lỗi');
    if (dl.thoId && !db.select().from(nhanVien).where(eq(nhanVien.id, dl.thoId)).get()?.hoatDong) nc.loi('thoId', 'Chọn thợ');
    nc.dungNeuLoi();
    if (!don || !d) throw khongCo('đơn gốc này');
    const bh = db.select().from(baoHanh).where(eq(baoHanh.donBanDongId, d.id)).get();
    if (dl.aiChiu !== 'khach' && (bh ? bh.denNgay < nc.homNay : !d.baoHanhThang)) {
      const cau = bh ? `Hết bảo hành từ ngày ${dinhDangNgay(bh.denNgay)}` : 'Món này không có bảo hành';
      nc.canhBao({ ma: 'HET_BAO_HANH', o: 'donBanDongId', tieuDe: cau, ngan: `${cau}. Vẫn nhận được, khách trả tiền.`, noiDung: `${d.ten}: ${cau.toLowerCase()}. Vẫn nhận xe và làm lại mà không thu tiền khách?`, nutTiep: 'Vẫn không thu tiền', nutLui: 'Chọn lại' });
    }
    const so = capSo(db, 'TN');
    const t = db.insert(tiepNhan).values({ so, ngay: nc.homNay, xeId: x.id, khachId: x.khachId, soKm: x.soKm ?? 0, yeuCau: `Bảo hành ${d.ten}: ${dl.loiGi}`, kiemTra: [], luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    db.insert(nhanBaoHanh).values({ tiepNhanId: t.id, donBanId: don.id, donBanDongId: d.id, loiGi: dl.loiGi, aiChiu: dl.aiChiu }).run();
    ganTep(nc, dl.tepIds, 'tiep_nhan', t.id, 'hong');
    // Khách trả tiền thì lập báo giá như bình thường, việc của thợ có khi khách duyệt.
    if (dl.aiChiu !== 'khach') db.insert(phanCong).values({ xeId: x.id, viec: `Làm lại: ${d.ten}`, ghiChu: dl.loiGi, thoId: dl.thoId, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
    nc.ghi('Nhận xe bảo hành', { loai: 'tiep_nhan', id: t.id, truocSau: `${so}, xe ${x.bienSo}, đơn gốc ${don.so}, ${d.ten}: ${dl.loiGi}. ${dl.aiChiu === 'khach' ? 'Khách trả tiền' : dl.aiChiu === 'ncc' ? 'Nhà cung cấp chịu chi phí' : 'Gara chịu chi phí'}` });
    return { id: t.id, so };
  },
});

viec({
  duong: '/tiep-nhan/tra-xe',
  ten: 'Trả xe',
  quyen: 'ca_hai',
  schema: QtTraXe,
  lam: (nc, dl) => {
    const t = layTiepNhan(nc.db, dl.id);
    if (t.trangThai !== 'dang_o_xuong') throw new LoiNghiepVu('DA_DONG', `${t.so} đã đóng rồi`);
    nc.db.update(tiepNhan).set({ trangThai: 'da_tra', dongLuc: nc.luc, lyDoTra: dl.lyDo }).where(eq(tiepNhan.id, t.id)).run();
    nc.ghi('Trả xe', { loai: 'tiep_nhan', id: t.id, truocSau: `${t.so} đóng lại, xe rời danh sách đang làm`, lyDo: [dl.lyDo, dl.ghiChu].filter(Boolean).join('. ') });
    return { so: t.so };
  },
});

// ---------- Xem
const tomTat = (db: Db, t: typeof tiepNhan.$inferSelect) => {
  const x = db.select().from(xe).where(eq(xe.id, t.xeId)).get();
  const k = db.select().from(khach).where(eq(khach.id, t.khachId)).get();
  const bh = db.select().from(nhanBaoHanh).where(eq(nhanBaoHanh.tiepNhanId, t.id)).get();
  const bg = db.select({ id: baoGia.id, so: baoGia.so, trangThai: baoGia.trangThai }).from(baoGia).where(eq(baoGia.tiepNhanId, t.id)).orderBy(desc(baoGia.id)).all();
  return { ...t, bienSo: x?.bienSo ?? '', dongXe: x?.dongXe ?? '', namSx: x?.namSx ?? null, khach: k?.ten ?? '', dienThoai: k?.dienThoai ?? null, baoHanh: bh ? { aiChiu: bh.aiChiu, donBanId: bh.donBanId, loiGi: bh.loiGi } : null, baoGia: bg };
};
export type TiepNhanXem = ReturnType<typeof tomTat>;

xem({
  duong: '/tiep-nhan',
  quyen: 'ca_hai',
  hoi: z.object({ tim: z.string().optional() }),
  lam: ({ db }, { tim }) => {
    const ds = db.select().from(tiepNhan).orderBy(sql`${tiepNhan.trangThai} <> 'dang_o_xuong'`, desc(tiepNhan.id)).limit(300).all().map((t) => tomTat(db, t));
    return tim ? ds.filter((t) => boDau(`${t.so} ${t.bienSo} ${t.khach}`).includes(boDau(tim))) : ds;
  },
});
xem({
  duong: '/tiep-nhan/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: (nc, { id }) => {
    const t = tomTat(nc.db, layTiepNhan(nc.db, id));
    return { ...t, tep: tepCua(nc, 'tiep_nhan', id), nhan: dinhDangLuc(t.luc) };
  },
});

/** Các lần sửa đã xong của một xe, mới nhất trước. */
export const lichSuSua = (db: Db, xeId: number) =>
  db
    .select()
    .from(donBan)
    .where(and(eq(donBan.xeId, xeId), eq(donBan.trangThai, 'da_ghi')))
    .orderBy(desc(donBan.ngay), desc(donBan.id))
    .all()
    .map((d) => ({
      id: d.id, so: d.so, ngay: d.ngay, tong: d.tong, giao: db.select({ luc: giaoXe.giaoLuc, soKm: giaoXe.soKm }).from(giaoXe).where(eq(giaoXe.donBanId, d.id)).get() ?? null,
      dong: db
        .select({ id: donBanDong.id, ten: donBanDong.ten, loai: donBanDong.loai, baoHanhThang: donBanDong.baoHanhThang, denNgay: baoHanh.denNgay })
        .from(donBanDong)
        .leftJoin(baoHanh, eq(baoHanh.donBanDongId, donBanDong.id))
        .where(eq(donBanDong.donBanId, d.id))
        .all(),
    }));

/** Gõ biển số là hiện chủ xe, số km lần trước, lịch sử sửa. Biển lạ thì trả null để lập hồ sơ mới. */
xem({
  duong: '/xe/tra-bien',
  quyen: 'ca_hai',
  hoi: z.object({ bienSo: z.string().max(20) }),
  lam: (nc, { bienSo }) => {
    const { db } = nc;
    const b = chuanBienSo(bienSo);
    const x = b ? db.select().from(xe).where(eq(xe.bienSo, b)).get() : undefined;
    if (!x) return { xe: null };
    const k = db.select().from(khach).where(eq(khach.id, x.khachId)).get();
    const mo = phieuDangMo(db, x.id);
    const lan = db.select({ n: sql<number>`count(*)` }).from(tiepNhan).where(eq(tiepNhan.xeId, x.id)).get()?.n ?? 0;
    return {
      xe: x,
      khach: k ?? null,
      soLanVao: lan,
      phieu: mo ? { id: mo.id, so: mo.so, ngay: mo.ngay, soKm: mo.soKm, henTra: mo.henTra, yeuCau: mo.yeuCau, tep: db.select({ id: tepDinhKem.id, ten: tepDinhKem.ten, kieu: tepDinhKem.kieu, nhom: tepDinhKem.nhom }).from(tepDinhKem).where(and(eq(tepDinhKem.loai, 'tiep_nhan'), eq(tepDinhKem.doiTuongId, mo.id))).all() } : null,
      lichSu: lichSuSua(db, x.id),
    };
  },
});
