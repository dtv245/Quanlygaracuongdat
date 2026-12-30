import {
  CAU, CAU_HOA_DON, chuanHoaDon, congNgay, dienTuHoaDon, dinhDangNgayNgan, dinhDangTien, gonTenHang, type HoaDonDoc, type HoaDonDien, lechTongHoaDon, loiTheoO, ngayCua,
  QtBoHoaDon, QtId, QtIdHoi, QtNhanTep, QtNhapHoaDon, QtThayAnh, soDaSua, taoQtHoaDonVao, thang, tienDongHoaDon, THIEU_HOA_DON,
} from '@garapro/core';
import { and, asc, desc, eq, inArray, isNull, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { donViQuyDoi, hoaDonVao, matHang, nguoiDung, nhaCungCap, phieuMua, quy, tenHangNcc, tepDinhKem } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { KHONG_CO_DL, taiVe, viec, xem } from '../khung/viec.ts';
import { taoZip } from '../khung/zip.ts';
import { dsDonVi, quyTac } from './caiDat.ts';
import { docHangCho } from './docHoaDon.ts';
import { docXml } from './docXml.ts';
import { conNo, soDuQuy, tonKho } from './ghiSo.ts';
import { dongCuaPhieu, ghiPhieu, khoanCuaPhieu, layPhieu, nhan, noCuaNcc, type Phieu, tongPhieu } from './muaHang.ts';
import { docTep, ganTep, tepCua } from './tep.ts';

type HoaDon = typeof hoaDonVao.$inferSelect;
const tien = dinhDangTien;
const DANG_CHO = ['cho_doc', 'dang_doc', 'doc_xong', 'chua_doc_duoc'] as const;

const layHoaDon = (db: Db, id: number): HoaDon => {
  const h = db.select().from(hoaDonVao).where(eq(hoaDonVao.id, id)).get();
  if (!h) throw khongCo('hóa đơn này');
  return h;
};
/** Hóa đơn còn sửa được. Người khác vừa lưu hoặc bỏ thì báo rõ, không ghi hai lần. */
function layDangCho(db: Db, id: number): HoaDon {
  const h = layHoaDon(db, id);
  if (h.trangThai === 'da_luu') throw new LoiNghiepVu('DA_LUU', `Hóa đơn này đã lưu ở phiếu ${h.phieuMuaId ? layPhieu(db, h.phieuMuaId).so : ''}`.trim());
  if (h.trangThai === 'da_bo') throw new LoiNghiepVu('DA_BO', 'Hóa đơn này đã bỏ rồi');
  return h;
}

// ---------- Nhận file
/** Đưa file vào danh sách chờ. File XML đọc ngay. Ảnh và PDF chờ AI đọc sau khi đã lưu xong. */
export function nhanTep(nc: NguCanh, nguon: 'dien_thoai' | 'anh', nhom: readonly (readonly number[])[], maChupId: number | null = null): number[] {
  const { db } = nc;
  return nhom.map((ids) => {
    const tep = db.select().from(tepDinhKem).where(and(inArray(tepDinhKem.id, [...ids]), isNull(tepDinhKem.loai))).orderBy(asc(tepDinhKem.id)).all();
    if (tep.length !== new Set(ids).size) throw new LoiNghiepVu('TEP_SAI', 'Có file chưa tải lên xong. Chọn lại file.');
    const xml = tep.filter((t) => t.kieu === 'application/xml');
    let doc: { trangThai: 'cho_doc' | 'doc_xong' | 'chua_doc_duoc'; doc?: HoaDonDoc; loi?: string } = { trangThai: 'cho_doc' };
    if (xml[0]) {
      try {
        doc = { trangThai: 'doc_xong', doc: docXml(docTep(nc.ht, xml[0].id).nd) };
      } catch (e) {
        if (!(e instanceof LoiNghiepVu)) throw e;
        doc = { trangThai: 'chua_doc_duoc', loi: e.message };
      }
    }
    const h = db.insert(hoaDonVao).values({ nguon: xml.length ? 'xml' : nguon, luc: nc.luc, nguoiId: nc.nguoi.id, nguoi: nc.nguoi.ten, maChupId, ...doc }).returning().get();
    ganTep(nc, ids, 'hoa_don_vao', h.id, 'hoa_don');
    return h.id;
  });
}
viec({
  duong: '/hoa-don/nhan',
  ten: 'Đưa hóa đơn vào',
  quyen: 'ca_hai',
  schema: QtNhanTep,
  lam: (nc, { tepIds, gop }) => {
    const xml = new Set(nc.db.select({ id: tepDinhKem.id }).from(tepDinhKem).where(and(inArray(tepDinhKem.id, tepIds), eq(tepDinhKem.kieu, 'application/xml'))).all().map((x) => x.id));
    const anh = tepIds.filter((x) => !xml.has(x));
    // Gộp chỉ dành cho ảnh các trang của một tờ. Mỗi file XML luôn là một hóa đơn.
    const ids = nhanTep(nc, 'anh', [...[...xml].map((x) => [x]), ...(gop && anh.length ? [anh] : anh.map((x) => [x]))]);
    nc.ghi('Đưa hóa đơn vào', { truocSau: `${ids.length} hóa đơn, ${tepIds.length} file` });
    return { ids };
  },
  sau: docHangCho,
});
viec({
  duong: '/hoa-don/doc-lai',
  ten: 'Đọc lại hóa đơn',
  quyen: 'ca_hai',
  schema: QtId,
  lam: (nc, { id }) => {
    const h = layDangCho(nc.db, id);
    if (h.nguon === 'xml') throw new LoiNghiepVu('XML', h.loi ?? 'File XML đã đọc đúng từng số, không cần đọc lại');
    if (h.trangThai === 'dang_doc') throw new LoiNghiepVu('DANG_DOC', 'AI đang đọc ảnh này');
    nc.db.update(hoaDonVao).set({ trangThai: 'cho_doc', loi: null, form: null }).where(eq(hoaDonVao.id, id)).run();
    nc.daGhi++;
  },
  sau: docHangCho,
});

// ---------- Điền sẵn
type KhoTen = { ncc: (typeof nhaCungCap.$inferSelect)[]; hang: (typeof matHang.$inferSelect)[]; daNho: (typeof tenHangNcc.$inferSelect)[]; doi: (typeof donViQuyDoi.$inferSelect)[]; lech: number };
const khoTen = (db: Db): KhoTen => ({ ncc: db.select().from(nhaCungCap).all(), hang: db.select().from(matHang).where(eq(matHang.hoatDong, true)).all(), daNho: db.select().from(tenHangNcc).all(), doi: db.select().from(donViQuyDoi).all(), lech: quyTac(db).lechHoaDon });
const DOC_TRONG: HoaDonDoc = (() => { const o = { giaTri: null, chac: true }; return { laHoaDon: true, nhaCungCap: o, maSoThue: o, kyHieu: o, soHoaDon: o, ngayHoaDon: o, dong: [], chietKhau: null, tienThue: null, tongThanhToan: o, thieu: [] }; })();

type FormHoaDon = Pick<HoaDonDien, 'nccId' | 'maSoThue' | 'kyHieu' | 'soHoaDon' | 'ngayHoaDon' | 'tongHoaDon' | 'dong'> & { cachTra: number | string; hanTra: string | null; maGiaoDich: string };
/** Phiếu điền sẵn từ dữ liệu đọc được. Đã lưu nháp thì lấy bản nháp. */
function dienPhieu(k: KhoTen, h: HoaDon): { goc: FormHoaDon; form: FormHoaDon; dien: HoaDonDien } {
  const dien = dienTuHoaDon(h.doc ?? DOC_TRONG, { ncc: k.ncc, hang: k.hang, daNho: k.daNho, dvtMua: (id) => k.doi.filter((d) => d.matHangId === id).map((d) => d.dvtMua), lechToiDa: k.lech });
  const { nccId, maSoThue, kyHieu, soHoaDon, ngayHoaDon, tongHoaDon, dong } = dien;
  const goc: FormHoaDon = { nccId, maSoThue, kyHieu, soHoaDon, ngayHoaDon, tongHoaDon, dong, cachTra: 'ghi_no', hanTra: ngayHoaDon ? congNgay(ngayHoaDon, k.ncc.find((n) => n.id === nccId)?.soNgayNo ?? 30) : null, maGiaoDich: '' };
  return { goc, form: { ...goc, ...(h.form as Partial<FormHoaDon> | null) }, dien };
}

/** Phiếu mua đã ghi đúng tờ hóa đơn này. Cùng cách so với lúc lưu, nên màn danh sách và lúc lưu không nói khác nhau. */
function timTrung(db: Db, f: { nccId: number | null; kyHieu: string | null; soHoaDon: string | null }): Phieu | undefined {
  if (!f.nccId || !f.soHoaDon) return undefined;
  const [so, kh] = [chuanHoaDon(f.soHoaDon), chuanHoaDon(f.kyHieu)];
  return db.select().from(phieuMua).where(and(eq(phieuMua.nccId, f.nccId), ne(phieuMua.trangThai, 'da_huy'))).all().find((p) => p.soHoaDon && chuanHoaDon(p.soHoaDon) === so && (!kh || !p.kyHieu || chuanHoaDon(p.kyHieu) === kh));
}

const demLoi = (db: Db, id: number, f: FormHoaDon, lech: number, homNay: string): number => {
  const kq = taoQtHoaDonVao(dsDonVi(db)).safeParse({ ...f, id });
  const o = new Set(kq.success ? [] : Object.keys(loiTheoO(kq.error)));
  if (lechTongHoaDon(f.dong, f.tongHoaDon, lech).cau) o.add('tongHoaDon');
  if (f.ngayHoaDon && f.ngayHoaDon > homNay) o.add('ngayHoaDon');
  return o.size;
};

export type TinhTrang = 'can_sua' | 'cho_xac_nhan' | 'nghi_trung' | 'chua_doc_duoc' | 'dang_doc' | 'cho_doc';
const THU_TU: TinhTrang[] = ['can_sua', 'cho_xac_nhan', 'nghi_trung', 'chua_doc_duoc', 'dang_doc', 'cho_doc'];
/** Hóa đơn đang chờ xử lý. Tờ cần sửa đứng trước. */
xem({
  duong: '/hoa-don/cho',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db, homNay }) => {
    const ds = db.select().from(hoaDonVao).where(inArray(hoaDonVao.trangThai, [...DANG_CHO])).orderBy(desc(hoaDonVao.luc), desc(hoaDonVao.id)).all();
    if (!ds.length) return [];
    const k = khoTen(db);
    return ds
      .map((h) => {
        const { form: f, dien } = dienPhieu(k, h);
        const coForm = h.trangThai === 'doc_xong' || h.form !== null;
        const trung = coForm ? timTrung(db, f) : undefined;
        const tinhTrang: TinhTrang = !coForm ? (h.trangThai as TinhTrang) : trung ? 'nghi_trung' : demLoi(db, h.id, f, k.lech, homNay) ? 'can_sua' : 'cho_xac_nhan';
        return { id: h.id, luc: h.luc, nguon: h.nguon, ncc: k.ncc.find((n) => n.id === f.nccId)?.ten ?? dien.tenNcc, soHoaDon: f.soHoaDon || null, tong: f.tongHoaDon, tinhTrang, loi: h.loi, trung: trung ? { id: trung.id, so: trung.so } : null };
      })
      .toSorted((a, b) => THU_TU.indexOf(a.tinhTrang) - THU_TU.indexOf(b.tinhTrang));
  },
});

