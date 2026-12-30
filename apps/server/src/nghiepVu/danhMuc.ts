import {
  boDau, CAU, cong, dinhDangSoLuong, dinhDangTien, ganGiong, MUC_NHOM, NHOM_CO_SAN, NHOM_CONG, QtCongTho, QtGoiMau, QtId, QtIdHoi, QtMatHang, QtNcc, QtNhom, QtQuyDoi, TEN_KHO, thanhTien, thangCua,
} from '@garapro/core';
import { and, asc, desc, eq, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { congNo, congTho, dongXe, donViQuyDoi, giaBan, goiMau, goiMauDong, khach, khoanNo, matHang, nhaCungCap, nhanVien, nhomThuChi, quy, soQuy, tenHangNcc, theKho, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import { KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { dsDonVi, quyTac } from './caiDat.ts';
import { chanXoa, dangDung, doiThanh } from './chung.ts';
import { giaBanHienTai } from './khoNoiBo.ts';
import { noCuaNcc } from './muaHang.ts';
import { daTungCo, nccGanNhat } from './muaHangXem.ts';

const tien = (n: number) => dinhDangTien(n);
const sl = (n: number) => dinhDangSoLuong(n);

/** Tồn theo từng kho của mọi mặt hàng, cộng từ thẻ kho. */
export function moiTon(db: Db): Map<number, { phu_tung: number; son_go: number; tong: number; nhap: number; xuat: number }> {
  const kq = new Map<number, { phu_tung: number; son_go: number; tong: number; nhap: number; xuat: number }>();
  // Dòng ngược của phiếu đã hủy trừ vào đúng cột nhập hoặc xuất của dòng gốc. Chuyển kho không tính là nhập hay xuất.
  const ds = db
    .select({
      id: theKho.matHangId,
      kho: theKho.kho,
      ton: sql<number>`sum(${theKho.soLuong})`,
      nhap: sql<number>`sum(CASE WHEN ${theKho.loai} <> 'chuyen' AND (${theKho.soLuong} > 0) = (${theKho.daoCua} IS NULL) THEN ${theKho.soLuong} ELSE 0 END)`,
      xuat: sql<number>`-sum(CASE WHEN ${theKho.loai} <> 'chuyen' AND (${theKho.soLuong} > 0) <> (${theKho.daoCua} IS NULL) THEN ${theKho.soLuong} ELSE 0 END)`,
    })
    .from(theKho)
    .groupBy(theKho.matHangId, theKho.kho)
    .all();
  for (const d of ds) {
    const c = kq.get(d.id) ?? { phu_tung: 0, son_go: 0, tong: 0, nhap: 0, xuat: 0 };
    c[d.kho] += d.ton;
    c.tong += d.ton;
    c.nhap += d.nhap;
    c.xuat += d.xuat;
    kq.set(d.id, c);
  }
  return kq;
}

export const moiSoDu = (db: Db): Map<number, number> => new Map(db.select({ id: soQuy.quyId, s: sql<number>`sum(${soQuy.soTien})` }).from(soQuy).groupBy(soQuy.quyId).all().map((d) => [d.id, d.s]));

/** Mọi danh sách để chọn trong form. Dữ liệu một gara đủ nhỏ để gửi một lần. */
xem({
  duong: '/danh-muc',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db, homNay }) => {
    const ton = moiTon(db);
    const gia = giaBanHienTai(db, homNay);
    const [tungCo, ncc] = [daTungCo(db), nccGanNhat(db)];
    const giu = new Map((db.$client.prepare('SELECT mat_hang_id id, sum(so_luong) s FROM giu_hang GROUP BY mat_hang_id').all() as { id: number; s: number }[]).map((d) => [d.id, d.s]));
    const du = moiSoDu(db);
    const dongGoi = db.select().from(goiMauDong).orderBy(asc(goiMauDong.id)).all();
    return {
      khach: db.select().from(khach).where(sql`${khach.gopVaoId} IS NULL`).orderBy(asc(khach.ten)).all(),
      xe: db.select().from(xe).orderBy(asc(xe.bienSo)).all(),
      dongXe: db.select().from(dongXe).orderBy(asc(dongXe.ten)).all().map((d) => d.ten),
      ncc: db.select().from(nhaCungCap).orderBy(asc(nhaCungCap.ten)).all(),
      matHang: db.select().from(matHang).orderBy(asc(matHang.ma)).all().map((m) => {
        const t = ton.get(m.id);
        return { ...m, giaBan: gia.get(m.id) ?? m.giaBan, tungCo: tungCo.has(m.id), nccId: ncc.get(m.id)?.nccId ?? null, ton: t?.tong ?? 0, tonKho: { phu_tung: t?.phu_tung ?? 0, son_go: t?.son_go ?? 0 }, nhap: t?.nhap ?? 0, xuat: t?.xuat ?? 0, giu: giu.get(m.id) ?? 0, giaTri: thanhTien(t?.tong ?? 0, m.giaVon) };
      }),
      quyDoi: db.select().from(donViQuyDoi).all(),
      congTho: db.select().from(congTho).orderBy(asc(congTho.ten)).all(),
      goiMau: db.select().from(goiMau).orderBy(asc(goiMau.ten)).all().map((g) => ({ ...g, dong: dongGoi.filter((d) => d.goiId === g.id) })),
      quy: db.select().from(quy).orderBy(asc(quy.id)).all().map((q) => ({ ...q, soDu: du.get(q.id) ?? 0 })),
      nhom: db.select().from(nhomThuChi).orderBy(asc(nhomThuChi.id)).all(),
      nhanVien: db.select({ id: nhanVien.id, ten: nhanVien.ten, viTri: nhanVien.viTri, hoatDong: nhanVien.hoatDong }).from(nhanVien).orderBy(asc(nhanVien.id)).all(),
      donVi: dsDonVi(db),
      quyTac: quyTac(db),
    };
  },
});

// ---------- Nhà cung cấp
const noNcc = (db: Db) =>
  db
    .select({ khoanId: khoanNo.id, nccId: khoanNo.nccId, gocSo: khoanNo.gocSo, gocLoai: khoanNo.gocLoai, ngay: khoanNo.ngay, hanTra: khoanNo.hanTra, dienGiai: khoanNo.dienGiai, con: sql<number>`coalesce(sum(${congNo.soTien}), 0)`, tong: sql<number>`coalesce(sum(CASE WHEN ${congNo.soTien} > 0 AND ${congNo.daoCua} IS NULL THEN ${congNo.soTien} ELSE 0 END), 0)` })
    .from(khoanNo)
    .innerJoin(congNo, eq(congNo.khoanId, khoanNo.id))
    .where(eq(khoanNo.so, 'phai_tra'))
    .groupBy(khoanNo.id)
    .orderBy(asc(khoanNo.hanTra), asc(khoanNo.id))
    .all();

viec({
  duong: '/ncc/luu',
  ten: 'Lưu nhà cung cấp',
  quyen: 'ca_hai',
  schema: QtNcc,
  lam: (nc, { id, ...dl }) => {
    if (dl.maSoThue) {
      const trung = nc.db.select().from(nhaCungCap).where(and(eq(nhaCungCap.maSoThue, dl.maSoThue), ne(nhaCungCap.id, id ?? 0))).get();
      if (trung) nc.loi('maSoThue', CAU.trungMst(trung.ten));
    }
    nc.dungNeuLoi();
    if (!id) {
      const moi = nc.db.insert(nhaCungCap).values({ ...dl, taoLuc: nc.luc }).returning().get();
      nc.ghi('Thêm nhà cung cấp', { loai: 'nha_cung_cap', id: moi.id, truocSau: dl.ten });
      return { id: moi.id };
    }
    const cu = nc.db.select().from(nhaCungCap).where(eq(nhaCungCap.id, id)).get();
    if (!cu) throw khongCo('nhà cung cấp này');
    nc.db.update(nhaCungCap).set(dl).where(eq(nhaCungCap.id, id)).run();
    const doi = doiThanh(cu, dl, { ten: 'tên', maSoThue: 'mã số thuế', dienThoai: 'điện thoại', email: 'email', nhomHang: ['nhóm hàng', (v: string[]) => v.join(' và ')], soNgayNo: 'số ngày cho nợ', hanMucNo: ['hạn mức nợ', tien], nganHang: 'ngân hàng', soTaiKhoan: 'số tài khoản', hoatDong: 'đang dùng' });
    nc.ghi('Sửa nhà cung cấp', { loai: 'nha_cung_cap', id, truocSau: `${cu.ten}: ${doi || 'không đổi gì'}` });
    return { id };
  },
});

viec({
  duong: '/ncc/xoa',
  ten: 'Xóa nhà cung cấp',
  quyen: 'ca_hai',
  schema: QtId,
  lam: (nc, { id }) => {
    const cu = nc.db.select().from(nhaCungCap).where(eq(nhaCungCap.id, id)).get();
    if (!cu) throw khongCo('nhà cung cấp này');
    const no = noNcc(nc.db).filter((k) => k.nccId === id && k.con > 0);
    if (no.length) chanXoa(cu.ten, `Gara còn nợ nhà cung cấp này ${tien(cong(no, (k) => k.con))}, ${no.length} phiếu.`, 'Nếu không mua nữa');
    if (dangDung(nc.db, 'nha_cung_cap', id)) chanXoa(cu.ten, 'Nhà cung cấp này đã có phiếu.', 'Nếu không mua nữa');
    nc.db.delete(nhaCungCap).where(eq(nhaCungCap.id, id)).run();
    nc.ghi('Xóa nhà cung cấp', { loai: 'nha_cung_cap', id, truocSau: cu.ten });
  },
});

xem({
  duong: '/ncc',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db }) => {
    const no = noNcc(db);
    return db.select().from(nhaCungCap).orderBy(asc(nhaCungCap.ten)).all().map((n) => {
      const cua = no.filter((k) => k.nccId === n.id && k.con > 0);
      return { ...n, traTruoc: noCuaNcc(db, n.id, 'tra_truoc'), dangNo: cong(cua, (k) => k.con), soPhieuNo: cua.length, hanGanNhat: cua.find((k) => k.hanTra)?.hanTra ?? null };
    });
  },
});

