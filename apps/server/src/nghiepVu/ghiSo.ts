import { CAU_DOI_NGAY, CAU_THU, cong, dinhDangNgayNgan, dinhDangSoLuong, dinhDangTien, type Kho, type LoaiKho, type LoaiNo, thanhTien } from '@garapro/core';
import { and, desc, eq, gt, inArray, isNull, notInArray, sql } from 'drizzle-orm';
import { congNo, khoanNo, matHang, nhomThuChi, phieuThuChi, quy, soQuy, theKho } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu, LoiO } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { daChot, kiemNgay, theoDoiSua } from './ngaySo.ts';
import { capSo } from './soChungTu.ts';

/** Chứng từ gốc của các dòng sổ. */
export type ChungTu = { loai: string; id: number; so: string };

type ThieuFn = (con: number, thieu: number, ten: string) => string;

export type DongQuy = {
  quyId: number;
  /** Dương là tiền vào quỹ, âm là tiền ra. */
  soTien: number;
  /** Mã nhóm có sẵn hoặc id của nhóm. Chuyển quỹ và số dư ban đầu không phải thu chi nên để null, và không có phiếu. */
  nhom: string | number | null;
  doiTuong?: string | null | undefined;
  dienGiai?: string | undefined;
  maGiaoDich?: string | null | undefined;
  /** Một phiếu trả cho nhiều khoản: mỗi khoản một dòng sổ, cộng lại phải bằng soTien. */
  chia?: { nhom: number; soTien: number; dienGiai: string }[] | undefined;
  /** Khoản chi riêng cho một xe thì vào giá vốn của xe đó, không vào chi phí vận hành. */
  vaoXe?: boolean | undefined;
  /** Ô nhập để báo lỗi khi quỹ không đủ tiền. */
  o?: string | undefined;
  loiThieu?: ThieuFn | undefined;
};
export type DongKho = {
  matHangId: number;
  kho: Kho;
  /** Dương là nhập, âm là xuất. */
  soLuong: number;
  loai: LoaiKho;
  /** Giá một đơn vị. Để trống thì chép giá vốn hiện tại của mặt hàng. */
  giaVon?: number | undefined;
  dienGiai?: string | undefined;
  o?: string | undefined;
  loiThieu?: ThieuFn | undefined;
};
export type DongNo = { khoanId: number; soTien: number; loai: LoaiNo; dienGiai?: string | undefined; o?: string | undefined; loiThieu?: ThieuFn | undefined };

export type PhieuGhi = {
  /** Để trống khi chính phiếu thu, phiếu chi là chứng từ: thu nợ, trả nợ, chi phí. Khi đó có đúng một dòng quỹ. */
  ct?: ChungTu;
  ngay: string;
  oNgay?: string;
  dienGiai: string;
  xeId?: number | null | undefined;
  baoGiaId?: number | null | undefined;
  quy?: DongQuy[];
  kho?: DongKho[];
  no?: DongNo[];
};

/** Số dư thấp nhất ở cuối mọi ngày, tính từ một ngày trở đi. Ghi lùi ngày cũng không làm ngày sau bị âm. */
const thapNhat = (db: Db, bang: string, cot: string, dk: string, thamSo: unknown[], tuNgay: string): number =>
  (db.$client.prepare(`SELECT min(du) AS du FROM (SELECT ngay, sum(sum(${cot})) OVER (ORDER BY ngay) AS du FROM ${bang} WHERE ${dk} GROUP BY ngay) WHERE ngay >= ?`).get(...thamSo, tuNgay) as { du: number | null }).du ?? 0;

export const soDuQuy = (db: Db, quyId: number): number =>
  db.select({ s: sql<number>`coalesce(sum(${soQuy.soTien}), 0)` }).from(soQuy).where(eq(soQuy.quyId, quyId)).get()?.s ?? 0;

