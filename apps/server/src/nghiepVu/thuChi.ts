import {
  CAU, CAU_DOI_NGAY, CAU_MUA, CAU_THU, cong, dinhDangNgay, dinhDangNgayNgan, dinhDangTien, MUC_NHAC_ANH, ngayCua, NHOM_CO_SAN, QtDoiNgayThu, QtHoanDon, QtHuy, QtPhieuChi, QtSuaPhieu, QtThemAnh, QtThuKhac, QtThuMotDon, thuongDau, vietKy,
} from '@garapro/core';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { congNo, donBan, khach, khoanDinhKy, khoanNo, nhomThuChi, phieuThuChi, tepDinhKem, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec } from '../khung/viec.ts';
import { baoGiaDangLam } from './baoGia.ts';
import { ctDon, khoanCuaDon, layDon } from './donBanChung.ts';
import { conNo, doiNgayThu, type DongNo, type DongQuy, dongCuaPhieu, ghiSo, huySo, NO_CHUA_SUA, soDuQuy, suaDongPhieu } from './ghiSo.ts';
import { kiemPin, kiemPinNgayThu, xetPin } from './matKhau6So.ts';
import { kiemMaGiaoDich } from './muaHang.ts';
import { daChot, kiemNgay, lucThu } from './ngaySo.ts';
import { layQuy } from './quy.ts';
import { ganTep } from './tep.ts';
import { baoHanhDangLam, phieuDangMo } from './tiepNhan.ts';

const tien = dinhDangTien;
export const layPhieu = (db: Db, id: number) => {
  const p = db.select().from(phieuThuChi).where(eq(phieuThuChi.id, id)).get();
  if (!p) throw khongCo('phiếu này');
  return p;
};

/** Ảnh chứng từ chỉ nhận ảnh hoặc PDF, file XML chỉ dùng cho hóa đơn. */
export function kiemAnh(nc: NguCanh, ids: readonly number[], o: string): void {
  if (!ids.length) return;
  const xml = nc.db.select().from(tepDinhKem).where(and(inArray(tepDinhKem.id, [...ids]), eq(tepDinhKem.kieu, 'application/xml'))).get();
  if (xml) nc.loi(o, `${xml.ten}, chỉ nhận ảnh hoặc PDF`);
}

/** Quỹ nhận tiền: còn dùng, chuyển khoản thì phải có mã giao dịch chưa dùng lần nào. */
export function kiemQuyNhan(nc: NguCanh, dl: { quyId: number; maGiaoDich: string | null }) {
  const q = layQuy(nc.db, dl.quyId);
  if (!q?.hoatDong) nc.loi('quyId', CAU_THU.chonQuyNhan);
  else if (q.loai === 'ngan_hang' && !dl.maGiaoDich) nc.loi('maGiaoDich', CAU_MUA.thieuMaGd);
  kiemMaGiaoDich(nc, dl.maGiaoDich, 'maGiaoDich');
  return q;
}

/** Nhóm người dùng tự chọn được: nhóm gắn với đơn, công nợ, lương thì phần mềm tự ghi. */
const nhomTuChon = (n: typeof nhomThuChi.$inferSelect | undefined, chieu: 'thu' | 'chi') => n?.chieu === chieu && n.hoatDong && !(n.ma && NHOM_CO_SAN.includes(n.ma));

