import { canMua, QtIdHoi, thangCua } from '@garapro/core';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { baoGia, congNo, donViQuyDoi, giuHang, khoanNo, matHang, nguoiDung, nhaCungCap, nhanHang, nhanHangDong, nhanVien, nhatKy, phieuMua, phieuMuaDong, quy, theKho, tepDinhKem, traNcc, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { KHONG_CO_DL, xem } from '../khung/viec.ts';
import { conNo } from './ghiSo.ts';
import { dongCuaPhieu, khoanCuaPhieu, lanTra, layPhieu, noCuaNcc, type Phieu, tongPhieu } from './muaHang.ts';
import { moiTon } from './danhMuc.ts';
import { soTiepTheo } from './soChungTu.ts';
import { tepCua } from './tep.ts';

/** Quỹ đã dùng để trả một phiếu, để ghi ở cột Thanh toán. */
const tenQuyTra = (db: Db, khoanId: number) => [...new Set(lanTra(db, khoanId).flatMap((l) => (l.ctLoai === 'bu_tra_truoc' ? ['Tiền trả trước'] : l.quy.map((q) => q.ten))))];

function tomTat(db: Db, p: Phieu) {
  const dong = dongCuaPhieu(db, p.id);
  const k = khoanCuaPhieu(db, p.id);
  const con = k && p.trangThai !== 'da_huy' ? conNo(db, k.id) : 0;
  return {
    id: p.id, so: p.so, ngayDat: p.ngayDat, henGiao: p.henGiao, nccId: p.nccId, soHoaDon: p.soHoaDon, trangThai: p.trangThai, cachTra: p.cachTra,
    hang: dong.map((d) => ({ ten: d.ten, dvt: d.dvt, soLuong: d.soLuong, choGiao: d.choGiao })),
    tong: tongPhieu(p, dong), conNo: con, hanTra: k?.hanTra ?? p.hanTra, daTraTu: k ? tenQuyTra(db, k.id) : [],
  };
}

/** Phiếu của một tháng, cộng mọi phiếu cũ hơn còn chờ giao hoặc còn nợ. */
xem({
  duong: '/mua-hang',
  quyen: 'ca_hai',
  hoi: z.object({ thang: z.string().regex(/^\d{4}-\d{2}$/), nccId: z.coerce.number().int().optional() }),
  lam: ({ db }, { thang, nccId }) => {
    const conNoIds = db.select({ id: khoanNo.gocId }).from(khoanNo).innerJoin(congNo, eq(congNo.khoanId, khoanNo.id)).where(and(eq(khoanNo.so, 'phai_tra'), eq(khoanNo.gocLoai, 'phieu_mua'))).groupBy(khoanNo.id).having(sql`sum(${congNo.soTien}) > 0`).all().flatMap((x) => (x.id === null ? [] : [x.id]));
    const trongThang = sql`substr(${phieuMua.ngayDat}, 1, 7) = ${thang}`;
    const ds = db
      .select()
      .from(phieuMua)
      .where(nccId ? eq(phieuMua.nccId, nccId) : sql`(${trongThang} OR ${phieuMua.trangThai} IN ('cho_giao', 'nhan_mot_phan') OR ${inArray(phieuMua.id, conNoIds)})`)
      .orderBy(desc(phieuMua.ngayDat), desc(phieuMua.id))
      .limit(500)
      .all()
      .map((p) => ({ ...tomTat(db, p), trongThang: p.ngayDat.startsWith(thang) }));
    const mua = db.select({ s: sql<number>`coalesce(sum(${congNo.soTien}), 0)` }).from(congNo).where(and(sql`${congNo.loai} IN ('mua', 'van_chuyen', 'tra_hang_ncc')`, sql`substr(${congNo.ngay}, 1, 7) = ${thang}`)).get()?.s ?? 0;
    const no = db.select({ s: sql<number>`coalesce(sum(${congNo.soTien}), 0)` }).from(congNo).innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId)).where(eq(khoanNo.so, 'phai_tra')).get()?.s ?? 0;
    return { ds, muaThang: mua, conNo: no };
  },
});