export const tonKho = (db: Db, matHangId: number, kho?: Kho): number =>
  db.select({ s: sql<number>`coalesce(sum(${theKho.soLuong}), 0)` }).from(theKho).where(and(eq(theKho.matHangId, matHangId), kho ? eq(theKho.kho, kho) : undefined)).get()?.s ?? 0;

export const conNo = (db: Db, khoanId: number): number =>
  db.select({ s: sql<number>`coalesce(sum(${congNo.soTien}), 0)` }).from(congNo).where(eq(congNo.khoanId, khoanId)).get()?.s ?? 0;

function bao(o: string | undefined, cau: string): never {
  throw o ? new LoiO({ [o]: cau }) : new LoiNghiepVu('KHONG_DU', cau);
}

function kiemQuy(db: Db, quyId: number, ngay: string, giam: number, o?: string, cau?: ThieuFn): void {
  const du = thapNhat(db, 'so_quy', 'so_tien', 'quy_id = ?', [quyId], ngay);
  if (du >= 0) return;
  const q = db.select().from(quy).where(eq(quy.id, quyId)).get();
  const ten = q?.ten ?? 'Quỹ';
  bao(o, cau ? cau(du + giam, -du, ten) : `${ten} còn ${dinhDangTien(du + giam)}, thiếu ${dinhDangTien(-du)}`);
}

function kiemKho(db: Db, matHangId: number, kho: Kho, ngay: string, giam: number, o?: string, cau?: ThieuFn): void {
  const du = thapNhat(db, 'the_kho', 'so_luong', 'mat_hang_id = ? AND kho = ?', [matHangId, kho], ngay);
  if (du >= 0) return;
  const m = db.select().from(matHang).where(eq(matHang.id, matHangId)).get();
  const ten = m ? `${m.ma}, ${m.ten}` : 'Mặt hàng';
  bao(o, cau ? cau(du + giam, -du, ten) : `${o ? '' : `${ten}: `}Kho còn ${dinhDangSoLuong(du + giam)}, thiếu ${dinhDangSoLuong(-du)}`);
}

function kiemNo(db: Db, khoanId: number, giam: number, o?: string, cau?: ThieuFn): void {
  const du = conNo(db, khoanId);
  if (du >= 0) return;
  const k = db.select().from(khoanNo).where(eq(khoanNo.id, khoanId)).get();
  const ten = k?.gocSo ?? '';
  const con = dinhDangTien(du + giam);
  bao(o, cau ? cau(du + giam, -du, ten) : k?.so === 'phai_tra' ? `Phiếu này chỉ còn nợ ${con}` : k?.so === 'phai_thu' ? `Đơn này chỉ còn nợ ${con}` : `${ten} chỉ còn ${con}`);
}

/** Giá vốn là giá nhập mới nhất của phiếu mua chưa hủy, chưa có phiếu nào thì lấy giá lúc tạo mã. */
function capNhatGiaVon(db: Db, matHangId: number): void {
  const cuoi = db
    .select({ gia: theKho.giaVon })
    .from(theKho)
    .where(and(eq(theKho.matHangId, matHangId), eq(theKho.loai, 'mua'), gt(theKho.soLuong, 0), isNull(theKho.daoCua), sql`NOT EXISTS (SELECT 1 FROM the_kho d WHERE d.dao_cua = ${theKho.id})`))
    .orderBy(desc(theKho.ngay), desc(theKho.id))
    .limit(1)
    .get();
  db.update(matHang).set({ giaVon: cuoi ? cuoi.gia : sql`${matHang.giaVonDau}` }).where(eq(matHang.id, matHangId)).run();
}

type Nhom = typeof nhomThuChi.$inferSelect;
function layNhom(db: Db, nhom: string | number, chieu: 'thu' | 'chi'): Nhom {
  const n = db.select().from(nhomThuChi).where(typeof nhom === 'number' ? eq(nhomThuChi.id, nhom) : eq(nhomThuChi.ma, nhom)).get();
  if (!n) throw khongCo('nhóm thu chi này');
  if (n.chieu !== chieu) throw new Error(`Nhóm ${n.ten} không dùng cho phiếu ${chieu}`);
  return n;
}
const mucCua = (n: Nhom | null, vaoXe?: boolean) => (vaoXe && n?.mucBaoCao === 'chi_phi' ? 'gia_von' : (n?.mucBaoCao ?? 'khong'));