// ---------- Phiếu chi
viec({
  duong: '/thu-chi/chi',
  ten: 'Lập phiếu chi',
  quyen: 'ca_hai',
  schema: QtPhieuChi,
  lam: (nc, dl) => {
    const { db } = nc;
    if (dl.ngay > nc.homNay) nc.loi('ngay', CAU.chuaToi);
    else if (daChot(db, dl.ngay)) nc.loi('ngay', CAU_THU.daChotChi(dl.ngay, daChot(db, nc.homNay) ? null : nc.homNay));
    const q = layQuy(db, dl.quyId);
    const truoc = q ? soDuQuy(db, q.id) : 0;
    if (!q?.hoatDong) nc.loi('quyId', 'Chọn quỹ trả tiền');
    else if (truoc < dl.soTien) nc.loi('quyId', dl.dong ? CAU_THU.quyKhongDu(q.ten) : CAU_THU.quyHet(q.ten, truoc));
    kiemMaGiaoDich(nc, dl.maGiaoDich, 'maGiaoDich');
    kiemAnh(nc, dl.tepIds, 'tepIds');

    const nhom = new Map(db.select().from(nhomThuChi).all().map((n) => [n.id, n]));
    const khoan = (dl.dong ?? [{ nhomId: dl.nhomId as number, soTien: dl.soTien, noiDung: dl.lyDo }]).map((d, i) => {
      const n = nhom.get(d.nhomId);
      if (!nhomTuChon(n, 'chi') || (!dl.dong && dl.loai === 'chi_phi' && n?.mucBaoCao !== 'chi_phi')) nc.loi(dl.dong ? `dong.${i}.nhomId` : 'nhomId', dl.dong ? CAU_THU.nhomDong : dl.loai === 'khac' ? CAU_THU.chonNhomChi : CAU_THU.chonNhom);
      return { nhom: d.nhomId, soTien: -d.soTien, dienGiai: d.noiDung || n?.ten || '' };
    });
    const x = dl.xeId ? db.select().from(xe).where(eq(xe.id, dl.xeId)).get() : undefined;
    if (dl.xeId && (!x || (!phieuDangMo(db, x.id) && !baoGiaDangLam(db, x.id)))) nc.loi('xeId', CAU_THU.xeDaGiao);
    // Xe quay lại bảo hành mà khách không trả tiền thì khoản chi là chi phí bảo hành, không phải giá vốn của đơn nào.
    const laBaoHanh = Boolean(x && baoHanhDangLam(db, x.id));
    const goc = x && baoHanhDangLam(db, x.id);
    const baoGiaId = goc ? db.select().from(donBan).where(eq(donBan.id, goc.donBanId)).get()?.baoGiaId : x && baoGiaDangLam(db, x.id)?.id;

    const dk = dl.dinhKy && db.select().from(khoanDinhKy).where(eq(khoanDinhKy.id, dl.dinhKy.id)).get();
    if (dl.dinhKy) {
      if (!dk) throw khongCo('khoản định kỳ này');
      if (!dk.hoatDong) throw new LoiNghiepVu('TAM_DUNG', CAU_THU.tamDung);
      const co = db.select().from(phieuThuChi).where(and(eq(phieuThuChi.dinhKyId, dk.id), eq(phieuThuChi.ky, dl.dinhKy.ky), eq(phieuThuChi.trangThai, 'da_ghi'))).get();
      if (co) nc.canhBao({ ma: `KY_DA_TRA_${co.id}`, o: 'dinhKy', tieuDe: 'Kỳ này đã có phiếu', ngan: CAU_THU.kyDaTra(dk.ten, vietKy(dl.dinhKy.ky, dk.lapLai), co.so), noiDung: CAU_THU.kyDaTra(dk.ten, vietKy(dl.dinhKy.ky, dk.lapLai), co.so), nutTiep: 'Vẫn lập thêm', nutLui: 'Quay lại' });
    }
    nc.dungNeuLoi();

    const giong = db.select().from(phieuThuChi).where(and(eq(phieuThuChi.chieu, 'chi'), eq(phieuThuChi.ngay, dl.ngay), eq(phieuThuChi.nhomId, khoan[0]?.nhom ?? 0), eq(phieuThuChi.soTien, dl.soTien), eq(phieuThuChi.trangThai, 'da_ghi'))).get();
    if (giong) nc.canhBao({ ma: `TRUNG_PHIEU_${giong.id}`, o: 'soTien', tieuDe: 'Có thể ghi trùng', ngan: CAU_THU.giongPhieu(giong.so), noiDung: `${CAU_THU.giongPhieu(giong.so)} ${giong.so}: ${giong.dienGiai}, ${tien(giong.soTien)}, ngày ${dinhDangNgay(giong.ngay)}.`, nutTiep: 'Vẫn lưu', nutLui: 'Quay lại' });
    if (dl.soTien >= MUC_NHAC_ANH && !dl.tepIds.length) nc.canhBao({ ma: 'THIEU_ANH', o: 'tepIds', tieuDe: CAU_THU.thieuAnh, ngan: CAU_THU.thieuAnh, noiDung: `${CAU_THU.thieuAnh}. Phiếu chi từ ${tien(MUC_NHAC_ANH)} nên có ảnh hóa đơn. Lưu rồi vẫn thêm ảnh sau được.`, nutTiep: 'Lưu, thêm ảnh sau', nutLui: 'Thêm ảnh' });

    const dienGiai = (dl.lyDo || khoan.map((k) => k.dienGiai).join(', ')).slice(0, 200);
    const nhanXet = nhanXetThoiQuen(db, dl.ngay, khoan[0]?.nhom ?? 0, nhom.get(khoan[0]?.nhom ?? 0)?.ten ?? '', dl.soTien);
    const { phieu, ct } = ghiSo(nc, {
      ngay: dl.ngay, dienGiai, xeId: x?.id ?? null, baoGiaId: baoGiaId ?? null,
      quy: [{ quyId: dl.quyId, soTien: -dl.soTien, nhom: khoan[0]?.nhom ?? null, chia: khoan, vaoXe: Boolean(x) && !laBaoHanh, doiTuong: dl.nguoiNhan, maGiaoDich: dl.maGiaoDich, o: 'quyId', loiThieu: (con, _thieu, ten) => CAU_THU.quyHet(ten, con) }],
    });
    if (dl.dinhKy) {
      db.update(phieuThuChi).set({ dinhKyId: dl.dinhKy.id, ky: dl.dinhKy.ky }).where(eq(phieuThuChi.id, ct.id)).run();
      db.update(khoanDinhKy).set({ nhacTu: null }).where(eq(khoanDinhKy.id, dl.dinhKy.id)).run();
    }
    ganTep(nc, dl.tepIds, 'phieu', ct.id, 'chung_tu');
    const con = truoc - dl.soTien;
    nc.ghi('Lập phiếu chi', { loai: 'phieu', id: ct.id, truocSau: `${phieu[0]?.so}, ${tien(dl.soTien)} từ ${q?.ten}: ${dienGiai}${x ? `, tính vào xe ${x.bienSo}` : ''}. ${q?.ten} còn ${tien(con)}` });
    return { id: ct.id, so: phieu[0]?.so ?? '', quy: { ten: q?.ten ?? '', truoc, con }, nhanXet };
  },
});