const nguoiNhap = (db: Db, id: number) => db.select().from(nguoiDung).where(eq(nguoiDung.id, id)).get()?.ten ?? '';
xem({
  duong: '/hoa-don/xem',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: (nc, { id }) => {
    const { db } = nc;
    const h = layHoaDon(db, id);
    const k = khoTen(db);
    const { goc, form, dien } = dienPhieu(k, h);
    const trung = timTrung(db, form);
    return {
      id, nguon: h.nguon, trangThai: h.trangThai, luc: h.luc, nguoi: h.nguoi, loi: h.loi, phieuMuaId: h.phieuMuaId, tep: tepCua(nc, 'hoa_don_vao', id),
      goc, form, coNhap: h.form !== null, tenNcc: dien.tenNcc, xemLai: dien.xemLai, daCongThue: dien.daCongThue, thieu: (h.doc?.thieu ?? []).map((t) => THIEU_HOA_DON[t][0]),
      trung: trung ? { id: trung.id, so: trung.so, trangThai: trung.trangThai, kyHieu: trung.kyHieu, soHoaDon: trung.soHoaDon, ngayHoaDon: trung.ngayHoaDon, ngayDat: trung.ngayDat, tong: tongPhieu(trung, dongCuaPhieu(db, trung.id)), nguoi: nguoiNhap(db, trung.nguoiId), luc: trung.luc } : null,
    };
  },
});