xem({
  duong: '/mua-hang/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: (nc, { id }) => {
    const { db } = nc;
    const p = layPhieu(db, id);
    const ncc = db.select().from(nhaCungCap).where(eq(nhaCungCap.id, p.nccId)).get();
    const dong = dongCuaPhieu(db, id);
    const k = khoanCuaPhieu(db, id);
    const nguoi = (nid: number | null) => (nid ? (db.select().from(nhanVien).where(eq(nhanVien.id, nid)).get()?.ten ?? null) : null);
    const lanNhan = db.select().from(nhanHang).where(eq(nhanHang.phieuMuaId, id)).orderBy(asc(nhanHang.id)).all().map((l) => ({
      ...l,
      nguoiNhan: nguoi(l.nguoiNhanId),
      dong: db.select().from(nhanHangDong).where(eq(nhanHangDong.nhanHangId, l.id)).orderBy(asc(nhanHangDong.id)).all(),
    }));
    const tra = db.select().from(traNcc).where(eq(traNcc.phieuMuaId, id)).orderBy(asc(traNcc.id)).all().map((t) => ({ ...t, ten: dong.find((d) => d.id === t.phieuMuaDongId)?.ten ?? '', dvt: dong.find((d) => d.id === t.phieuMuaDongId)?.dvt ?? '', quy: t.quyId ? (db.select().from(quy).where(eq(quy.id, t.quyId)).get()?.ten ?? null) : null, tep: tepCua(nc, 'tra_ncc', t.id) }));
    const coMua = db.$client.prepare('SELECT 1 FROM the_kho WHERE mat_hang_id = ? AND so_luong > 0 AND NOT (ct_loai = ? AND ct_id = ?) LIMIT 1');
    const cho = db.select({ matHangId: giuHang.matHangId, soLuong: sql<number>`sum(${giuHang.soLuong})` }).from(giuHang).where(inArray(giuHang.matHangId, dong.map((d) => d.matHangId))).groupBy(giuHang.matHangId).all();
    return {
      phieu: p,
      ncc,
      nguoiDat: nguoi(p.nguoiDatId),
      nguoiLap: db.select().from(nguoiDung).where(eq(nguoiDung.id, p.nguoiId)).get()?.ten ?? '',
      dong: dong.map((d) => {
        const m = db.select().from(matHang).where(eq(matHang.id, d.matHangId)).get();
        const bg = d.baoGiaId ? db.select({ id: baoGia.id, so: baoGia.so, bienSo: xe.bienSo }).from(baoGia).innerJoin(xe, eq(xe.id, baoGia.xeId)).where(eq(baoGia.id, d.baoGiaId)).get() : undefined;
        return { ...d, muaCho: bg ?? null, kho: m?.kho ?? 'phu_tung', giaVonCu: coMua.get(d.matHangId, 'phieu_mua', id) ? (m?.giaVon ?? 0) : null, giaBan: m?.giaBan ?? 0, dangCho: cho.find((c) => c.matHangId === d.matHangId)?.soLuong ?? 0 };
      }),
      tong: tongPhieu(p, dong),
      khoan: k ? { id: k.id, hanTra: k.hanTra, conNo: conNo(db, k.id) } : null,
      noNcc: noCuaNcc(db, p.nccId),
      traTruoc: noCuaNcc(db, p.nccId, 'tra_truoc'),
      lanNhan,
      lanTra: k ? lanTra(db, k.id) : [],
      traHang: tra,
      tep: tepCua(nc, 'phieu_mua', id),
      nhatKy: db.select().from(nhatKy).where(and(eq(nhatKy.loai, 'phieu_mua'), eq(nhatKy.doiTuongId, id))).orderBy(desc(nhatKy.id)).all(),
    };
  },
});

/** Các báo giá đã duyệt đang giữ chỗ từng món, để chọn ở cột Mua cho. */
xem({
  duong: '/mua-hang/cho-hang',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db }) => db.select({ baoGiaId: giuHang.baoGiaId, matHangId: giuHang.matHangId, so: baoGia.so, bienSo: xe.bienSo }).from(giuHang).innerJoin(baoGia, eq(baoGia.id, giuHang.baoGiaId)).innerJoin(xe, eq(xe.id, baoGia.xeId)).orderBy(asc(giuHang.id)).all(),
});