/**
 * Hàm ghi sổ duy nhất. Nhận một chứng từ, ghi quỹ, kho và công nợ, tự lập phiếu thu, phiếu chi cho mỗi quỹ.
 * Gọi bên trong giao dịch của việc đang làm, nên một dòng lỗi thì cả chứng từ trả lại.
 */
export function ghiSo(nc: NguCanh, p: PhieuGhi): { ct: ChungTu; phieu: { id: number; so: string }[] } {
  const { db } = nc;
  const dsQuy = p.quy ?? [];
  const dsKho = p.kho ?? [];
  const dsNo = p.no ?? [];
  // Không có chứng từ riêng thì phiếu thu, phiếu chi ghi đầu tiên là chứng từ gốc của các dòng còn lại.
  if (!p.ct && !dsQuy[0]?.nhom && !dsQuy[0]?.chia) throw new Error('Không có chứng từ thì dòng đầu phải là một phiếu thu hoặc phiếu chi');
  for (const d of [...dsQuy, ...dsNo]) if (!Number.isSafeInteger(d.soTien) || d.soTien === 0) throw new Error('Số tiền ghi sổ phải là số nguyên khác 0');
  for (const d of dsKho) if (!Number.isSafeInteger(d.soLuong) || d.soLuong === 0) throw new Error('Số lượng ghi sổ phải là số nguyên khác 0');
  kiemNgay(nc, p.ngay, p.oNgay);
  nc.dungNeuLoi();
  const ghiLichSu = theoDoiSua(nc, [p.ngay]);

  let ct = p.ct;
  const chung = () => {
    if (!ct) throw new Error('Thiếu chứng từ gốc');
    return { ngay: p.ngay, luc: nc.luc, nguoiId: nc.nguoi.id, ctLoai: ct.loai, ctId: ct.id, ctSo: ct.so, xeId: p.xeId ?? null, baoGiaId: p.baoGiaId ?? null };
  };

  const phieu: { id: number; so: string }[] = [];
  for (const d of dsQuy) {
    if (!db.select().from(quy).where(eq(quy.id, d.quyId)).get()) throw khongCo('quỹ này');
    const dienGiai = d.dienGiai ?? p.dienGiai;
    const khoan = d.chia ?? [{ nhom: d.nhom, soTien: d.soTien, dienGiai }];
    if (!khoan.length || khoan.some((k) => !Number.isSafeInteger(k.soTien) || k.soTien === 0) || cong(khoan, (k) => k.soTien) !== d.soTien) throw new Error('Các khoản của phiếu phải cộng lại đúng bằng số tiền');
    const chieu = d.soTien > 0 ? 'thu' : 'chi';
    const dong = khoan.map((k) => ({ ...k, nhom: k.nhom === null ? null : layNhom(db, k.nhom, chieu) }));
    const dau = dong[0]?.nhom;
    let phieuId: number | null = null;
    if (dau) {
      const so = capSo(db, chieu === 'thu' ? 'PT' : 'PC');
      const moi = db
        .insert(phieuThuChi)
        .values({
          so, chieu, ngay: p.ngay, luc: nc.luc, nguoiId: nc.nguoi.id, quyId: d.quyId, soTien: Math.abs(d.soTien), nhomId: dau.id,
          doiTuong: d.doiTuong ?? null, dienGiai, maGiaoDich: d.maGiaoDich ?? null, nguonLoai: ct?.loai ?? 'phieu', nguonId: ct?.id ?? 0, nguonSo: ct?.so ?? so,
        })
        .returning({ id: phieuThuChi.id })
        .get();
      phieuId = moi.id;
      phieu.push({ id: moi.id, so });
      if (!ct) {
        ct = { loai: 'phieu', id: moi.id, so };
        db.update(phieuThuChi).set({ nguonId: moi.id }).where(eq(phieuThuChi.id, moi.id)).run();
      }
    }
    for (const k of dong) db.insert(soQuy).values({ ...chung(), dienGiai: k.dienGiai, quyId: d.quyId, soTien: k.soTien, phieuId, nhomId: k.nhom?.id ?? null, mucBaoCao: mucCua(k.nhom, d.vaoXe) }).run();
  }

  for (const d of dsKho) {
    const m = db.select().from(matHang).where(eq(matHang.id, d.matHangId)).get();
    if (!m) throw khongCo('mặt hàng này');
    const giaVon = d.giaVon ?? m.giaVon;
    db.insert(theKho).values({ ...chung(), dienGiai: d.dienGiai ?? p.dienGiai, matHangId: d.matHangId, kho: d.kho, soLuong: d.soLuong, giaVon, giaTri: thanhTien(d.soLuong, giaVon), loai: d.loai }).run();
  }
  for (const d of dsNo) db.insert(congNo).values({ ...chung(), dienGiai: d.dienGiai ?? p.dienGiai, khoanId: d.khoanId, soTien: d.soTien, loai: d.loai }).run();

  // Ghi hết rồi mới kiểm, để chứng từ vừa nhập vừa xuất một món được tính theo kết quả cuối.
  const giam = <T,>(ds: T[], cung: (x: T) => boolean, lay: (x: T) => number) => -ds.filter(cung).reduce((t, x) => t + lay(x), 0);
  for (const d of dsQuy) if (d.soTien < 0) kiemQuy(db, d.quyId, p.ngay, giam(dsQuy, (x) => x.quyId === d.quyId, (x) => x.soTien), d.o, d.loiThieu);
  for (const d of dsKho) if (d.soLuong < 0) kiemKho(db, d.matHangId, d.kho, p.ngay, giam(dsKho, (x) => x.matHangId === d.matHangId && x.kho === d.kho, (x) => x.soLuong), d.o, d.loiThieu);
  for (const d of dsNo) if (d.soTien < 0) kiemNo(db, d.khoanId, giam(dsNo, (x) => x.khoanId === d.khoanId, (x) => x.soTien), d.o, d.loiThieu);
  for (const id of new Set(dsKho.filter((d) => d.loai === 'mua').map((d) => d.matHangId))) capNhatGiaVon(db, id);

  if (!ct) throw new Error('Chứng từ không có dòng nào');
  ghiLichSu(phieu.length ? `Thêm ${dsQuy.some((d) => d.soTien < 0) ? 'phiếu chi' : 'phiếu thu'} ${phieu.map((x) => x.so).join(', ')}, ${dinhDangTien(Math.abs(cong(dsQuy, (d) => d.soTien)))}` : `Ghi ${ct.so}`);
  return { ct, phieu };
}

