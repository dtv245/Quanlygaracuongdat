import { cong, congNgay, dinhDangNgay, dinhDangNgayNgan, dinhDangTien, gioCua, ngay, ngayCua, QtIdHoi, tenGoi, thangCua, vietKy, vietThang } from '@garapro/core';
import { and, asc, between, desc, eq, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { baoGia, congNo, khach, khoanDinhKy, khoanNo, nguoiDung, nhaCungCap, nhanVien, nhatKy, nhomThuChi, phieuThuChi, quy, soQuy, tiepNhan, traHang, traLuong, traNcc, ungLuong, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { KHONG_CO_DL, taiVe, xem } from '../khung/viec.ts';
import { baoGiaDangLam } from './baoGia.ts';
import { conNo, dongCuaPhieu, NO_CHUA_SUA } from './ghiSo.ts';
import { daChot } from './ngaySo.ts';
import { taoExcel } from '../khung/excel.ts';
import { daTraKhoan, layPhieu } from './thuChi.ts';
import { tepCua } from './tep.ts';
import { phieuDangMo } from './tiepNhan.ts';

const tien = dinhDangTien;
const kyHoi = z.object({ tu: ngay(), den: ngay(), quyId: z.coerce.number().int().positive().optional() });

/** Số tiền các quỹ tính đến hết một ngày. */
const duDen = (db: Db, ngayDen: string, quyId?: number, loai?: 'tien_mat') =>
  db.select({ s: sql<number>`coalesce(sum(${soQuy.soTien}), 0)` }).from(soQuy).innerJoin(quy, eq(quy.id, soQuy.quyId)).where(and(lt(soQuy.ngay, congNgay(ngayDen, 1)), quyId ? eq(soQuy.quyId, quyId) : undefined, loai ? eq(quy.loai, loai) : undefined)).get()?.s ?? 0;

/**
 * Sổ thu chi của một khoảng ngày. Đầu kỳ cộng thu trừ chi, cộng phần chuyển quỹ và số dư ban đầu, phải bằng hiện còn.
 * Phiếu đã hủy vẫn nằm trong sổ để tra cứu nhưng không cộng vào tổng.
 */
export function soThuChi(db: Db, { tu, den, quyId }: z.output<typeof kyHoi>) {
  const p = phieuThuChi;
  const ds = db
    .select({
      id: p.id, so: p.so, chieu: p.chieu, ngay: p.ngay, luc: p.luc, quyId: p.quyId, quy: quy.ten, loaiQuy: quy.loai, soTien: p.soTien, doiTuong: p.doiTuong, dienGiai: p.dienGiai, maGiaoDich: p.maGiaoDich,
      trangThai: p.trangThai, nguonLoai: p.nguonLoai, nguonId: p.nguonId, nguonSo: p.nguonSo,
      nhom: sql<string>`(SELECT group_concat(ten, ', ') FROM (SELECT DISTINCT n.ten FROM so_quy s JOIN nhom_thu_chi n ON n.id = s.nhom_id WHERE s.phieu_id = ${p.id} AND s.dao_cua IS NULL AND NOT EXISTS (SELECT 1 FROM so_quy d WHERE d.dao_cua = s.id AND d.do_sua = 1) ORDER BY s.id))`,
      soAnh: sql<number>`(SELECT count(*) FROM tep_dinh_kem t WHERE t.loai = 'phieu' AND t.doi_tuong_id = ${p.id})`,
    })
    .from(p)
    .innerJoin(quy, eq(quy.id, p.quyId))
    .where(and(between(p.ngay, tu, den), quyId ? eq(p.quyId, quyId) : undefined))
    .orderBy(desc(p.ngay), desc(p.id))
    .all()
    // Phiếu tự tạo đã có chứng từ gốc. Chỉ phiếu chi người dùng tự ghi mới cần ảnh hóa đơn.
    .map((d) => ({ ...d, thieuAnh: d.chieu === 'chi' && d.nguonLoai === 'phieu' && d.trangThai === 'da_ghi' && d.soAnh === 0 }));
  const con = ds.filter((d) => d.trangThai === 'da_ghi');
  const tongThu = cong(con.filter((d) => d.chieu === 'thu'), (d) => d.soTien);
  const tongChi = cong(con.filter((d) => d.chieu === 'chi'), (d) => d.soTien);
  const dauKy = duDen(db, congNgay(tu, -1), quyId);
  const cuoiKy = duDen(db, den, quyId);
  return { ds, dauKy, tongThu, tongChi, cuoiKy, tienMat: quyId ? null : duDen(db, den, undefined, 'tien_mat'), khac: cuoiKy - dauKy - tongThu + tongChi };
}
xem({ duong: '/thu-chi', quyen: 'ca_hai', hoi: kyHoi, lam: ({ db }, h) => soThuChi(db, h) });

taiVe({
  duong: '/thu-chi/excel',
  quyen: 'ca_hai',
  hoi: kyHoi,
  lam: ({ db }, h) => {
    const s = soThuChi(db, h);
    const q = h.quyId ? db.select().from(quy).where(eq(quy.id, h.quyId)).get()?.ten : 'Mọi quỹ';
    return taoExcel(`So thu chi ${h.tu} den ${h.den}.xlsx`, [
      {
        ten: 'Sổ thu chi',
        cot: [{ ten: 'Số phiếu', rong: 11 }, { ten: 'Ngày', rong: 12 }, { ten: 'Giờ', rong: 8 }, { ten: 'Nhóm', rong: 24 }, { ten: 'Nội dung', rong: 46 }, { ten: 'Người nộp, nhận', rong: 24 }, { ten: 'Quỹ', rong: 18 }, { ten: 'Mã giao dịch', rong: 16 }, { ten: 'Thu', rong: 15, kieu: '#,##0' }, { ten: 'Chi', rong: 15, kieu: '#,##0' }, { ten: 'Trạng thái', rong: 12 }],
        dong: s.ds.toReversed().map((d) => [d.so, dinhDangNgay(d.ngay), ngayCua(d.luc) === d.ngay ? gioCua(d.luc) : '', d.nhom, d.dienGiai, d.doiTuong ?? '', d.quy, d.maGiaoDich ?? '', d.trangThai === 'da_ghi' && d.chieu === 'thu' ? d.soTien : null, d.trangThai === 'da_ghi' && d.chieu === 'chi' ? d.soTien : null, d.trangThai === 'da_huy' ? `Đã hủy, ${tien(d.soTien)}` : '']),
      },
      { ten: 'Tổng', cot: [{ ten: `${q}, ${dinhDangNgay(h.tu)} đến ${dinhDangNgay(h.den)}`, rong: 44 }, { ten: 'Số tiền', rong: 18, kieu: '#,##0' }], dong: [['Đầu kỳ', s.dauKy], ['Tổng thu', s.tongThu], ['Tổng chi', -s.tongChi], ['Chuyển quỹ và số dư ban đầu', s.khac], ['Cuối kỳ', s.cuoiKy]] },
    ]);
  },
});

/** Phiếu này đã làm thay đổi những số nào, viết thành câu để ai xem cũng hiểu. */
function thayDoi(nc: NguCanh, p: ReturnType<typeof layPhieu>, dong: ReturnType<typeof dongCuaPhieu>): string[] {
  const { db } = nc;
  const dau = dong[0];
  if (!dau) return [];
  const q = db.select().from(quy).where(eq(quy.id, p.quyId)).get()?.ten ?? '';
  const cu = db.select().from(soQuy).where(eq(soQuy.phieuId, p.id)).orderBy(asc(soQuy.id)).limit(1).get();
  const truoc = db.select({ s: sql<number>`coalesce(sum(${soQuy.soTien}), 0)` }).from(soQuy).where(and(eq(soQuy.quyId, p.quyId), lt(soQuy.id, cu?.id ?? 0))).get()?.s ?? 0;
  const sau = truoc + (p.chieu === 'thu' ? p.soTien : -p.soTien);
  const thang = Number(thangCua(p.ngay).slice(5));
  const ds = [`${q} từ ${tien(truoc)} ${p.chieu === 'thu' ? 'lên' : 'xuống'} ${tien(sau)}.`];
  const muc = (m: string) => Math.abs(cong(dong.filter((d) => d.mucBaoCao === m), (d) => d.soTien));
  if (muc('chi_phi')) ds.push(`Chi phí vận hành tháng ${thang} tăng ${tien(muc('chi_phi'))}.`);
  if (muc('thu_khac')) ds.push(`Thu nhập khác tháng ${thang} tăng ${tien(muc('thu_khac'))}.`);
  if (muc('gia_von')) ds.push(`Giá vốn của xe ${db.select().from(xe).where(eq(xe.id, dau.xeId ?? 0)).get()?.bienSo ?? ''} tăng ${tien(muc('gia_von'))}, không tính vào chi phí vận hành.`);
  if (p.dinhKyId && p.ky) {
    const d = db.select().from(khoanDinhKy).where(eq(khoanDinhKy.id, p.dinhKyId)).get();
    if (d) ds.push(`Khoản định kỳ ${d.ten}, kỳ ${vietKy(p.ky, d.lapLai)} đã trả.`);
  }
  if (p.nguonLoai === 'ung_luong') {
    const u = db.select({ thang: ungLuong.thang, ten: nhanVien.ten }).from(ungLuong).innerJoin(nhanVien, eq(nhanVien.id, ungLuong.nhanVienId)).where(eq(ungLuong.id, p.nguonId)).get();
    if (u) ds.push(`Lương ${vietThang(u.thang)} của ${tenGoi(u.ten)} bớt ${tien(p.soTien)}.`);
  }
  if (p.nguonLoai === 'tra_luong') ds.push('Lãi không trừ thêm, vì lương đã tính ở bảng lương.');
  if (p.nguonLoai === 'phieu') {
    const no = db.select({ n: congNo, k: khoanNo, ten: sql<string>`coalesce(${khach.ten}, ${nhaCungCap.ten}, '')` }).from(congNo).innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId)).leftJoin(khach, eq(khach.id, khoanNo.khachId)).leftJoin(nhaCungCap, eq(nhaCungCap.id, khoanNo.nccId)).where(and(eq(congNo.ctLoai, 'phieu'), eq(congNo.ctId, p.nguonId), NO_CHUA_SUA)).all();
    for (const { n, k, ten } of no) {
      const doi = `${n.soTien < 0 ? 'giảm' : 'tăng'} ${tien(Math.abs(n.soTien))}`;
      ds.push(k.so === 'coc' ? `Tiền cọc của ${ten} ${doi}.` : k.so === 'phai_tra' ? `Nợ ${ten}, phiếu ${k.gocSo} ${doi}.` : `${ten} nợ đơn ${k.gocSo} ${doi}${n.loai === 'giam_no' ? ', gara chịu' : ''}.`);
    }
  }
  return ds;
}