xem({
  duong: '/ncc/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db, homNay }, { id }) => {
    const n = db.select().from(nhaCungCap).where(eq(nhaCungCap.id, id)).get();
    if (!n) throw khongCo('nhà cung cấp này');
    const no = noNcc(db).filter((k) => k.nccId === id);
    const conNo = no.filter((k) => k.con > 0);
    const muaThang = db
      .select({ s: sql<number>`coalesce(sum(${congNo.soTien}), 0)` })
      .from(congNo)
      .innerJoin(khoanNo, eq(khoanNo.id, congNo.khoanId))
      .where(and(eq(khoanNo.nccId, id), sql`${congNo.loai} IN ('mua', 'van_chuyen')`, sql`substr(${congNo.ngay}, 1, 7) = ${thangCua(homNay)}`))
      .get()?.s;
    return {
      ncc: n,
      dangNo: cong(conNo, (k) => k.con),
      no: conNo,
      hanGanNhat: conNo.find((k) => k.hanTra) ?? null,
      muaThang: muaThang ?? 0,
      tenHang: db.select({ id: tenHangNcc.id, ten: tenHangNcc.ten, ma: matHang.ma }).from(tenHangNcc).innerJoin(matHang, eq(matHang.id, tenHangNcc.matHangId)).where(eq(tenHangNcc.nccId, id)).orderBy(asc(matHang.ma)).all(),
    };
  },
});