/** So với các phiếu cùng nhóm đã ghi, để người lập thấy ngay khoản lạ. Cộng bằng quy tắc, không cần AI. */
function nhanXetThoiQuen(db: Db, ngay: string, nhomId: number, tenNhom: string, soTien: number): string[] {
  const cu = db.select().from(phieuThuChi).where(and(eq(phieuThuChi.nhomId, nhomId), eq(phieuThuChi.trangThai, 'da_ghi'))).orderBy(sql`${phieuThuChi.ngay} DESC, ${phieuThuChi.id} DESC`).limit(10).all();
  const trongNgay = cu.filter((p) => p.ngay === ngay);
  const ds = [trongNgay.length ? `Ngày ${dinhDangNgayNgan(ngay)} đã có ${trongNgay.length} phiếu nhóm ${tenNhom}: ${trongNgay.map((p) => p.so).join(', ')}.` : `Chưa có phiếu nhóm ${tenNhom} nào trong ngày ${dinhDangNgayNgan(ngay)}.`];
  if (cu.length >= 3) {
    const giua = cu.map((p) => p.soTien).toSorted((a, b) => a - b)[Math.floor(cu.length / 2)] ?? 0;
    if (soTien === giua) ds.push('Số tiền bằng các lần trước.');
    else if (soTien > giua * 3) ds.push(`Số tiền cao hơn hẳn các lần trước, thường khoảng ${tien(giua)}. Kiểm tra lại số 0.`);
  }
  return ds;
}