const conHieuLuc = <T extends typeof soQuy | typeof theKho | typeof congNo>(b: T, ten: string, ct: ChungTu) =>
  and(eq(b.ctLoai, ct.loai), eq(b.ctId, ct.id), isNull(b.daoCua), sql.raw(`NOT EXISTS (SELECT 1 FROM ${ten} d WHERE d.dao_cua = ${ten}.id)`));

/** Dòng công nợ của một chứng từ, bỏ dòng đã thay vì đổi ngày. Phiếu đã hủy vẫn đọc được như lúc ghi. */
export const NO_CHUA_SUA = sql.raw('cong_no.dao_cua IS NULL AND NOT EXISTS (SELECT 1 FROM cong_no d WHERE d.dao_cua = cong_no.id AND d.do_sua = 1)');

export type TuyChonHuy = {
  lyDo: string;
  /** Ô nhập để báo lỗi, ví dụ ô chọn phiếu cần hủy. */
  o?: string;
  /** Câu báo khi hàng của phiếu đã bán, đã dùng mất rồi. */
  loiKho?: ThieuFn;
  loiQuy?: ThieuFn;
  loiNo?: ThieuFn;
  /** Chỉ hủy phần thu tiền của đơn bán. Hàng đã xuất và doanh thu giữ nguyên. */
  chiPhanThu?: boolean;
};
const LOAI_THU_TIEN: LoaiNo[] = ['thu', 'tru_coc', 'nhan_coc'];