// ---------- Mặt hàng
viec({
  duong: '/mat-hang/luu',
  ten: 'Lưu mặt hàng',
  quyen: 'ca_hai',
  schema: QtMatHang,
  lam: (nc, { id, ...dl }) => {
    const { db } = nc;
    const moi = db.select().from(matHang).all();
    const trung = moi.find((m) => m.ma === dl.ma && m.id !== id);
    if (trung) nc.loi('ma', CAU.trungMa(trung));
    const giong = trung ? undefined : moi.find((m) => m.id !== id && m.hoatDong && ganGiong(m.ten, dl.ten));
    const goc = id ? moi.find((m) => m.id === id) : undefined;
    const giaDaDoi = goc ? giaBanHienTai(db, nc.homNay).get(goc.id) : undefined;
    const cu = goc && { ...goc, giaBan: giaDaDoi ?? goc.giaBan };
    if (id && !cu) throw khongCo('mặt hàng này');
    if (giong && giong.ten !== cu?.ten && cu?.ten !== dl.ten) nc.canhBao({ ma: 'GAN_GIONG', tieuDe: 'Có hàng gần giống', noiDung: `Kho đang có ${giong.ma}, ${giong.ten}. Kiểm tra lại để khỏi tạo hai mã cho một món.`, ngan: CAU.ganGiong(giong), o: 'ten', nutTiep: 'Vẫn lưu', nutLui: 'Sửa lại' });
    if (dl.giaBan < dl.giaVon && dl.giaBan !== cu?.giaBan) nc.canhBao({ ma: 'BAN_LO', tieuDe: 'Giá bán thấp hơn giá vốn', noiDung: `${dl.ten || dl.ma}: bán ${tien(dl.giaBan)}, vốn ${tien(dl.giaVon)}, lỗ ${tien(dl.giaVon - dl.giaBan)} mỗi ${dl.dvt.toLowerCase()}.`, ngan: CAU.banLo, o: 'giaBan', nutTiep: 'Vẫn lưu giá này', nutLui: 'Sửa giá' });
    if (cu && dangDung(db, 'mat_hang', cu.id, ['ten_hang_ncc', 'goi_mau_dong', 'gia_ban'])) {
      if (dl.dvt !== cu.dvt) nc.loi('dvt', 'Đã có phiếu thì không đổi được');
      if (dl.kho !== cu.kho) nc.loi('kho', 'Đã có phiếu thì không đổi được. Dùng Chuyển kho.');
      if (dl.giaVon !== cu.giaVon) nc.loi('giaVon', 'Không sửa tay được');
    }
    nc.dungNeuLoi();
    if (!cu) {
      const m = db.insert(matHang).values({ ...dl, giaVonDau: dl.giaVon, taoLuc: nc.luc }).returning().get();
      nc.ghi('Thêm mặt hàng', { loai: 'mat_hang', id: m.id, truocSau: `${m.ma}, ${m.ten}, giá vốn ${tien(m.giaVon)}, giá bán ${tien(m.giaBan)}` });
      return { id: m.id };
    }
    db.update(matHang).set({ ...dl, ...(dl.giaVon !== cu.giaVon ? { giaVonDau: dl.giaVon } : {}) }).where(eq(matHang.id, cu.id)).run();
    // Món đã có lịch đổi giá thì giá sửa ở đây cũng là một lần đổi, tính từ hôm nay.
    if (giaDaDoi !== undefined && dl.giaBan !== giaDaDoi) db.insert(giaBan).values({ matHangId: cu.id, gia: dl.giaBan, tuNgay: nc.homNay, nguoiId: nc.nguoi.id, luc: nc.luc }).run();
    const doi = doiThanh(cu, dl, { ma: 'mã', ten: 'tên', kho: ['kho', (v: keyof typeof TEN_KHO) => TEN_KHO[v]], dvt: 'đơn vị', giaVon: ['giá vốn', tien], giaBan: ['giá bán', tien], tonToiThieu: ['tồn tối thiểu', sl], viTri: 'vị trí', hoatDong: 'đang dùng' });
    nc.ghi('Sửa mặt hàng', { loai: 'mat_hang', id: cu.id, truocSau: `${cu.ma}: ${doi || 'không đổi gì'}` });
    return { id: cu.id };
  },
});

