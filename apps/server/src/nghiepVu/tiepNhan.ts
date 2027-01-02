import {
  boDau, CAU_BAN, CAU_DOI_NGAY, chuanBienSo, cong, dinhDangLuc, dinhDangLucDu, dinhDangNgay, dinhDangSo, lucTu, ngayCua, ngayGioCua, QtIdHoi, QtNhanBaoHanh, QtSuaGioVao, QtTiepNhan,
} from '@garapro/core';
import { and, asc, desc, eq, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { baoGia, baoGiaBan, baoGiaDong, baoHanh, donBan, donBanDong, giaoXe, hoSoBaoHiem, khach, nhanBaoHanh, tepDinhKem, tiepNhan, xe, xeRaTam } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec, xem } from '../khung/viec.ts';
import { khoanPhaiThu, xeVaKhach } from './khachXe.ts';
import { kiemPin, kiemPinGioVao, xetPin } from './matKhau6So.ts';
import { xoaNhap } from './nhap.ts';
import { capSo } from './soChungTu.ts';
import { ganTep, tepCua } from './tep.ts';
import { xuLyLech } from './xeChung.ts';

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

/** Giờ vào không được sau lúc này, và một xe không thể đang ở gara hai lần cùng lúc. */
function kiemGioVao(nc: NguCanh, xeId: number | undefined, luc: number, phieu?: typeof tiepNhan.$inferSelect): void {
  const { db } = nc;
  if (luc > nc.luc) return nc.loi('luc', CAU_BAN.chuaToiGio);
  const raTam = phieu && db.select().from(xeRaTam).where(eq(xeRaTam.tiepNhanId, phieu.id)).orderBy(asc(xeRaTam.raLuc)).get()?.raLuc;
  const ra = raTam ?? phieu?.dongLuc;
  if (ra && luc > ra) return nc.loi('luc', CAU_DOI_NGAY.sauGioRa(dinhDangLuc(ra)));
  const trung = xeId && db.select().from(tiepNhan).where(and(eq(tiepNhan.xeId, xeId), ne(tiepNhan.trangThai, 'dang_o_xuong'), ne(tiepNhan.id, phieu?.id ?? 0))).all().find((t) => luc < (t.dongLuc ?? t.luc) && (phieu?.dongLuc ?? nc.luc) > t.luc);
  if (trung) nc.loi('luc', CAU_DOI_NGAY.dangOGara(trung.so));
}

export function taoTiepNhan(nc: NguCanh, dl: z.output<typeof QtTiepNhan>): { id: number; so: string; bienSo: string } {
  const { db } = nc;
  const cu = db.select().from(xe).where(eq(xe.bienSo, dl.bienSo)).get();
  const mo = cu && phieuDangMo(db, cu.id);
  if (mo) nc.loi('bienSo', CAU_BAN.dangOXuong(mo.so));
  const luc = dl.luc ? lucTu(dl.luc) : nc.luc;
  if (dl.luc) kiemGioVao(nc, cu?.id, luc);
  const { xe: x, khach: k } = xeVaKhach(nc, dl);
  const so = capSo(db, 'TN');
  const t = db.insert(tiepNhan).values({ so, ngay: ngayCua(luc), xeId: x.id, khachId: k.id, soKm: dl.soKm, yeuCau: '', kiemTra: [], luc, nguoiId: nc.nguoi.id }).returning().get();
  if (dl.nhapId) xoaNhap(nc, dl.nhapId);
  xuLyLech(nc, { bienSo: x.bienSo }, 'đã nhận xe');
  nc.ghi('Nhận xe', { loai: 'tiep_nhan', id: t.id, truocSau: `${so}, xe ${x.bienSo}, ${k.ten}, ${dl.soKm === null ? 'chưa ghi số km' : `${dinhDangSo(dl.soKm)} km`}${dl.luc ? `. Xe vào lúc ${dinhDangLucDu(luc)}` : ''}` });
  return { id: t.id, so, bienSo: x.bienSo };
}

viec({
  duong: '/tiep-nhan/nhan',
  ten: 'Nhận xe',
  quyen: 'ca_hai',
  schema: QtTiepNhan,
  truoc: kiemPinGioVao,
  lam: (nc, dl) => {
    xetPin(nc);
    const { id, so } = taoTiepNhan(nc, dl);
    return { id, so };
  },
});