/** Nhà cung cấp bán gần nhất của từng món, lấy từ phiếu mua chưa hủy đã nhập kho. */
export const nccGanNhat = (db: Db): Map<number, { nccId: number; donGia: number; ngay: string }> =>
  new Map(
    (db.$client.prepare(`SELECT d.mat_hang_id id, p.ncc_id nccId, n.don_gia donGia, max(h.ngay || printf('%012d', h.id)) k, h.ngay ngay
      FROM nhan_hang_dong n JOIN nhan_hang h ON h.id = n.nhan_hang_id JOIN phieu_mua_dong d ON d.id = n.phieu_mua_dong_id JOIN phieu_mua p ON p.id = d.phieu_mua_id
      WHERE p.trang_thai <> 'da_huy' AND n.vao_kho > 0 GROUP BY d.mat_hang_id`).all() as { id: number; nccId: number; donGia: number; ngay: string }[]).map((x) => [x.id, x]),
  );

/** Món dưới mức tối thiểu và món đang thiếu cho xe chờ, trừ phần đã đặt mua mà chưa về. */
xem({
  duong: '/mua-hang/can-mua',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db }) => {
    const ton = moiTon(db);
    const giu = new Map(db.select({ id: giuHang.matHangId, s: sql<number>`sum(${giuHang.soLuong})` }).from(giuHang).groupBy(giuHang.matHangId).all().map((x) => [x.id, x.s]));
    const dat = new Map<number, number>();
    for (const p of db.select().from(phieuMua).where(inArray(phieuMua.trangThai, ['cho_giao', 'nhan_mot_phan'])).all()) for (const d of dongCuaPhieu(db, p.id)) dat.set(d.matHangId, (dat.get(d.matHangId) ?? 0) + Math.round((d.choGiao * d.heSo) / 1000));
    const ncc = nccGanNhat(db);
    const doi = db.select().from(donViQuyDoi).all();
    return db
      .select()
      .from(matHang)
      .where(eq(matHang.hoatDong, true))
      .orderBy(asc(matHang.ma))
      .all()
      .flatMap((m) => {
        const [con, cho, dangVe] = [ton.get(m.id)?.tong ?? 0, giu.get(m.id) ?? 0, dat.get(m.id) ?? 0];
        const q = doi.find((d) => d.matHangId === m.id);
        const thieu = canMua(con + dangVe, m.tonToiThieu ?? 0, cho, q?.heSo);
        if (thieu <= 0) return [];
        return [{ matHangId: m.id, ma: m.ma, ten: m.ten, dvt: m.dvt, con, toiThieu: m.tonToiThieu ?? 0, dangCho: cho, dangVe, muaThem: thieu, dvtMua: q?.dvtMua ?? m.dvt, soLuongMua: q ? Math.round((thieu * 1000) / q.heSo) : thieu, nccId: ncc.get(m.id)?.nccId ?? null, donGia: ncc.get(m.id)?.donGia ?? null }];
      });
  },
});