viec({
  duong: '/mat-hang/xoa',
  ten: 'Xóa mặt hàng',
  quyen: 'ca_hai',
  schema: QtId,
  lam: (nc, { id }) => {
    const cu = nc.db.select().from(matHang).where(eq(matHang.id, id)).get();
    if (!cu) throw khongCo('mặt hàng này');
    if (dangDung(nc.db, 'mat_hang', id, ['gia_ban'])) chanXoa(`${cu.ma}, ${cu.ten}`, 'Mặt hàng này đã có trong phiếu.');
    nc.db.delete(giaBan).where(eq(giaBan.matHangId, id)).run();
    nc.db.delete(matHang).where(eq(matHang.id, id)).run();
    nc.ghi('Xóa mặt hàng', { loai: 'mat_hang', id, truocSau: `${cu.ma}, ${cu.ten}` });
  },
});

viec({
  duong: '/mat-hang/quy-doi',
  ten: 'Lưu cách đổi đơn vị',
  quyen: 'ca_hai',
  schema: QtQuyDoi,
  lam: (nc, dl) => {
    const m = nc.db.select().from(matHang).where(eq(matHang.id, dl.matHangId)).get();
    if (!m) throw khongCo('mặt hàng này');
    if (dl.dvtMua.toLowerCase() === m.dvt.toLowerCase()) nc.loi('dvtMua', CAU.khacDvt);
    // Giá một đơn vị kho = giá một can ÷ số lít trong can.
    const mot = Math.round((dl.giaMua * 1000) / dl.heSo);
    const nguong = quyTac(nc.db).lechGiaNhap;
    if (m.giaVon > 0 && Math.abs(mot - m.giaVon) * 10_000 > m.giaVon * nguong) {
      const cau = CAU.giaMot(mot, m.dvt, m.giaVon);
      nc.canhBao({ ma: 'LECH_GIA', tieuDe: 'Giá mua khác nhiều so với lần trước', noiDung: `${cau}. Kiểm tra lại số ${m.dvt.toLowerCase()} trong một ${dl.dvtMua.toLowerCase()} và giá mua.`, ngan: cau, o: 'giaMua', nutTiep: 'Giá đúng, lưu tiếp', nutLui: 'Sửa giá' });
    }
    nc.dungNeuLoi();
    const cu = nc.db.select().from(donViQuyDoi).where(and(eq(donViQuyDoi.matHangId, m.id), eq(donViQuyDoi.dvtMua, dl.dvtMua))).get();
    nc.db.insert(donViQuyDoi).values(dl).onConflictDoUpdate({ target: [donViQuyDoi.matHangId, donViQuyDoi.dvtMua], set: { heSo: dl.heSo, giaMua: dl.giaMua } }).run();
    const viet = (d: { heSo: number; giaMua: number }) => `1 ${dl.dvtMua.toLowerCase()} bằng ${sl(d.heSo)} ${m.dvt.toLowerCase()}, giá ${tien(d.giaMua)}`;
    nc.ghi('Lưu cách đổi đơn vị', { loai: 'mat_hang', id: m.id, truocSau: `${m.ma}: ${cu ? `${viet(cu)} thành ` : ''}${viet(dl)}` });
    return { giaMot: mot };
  },
});