viec({
  duong: '/hoa-don/luu-nhap',
  ten: 'Lưu nháp hóa đơn',
  quyen: 'ca_hai',
  schema: QtNhapHoaDon,
  lam: (nc, { id, form }) => {
    layDangCho(nc.db, id);
    nc.db.update(hoaDonVao).set({ form }).where(eq(hoaDonVao.id, id)).run();
    nc.daGhi++;
  },
});
viec({
  duong: '/hoa-don/bo',
  ten: 'Bỏ hóa đơn',
  quyen: 'ca_hai',
  schema: QtBoHoaDon,
  lam: (nc, { id }) => {
    const h = layDangCho(nc.db, id);
    nc.db.update(hoaDonVao).set({ trangThai: 'da_bo' }).where(eq(hoaDonVao.id, id)).run();
    nc.ghi('Bỏ hóa đơn', { loai: 'hoa_don_vao', id, truocSau: `Hóa đơn ${h.doc?.soHoaDon.giaTri ?? 'chưa rõ số'}, nhận lúc ${dinhDangNgayNgan(ngayCua(h.luc))}. Kho và công nợ không đổi` });
  },
});

// ---------- Lưu và nhập kho một lần
viec({
  duong: '/hoa-don/luu',
  ten: 'Lưu hóa đơn, nhập kho',
  quyen: 'ca_hai',
  schema: (nc) => taoQtHoaDonVao(dsDonVi(nc.db)),
  lam: (nc, { id, maSoThue, tongHoaDon, ...dl }) => {
    const { db } = nc;
    const h = layDangCho(db, id);
    const k = khoTen(db);
    const { cau } = lechTongHoaDon(dl.dong, tongHoaDon, k.lech);
    if (cau) nc.loi('tongHoaDon', cau);
    if (dl.ngayHoaDon > nc.homNay) nc.loi('ngayHoaDon', CAU.chuaToi);
    const trung = timTrung(db, dl);
    if (trung) nc.loi('soHoaDon', CAU_HOA_DON.daNhap(dl.soHoaDon, dinhDangNgayNgan(trung.ngayDat)));
    nc.dungNeuLoi();
    const n = k.ncc.find((x) => x.id === dl.nccId);
    if (maSoThue && n?.maSoThue && n.maSoThue !== maSoThue) {
      const ngan = `Hồ sơ ${n.ten} ghi ${n.maSoThue}`;
      nc.canhBao({ ma: 'KHAC_MA_SO_THUE', o: 'maSoThue', tieuDe: 'Mã số thuế khác hồ sơ', ngan, noiDung: `${ngan}, hóa đơn ghi ${maSoThue}. Kiểm tra xem đã chọn đúng nhà cung cấp chưa.`, nutTiep: 'Đúng nhà cung cấp, lưu tiếp', nutLui: 'Quay lại' });
    }

    const truoc = { no: noCuaNcc(db, dl.nccId), quy: typeof dl.cachTra === 'number' ? soDuQuy(db, dl.cachTra) : 0, ton: dl.dong.map((d) => tonKho(db, d.matHangId)) };
    const no = dl.cachTra === 'ghi_no';
    const dong = dl.dong.map(({ tenHoaDon: _t, tienHoaDon: _h, nho: _n, ...d }) => d);
    const p = ghiPhieu(nc, null, { nccId: dl.nccId, kyHieu: dl.kyHieu, soHoaDon: dl.soHoaDon, ngayHoaDon: dl.ngayHoaDon, cachTra: dl.cachTra, hanTra: dl.hanTra, dong, ngayDat: nc.homNay, henGiao: nc.homNay, nguoiDatId: null, vanChuyen: 0, ghiChu: null, tepIds: [] });
    const moi = dongCuaPhieu(db, p.id);
    let kq: ReturnType<typeof nhan>;
    try {
      kq = nhan(nc, p, {
        ngay: nc.homNay, nguoiNhanId: null, nguoiGiao: null, xuLyLoi: 'doi', tepIds: [],
        dong: moi.map((d, i) => ({ dongId: d.id, thucNhan: d.soLuong, loi: 0, loiGi: null, donGia: d.donGia, thanhTien: tienDongHoaDon(dl.dong[i] ?? d).tien })),
        tra: { kieu: no ? 'ghi_no' : 'tra_ngay', cach: dl.cachTra, soTien: null, maGiaoDich: dl.maGiaoDich, hanTra: dl.hanTra },
      });
    } catch (e) {
      // Ô trên màn hóa đơn tên khác ô trên màn nhận hàng. Ngày nhập là hôm nay nên lỗi ngày là lỗi chung.
      for (const [tu, den] of [['tra.cach', 'cachTra'], ['tra.maGiaoDich', 'maGiaoDich'], ['tra.hanTra', 'hanTra'], ['ngay', '']] as const) if (nc.loiO[tu]) { nc.loi(den, nc.loiO[tu]); delete nc.loiO[tu]; }
      nc.dungNeuLoi();
      throw e;
    }
    // Ảnh gốc đi theo phiếu mua, từ đây không sửa, không xóa được.
    db.update(tepDinhKem).set({ loai: 'phieu_mua', doiTuongId: p.id, nhom: 'hoa_don' }).where(and(eq(tepDinhKem.loai, 'hoa_don_vao'), eq(tepDinhKem.doiTuongId, id))).run();
    db.update(hoaDonVao).set({ trangThai: 'da_luu', phieuMuaId: p.id, form: null }).where(eq(hoaDonVao.id, id)).run();
    for (const d of dl.dong) {
      if (!d.nho || !d.tenHoaDon) continue;
      const v = { ten: d.tenHoaDon, matHangId: d.matHangId, dvt: d.dvt };
      db.insert(tenHangNcc).values({ nccId: dl.nccId, tenTim: gonTenHang(d.tenHoaDon), ...v }).onConflictDoUpdate({ target: [tenHangNcc.nccId, tenHangNcc.tenTim], set: v }).run();
    }
    const sua = h.doc ? soDaSua(dienPhieu(k, { ...h, form: null }).goc, { ...dl, maSoThue, tongHoaDon }) : [];
    if (sua.length) nc.ghi(h.nguon === 'xml' ? 'Sửa số đọc từ XML' : 'Sửa số AI đọc', { loai: 'phieu_mua', id: p.id, truocSau: sua.join('. ').slice(0, 1000), lyDo: 'So với ảnh' });
    nc.ghi(`Lưu ${p.so}`, { loai: 'phieu_mua', id: p.id, truocSau: `Hóa đơn ${dl.soHoaDon}, ${tien(kq.tong)}` });
    const q = typeof dl.cachTra === 'number' ? db.select().from(quy).where(eq(quy.id, dl.cachTra)).get() : undefined;
    return {
      id: p.id, so: p.so, tong: kq.tong, soHoaDon: dl.soHoaDon, luc: nc.luc, nguoi: nc.nguoi.ten, ncc: n?.ten ?? '', nccId: dl.nccId,
      kho: dl.dong.map((d, i) => ({ id: d.matHangId, ma: k.hang.find((m) => m.id === d.matHangId)?.ma ?? '', tu: truoc.ton[i] ?? 0, den: tonKho(db, d.matHangId) })),
      no: { tu: truoc.no, den: noCuaNcc(db, dl.nccId) }, quy: q ? { ten: q.ten, tu: truoc.quy, den: soDuQuy(db, q.id) } : null, tepId: tepCua(nc, 'phieu_mua', p.id)[0]?.id ?? null,
    };
  },
});