xem({
  duong: '/thu-chi/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: (nc, { id }) => {
    const { db } = nc;
    const p = layPhieu(db, id);
    const dong = dongCuaPhieu(db, id);
    const nhom = new Map(db.select().from(nhomThuChi).all().map((n) => [n.id, n]));
    const nguoi = db.select().from(nguoiDung).where(eq(nguoiDung.id, p.nguoiId)).get()?.ten ?? '';
    const q = db.select().from(quy).where(eq(quy.id, p.quyId)).get();
    const nk = db.select().from(nhatKy).where(and(eq(nhatKy.loai, 'phieu'), eq(nhatKy.doiTuongId, id))).orderBy(asc(nhatKy.id)).all();
    const bienSo = dong[0]?.xeId ? (db.select().from(xe).where(eq(xe.id, dong[0].xeId)).get()?.bienSo ?? null) : null;
    return {
      ...p, quy: q?.ten ?? '', nguoi, bienSo,
      dong: dong.map((d) => ({ id: d.id, nhomId: d.nhomId, nhom: nhom.get(d.nhomId ?? 0)?.ten ?? '', noiDung: d.dienGiai, soTien: Math.abs(d.soTien), mucBaoCao: d.mucBaoCao })),
      coNo: Boolean(db.select({ id: congNo.id }).from(congNo).where(and(eq(congNo.ctLoai, 'phieu'), eq(congNo.ctId, p.nguonId))).get()) && p.nguonLoai === 'phieu',
      goc: chungTuGoc(db, p), daChot: daChot(db, p.ngay), tep: tepCua(nc, 'phieu', id), thayDoi: thayDoi(nc, p, dong),
      lichSu: [{ luc: p.luc, cau: `${nguoi} lập phiếu` }, ...nk.filter((n) => !n.viec.startsWith('Lập phiếu')).map((n) => ({ luc: n.luc, cau: `${n.nguoi}: ${n.viec.toLowerCase()}${n.viec.startsWith('Thêm') ? '' : n.truocSau ? `. ${n.truocSau}` : ''}${n.lyDo ? `. Lý do: ${n.lyDo}` : ''}` })), ...(p.huyLuc && !nk.some((n) => n.viec.startsWith('Hủy')) ? [{ luc: p.huyLuc, cau: `${p.huyNguoi} hủy: ${p.huyLyDo}` }] : [])],
    };
  },
});