// ---------- Công thợ
viec({
  duong: '/cong-tho/luu',
  ten: 'Lưu công việc',
  quyen: 'ca_hai',
  schema: QtCongTho,
  lam: (nc, { id, ...dl }) => {
    const { db } = nc;
    const trung = db.select().from(congTho).all().find((c) => c.id !== id && boDau(c.ten) === boDau(dl.ten));
    if (trung) nc.loi('ten', CAU.trungViec(trung.donGia));
    nc.dungNeuLoi();
    if (!id) {
      const c = db.insert(congTho).values(dl).returning().get();
      nc.ghi('Thêm việc vào bảng giá công', { loai: 'cong_tho', id: c.id, truocSau: `${c.ten}, ${tien(c.donGia)}` });
      return { id: c.id };
    }
    const cu = db.select().from(congTho).where(eq(congTho.id, id)).get();
    if (!cu) throw khongCo('việc này');
    db.update(congTho).set(dl).where(eq(congTho.id, id)).run();
    nc.ghi('Sửa bảng giá công', { loai: 'cong_tho', id, truocSau: `${cu.ten}: ${doiThanh(cu, dl, { ten: 'tên', nhom: ['nhóm', (v: keyof typeof NHOM_CONG) => NHOM_CONG[v]], donGia: ['đơn giá', tien], baoHanhThang: 'số tháng bảo hành', hoatDong: 'đang dùng' }) || 'không đổi gì'}` });
    return { id };
  },
});