/**
 * Giờ xe rời gara thật. Nhập phiếu muộn hơn giờ giao xe thì lúc giao, giờ ra bị kéo về bằng giờ vào để số xe không âm,
 * nên khi sửa giờ vào phải lấy lại giờ đã ghi ở lần giao xe.
 */
function gioRaThat(db: Db, t: typeof tiepNhan.$inferSelect): number | null {
  if (t.trangThai !== 'da_giao' || t.dongLuc !== t.luc) return t.dongLuc;
  const giao = db.select({ luc: giaoXe.giaoLuc }).from(giaoXe).innerJoin(donBan, eq(donBan.id, giaoXe.donBanId)).innerJoin(baoGia, eq(baoGia.id, donBan.baoGiaId)).where(and(eq(baoGia.tiepNhanId, t.id), eq(donBan.trangThai, 'da_ghi'))).orderBy(desc(giaoXe.id)).get();
  return giao ? Math.min(giao.luc, t.dongLuc) : t.dongLuc;
}

/** Nhập phiếu sau khi xe đã vào thì sửa lại cho đúng giờ. Số xe từng ngày tính lại theo giờ mới, tiền và kho không đổi. */
viec({
  duong: '/tiep-nhan/sua-gio-vao',
  ten: 'Sửa giờ vào',
  quyen: 'ca_hai',
  schema: QtSuaGioVao,
  truoc: kiemPin,
  lam: (nc, dl) => {
    const { db } = nc;
    xetPin(nc);
    const cu = layTiepNhan(db, dl.id);
    const t = { ...cu, dongLuc: gioRaThat(db, cu) };
    const luc = lucTu(dl.luc);
    if (dl.luc === ngayGioCua(t.luc)) nc.loi('luc', CAU_DOI_NGAY.nhuCu);
    else kiemGioVao(nc, t.xeId, luc, t);
    nc.dungNeuLoi();
    db.update(tiepNhan).set({ luc, ngay: ngayCua(luc), dongLuc: t.dongLuc }).where(eq(tiepNhan.id, t.id)).run();
    const x = db.select().from(xe).where(eq(xe.id, t.xeId)).get();
    nc.ghi('Sửa giờ vào', { loai: 'tiep_nhan', id: t.id, truocSau: `${t.so}, xe ${x?.bienSo}: vào lúc ${dinhDangLucDu(t.luc)} thành ${dinhDangLucDu(luc)}` });
    return { id: t.id, so: t.so };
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
    nc.dungNeuLoi();
    if (!don || !d) throw khongCo('đơn gốc này');
    const bh = db.select().from(baoHanh).where(eq(baoHanh.donBanDongId, d.id)).get();
    if (dl.aiChiu !== 'khach' && (bh ? bh.denNgay < nc.homNay : !d.baoHanhThang)) {
      const cau = bh ? `Hết bảo hành từ ngày ${dinhDangNgay(bh.denNgay)}` : 'Món này không có bảo hành';
      nc.canhBao({ ma: 'HET_BAO_HANH', o: 'donBanDongId', tieuDe: cau, ngan: `${cau}. Vẫn nhận được, khách trả tiền.`, noiDung: `${d.ten}: ${cau.toLowerCase()}. Vẫn nhận xe và làm lại mà không thu tiền khách?`, nutTiep: 'Vẫn không thu tiền', nutLui: 'Chọn lại' });
    }
    const so = capSo(db, 'TN');
    const t = db.insert(tiepNhan).values({ so, ngay: nc.homNay, xeId: x.id, khachId: x.khachId, soKm: x.soKm, yeuCau: `Bảo hành ${d.ten}: ${dl.loiGi}`, kiemTra: [], luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    db.insert(nhanBaoHanh).values({ tiepNhanId: t.id, donBanId: don.id, donBanDongId: d.id, loiGi: dl.loiGi, aiChiu: dl.aiChiu }).run();
    ganTep(nc, dl.tepIds, 'tiep_nhan', t.id, 'hong');
    xuLyLech(nc, { bienSo: x.bienSo }, 'đã nhận xe');
    nc.ghi('Nhận xe bảo hành', { loai: 'tiep_nhan', id: t.id, truocSau: `${so}, xe ${x.bienSo}, đơn gốc ${don.so}, ${d.ten}: ${dl.loiGi}. ${dl.aiChiu === 'khach' ? 'Khách trả tiền' : dl.aiChiu === 'ncc' ? 'Nhà cung cấp chịu chi phí' : 'Gara chịu chi phí'}` });
    return { id: t.id, so };
  },
});

// ---------- Xem
/** Việc của xe: lấy từ báo giá mới nhất còn dùng, hoặc từ lỗi bảo hành. Phiếu nhận xe không hỏi việc nữa. */
function tomTat(db: Db, t: typeof tiepNhan.$inferSelect) {
  const x = db.select().from(xe).where(eq(xe.id, t.xeId)).get();
  const k = db.select().from(khach).where(eq(khach.id, t.khachId)).get();
  const bh = db.select().from(nhanBaoHanh).where(eq(nhanBaoHanh.tiepNhanId, t.id)).get();
  const mon = bh && db.select({ ten: donBanDong.ten }).from(donBanDong).where(eq(donBanDong.id, bh.donBanDongId)).get();
  const bg = db.select({ id: baoGia.id, so: baoGia.so, trangThai: baoGia.trangThai, henXong: baoGia.henXong }).from(baoGia).where(eq(baoGia.tiepNhanId, t.id)).orderBy(desc(baoGia.id)).all();
  const dung = bg.find((b) => b.trangThai !== 'da_huy' && b.trangThai !== 'tu_choi');
  const ban = dung && db.select({ id: baoGiaBan.id }).from(baoGiaBan).where(and(eq(baoGiaBan.baoGiaId, dung.id), eq(baoGiaBan.loai, 'chinh'))).orderBy(desc(baoGiaBan.ban)).get();
  return {
    id: t.id, so: t.so, ngay: t.ngay, xeId: t.xeId, khachId: t.khachId, soKm: t.soKm, trangThai: t.trangThai, luc: t.luc, dongLuc: t.dongLuc, lyDoTra: t.lyDoTra,
    bienSo: x?.bienSo ?? '', dongXe: x?.dongXe ?? '', soKhung: x?.soKhung ?? null, khach: k?.ten ?? '', dienThoai: k?.dienThoai ?? null,
    baoHanh: bh ? { aiChiu: bh.aiChiu, donBanId: bh.donBanId, loiGi: bh.loiGi } : null, baoGia: bg, henXong: dung?.henXong ?? null,
    viec: [...(bh ? [`${mon?.ten ?? 'Bảo hành'}: ${bh.loiGi}`] : []), ...(ban ? db.select({ ten: baoGiaDong.ten }).from(baoGiaDong).where(eq(baoGiaDong.banId, ban.id)).orderBy(asc(baoGiaDong.id)).all().map((d) => d.ten) : [])],
  };
}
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
    return { ...t, tep: tepCua(nc, 'tiep_nhan', id).filter((x) => x.nhom === 'hong') };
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

/** Gõ biển số là hiện chủ xe, số km lần trước, nợ cũ, lịch sử sửa. Biển lạ thì trả null để lập hồ sơ mới. */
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
    const no = khoanPhaiThu(db).filter((n) => n.xeId === x.id);
    // Loại khách chỉ nhập ở báo giá, nên lần sau điền sẵn theo báo giá gần nhất của xe.
    const truoc = db.select({ loaiKhach: baoGia.loaiKhach, congTyId: hoSoBaoHiem.congTyId }).from(baoGia).leftJoin(hoSoBaoHiem, eq(hoSoBaoHiem.baoGiaId, baoGia.id)).where(eq(baoGia.xeId, x.id)).orderBy(desc(baoGia.id)).get();
    return {
      xe: x,
      khach: k ?? null,
      soLanVao: lan,
      phieu: mo ? { id: mo.id, so: mo.so, ngay: mo.ngay, soKm: mo.soKm, tep: db.select({ id: tepDinhKem.id, ten: tepDinhKem.ten, kieu: tepDinhKem.kieu, nhom: tepDinhKem.nhom }).from(tepDinhKem).where(and(eq(tepDinhKem.loai, 'tiep_nhan'), eq(tepDinhKem.doiTuongId, mo.id), eq(tepDinhKem.nhom, 'hong'))).all() } : null,
      no: no.map((n) => ({ khoanId: n.khoanId, so: n.gocSo, ngay: n.ngay, con: n.con })),
      dangNo: cong(no, (n) => n.con),
      loaiKhach: truoc?.loaiKhach ?? (k && k.loai !== 'cong_ty_bh' ? k.loai : 'le'),
      congTyBhId: truoc ? truoc.congTyId : (k?.congTyBhId ?? null),
      lichSu: lichSuSua(db, x.id),
    };
  },
});