/** Màn của chứng từ gốc đã tự tạo ra phiếu này. */
function chungTuGoc(db: Db, p: ReturnType<typeof layPhieu>): string | null {
  if (p.nguonLoai === 'don_ban') return `/ban-hang/${p.nguonId}`;
  if (p.nguonLoai === 'phieu_mua') return `/mua-hang/${p.nguonId}`;
  if (p.nguonLoai === 'tra_hang') return `/ban-hang/${db.select().from(traHang).where(eq(traHang.id, p.nguonId)).get()?.donBanId}`;
  if (p.nguonLoai === 'tra_ncc') return `/mua-hang/${db.select().from(traNcc).where(eq(traNcc.id, p.nguonId)).get()?.phieuMuaId}`;
  if (p.nguonLoai === 'ung_luong') return `/ung-luong?thang=${thangCua(p.ngay)}`;
  if (p.nguonLoai === 'tra_luong') return `/bang-luong?thang=${db.select().from(traLuong).where(eq(traLuong.id, p.nguonId)).get()?.thang}`;
  return p.nguonLoai === 'chuyen_quy' ? '/quy-tien' : null;
}

/** Gợi ý khi lập phiếu: người đã nhận tiền trước đây, xe đang ở xưởng, đơn và tiền cọc có thể hoàn lại. */
xem({
  duong: '/thu-chi/goi-y',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db }) => ({
    xe: db.select({ id: xe.id }).from(xe).where(or(inArray(xe.id, db.select({ id: tiepNhan.xeId }).from(tiepNhan).where(eq(tiepNhan.trangThai, 'dang_o_xuong'))), inArray(xe.id, db.select({ id: baoGia.xeId }).from(baoGia).where(inArray(baoGia.trangThai, ['nhap', 'cho_duyet', 'da_duyet'])))))
      .all().map((x) => x.id).filter((id) => phieuDangMo(db, id) || baoGiaDangLam(db, id)),
    don: db.select({ id: khoanNo.id, so: khoanNo.gocSo, ngay: khoanNo.ngay, ten: khach.ten, bienSo: xe.bienSo }).from(khoanNo).innerJoin(khach, eq(khach.id, khoanNo.khachId)).leftJoin(xe, eq(xe.id, khoanNo.xeId)).where(and(eq(khoanNo.so, 'phai_thu'), eq(khoanNo.gocLoai, 'don_ban'))).orderBy(desc(khoanNo.id)).limit(300)
      .all().map((k) => ({ ...k, daTra: daTraKhoan(db, k.id) })).filter((k) => k.daTra > 0),
    coc: db.select({ khoanId: khoanNo.id, so: khoanNo.gocSo, ten: khach.ten }).from(khoanNo).innerJoin(khach, eq(khach.id, khoanNo.khachId)).where(eq(khoanNo.so, 'coc')).orderBy(desc(khoanNo.id)).limit(300)
      .all().map((k) => ({ ...k, con: conNo(db, k.khoanId) })).filter((k) => k.con > 0),
    nguoiNhan: db.select({ ten: phieuThuChi.doiTuong, k: sql<number>`max(${phieuThuChi.id})` }).from(phieuThuChi).where(and(eq(phieuThuChi.chieu, 'chi'), eq(phieuThuChi.nguonLoai, 'phieu'), sql`${phieuThuChi.doiTuong} IS NOT NULL`)).groupBy(phieuThuChi.doiTuong).orderBy(sql`2 DESC`).limit(50).all().map((x) => x.ten as string),
  }),
});