// ---------- Gói mẫu
viec({
  duong: '/goi-mau/luu',
  ten: 'Lưu gói mẫu',
  quyen: 'ca_hai',
  schema: QtGoiMau,
  lam: (nc, { id, dong, ...dl }) => {
    const { db } = nc;
    const trung = db.select().from(goiMau).all().find((g) => g.id !== id && boDau(g.ten) === boDau(dl.ten));
    if (trung) nc.loi('ten', CAU.trungGoi);
    const day = dong.map((d, i) => {
      const goc = d.loai === 'hang_hoa' ? db.select().from(matHang).where(eq(matHang.id, d.matHangId as number)).get() : d.congThoId ? db.select().from(congTho).where(eq(congTho.id, d.congThoId)).get() : undefined;
      if (!goc && (d.loai === 'hang_hoa' || d.congThoId)) nc.loi(`dong.${i}.${d.loai === 'hang_hoa' ? 'matHangId' : 'congThoId'}`, 'Không còn mục này, chọn lại');
      return { ...d, ten: goc?.ten ?? d.ten, congThoId: d.loai === 'dich_vu' ? d.congThoId : null, matHangId: d.loai === 'hang_hoa' ? d.matHangId : null };
    });
    nc.dungNeuLoi();
    let goiId = id;
    if (goiId) {
      if (!db.select().from(goiMau).where(eq(goiMau.id, goiId)).get()) throw khongCo('gói này');
      db.update(goiMau).set(dl).where(eq(goiMau.id, goiId)).run();
      db.delete(goiMauDong).where(eq(goiMauDong.goiId, goiId)).run();
    } else goiId = db.insert(goiMau).values(dl).returning().get().id;
    for (const d of day) db.insert(goiMauDong).values({ ...d, goiId }).run();
    nc.ghi(id ? 'Sửa gói mẫu' : 'Thêm gói mẫu', { loai: 'goi_mau', id: goiId, truocSau: `${dl.ten}, ${day.length} dòng, ${tien(cong(day, (d) => thanhTien(d.soLuong, d.donGia)))}` });
    return { id: goiId };
  },
});

for (const [duong, bang, ten, loai] of [['/cong-tho/xoa', congTho, 'việc này', 'cong_tho'], ['/goi-mau/xoa', goiMau, 'gói này', 'goi_mau']] as const) {
  viec({
    duong,
    ten: `Xóa ${ten}`,
    quyen: 'ca_hai',
    schema: QtId,
    lam: (nc, { id }) => {
      const cu = nc.db.select().from(bang).where(eq(bang.id, id)).get();
      if (!cu) throw khongCo(ten);
      if (dangDung(nc.db, loai, id, loai === 'goi_mau' ? ['goi_mau_dong'] : [])) chanXoa(cu.ten, 'Đã có phiếu hoặc gói dùng mục này.');
      if (loai === 'goi_mau') nc.db.delete(goiMauDong).where(eq(goiMauDong.goiId, id)).run();
      nc.db.delete(bang).where(eq(bang.id, id)).run();
      nc.ghi(`Xóa ${ten.replace(' này', '')}`, { loai, id, truocSau: cu.ten });
    },
  });
}