// ---------- Phiếu thu
viec({
  duong: '/thu-chi/thu',
  ten: 'Lập phiếu thu',
  quyen: 'ca_hai',
  schema: QtThuKhac,
  truoc: kiemPinNgayThu,
  lam: (nc, dl) => {
    const { db } = nc;
    xetPin(nc);
    const n = db.select().from(nhomThuChi).where(eq(nhomThuChi.id, dl.nhomId)).get();
    if (n?.ma === 'khach_tra' || n?.ma === 'thu_no') nc.loi('nhomId', CAU_THU.banHang);
    else if (!n || !nhomTuChon(n, 'thu')) nc.loi('nhomId', 'Chọn nhóm thu');
    kiemNgay(nc, dl.ngay);
    const q = kiemQuyNhan(nc, dl);
    kiemAnh(nc, dl.tepIds, 'tepIds');
    nc.dungNeuLoi();
    const { phieu, ct } = ghiSo(nc, { ngay: dl.ngay, dienGiai: dl.lyDo, quy: [{ quyId: dl.quyId, soTien: dl.soTien, nhom: dl.nhomId, doiTuong: dl.nguoiNop, maGiaoDich: dl.maGiaoDich }] });
    ganTep(nc, dl.tepIds, 'phieu', ct.id, 'chung_tu');
    const con = soDuQuy(db, dl.quyId);
    nc.ghi('Lập phiếu thu', { loai: 'phieu', id: ct.id, truocSau: `${phieu[0]?.so}, ${tien(dl.soTien)} vào ${q?.ten}: ${dl.lyDo}. ${q?.ten} có ${tien(con)}` });
    return { id: ct.id, so: phieu[0]?.so ?? '', quy: { ten: q?.ten ?? '', con } };
  },
});

type Khoan = typeof khoanNo.$inferSelect;
/** Thu tiền vào một hay nhiều khoản khách nợ. Doanh thu đã ghi từ lúc bán nên thu tiền không làm tăng doanh thu. */
export function ghiThuNo(nc: NguCanh, d: { ngay: string; quyId: number; soTien: number; maGiaoDich: string | null; dienGiai: string; doiTuong: string | null; cac: { k: Khoan; soTien: number; o: string }[]; quyThem?: DongQuy[]; noThem?: DongNo[] }) {
  // Phiếu thu chỉ có một nhóm: thu nợ cũ khi mọi khoản đều là nợ có từ trước lúc dùng phần mềm.
  const nhom = d.cac.length > 0 && d.cac.every((c) => c.k.gocLoai !== 'don_ban') ? 'thu_no' : 'khach_tra';
  const kq = ghiSo(nc, {
    ngay: d.ngay, dienGiai: d.dienGiai, xeId: d.cac.length === 1 ? (d.cac[0]?.k.xeId ?? null) : null,
    quy: [{ quyId: d.quyId, soTien: d.soTien, nhom, doiTuong: d.doiTuong, maGiaoDich: d.maGiaoDich }, ...(d.quyThem ?? [])],
    no: [...d.cac.map((c) => ({ khoanId: c.k.id, soTien: -c.soTien, loai: 'thu' as const, o: c.o })), ...(d.noThem ?? [])],
  });
  dongDonDaThu(nc, d.cac.map((c) => c.k), d.ngay);
  return kq;
}
/** Đơn vừa trả đủ thì ghi giờ thu, để lúc giao xe biết khách đã trả xong. */
function dongDonDaThu(nc: NguCanh, ds: Khoan[], ngay: string) {
  for (const id of new Set(ds.filter((k) => k.gocLoai === 'don_ban').map((k) => k.gocId))) if (khoanCuaDon(nc.db, id).every((k) => k.con <= 0)) nc.db.update(donBan).set({ thuLuc: lucThu(nc, ngay) }).where(and(eq(donBan.id, id), sql`${donBan.thuLuc} IS NULL`)).run();
}
/** Hủy phiếu thu xong, đơn nào lại còn tiền chưa thu mà cũng chưa hẹn ngày trả thì trở lại Chưa thu tiền. */
export function moLaiDonChuaThu(nc: NguCanh, donIds: Iterable<number>) {
  for (const id of new Set(donIds)) if (khoanCuaDon(nc.db, id).some((k) => k.con > 0 && !k.hanTra)) nc.db.update(donBan).set({ thuLuc: null }).where(eq(donBan.id, id)).run();
}

export const layKhoanThu = (db: Db, id: number): Khoan => {
  const k = db.select().from(khoanNo).where(and(eq(khoanNo.id, id), eq(khoanNo.so, 'phai_thu'))).get();
  if (!k) throw khongCo('khoản nợ này');
  return k;
};