/**
 * Hàm hủy duy nhất. Ghi dòng ngược vào ba sổ, cùng ngày nghiệp vụ với dòng cũ, để quỹ, kho và công nợ trở lại như trước.
 * Phiếu thu chi sinh ra từ chứng từ này được ghi Đã hủy, số phiếu vẫn giữ.
 */
export function huySo(nc: NguCanh, ct: ChungTu, tc: TuyChonHuy): { soDong: number } {
  const { db } = nc;
  const quyCu = db.select().from(soQuy).where(conHieuLuc(soQuy, 'so_quy', ct)).all();
  const khoCu = tc.chiPhanThu ? [] : db.select().from(theKho).where(conHieuLuc(theKho, 'the_kho', ct)).all();
  const noCu = db.select().from(congNo).where(and(conHieuLuc(congNo, 'cong_no', ct), tc.chiPhanThu ? inArray(congNo.loai, LOAI_THU_TIEN) : undefined)).all();
  const moi = [...quyCu, ...khoCu, ...noCu];
  if (!moi.length) throw new LoiNghiepVu('DA_HUY', `${ct.so} đã hủy rồi`);

  for (const ngay of new Set(moi.map((d) => d.ngay))) {
    if (daChot(db, ngay)) bao(tc.o, `Ngày ${dinhDangNgayNgan(ngay)} đã chốt sổ. Lập phiếu điều chỉnh ngày hôm nay.`);
  }

  const ghiLichSu = theoDoiSua(nc, moi.map((d) => d.ngay));

  const dao = <T extends { id: number; dienGiai: string }>({ id, ...d }: T) => ({ ...d, daoCua: id, luc: nc.luc, nguoiId: nc.nguoi.id, dienGiai: `Hủy ${ct.so}: ${d.dienGiai}` });
  for (const d of quyCu) db.insert(soQuy).values({ ...dao(d), soTien: -d.soTien }).run();
  for (const d of khoCu) db.insert(theKho).values({ ...dao(d), soLuong: -d.soLuong, giaTri: d.giaTri === 0 ? 0 : -d.giaTri }).run();
  for (const d of noCu) db.insert(congNo).values({ ...dao(d), soTien: -d.soTien }).run();

  const tong = <T,>(ds: T[], cung: (x: T) => boolean, lay: (x: T) => number) => ds.filter(cung).reduce((t, x) => t + lay(x), 0);
  for (const d of khoCu) if (d.soLuong > 0) kiemKho(db, d.matHangId, d.kho, d.ngay, tong(khoCu, (x) => x.matHangId === d.matHangId && x.kho === d.kho, (x) => x.soLuong), tc.o, tc.loiKho);
  for (const d of noCu) if (d.soTien > 0) kiemNo(db, d.khoanId, tong(noCu, (x) => x.khoanId === d.khoanId, (x) => x.soTien), tc.o, tc.loiNo ?? ((_c, thieu, ten) => `${ten} đã thu, trả ${dinhDangTien(thieu)}. Hủy phiếu thu, phiếu chi đó trước.`));
  for (const d of quyCu) if (d.soTien > 0) kiemQuy(db, d.quyId, d.ngay, tong(quyCu, (x) => x.quyId === d.quyId, (x) => x.soTien), tc.o, tc.loiQuy);
  for (const id of new Set(khoCu.filter((d) => d.loai === 'mua').map((d) => d.matHangId))) capNhatGiaVon(db, id);

  const phieu = [...new Set(quyCu.map((d) => d.phieuId).filter((x) => x !== null))];
  if (phieu.length) db.update(phieuThuChi).set({ trangThai: 'da_huy', huyLuc: nc.luc, huyNguoi: nc.nguoi.ten, huyLyDo: tc.lyDo }).where(inArray(phieuThuChi.id, phieu)).run();
  ghiLichSu(`Hủy ${ct.so}`);
  return { soDong: moi.length };
}