// ---------- Nhóm thu chi
viec({
  duong: '/nhom/luu',
  ten: 'Lưu nhóm thu chi',
  quyen: 'chu_gara',
  schema: QtNhom,
  lam: (nc, { id, ...dl }) => {
    const { db } = nc;
    const trung = db.select().from(nhomThuChi).all().find((n) => n.id !== id && boDau(n.ten) === boDau(dl.ten));
    if (trung) nc.loi('ten', CAU.trungNhom);
    const cu = id ? db.select().from(nhomThuChi).where(eq(nhomThuChi.id, id)).get() : undefined;
    if (id && !cu) throw khongCo('nhóm này');
    if (cu?.ma && NHOM_CO_SAN.includes(cu.ma)) throw new LoiNghiepVu('CO_SAN', 'Nhóm này có sẵn, phần mềm tự dùng nên không sửa được');
    if (cu && cu.chieu !== dl.chieu && dangDung(db, 'nhom_thu_chi', cu.id)) nc.loi('chieu', 'Đang có phiếu dùng nhóm này.');
    nc.dungNeuLoi();
    if (!cu) {
      const n = db.insert(nhomThuChi).values(dl).returning().get();
      nc.ghi('Thêm nhóm thu chi', { loai: 'nhom_thu_chi', id: n.id, truocSau: `${n.ten}, ${n.chieu}, ${MUC_NHOM[n.mucBaoCao].toLowerCase()}` });
      return { id: n.id };
    }
    db.update(nhomThuChi).set(dl).where(eq(nhomThuChi.id, cu.id)).run();
    nc.ghi('Sửa nhóm thu chi', { loai: 'nhom_thu_chi', id: cu.id, truocSau: `${cu.ten}: ${doiThanh(cu, dl, { ten: 'tên', chieu: 'loại', mucBaoCao: ['trong báo cáo', (v: keyof typeof MUC_NHOM) => MUC_NHOM[v]], viDu: 'ví dụ', hoatDong: 'đang dùng' }) || 'không đổi gì'}` });
    return { id: cu.id };
  },
});

xem({
  duong: '/nhom',
  quyen: 'ca_hai',
  hoi: z.object({ thang: z.string().regex(/^\d{4}-\d{2}$/) }),
  lam: ({ db }, { thang }) => {
    // Cộng theo từng khoản trong sổ quỹ, vì một phiếu có thể chia cho nhiều nhóm. Phiếu đã hủy không cộng.
    const p = db
      .select({ nhomId: soQuy.nhomId, so: sql<number>`count(DISTINCT ${soQuy.phieuId})`, tien: sql<number>`sum(abs(${soQuy.soTien}))` })
      .from(soQuy)
      .where(and(sql`${soQuy.nhomId} IS NOT NULL`, sql`substr(${soQuy.ngay}, 1, 7) = ${thang}`, sql`${soQuy.daoCua} IS NULL`, sql`NOT EXISTS (SELECT 1 FROM so_quy d WHERE d.dao_cua = ${soQuy.id})`))
      .groupBy(soQuy.nhomId)
      .all();
    const m = new Map(p.map((d) => [d.nhomId, d]));
    return db.select().from(nhomThuChi).orderBy(asc(nhomThuChi.chieu), desc(nhomThuChi.mucBaoCao), asc(nhomThuChi.id)).all().map((n) => ({ ...n, coSan: n.ma !== null && NHOM_CO_SAN.includes(n.ma), soPhieu: m.get(n.id)?.so ?? 0, soTien: m.get(n.id)?.tien ?? 0 }));
  },
});