viec({
  duong: '/thu-chi/thu-don',
  ten: 'Thu tiền đơn bán',
  quyen: 'ca_hai',
  schema: QtThuMotDon,
  truoc: kiemPinNgayThu,
  lam: (nc, dl) => {
    const { db } = nc;
    xetPin(nc);
    const k = layKhoanThu(db, dl.khoanId);
    const con = conNo(db, k.id);
    if (con <= 0) nc.loi('khoanId', CAU_THU.daTraDu);
    else if (dl.soTien > con) nc.loi('soTien', CAU_THU.donChiCon(con, dl.soTien));
    kiemNgay(nc, dl.ngay);
    if (dl.ngay < k.ngay) nc.loi('ngay', CAU_THU.truocBan(k.gocSo, k.ngay));
    const q = kiemQuyNhan(nc, dl);
    kiemAnh(nc, dl.tepIds, 'tepIds');
    nc.dungNeuLoi();
    const ten = db.select().from(khach).where(eq(khach.id, k.khachId ?? 0)).get()?.ten ?? '';
    const { phieu, ct } = ghiThuNo(nc, { ngay: dl.ngay, quyId: dl.quyId, soTien: dl.soTien, maGiaoDich: dl.maGiaoDich, dienGiai: dl.lyDo, doiTuong: dl.nguoiNop || ten, cac: [{ k, soTien: dl.soTien, o: 'soTien' }] });
    ganTep(nc, dl.tepIds, 'phieu', ct.id, 'chung_tu');
    nc.ghi('Lập phiếu thu', { loai: 'phieu', id: ct.id, truocSau: `${phieu[0]?.so}, ${ten} trả ${tien(dl.soTien)} vào ${q?.ten}, đơn ${k.gocSo} còn ${tien(con - dl.soTien)}` });
    return { id: ct.id, so: phieu[0]?.so ?? '', don: k.gocSo, conNo: con - dl.soTien, quy: { ten: q?.ten ?? '', con: soDuQuy(db, dl.quyId) } };
  },
});

