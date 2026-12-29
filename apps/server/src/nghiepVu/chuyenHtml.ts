import { createHash } from 'node:crypto';
import { CAU_DU_LIEU, dinhDangLuc, dinhDangTien, docHtml, giaBanGoiY, gonTenHang, type KetQuaHtml, NGAN_HANG, type NoHtml, QtChuyenHtml, type SoHienTai, soVoiHtml, type SuaHtml, tongHtml } from '@garapro/core';
import { desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { chuXe, dongXe, khach, khoanNo, lanChuyen, matHang, nhaCungCap, nhanVien, phieuCu, quy, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { LoiNghiepVu, LoiO } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec, xem } from '../khung/viec.ts';
import { quyTac } from './caiDat.ts';
import { type ChungTu, ghiSo, huySo, moKhoan } from './ghiSo.ts';
import { moiSoDu, moiTon } from './danhMuc.ts';
import { kiemNgay } from './ngaySo.ts';

const tien = dinhDangTien;
export function docNoiDung(noiDung: string, sua: SuaHtml): KetQuaHtml {
  let goc: unknown;
  try {
    goc = JSON.parse(noiDung.replace(/^\uFEFF/, ''));
  } catch {
    throw new LoiO({ tep: CAU_DU_LIEU.saiCauTruc });
  }
  const k = docHtml(goc, sua);
  if (!k) throw new LoiO({ tep: CAU_DU_LIEU.saiCauTruc });
  return k;
}

const lanDangDung = (db: Db) => db.select().from(lanChuyen).where(eq(lanChuyen.trangThai, 'dang_dung')).orderBy(desc(lanChuyen.id)).get();
const khoaCt = (c: ChungTu) => `${c.loai}:${c.id}`;
/** Chứng từ còn hiệu lực trong ba sổ, không tính cái đã hủy. */
const conHieuLuc = (db: Db): ChungTu[] =>
  db.$client.prepare(`SELECT DISTINCT loai, id, so FROM (${['so_quy', 'the_kho', 'cong_no'].map((b) => `SELECT s.ct_loai loai, s.ct_id id, s.ct_so so FROM ${b} s WHERE s.dao_cua IS NULL AND NOT EXISTS (SELECT 1 FROM ${b} d WHERE d.dao_cua = s.id)`).join(' UNION ALL ')})`).all() as ChungTu[];
/** Phiếu đã ghi vào sổ mà không phải số đầu kỳ của lần chuyển trước. Có thì không thay được, vì các phiếu đó đã dùng số cũ. */
function phieuKhac(db: Db, tru: readonly ChungTu[]): string[] {
  const bo = new Set(tru.map(khoaCt));
  return conHieuLuc(db).filter((c) => !bo.has(khoaCt(c))).map((c) => c.so);
}

/** Số đang có trong phần mềm, viết cùng kiểu với bản cũ để so. */
export function soHienTai(db: Db): SoHienTai {
  const [du, ton] = [moiSoDu(db), moiTon(db)];
  const no = (so: string) => (db.$client.prepare(`SELECT coalesce(k.ten, n.ten, '') ten, sum(c.so_tien) soTien FROM khoan_no o JOIN cong_no c ON c.khoan_id = o.id LEFT JOIN khach k ON k.id = o.khach_id LEFT JOIN nha_cung_cap n ON n.id = o.ncc_id WHERE o.so = ? GROUP BY o.khach_id, o.ncc_id HAVING soTien <> 0`).all(so) as { ten: string; soTien: number }[]);
  return {
    quy: db.select().from(quy).all().map((q) => ({ ten: q.ten, soDu: du.get(q.id) ?? 0 })), hang: db.select().from(matHang).all().map((m) => ({ ma: m.ma, ten: m.ten, ton: ton.get(m.id)?.tong ?? 0 })),
    phaiThu: no('phai_thu'), phaiTra: no('phai_tra'),
  };
}
export function tomTatHtml(db: Db, k: KetQuaHtml) {
  const cu = lanDangDung(db);
  return { muc: k.muc, tong: tongHtml(k), quy: k.quy, tamUng: k.nhanVien.filter((n) => n.tamUng > 0).map((n) => ({ ten: n.ten, soTien: n.tamUng })), soNhanVien: k.nhanVien.length, daChuyen: cu ? { luc: cu.luc, nguoi: cu.nguoi, tenTep: cu.tenTep } : null, phieuKhac: phieuKhac(db, cu?.chungTu ?? []).slice(0, 3) };
}

viec({
  duong: '/chuyen-html',
  ten: 'Chuyển dữ liệu từ bản HTML cũ',
  quyen: 'chu_gara',
  schema: QtChuyenHtml,
  toiDa: 24 * 1024 * 1024,
  lam: (nc, { noiDung, sua, tenTep, ngay }) => {
    const { db } = nc;
    const k = docNoiDung(noiDung, sua);
    for (const l of k.muc.flatMap((m) => m.loi)) nc.loi(l.khoa, l.cau);
    kiemNgay(nc, ngay);
    nc.dungNeuLoi();
    const cu = lanDangDung(db);
    const khac = phieuKhac(db, cu?.chungTu ?? []);
    if (khac.length) {
      throw new LoiNghiepVu('DA_CO_PHIEU', `Phần mềm đã có ${khac.length} chứng từ khác, ví dụ ${khac.slice(0, 3).join(', ')}. Chuyển vào nữa thì số bị cộng hai lần. Khôi phục bản sao lưu lúc chưa nhập gì, rồi chuyển lại.`, { tieuDe: 'Chưa chuyển được' });
    }
    if (cu) {
      nc.canhBao({ ma: `THAY_${cu.id}`, tieuDe: CAU_DU_LIEU.daCoDuLieu, noiDung: `${cu.nguoi} đã chuyển file ${cu.tenTep} lúc ${dinhDangLuc(cu.luc)}. Số đầu kỳ cũ được bỏ đi rồi thay bằng số trong file này, không cộng thêm.`, nutTiep: 'Thay thế', nutLui: 'Giữ số cũ' });
      // Khoản nào đã hủy tay từ trước thì thôi, không hủy lần nữa.
      const con = new Set(conHieuLuc(db).map(khoaCt));
      for (const ct of cu.chungTu) if (con.has(khoaCt(ct))) huySo(nc, ct, { lyDo: 'Chuyển lại dữ liệu từ bản HTML' });
      db.update(lanChuyen).set({ trangThai: 'da_thay' }).where(eq(lanChuyen.id, cu.id)).run();
      db.delete(phieuCu).where(eq(phieuCu.lanId, cu.id)).run();
    }
    const lan = db.insert(lanChuyen).values({ luc: nc.luc, nguoiId: nc.nguoi.id, nguoi: nc.nguoi.ten, tenTep, bam: createHash('sha256').update(noiDung).digest('hex'), ngay, trangThai: 'dang_dung', chungTu: [], tong: tongHtml(k) }).returning().get();
    const chungTu = ghiSoDauKy(nc, k, ngay);
    db.update(lanChuyen).set({ chungTu }).where(eq(lanChuyen.id, lan.id)).run();
    for (const p of k.phieu) db.insert(phieuCu).values({ ...p, lanId: lan.id }).run();
    kiemKhop(db, k);
    const t = tongHtml(k);
    nc.ghi('Chuyển dữ liệu từ bản HTML cũ', { truocSau: `${tenTep}: quỹ ${tien(t.quy)}, ${t.soMon} mặt hàng còn tồn, khách nợ ${tien(t.phaiThu)}, nợ nhà cung cấp ${tien(t.phaiTra)}, ${k.phieu.length} phiếu cũ để tra cứu${cu ? '. Đã thay lần chuyển trước' : ''}` });
    return { ...t, soPhieuCu: k.phieu.length, soNhanVien: k.nhanVien.length };
  },
});

/** Ghi xong thì cộng lại từ sổ. Lệch dù một đồng thì trả lại toàn bộ, không để số sai lọt vào. */
function kiemKhop(db: Db, k: KetQuaHtml): void {
  const s = soVoiHtml(k, soHienTai(db));
  const lech = [s.quy.lech.length && `Số dư lệch ${s.quy.lech.length} quỹ`, s.kho.lech.length && CAU_DU_LIEU.lechKho(s.kho.lech.length), s.phaiThu.lech.length && `Nợ của ${s.phaiThu.lech.length} khách bị lệch`, s.phaiTra.lech.length && `Nợ ${s.phaiTra.lech.length} nhà cung cấp bị lệch`].filter(Boolean);
  if (lech.length) throw new LoiNghiepVu('LECH', `${lech.join('. ')}. Chưa chuyển gì.`, { tieuDe: 'Số không khớp bản cũ' });
}

function ghiSoDauKy(nc: NguCanh, k: KetQuaHtml, ngay: string): ChungTu[] {
  const { db } = nc;
  const chungTu: ChungTu[] = [];
  const ghi = (ct: ChungTu, p: Omit<Parameters<typeof ghiSo>[1], 'ct' | 'ngay'>) => { ghiSo(nc, { ct, ngay, ...p }); chungTu.push(ct); };

  for (const q of k.quy) {
    const co = db.select().from(quy).all().find((x) => gonTenHang(x.ten) === gonTenHang(q.ten));
    const id = (co ?? db.insert(quy).values({ ten: q.ten, loai: q.loai, nganHang: q.loai === 'ngan_hang' && q.ten in NGAN_HANG ? q.ten : null }).returning().get()).id;
    if (q.soDu > 0) ghi({ loai: 'so_du_dau', id, so: 'Số dư đầu' }, { dienGiai: `Số dư chuyển từ bản HTML, ${q.ten}`, quy: [{ quyId: id, soTien: q.soDu, nhom: null }] });
  }

  const heSo = quyTac(db).heSoGiaBan;
  for (const h of k.hang) {
    const cot = { ten: h.ten, kho: h.kho, dvt: h.dvt, giaVon: h.giaVon, giaVonDau: h.giaVon, hoatDong: true };
    const co = db.select().from(matHang).where(eq(matHang.ma, h.ma)).get();
    const m = co ? db.update(matHang).set(cot).where(eq(matHang.id, co.id)).returning().get() : db.insert(matHang).values({ ...cot, ma: h.ma, giaBan: h.giaBan ?? giaBanGoiY(h.giaVon, heSo), taoLuc: nc.luc }).returning().get();
    if (h.ton > 0) ghi({ loai: 'ton_dau', id: m.id, so: 'Tồn đầu' }, { dienGiai: 'Tồn kho chuyển từ bản HTML', kho: [{ matHangId: m.id, kho: m.kho, soLuong: h.ton, giaVon: h.giaVon, loai: 'dau_ky' }] });
  }

  const layNcc = (ten: string): number => {
    const co = db.select().from(nhaCungCap).all().find((n) => gonTenHang(n.ten) === gonTenHang(ten));
    // Bản cũ không ghi điện thoại nhà cung cấp. Để trống, lần sửa đầu tiên phần mềm sẽ bắt nhập.
    return (co ?? db.insert(nhaCungCap).values({ ten: ten.slice(0, 120), dienThoai: '', nhomHang: [], soNgayNo: 30, taoLuc: nc.luc }).returning().get()).id;
  };
  for (const ten of k.ncc) layNcc(ten);
  const layKhach = (ten: string, loai: 'le' | 'cong_ty_bh'): number => {
    const co = db.select().from(khach).where(sql`${khach.gopVaoId} IS NULL`).all().find((x) => x.loai === loai && gonTenHang(x.ten) === gonTenHang(ten));
    return (co ?? db.insert(khach).values({ ten: ten.slice(0, 120), loai, taoLuc: nc.luc }).returning().get()).id;
  };
  for (const x of k.xe) {
    if (!db.select().from(dongXe).where(eq(dongXe.ten, x.dongXe)).get()) db.insert(dongXe).values({ ten: x.dongXe }).run();
    if (db.select().from(xe).where(eq(xe.bienSo, x.bienSo)).get()) continue;
    const khachId = layKhach(x.ten, 'le');
    const moi = db.insert(xe).values({ bienSo: x.bienSo, dongXe: x.dongXe, khachId, taoLuc: nc.luc }).returning().get();
    db.insert(chuXe).values({ xeId: moi.id, khachId, tuNgay: ngay }).run();
  }

  const mo = (n: NoHtml, so: 'phai_thu' | 'phai_tra') => {
    const x = n.bienSo ? db.select().from(xe).where(eq(xe.bienSo, n.bienSo)).get() : undefined;
    const dienGiai = [n.noiDung, n.bienSo && !x ? `xe ${n.bienSo}` : ''].filter(Boolean).join(', ').slice(0, 300);
    const khoanId = moKhoan(nc, { so, khachId: so === 'phai_thu' ? layKhach(n.ten, n.laBaoHiem ? 'cong_ty_bh' : 'le') : null, nccId: so === 'phai_tra' ? layNcc(n.ten) : null, gocLoai: 'no_dau', gocId: 0, gocSo: `${n.so} cũ`, ngay: n.ngay && n.ngay <= ngay ? n.ngay : ngay, hanTra: null, xeId: x?.id ?? null, dienGiai });
    db.update(khoanNo).set({ gocId: khoanId }).where(eq(khoanNo.id, khoanId)).run();
    ghi({ loai: 'no_dau', id: khoanId, so: `${n.so} cũ` }, { dienGiai: `Nợ chuyển từ bản HTML, ${n.so}`, xeId: x?.id, no: [{ khoanId, soTien: n.soTien, loai: 'dau_ky' }] });
  };
  for (const n of k.phaiThu) mo(n, 'phai_thu');
  for (const n of k.phaiTra) mo(n, 'phai_tra');

  for (const n of k.nhanVien) if (!db.select().from(nhanVien).all().some((x) => gonTenHang(x.ten) === gonTenHang(n.ten))) db.insert(nhanVien).values({ ten: n.ten.slice(0, 120), viTri: n.viTri, dienThoai: n.dienThoai, taoLuc: nc.luc }).run();
  return chungTu;
}

/** Tra cứu phiếu của bản cũ. */
xem({
  duong: '/chuyen-html/phieu-cu',
  quyen: 'ca_hai',
  hoi: z.object({ loai: z.enum(['quy', 'mua', 'ban', 'bao_gia']).optional() }),
  lam: ({ db }, { loai }) => {
    const l = lanDangDung(db);
    return { lan: l ? { luc: l.luc, nguoi: l.nguoi, tenTep: l.tenTep, ngay: l.ngay, tong: l.tong } : null, ds: l ? db.select().from(phieuCu).where(sql`${phieuCu.lanId} = ${l.id} ${loai ? sql`AND ${phieuCu.loai} = ${loai}` : sql``}`).orderBy(desc(phieuCu.ngay), desc(phieuCu.id)).limit(5000).all() : [] };
  },
});