/** Các dòng sổ quỹ của một phiếu, đã bỏ dòng cũ thay bằng dòng sửa. Phiếu đã hủy vẫn đọc được. */
export const dongCuaPhieu = (db: Db, phieuId: number) =>
  db.select().from(soQuy).where(and(eq(soQuy.phieuId, phieuId), isNull(soQuy.daoCua), sql.raw('NOT EXISTS (SELECT 1 FROM so_quy d WHERE d.dao_cua = so_quy.id AND d.do_sua = 1)'))).orderBy(soQuy.id).all();

/**
 * Sửa nhóm, nội dung của phiếu đã ghi. Sổ quỹ không sửa được nên ghi dòng ngược rồi ghi dòng mới,
 * cùng ngày, cùng quỹ, cùng số tiền: số dư quỹ không đổi, chỉ báo cáo theo nhóm đổi.
 */
export function suaDongPhieu(nc: NguCanh, p: { id: number; ngay: string; chieu: 'thu' | 'chi' }, dong: { id: number; nhomId: number; dienGiai: string }[]): void {
  const { db } = nc;
  if (daChot(db, p.ngay)) throw new LoiNghiepVu('DA_CHOT', 'Ngày này đã chốt sổ.');
  const ghiLichSu = theoDoiSua(nc, [p.ngay]);
  const cu = new Map(dongCuaPhieu(db, p.id).map((d) => [d.id, d]));
  for (const m of dong) {
    const d = cu.get(m.id);
    if (!d) throw khongCo('khoản này của phiếu');
    if (d.nhomId === m.nhomId && d.dienGiai === m.dienGiai) continue;
    const { id, ...goc } = d;
    const moi = { ...goc, luc: nc.luc, nguoiId: nc.nguoi.id };
    db.insert(soQuy).values({ ...moi, soTien: -d.soTien, daoCua: id, doSua: true, dienGiai: `Sửa nội dung: ${d.dienGiai}` }).run();
    db.insert(soQuy).values({ ...moi, nhomId: m.nhomId, dienGiai: m.dienGiai, mucBaoCao: d.nhomId === m.nhomId ? d.mucBaoCao : mucCua(layNhom(db, m.nhomId, p.chieu), d.mucBaoCao === 'gia_von') }).run();
    ghiLichSu(`Sửa nhóm, nội dung phiếu ${d.ctSo}`);
  }
}

/**
 * Đổi ngày một lần thu tiền đã ghi. Sổ gốc không sửa được nên ghi dòng ngược ở ngày cũ rồi ghi dòng mới ở ngày mới,
 * cùng quỹ, cùng số tiền: số dư quỹ và công nợ hiện tại không đổi, chỉ số của các ngày ở giữa đổi.
 * Mọi phiếu của lần thu đó (phiếu thu, phí thẻ, tiền thừa trả lại) cùng chuyển sang ngày mới.
 */