// ---------- Sửa nội dung, thêm ảnh, hủy
viec({
  duong: '/thu-chi/sua',
  ten: 'Sửa nội dung phiếu',
  quyen: 'ca_hai',
  schema: QtSuaPhieu,
  lam: (nc, dl) => {
    const { db } = nc;
    const p = layPhieu(db, dl.id);
    if (p.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', CAU_THU.daHuy);
    if (p.nguonLoai !== 'phieu') throw new LoiNghiepVu('TU_TAO', 'Phiếu này tự tạo từ chứng từ gốc, sửa ở chứng từ đó.');
    if (daChot(db, p.ngay)) throw new LoiNghiepVu('DA_CHOT', CAU_THU.daChotSo);
    const cu = dongCuaPhieu(db, p.id);
    if (cu.length !== dl.dong.length) throw new LoiNghiepVu('DU_LIEU_CU', 'Phiếu này vừa được sửa ở máy khác. Mở lại phiếu.');
    const coNo = Boolean(db.select({ id: congNo.id }).from(congNo).where(and(eq(congNo.ctLoai, 'phieu'), eq(congNo.ctId, p.nguonId))).get());
    const nhom = new Map(db.select().from(nhomThuChi).all().map((n) => [n.id, n]));
    const doi: string[] = [];
    const dong = dl.dong.map((d, i) => {
      const c = cu.find((x) => x.id === d.id);
      if (!c) throw khongCo('khoản này của phiếu');
      if (d.nhomId !== c.nhomId) {
        if (coNo) nc.loi(`dong.${i}.nhomId`, CAU_THU.nhomGiu);
        else if (!nhomTuChon(nhom.get(d.nhomId), p.chieu)) nc.loi(`dong.${i}.nhomId`, CAU_THU.chonNhom);
        else doi.push(`nhóm từ ${nhom.get(c.nhomId ?? 0)?.ten} thành ${nhom.get(d.nhomId)?.ten}`);
      }
      return { id: d.id, nhomId: d.nhomId, dienGiai: cu.length === 1 ? dl.lyDo : (d.noiDung || nhom.get(d.nhomId)?.ten) ?? '' };
    });
    nc.dungNeuLoi();
    if (dl.lyDo !== p.dienGiai) doi.push(`lý do từ "${p.dienGiai}" thành "${dl.lyDo}"`);
    if ((dl.doiTuong ?? null) !== p.doiTuong) doi.push(`${p.chieu === 'chi' ? 'người nhận' : 'người nộp'} từ ${p.doiTuong || 'để trống'} thành ${dl.doiTuong || 'để trống'}`);
    suaDongPhieu(nc, p, dong);
    db.update(phieuThuChi).set({ dienGiai: dl.lyDo, doiTuong: dl.doiTuong, nhomId: dong[0]?.nhomId ?? p.nhomId }).where(eq(phieuThuChi.id, p.id)).run();
    nc.ghi('Sửa nội dung phiếu', { loai: 'phieu', id: p.id, truocSau: `${p.so}: ${doi.join(', ') || 'không đổi gì'}` });
    return { id: p.id, so: p.so };
  },
});

/** Đổi ngày của phiếu thu đã ghi, khi ghi sổ sau ngày khách trả. Số tiền, quỹ và số phiếu giữ nguyên. */
viec({
  duong: '/thu-chi/doi-ngay',
  ten: 'Đổi ngày thu',
  quyen: 'ca_hai',
  schema: QtDoiNgayThu,
  truoc: kiemPin,
  lam: (nc, dl) => {
    const { db } = nc;
    const p = layPhieu(db, dl.id);
    if (p.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', CAU_THU.daHuy);
    if (p.chieu !== 'thu' || !['phieu', 'don_ban'].includes(p.nguonLoai)) throw new LoiNghiepVu('KHONG_DOI_NGAY', CAU_DOI_NGAY.chiPhieuThu);
    if (daChot(db, p.ngay)) throw new LoiNghiepVu('DA_CHOT', CAU_THU.daChotSo);
    xetPin(nc);
    if (dl.ngay === p.ngay) nc.loi('ngay', CAU_DOI_NGAY.nhuCu);
    nc.dungNeuLoi();
    doiNgayThu(nc, { loai: p.nguonLoai, id: p.nguonId, so: p.nguonSo }, p.ngay, dl.ngay, 'ngay');
    // Giờ thu của đơn đi theo, để ghi giao xe đúng ngày được.
    const don = db.select({ id: khoanNo.gocId }).from(congNo).innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId)).where(and(eq(congNo.ctLoai, p.nguonLoai), eq(congNo.ctId, p.nguonId), eq(khoanNo.so, 'phai_thu'), eq(khoanNo.gocLoai, 'don_ban'), eq(congNo.loai, 'thu'))).all();
    for (const id of new Set(don.map((d) => d.id))) {
      const d = layDon(db, id);
      if (d.thuLuc !== null && (p.nguonLoai === 'don_ban' || ngayCua(d.thuLuc) === p.ngay)) db.update(donBan).set({ thuLuc: lucThu(nc, dl.ngay) }).where(eq(donBan.id, id)).run();
    }
    nc.ghi('Đổi ngày thu', { loai: 'phieu', id: p.id, truocSau: `${p.so}: từ ${dinhDangNgay(p.ngay)} thành ${dinhDangNgay(dl.ngay)}` });
    return { id: p.id, so: p.so, ngay: dl.ngay };
  },
});