// ---------- Kho lưu hóa đơn
const loaiTep = (kieu: string) => (kieu === 'application/xml' ? 'XML' : kieu === 'application/pdf' ? 'PDF' : 'Ảnh');
type LocKho = { thang: string; tim?: string | undefined };
/** Phiếu mua có hóa đơn trong một tháng, theo ngày hóa đơn. Gõ chữ để tìm thì tìm ở mọi tháng. */
function khoLuu(nc: NguCanh, { thang: t, tim }: LocKho) {
  const { db } = nc;
  const chu = gonTenHang(tim ?? '');
  const ngay = sql`coalesce(${phieuMua.ngayHoaDon}, ${phieuMua.ngayDat})`;
  return db
    .select({ p: phieuMua, ncc: nhaCungCap.ten })
    .from(phieuMua)
    .innerJoin(nhaCungCap, eq(nhaCungCap.id, phieuMua.nccId))
    .where(and(sql`(${phieuMua.soHoaDon} IS NOT NULL OR EXISTS (SELECT 1 FROM tep_dinh_kem t WHERE t.loai = 'phieu_mua' AND t.doi_tuong_id = ${phieuMua.id}))`, chu ? undefined : sql`substr(${ngay}, 1, 7) = ${t}`))
    .orderBy(sql`${ngay} DESC`, desc(phieuMua.id))
    .limit(chu ? 2000 : 500)
    .all()
    .flatMap(({ p, ncc }) => {
      const dong = dongCuaPhieu(db, p.id);
      if (chu && !gonTenHang([p.so, p.soHoaDon, p.kyHieu, ncc, ...dong.flatMap((d) => [d.ma, d.ten])].filter(Boolean).join(' ')).includes(chu)) return [];
      const tep = tepCua(nc, 'phieu_mua', p.id);
      const h = db.select().from(hoaDonVao).where(eq(hoaDonVao.phieuMuaId, p.id)).get();
      const k = khoanCuaPhieu(db, p.id);
      return [{ id: p.id, so: p.so, ncc, kyHieu: p.kyHieu, soHoaDon: p.soHoaDon, ngay: p.ngayHoaDon ?? p.ngayDat, trangThai: p.trangThai, tong: tongPhieu(p, dong), conNo: k && p.trangThai !== 'da_huy' ? conNo(db, k.id) : 0, hanTra: k?.hanTra ?? p.hanTra, tep, loaiFile: [...new Set(tep.filter((x) => x.nhom !== 'hoa_don_cu').map((x) => loaiTep(x.kieu)))].join(', '), nguoiChup: h?.nguoi ?? null, nguoiLuu: nguoiNhap(db, p.nguoiId) }];
    });
}
const LocKho = z.object({ thang: thang(), tim: z.string().max(100).optional() });
xem({ duong: '/hoa-don/kho-luu', quyen: 'ca_hai', hoi: LocKho, lam: khoLuu });