export function doiNgayThu(nc: NguCanh, ct: ChungTu, cu: string, moi: string, o: string): void {
  const { db } = nc;
  const quyCu = db.select().from(soQuy).where(and(conHieuLuc(soQuy, 'so_quy', ct), eq(soQuy.ngay, cu))).all();
  // Đơn bán còn có dòng ghi doanh thu, dòng đó theo ngày bán nên giữ nguyên.
  const noCu = db.select().from(congNo).where(and(conHieuLuc(congNo, 'cong_no', ct), eq(congNo.ngay, cu), inArray(congNo.loai, LOAI_THU_TIEN))).all();
  if (!quyCu.length) throw new LoiNghiepVu('DA_HUY', `${ct.so} đã hủy rồi`);

  kiemNgay(nc, moi, o);
  for (const d of noCu) {
    const k = db.select().from(khoanNo).where(eq(khoanNo.id, d.khoanId)).get();
    if (!k) throw khongCo('khoản nợ này');
    const laNhanCoc = d.loai === 'nhan_coc';
    if (!laNhanCoc && moi < k.ngay) nc.loi(o, k.so === 'coc' ? CAU_DOI_NGAY.truocNhanCoc(k.ngay) : CAU_THU.truocBan(k.gocSo, k.ngay));
    // Tiền thu vào phải có trước lần dùng nó: trừ cọc, hoàn cọc, hoàn tiền cho khách.
    const dung = db
      .select({ ngay: sql<string | null>`min(${congNo.ngay})` })
      .from(congNo)
      .where(and(eq(congNo.khoanId, k.id), notInArray(congNo.id, noCu.map((x) => x.id)), isNull(congNo.daoCua), sql`NOT EXISTS (SELECT 1 FROM cong_no d WHERE d.dao_cua = ${congNo.id})`, laNhanCoc ? sql`${congNo.soTien} < 0` : eq(congNo.loai, 'hoan_tien')))
      .get()?.ngay;
    if (dung && moi > dung) nc.loi(o, CAU_DOI_NGAY.sauKhiDung(dung));
  }
  nc.dungNeuLoi();
  const ghiLichSu = theoDoiSua(nc, [cu, moi]);

  const chung = { luc: nc.luc, nguoiId: nc.nguoi.id };
  const viSao = `Đổi ngày thu sang ${dinhDangNgayNgan(moi)}`;
  for (const { id, ...d } of quyCu) {
    db.insert(soQuy).values({ ...d, ...chung, soTien: -d.soTien, daoCua: id, doSua: true, dienGiai: `${viSao}: ${d.dienGiai}` }).run();
    db.insert(soQuy).values({ ...d, ...chung, ngay: moi }).run();
  }
  for (const { id, ...d } of noCu) {
    db.insert(congNo).values({ ...d, ...chung, soTien: -d.soTien, daoCua: id, doSua: true, dienGiai: `${viSao}: ${d.dienGiai}` }).run();
    db.insert(congNo).values({ ...d, ...chung, ngay: moi }).run();
  }
  // Dời sang ngày sau thì những ngày ở giữa thiếu khoản này, quỹ không được âm ở ngày nào.
  const tong = (quyId: number) => cong(quyCu.filter((x) => x.quyId === quyId), (x) => x.soTien);
  for (const quyId of new Set(quyCu.map((d) => d.quyId))) kiemQuy(db, quyId, moi < cu ? moi : cu, tong(quyId), o);

  const phieu = [...new Set(quyCu.map((d) => d.phieuId).filter((x) => x !== null))];
  if (phieu.length) db.update(phieuThuChi).set({ ngay: moi }).where(inArray(phieuThuChi.id, phieu)).run();
  const coc = noCu.filter((d) => d.loai === 'nhan_coc').map((d) => d.khoanId);
  if (coc.length) db.update(khoanNo).set({ ngay: moi }).where(inArray(khoanNo.id, coc)).run();
  ghiLichSu(`Đổi ngày thu ${ct.so} từ ${dinhDangNgayNgan(cu)} thành ${dinhDangNgayNgan(moi)}`);
}

export type KhoanMoi = Omit<typeof khoanNo.$inferInsert, 'id' | 'luc'>;

/** Mở một khoản nợ. Chưa có tiền, tiền ghi bằng ghiSo. */
export const moKhoan = (nc: NguCanh, k: KhoanMoi): number => nc.db.insert(khoanNo).values({ ...k, luc: nc.luc }).returning({ id: khoanNo.id }).get().id;
