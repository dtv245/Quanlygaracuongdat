import { cong, giaSauGiam, KIEM_KHI_GIAO, QtIdHoi, tienDongBan, tongNhieuBan } from '@garapro/core';
import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { baoGia, baoHanh, congNo, donBan, giaoXe, hangLoi, hoanCoc, khach, khoanNo, matHang, nguoiDung, nhaCungCap, nhanVien, nhatKy, phanCong, phieuThuChi, quy, traHang, traHangDong, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo } from '../khung/loi.ts';
import { xem } from '../khung/viec.ts';
import { banDaDuyet, choTraLoi, donCuaBaoGia, hoSoCua, layBaoGia, tienBaoGia, trangThaiBaoGia } from './baoGia.ts';
import { tinhHang } from './baoGiaXem.ts';
import { quyTac } from './caiDat.ts';
import { cocCuaKhach } from './coc.ts';
import { doiLaiKhiHuy, dongCuaDon } from './donBan.ts';
import { type DonBan, khoanCuaDon, layDon, noQuaHan, trangThaiDon } from './donBanChung.ts';
import { laiCuaXe } from './laiLo.ts';
import { daTraCuaDon } from './traHang.ts';
import { tepCua } from './tep.ts';

function tomTat(db: Db, d: DonBan) {
  const x = d.xeId ? db.select().from(xe).where(eq(xe.id, d.xeId)).get() : undefined;
  const khoan = d.trangThai === 'da_huy' ? [] : khoanCuaDon(db, d.id);
  const con = cong(khoan, (k) => k.con);
  return {
    id: d.id, so: d.so, ngay: d.ngay, luc: d.luc, bienSo: x?.bienSo ?? null, dongXe: x?.dongXe ?? null, khach: db.select().from(khach).where(eq(khach.id, d.khachId)).get()?.ten ?? '', congTy: d.congTyBhId ? (db.select().from(khach).where(eq(khach.id, d.congTyBhId)).get()?.ten ?? null) : null,
    loaiKhach: d.loaiKhach, tong: d.tong, conNo: con, hanTra: khoan.filter((k) => k.con > 0 && k.hanTra).map((k) => k.hanTra as string).toSorted()[0] ?? null,
    trangThai: trangThaiDon(db, d), daGiao: Boolean(db.select({ id: giaoXe.id }).from(giaoXe).where(eq(giaoXe.donBanId, d.id)).get()), baoGiaId: d.baoGiaId,
  };
}
export type DonBanTom = ReturnType<typeof tomTat>;

/** Đơn của một tháng, cộng mọi đơn cũ hơn còn phải thu. */
xem({
  duong: '/don-ban',
  quyen: 'ca_hai',
  hoi: z.object({ thang: z.string().regex(/^\d{4}-\d{2}$/) }),
  lam: ({ db }, { thang }) => {
    const ds = db
      .select()
      .from(donBan)
      .where(sql`substr(${donBan.ngay}, 1, 7) = ${thang} OR (${donBan.trangThai} = 'da_ghi' AND ${donBan.id} IN (SELECT k.goc_id FROM khoan_no k JOIN cong_no c ON c.khoan_id = k.id WHERE k.so = 'phai_thu' AND k.goc_loai = 'don_ban' GROUP BY k.id HAVING sum(c.so_tien) > 0))`)
      .orderBy(desc(donBan.id))
      .limit(500)
      .all()
      .map((d) => ({ ...tomTat(db, d), trongThang: d.ngay.startsWith(thang) }));
    // Báo giá đã làm xong mà chưa lên đơn, để không quên thu tiền.
    const choDon = db.select().from(baoGia).where(eq(baoGia.trangThai, 'da_duyet')).orderBy(desc(baoGia.id)).all().filter((b) => !donCuaBaoGia(db, b.id) && trangThaiBaoGia(db, b) === 'cho_thu').map((b) => ({ id: b.id, so: b.so, bienSo: db.select().from(xe).where(eq(xe.id, b.xeId)).get()?.bienSo ?? '', tong: tienBaoGia(db, b).tong }));
    return { ds, choDon };
  },
});