const tenFile = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w .-]+/g, ' ').replace(/\s+/g, ' ').trim();
const DUOI: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'application/pdf': 'pdf', 'application/xml': 'xml' };
taiVe({
  duong: '/hoa-don/tai-ve',
  quyen: 'ca_hai',
  hoi: z.object({ thang: thang() }),
  lam: async (nc, h) => {
    const cac = khoLuu(nc, h).flatMap((p) => p.tep.map((t, i) => ({ ten: `${tenFile(`${p.ngay} ${p.ncc} ${p.soHoaDon ?? 'khong so'} ${p.so}`)}${p.tep.length > 1 ? ` ${i + 1}` : ''}.${DUOI[t.kieu] ?? 'bin'}`, nd: docTep(nc.ht, t.id).nd, luc: new Date(t.luc) })));
    if (!cac.length) throw new LoiNghiepVu('TRONG', 'Tháng này chưa có file hóa đơn nào', {}, 404);
    return { ten: `Hoa don ${h.thang}.zip`, kieu: 'application/zip', nd: taoZip(cac) };
  },
});

viec({
  duong: '/hoa-don/thay-anh',
  ten: 'Thay ảnh hóa đơn',
  quyen: 'ca_hai',
  schema: QtThayAnh,
  lam: (nc, { phieuMuaId, tepIds }) => {
    const p = layPhieu(nc.db, phieuMuaId);
    nc.db.update(tepDinhKem).set({ nhom: 'hoa_don_cu' }).where(and(eq(tepDinhKem.loai, 'phieu_mua'), eq(tepDinhKem.doiTuongId, p.id), eq(tepDinhKem.nhom, 'hoa_don'))).run();
    ganTep(nc, tepIds, 'phieu_mua', p.id, 'hoa_don');
    nc.ghi('Thay ảnh hóa đơn', { loai: 'phieu_mua', id: p.id, truocSau: `${p.so}, thêm ${tepIds.length} file mới. Ảnh cũ vẫn giữ` });
  },
});