/** Sổ thu chi của một quỹ để in: tồn đầu, từng phiếu và lần chuyển quỹ kèm số còn lại, tồn cuối. */
xem({
  duong: '/in/so-thu-chi',
  quyen: 'ca_hai',
  hoi: z.object({ quyId: z.coerce.number().int().positive(), tu: ngay(), den: ngay() }),
  lam: ({ db }, { quyId, tu, den }) => {
    const q = db.select().from(quy).where(eq(quy.id, quyId)).get();
    const dau = duDen(db, congNgay(tu, -1), quyId);
    const ds = db
      .select({ ngay: soQuy.ngay, so: sql<string>`coalesce(${phieuThuChi.so}, ${soQuy.ctSo})`, noiDung: sql<string>`coalesce(${phieuThuChi.dienGiai}, ${soQuy.dienGiai})`, soTien: sql<number>`sum(${soQuy.soTien})` })
      .from(soQuy)
      .leftJoin(phieuThuChi, eq(phieuThuChi.id, soQuy.phieuId))
      .where(and(eq(soQuy.quyId, quyId), between(soQuy.ngay, tu, den), isNull(soQuy.daoCua), sql`NOT EXISTS (SELECT 1 FROM so_quy d WHERE d.dao_cua = ${soQuy.id})`))
      .groupBy(sql`coalesce(${soQuy.phieuId}, -${soQuy.id})`)
      .orderBy(asc(soQuy.ngay), sql`min(${soQuy.id})`)
      .all();
    let con = dau;
    return { quy: q?.ten ?? '', tu, den, dau, dong: ds.map((d) => ({ ...d, ngayNgan: dinhDangNgayNgan(d.ngay), con: (con += d.soTien) })), cuoi: duDen(db, den, quyId) };
  },
});