xem({
  duong: '/don-ban/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: (nc, { id }) => {
    const { db } = nc;
    const d = layDon(db, id);
    const khoan = khoanCuaDon(db, id);
    const da = daTraCuaDon(db, id);
    const nv = (nid: number | null) => (nid ? (db.select().from(nhanVien).where(eq(nhanVien.id, nid)).get()?.ten ?? null) : null);
    const hang = new Map(db.select().from(matHang).all().map((m) => [m.id, m]));
    const dong = dongCuaDon(db, id).map((x) => ({ ...x, ma: x.matHangId ? (hang.get(x.matHangId)?.ma ?? null) : null, thanhTien: tienDongBan(x), tho: nv(x.thoId), daTra: da.get(x.id)?.soLuong ?? 0, giaTra: giaSauGiam(x.donGia, x.giam, x.chietKhau) }));
    const phieu = db
      .select({ p: phieuThuChi, quy: quy.ten, loaiQuy: quy.loai })
      .from(phieuThuChi)
      .innerJoin(quy, eq(quy.id, phieuThuChi.quyId))
      .where(sql`(${phieuThuChi.nguonLoai} = 'don_ban' AND ${phieuThuChi.nguonId} = ${id}) OR (${phieuThuChi.nguonLoai} = 'tra_hang' AND ${phieuThuChi.nguonId} IN (SELECT id FROM tra_hang WHERE don_ban_id = ${id})) OR ${phieuThuChi.id} IN (SELECT ct_id FROM cong_no WHERE ct_loai = 'phieu' AND khoan_id IN (SELECT id FROM khoan_no WHERE goc_loai = 'don_ban' AND goc_id = ${id} AND so = 'phai_thu'))`)
      .orderBy(asc(phieuThuChi.id))
      .all()
      // Một phiếu thu nợ có thể trả cho nhiều đơn, ở đơn này chỉ tính phần chia vào đơn.
      .map(({ p, ...q }) => ({ ...p, ...q, tongPhieu: p.soTien, soTien: p.nguonLoai === 'phieu' ? Math.abs(cong(db.select({ s: congNo.soTien }).from(congNo).innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId)).where(and(eq(congNo.ctLoai, 'phieu'), eq(congNo.ctId, p.nguonId), isNull(congNo.daoCua), inArray(congNo.loai, ['thu', 'hoan_tien']), eq(khoanNo.gocLoai, 'don_ban'), eq(khoanNo.gocId, id), eq(khoanNo.so, 'phai_thu'))).all(), (x) => x.s)) : p.soTien }));
    const truCoc = db.select({ soTien: congNo.soTien, dienGiai: congNo.dienGiai, luc: congNo.luc, ten: khach.ten }).from(congNo).innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId)).leftJoin(khach, eq(khach.id, khoanNo.khachId)).where(and(eq(khoanNo.gocLoai, 'don_ban'), eq(khoanNo.gocId, id), eq(khoanNo.so, 'phai_thu'), eq(congNo.loai, 'tru_coc'), isNull(congNo.daoCua), sql`NOT EXISTS (SELECT 1 FROM cong_no d WHERE d.dao_cua = ${congNo.id})`)).all().map((x) => ({ ...x, soTien: -x.soTien }));
    const giao = db.select().from(giaoXe).where(eq(giaoXe.donBanId, id)).get();
    const b = d.baoGiaId ? layBaoGia(db, d.baoGiaId) : undefined;
    const khachIds = khoan.flatMap((k) => (k.khachId ? [k.khachId] : []));
    return {
      ...tomTat(db, d),
      don: d,
      xe: d.xeId ? (db.select().from(xe).where(eq(xe.id, d.xeId)).get() ?? null) : null,
      chuXe: db.select().from(khach).where(eq(khach.id, d.khachId)).get(),
      nguoiLap: db.select().from(nguoiDung).where(eq(nguoiDung.id, d.nguoiId)).get()?.ten ?? '',
      baoGia: b ? { id: b.id, so: b.so, soKm: b.soKm, tiepNhanId: b.tiepNhanId } : null,
      dong,
      khoan: khoan.map((k) => ({ ...k, noCu: k.khachId ? noQuaHan(db, k.khachId, nc.homNay) : null })),
      phieu,
      /** Tiền mọi người trả đã trả cho đơn, đã trừ các lần hoàn. */
      daTra: cong(khoan, (k) => k.phaiTra - k.con),
      truCoc,
      coc: cocCuaKhach(db, khachIds).filter((c) => c.baoGiaId === null || c.baoGiaId === d.baoGiaId),
      phiThe: quyTac(db).phiThe,
      traHang: db.select().from(traHang).where(eq(traHang.donBanId, id)).orderBy(asc(traHang.id)).all().map((t) => ({
        ...t, ncc: t.nccId ? (db.select().from(nhaCungCap).where(eq(nhaCungCap.id, t.nccId)).get()?.ten ?? null) : null, tho: nv(t.thoId),
        dong: db.select().from(traHangDong).where(eq(traHangDong.traHangId, t.id)).all().map((x) => ({ ...x, ten: dong.find((y) => y.id === x.donBanDongId)?.ten ?? '', dvt: dong.find((y) => y.id === x.donBanDongId)?.dvt ?? '' })),
        hangLoi: db.select().from(hangLoi).where(eq(hangLoi.traHangId, t.id)).all(),
        tep: tepCua(nc, 'tra_hang', t.id),
      })),
      giao: giao ? { ...giao, tep: tepCua(nc, 'giao_xe', giao.id) } : null,
      kiemGiao: KIEM_KHI_GIAO,
      baoHanh: db.select().from(baoHanh).where(eq(baoHanh.donBanId, id)).orderBy(asc(baoHanh.id)).all(),
      lai: d.baoGiaId && d.trangThai !== 'da_huy' ? laiCuaXe(db, d.baoGiaId) : null,
      doiLai: doiLaiKhiHuy(db, d),
      nhatKy: db.select().from(nhatKy).where(and(eq(nhatKy.loai, 'don_ban'), eq(nhatKy.doiTuongId, id))).orderBy(desc(nhatKy.id)).all(),
    };
  },
});