/** Phần mua hàng trong hồ sơ nhà cung cấp: phiếu mua, bảng giá mua gần nhất, hàng đã trả. */
xem({
  duong: '/ncc/mua-hang',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db, homNay }, { id }) => ({
    phieu: db.select().from(phieuMua).where(eq(phieuMua.nccId, id)).orderBy(desc(phieuMua.ngayDat), desc(phieuMua.id)).limit(300).all().map((p) => ({ ...tomTat(db, p), trongThang: p.ngayDat.startsWith(thangCua(homNay)) })),
    bangGia: (db.$client.prepare(`SELECT d.mat_hang_id matHangId, m.ma, m.ten, d.dvt, n.don_gia donGia, h.ngay, p.so, p.id phieuId
      FROM nhan_hang_dong n JOIN nhan_hang h ON h.id = n.nhan_hang_id JOIN phieu_mua_dong d ON d.id = n.phieu_mua_dong_id JOIN phieu_mua p ON p.id = d.phieu_mua_id JOIN mat_hang m ON m.id = d.mat_hang_id
      WHERE p.ncc_id = ? AND p.trang_thai <> 'da_huy' AND n.vao_kho > 0 ORDER BY m.ma, h.ngay DESC, n.id DESC`).all(id) as { matHangId: number; ma: string; ten: string; dvt: string; donGia: number; ngay: string; so: string; phieuId: number }[]).reduce<{ matHangId: number; ma: string; ten: string; dvt: string; donGia: number; ngay: string; so: string; phieuId: number; giaTruoc: number | null }[]>((kq, x) => {
      const co = kq.find((y) => y.matHangId === x.matHangId && y.dvt === x.dvt);
      if (!co) kq.push({ ...x, giaTruoc: null });
      else if (co.giaTruoc === null) co.giaTruoc = x.donGia;
      return kq;
    }, []),
    traHang: db.select({ t: traNcc, phieu: phieuMua.so, ten: matHang.ten, dvt: phieuMuaDong.dvt }).from(traNcc).innerJoin(phieuMua, eq(phieuMua.id, traNcc.phieuMuaId)).innerJoin(phieuMuaDong, eq(phieuMuaDong.id, traNcc.phieuMuaDongId)).innerJoin(matHang, eq(matHang.id, phieuMuaDong.matHangId)).where(eq(phieuMua.nccId, id)).orderBy(desc(traNcc.id)).all().map(({ t, ...x }) => ({ ...t, ...x })),
    traTruoc: noCuaNcc(db, id, 'tra_truoc'),
    lanTra: db.select({ id: congNo.id, ngay: congNo.ngay, so: congNo.ctSo, goc: khoanNo.gocSo, dienGiai: congNo.dienGiai, soTien: sql<number>`-${congNo.soTien}` }).from(congNo).innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId)).where(and(eq(khoanNo.nccId, id), eq(khoanNo.so, 'phai_tra'), eq(congNo.loai, 'tra'), sql`${congNo.soTien} < 0`, sql`${congNo.daoCua} IS NULL`, sql`NOT EXISTS (SELECT 1 FROM cong_no d WHERE d.dao_cua = ${congNo.id})`)).orderBy(desc(congNo.id)).limit(300).all(),
  }),
});

xem({ duong: '/so-tiep', quyen: 'ca_hai', hoi: KHONG_CO_DL, lam: ({ db }) => Object.fromEntries(soTiepTheo(db).map((x) => [x.loai, x.so])) });

// Màn Hóa đơn mua vào: ảnh hóa đơn đã lưu, nằm trong phiếu nào.
xem({
  duong: '/hoa-don',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db }) =>
    db
      .select({ id: phieuMua.id, so: phieuMua.so, ncc: nhaCungCap.ten, kyHieu: phieuMua.kyHieu, soHoaDon: phieuMua.soHoaDon, ngayHoaDon: phieuMua.ngayHoaDon, ngayDat: phieuMua.ngayDat, trangThai: phieuMua.trangThai, soTep: sql<number>`(SELECT count(*) FROM ${tepDinhKem} WHERE loai = 'phieu_mua' AND doi_tuong_id = ${phieuMua.id})` })
      .from(phieuMua)
      .innerJoin(nhaCungCap, eq(nhaCungCap.id, phieuMua.nccId))
      .where(sql`${phieuMua.soHoaDon} IS NOT NULL OR EXISTS (SELECT 1 FROM tep_dinh_kem WHERE loai = 'phieu_mua' AND doi_tuong_id = ${phieuMua.id})`)
      .orderBy(desc(phieuMua.ngayDat), desc(phieuMua.id))
      .limit(300)
      .all()
      .map((p) => ({ ...p, tong: tongPhieu(layPhieu(db, p.id), dongCuaPhieu(db, p.id)) })),
});

/** Món nào đã từng có trong kho, để phân biệt "Mua lần đầu" với "Lần trước". */
export const daTungCo = (db: Db): Set<number> => new Set(db.selectDistinct({ id: theKho.matHangId }).from(theKho).where(sql`${theKho.soLuong} > 0`).all().map((x) => x.id));