viec({
  duong: '/thu-chi/them-anh',
  ten: 'Thêm ảnh chứng từ',
  quyen: 'ca_hai',
  schema: QtThemAnh,
  lam: (nc, dl) => {
    const p = layPhieu(nc.db, dl.id);
    if (p.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', CAU_THU.daHuy);
    kiemAnh(nc, dl.tepIds, 'tepIds');
    nc.dungNeuLoi();
    ganTep(nc, dl.tepIds, 'phieu', p.id, 'chung_tu');
    nc.ghi(`Thêm ${dl.tepIds.length} ảnh chứng từ`, { loai: 'phieu', id: p.id, truocSau: p.so });
    return { id: p.id, so: p.so };
  },
});

viec({
  duong: '/thu-chi/huy',
  ten: 'Hủy phiếu thu, chi',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const { db } = nc;
    const p = layPhieu(db, id);
    if (p.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', CAU_THU.daHuy);
    if (p.nguonLoai !== 'phieu') throw new LoiNghiepVu('TU_TAO', CAU_THU.huyGoc);
    if (daChot(db, p.ngay)) nc.loi('id', CAU_THU.daChotHuy(p.ngay));
    // Phiếu nhận cọc mà cọc đã trừ vào đơn hoặc đã hoàn: phải gỡ chỗ dùng cọc trước, không thì tiền cọc bị âm.
    const nhanCoc = db.select().from(congNo).where(and(eq(congNo.ctLoai, 'phieu'), eq(congNo.ctId, p.nguonId), eq(congNo.loai, 'nhan_coc'), sql`${congNo.soTien} > 0`, NO_CHUA_SUA)).all();
    for (const c of nhanCoc) {
      if (conNo(db, c.khoanId) >= c.soTien) continue;
      const noi = db.select({ so: congNo.ctSo }).from(congNo).where(and(eq(congNo.khoanId, c.khoanId), sql`${congNo.soTien} < 0`, isNull(congNo.daoCua), sql`NOT EXISTS (SELECT 1 FROM cong_no d WHERE d.dao_cua = ${congNo.id})`)).all();
      nc.loi('id', CAU_THU.cocDaDung([...new Set(noi.map((x) => x.so))].join(', ')));
    }
    nc.dungNeuLoi();
    const don = db.select({ gocId: khoanNo.gocId, gocSo: khoanNo.gocSo, gocLoai: khoanNo.gocLoai, soTien: congNo.soTien }).from(congNo).innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId)).where(and(eq(congNo.ctLoai, 'phieu'), eq(congNo.ctId, p.nguonId), eq(khoanNo.so, 'phai_thu'), NO_CHUA_SUA)).all();
    huySo(nc, { loai: 'phieu', id: p.nguonId, so: p.nguonSo }, { lyDo, o: 'id' });
    moLaiDonChuaThu(nc, don.filter((d) => d.gocLoai === 'don_ban').map((d) => d.gocId));
    const q = layQuy(db, p.quyId)?.ten ?? '';
    nc.canDuyet(`Hủy ${p.so}, ${p.chieu === 'thu' ? 'thu' : 'chi'} ${tien(p.soTien)}, ${thuongDau(p.dienGiai)}. Lý do: ${lyDo}.`);
    nc.ghi(`Hủy phiếu ${p.so}`, { loai: 'phieu', id: p.id, lyDo: [lyDo, ghiChu].filter(Boolean).join('. '), truocSau: [`${q} ${p.chieu === 'thu' ? 'giảm' : 'tăng'} ${tien(p.soTien)}`, ...don.map((d) => `đơn ${d.gocSo} nợ lại ${tien(-d.soTien)}`)].join(', ') });
    return { id: p.id, so: p.so };
  },
});

// ---------- Hoàn tiền cho khách đã trả theo đơn
/** Số tiền thật và tiền cọc người này đã trả cho đơn, đã trừ các lần hoàn. */
export const daTraKhoan = (db: Db, khoanId: number): number =>
  -(db.select({ s: sql<number>`coalesce(sum(${congNo.soTien}), 0)` }).from(congNo).where(and(eq(congNo.khoanId, khoanId), inArray(congNo.loai, ['thu', 'tru_coc', 'hoan_tien']))).get()?.s ?? 0);