/** Xem trước đơn sẽ tạo từ báo giá: việc xong chưa, tồn trước, tồn sau, giá vốn, món nào thiếu thì mua của ai. */
xem({
  duong: '/don-ban/xem-truoc',
  quyen: 'ca_hai',
  hoi: z.object({ baoGiaId: z.coerce.number().int().positive() }),
  lam: ({ db }, { baoGiaId }) => {
    const b = layBaoGia(db, baoGiaId);
    if (b.trangThai !== 'da_duyet') throw khongCo('báo giá đã duyệt này');
    const duyet = banDaDuyet(db, b.id);
    const viecTho = db.select({ v: phanCong, tho: nhanVien.ten }).from(phanCong).leftJoin(nhanVien, eq(nhanVien.id, phanCong.thoId)).where(eq(phanCong.baoGiaId, b.id)).all();
    const hang = new Map(db.select().from(matHang).all().map((m) => [m.id, m]));
    const dong = duyet.flatMap((x) =>
      x.dong.map((d) => {
        const m = d.matHangId ? hang.get(d.matHangId) : undefined;
        const v = viecTho.find((y) => y.v.baoGiaDongId === d.id);
        return { id: d.id, loai: d.loai, ten: d.ten, ma: m?.ma ?? null, dvt: d.dvt, soLuong: d.soLuong, donGia: d.donGia, giam: d.giam, aiTra: d.aiTra, phatSinh: x.ban.loai === 'phat_sinh', thanhTien: tienDongBan(d), matHangId: d.matHangId, giaVon: m?.giaVon ?? null, hang: d.matHangId ? tinhHang(db, d.matHangId, b.id) : null, viec: v ? { id: v.v.id, trangThai: v.v.trangThai, tho: v.tho } : null, baoHanhThang: d.baoHanhThang };
      }),
    );
    // Món nằm ở hai dòng thì dòng sau chỉ còn phần dòng trước chưa lấy.
    const daLay = new Map<number, number>();
    const coThieu = dong.map((d) => {
      if (!d.hang || !d.matHangId) return { ...d, thieu: 0 };
      const da = daLay.get(d.matHangId) ?? 0;
      daLay.set(d.matHangId, da + d.soLuong);
      return { ...d, hang: { ...d.hang, ton: d.hang.ton - da }, thieu: Math.max(0, d.soLuong - Math.max(0, d.hang.dungDuoc - da)) };
    });
    const t = tongNhieuBan(duyet);
    const hs = hoSoCua(db, b.id);
    const x = db.select().from(xe).where(eq(xe.id, b.xeId)).get();
    return {
      baoGia: { id: b.id, so: b.so, ngay: b.ngay, loaiKhach: b.loaiKhach }, xe: x, chuXe: db.select().from(khach).where(eq(khach.id, b.khachId)).get(), congTy: hs ? (db.select().from(khach).where(eq(khach.id, hs.congTyId)).get()?.ten ?? null) : null,
      dong: coThieu, tien: t, chia: tienBaoGia(db, b).chia, laiTruocCong: t.tong - cong(coThieu, (d) => Math.round(((d.giaVon ?? 0) * d.soLuong) / 1000)),
      phatSinhCho: Boolean(choTraLoi(db, b.id)), don: donCuaBaoGia(db, b.id) ?? null,
      thieu: coThieu.filter((d) => d.thieu > 0).map((d) => ({ dongId: d.id, matHangId: d.matHangId as number, ma: d.ma ?? '', ten: d.ten, dvt: d.dvt, ton: d.hang?.ton ?? 0, dungDuoc: d.hang?.dungDuoc ?? 0, can: d.soLuong, thieu: d.thieu, ncc: nccTungMua(db, d.matHangId as number) })),
    };
  },
});