viec({
  duong: '/thu-chi/hoan-don',
  ten: 'Hoàn tiền cho khách',
  quyen: 'ca_hai',
  schema: QtHoanDon,
  lam: (nc, dl) => {
    const { db } = nc;
    const k = layKhoanThu(db, dl.khoanId);
    if (k.gocLoai !== 'don_ban') nc.loi('khoanId', 'Chọn đơn cần hoàn tiền');
    const da = daTraKhoan(db, k.id);
    if (dl.soTien > da) nc.loi('soTien', CAU_THU.hoanLon(Math.max(da, 0)));
    const q = layQuy(db, dl.quyId);
    if (!q?.hoatDong) nc.loi('quyId', 'Chọn quỹ trả tiền');
    else if (soDuQuy(db, q.id) < dl.soTien) nc.loi('quyId', CAU_THU.quyHet(q.ten, soDuQuy(db, q.id)));
    kiemMaGiaoDich(nc, dl.maGiaoDich, 'maGiaoDich');
    kiemAnh(nc, dl.tepIds, 'tepIds');
    nc.dungNeuLoi();
    const don = layDon(db, k.gocId);
    const ten = db.select().from(khach).where(eq(khach.id, k.khachId ?? 0)).get()?.ten ?? '';
    // Trả lại tiền thì khách nợ lại đúng số đó. Gara chịu thì bớt luôn khoản nợ ấy, lãi giảm theo.
    const { phieu, ct } = ghiSo(nc, {
      ngay: nc.homNay, oNgay: '', dienGiai: `Hoàn tiền đơn ${don.so} cho ${ten}: ${dl.lyDo}`, xeId: don.xeId, baoGiaId: don.baoGiaId,
      quy: [{ quyId: dl.quyId, soTien: -dl.soTien, nhom: 'hoan_tien', doiTuong: ten, maGiaoDich: dl.maGiaoDich, o: 'quyId' }],
      no: [{ khoanId: k.id, soTien: dl.soTien, loai: 'hoan_tien' }, ...(dl.aiChiu === 'gara' ? [{ khoanId: k.id, soTien: -dl.soTien, loai: 'giam_no' as const }] : [])],
    });
    if (dl.aiChiu === 'khach' && !k.hanTra) moLaiDonChuaThu(nc, [don.id]);
    ganTep(nc, dl.tepIds, 'phieu', ct.id, 'chung_tu');
    nc.canDuyet(`Hoàn ${tien(dl.soTien)} của đơn ${don.so} cho ${ten}. Lý do: ${dl.lyDo}.`);
    nc.ghi('Hoàn tiền cho khách', { loai: 'don_ban', id: don.id, truocSau: `${phieu[0]?.so}, trả lại ${ten} ${tien(dl.soTien)} từ ${q?.ten}. ${dl.aiChiu === 'gara' ? 'Gara chịu, lãi của đơn giảm theo' : `${ten} nợ lại số này`}`, lyDo: dl.lyDo });
    return { id: ct.id, so: phieu[0]?.so ?? '', don: don.so };
  },
});

/** Hủy lần thu tiền của một đơn. Đơn, hàng đã xuất và doanh thu giữ nguyên, đơn trở lại Chưa thu tiền. */
viec({
  duong: '/don-ban/huy-thu',
  ten: 'Hủy lần thu tiền',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const { db } = nc;
    const don = layDon(db, id);
    if (don.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', `${don.so} đã hủy rồi`);
    const phieu = db.select().from(phieuThuChi).where(and(eq(phieuThuChi.nguonLoai, 'don_ban'), eq(phieuThuChi.nguonId, id), eq(phieuThuChi.trangThai, 'da_ghi'))).all();
    const no = db.select().from(congNo).where(and(eq(congNo.ctLoai, 'don_ban'), eq(congNo.ctId, id), inArray(congNo.loai, ['thu', 'tru_coc', 'nhan_coc']))).all();
    if (!phieu.length && cong(no, (x) => x.soTien) === 0) throw new LoiNghiepVu('CHUA_THU', 'Đơn này chưa thu lần nào');
    const tra = db.select({ so: sql<string>`so` }).from(sql`tra_hang`).where(sql`don_ban_id = ${id} AND trang_thai = 'da_ghi'`).get();
    if (tra) nc.loi('id', `Đơn này đã có phiếu trả hàng ${tra.so}. Hủy phiếu đó trước.`);
    const ngay = phieu.map((p) => p.ngay).find((n) => daChot(db, n));
    if (ngay) nc.loi('id', CAU_THU.daChotHuy(ngay));
    nc.dungNeuLoi();
    huySo(nc, ctDon(don), { lyDo, o: 'id', chiPhanThu: true });
    db.update(khoanNo).set({ hanTra: null }).where(and(eq(khoanNo.gocLoai, 'don_ban'), eq(khoanNo.gocId, id), eq(khoanNo.so, 'phai_thu'))).run();
    db.update(donBan).set({ thuLuc: null }).where(eq(donBan.id, id)).run();
    const ke = phieu.map((p) => p.so).join(', ');
    nc.canDuyet(`Hủy lần thu tiền đơn ${don.so}${ke ? `, ${ke}` : ''}. Lý do: ${lyDo}.`);
    nc.ghi('Hủy lần thu tiền', { loai: 'don_ban', id, lyDo: [lyDo, ghiChu].filter(Boolean).join('. '), truocSau: `${don.so} trở lại Chưa thu tiền${ke ? `, ${ke} ghi Đã hủy` : ''}. ${phieu.map((p) => `${layQuy(db, p.quyId)?.ten} ${p.chieu === 'thu' ? 'giảm' : 'tăng'} ${tien(p.soTien)}`).join(', ')}` });
    return { id, so: don.so };
  },
});