/** Các nhà cung cấp từng bán món này, giá lần gần nhất và số ngày từ lúc đặt đến lúc giao. */
const nccTungMua = (db: Db, matHangId: number) =>
  (db.$client.prepare(`SELECT p.ncc_id nccId, c.ten, n.don_gia donGia, h.ngay, cast(julianday(h.ngay) - julianday(p.ngay_dat) AS INTEGER) soNgay, max(h.ngay || printf('%012d', h.id)) k
    FROM nhan_hang_dong n JOIN nhan_hang h ON h.id = n.nhan_hang_id JOIN phieu_mua_dong d ON d.id = n.phieu_mua_dong_id JOIN phieu_mua p ON p.id = d.phieu_mua_id JOIN nha_cung_cap c ON c.id = p.ncc_id
    WHERE d.mat_hang_id = ? AND p.trang_thai <> 'da_huy' AND n.vao_kho > 0 GROUP BY p.ncc_id ORDER BY k DESC LIMIT 5`).all(matHangId) as { nccId: number; ten: string; donGia: number; ngay: string; soNgay: number }[]).map(({ nccId, ten, donGia, ngay, soNgay }) => ({ nccId, ten, donGia, ngay, soNgay: Math.max(0, soNgay) }));

/** Nợ của một khách, để hỏi lại trước khi bán thêm. */
xem({ duong: '/khach/no', quyen: 'ca_hai', hoi: QtIdHoi, lam: ({ db, homNay }, { id }) => ({ khachId: id, ...noQuaHan(db, id, homNay) }) });

/** Tiền đã nhận của khách còn hoàn được: các phiếu cọc còn tiền. */
xem({
  duong: '/coc',
  quyen: 'ca_hai',
  hoi: z.object({}),
  lam: ({ db }) => {
    const ids = db.select({ id: khoanNo.khachId }).from(khoanNo).where(eq(khoanNo.so, 'coc')).all().flatMap((x) => (x.id ? [x.id] : []));
    return cocCuaKhach(db, ids).map((c) => ({ ...c, daHoan: db.select({ s: sql<number>`coalesce(sum(${hoanCoc.soTien} + ${hoanCoc.khauTru}), 0)` }).from(hoanCoc).where(sql`${hoanCoc.datCocId} IN (SELECT id FROM dat_coc WHERE khoan_id = ${c.khoanId})`).get()?.s ?? 0 }));
  },
});
