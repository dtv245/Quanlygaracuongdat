import { boDau, CAU, CAU_BAN, chiSo, cong, dinhDangDienThoai, dinhDangNgay, dinhDangSo, dinhDangTien, QtCongTyBh, QtDoiChu, QtGopKhach, QtIdHoi, QtKhach, QtKhachXe, QtXe } from '@garapro/core';
import { and, asc, desc, eq, isNull, ne, sql } from 'drizzle-orm';
import { chuXe, congNo, dongXe, khach, khoanNo, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { doiThanh, troToi } from './chung.ts';
import { ghiSo, moKhoan } from './ghiSo.ts';

/** Các khoản khách còn nợ, kèm số còn lại. */
export const khoanPhaiThu = (db: Db) =>
  db
    .select({ khoanId: khoanNo.id, khachId: khoanNo.khachId, xeId: khoanNo.xeId, gocLoai: khoanNo.gocLoai, gocId: khoanNo.gocId, gocSo: khoanNo.gocSo, ngay: khoanNo.ngay, hanTra: khoanNo.hanTra, dienGiai: khoanNo.dienGiai, con: sql<number>`coalesce(sum(${congNo.soTien}), 0)` })
    .from(khoanNo)
    .innerJoin(congNo, eq(congNo.khoanId, khoanNo.id))
    .where(eq(khoanNo.so, 'phai_thu'))
    .groupBy(khoanNo.id)
    .having(sql`coalesce(sum(${congNo.soTien}), 0) > 0`)
    .orderBy(asc(khoanNo.ngay), asc(khoanNo.id))
    .all();

const theoSo = (db: Db, dienThoai: string, tru = 0) => db.select().from(khach).where(and(eq(khach.dienThoai, dienThoai), ne(khach.id, tru), isNull(khach.gopVaoId))).get();
const layKhach = (db: Db, id: number) => db.select().from(khach).where(and(eq(khach.id, id), isNull(khach.gopVaoId))).get();

/** Loại xe mới thì thêm luôn vào danh mục để lần sau chọn. */
function nhoDongXe(nc: NguCanh, ten: string) {
  if (!nc.db.select().from(dongXe).all().some((d) => boDau(d.ten) === boDau(ten))) nc.db.insert(dongXe).values({ ten }).run();
}

function kiemXe(nc: NguCanh, dl: { bienSo: string }, tru = 0) {
  const trung = nc.db.select({ id: xe.id, chu: khach.ten }).from(xe).innerJoin(khach, eq(khach.id, xe.khachId)).where(and(eq(xe.bienSo, dl.bienSo), ne(xe.id, tru))).get();
  if (trung) nc.loi('bienSo', CAU.trungBien(trung.chu));
}

function kiemKhach(nc: NguCanh, dl: { dienThoai: string }, tru = 0) {
  const trung = theoSo(nc.db, dl.dienThoai, tru);
  if (trung) nc.loi('dienThoai', CAU.trungSoDt(trung.ten));
}

export type XeKhachVao = { bienSo: string; tenKhach: string; dienThoai: string; dongXe: string | null; soKm: number | null; soKhung?: string | null; thayDongHo: boolean };
/**
 * Tìm xe theo biển số khi nhận xe hoặc lập báo giá. Xe chưa có hồ sơ thì lập khách và xe mới.
 * Lỗi báo ngay ở các ô biển số, chủ xe, điện thoại, số km.
 */
export function xeVaKhach(nc: NguCanh, dl: XeKhachVao) {
  const { db } = nc;
  const cu = db.select().from(xe).where(eq(xe.bienSo, dl.bienSo)).get();
  const cungSo = theoSo(db, dl.dienThoai);
  if (cu) {
    const k = layKhach(db, cu.khachId);
    if (!k) throw khongCo('khách này');
    if (boDau(k.ten) !== boDau(dl.tenKhach)) nc.loi('tenKhach', CAU_BAN.xeCuaAi(k.ten));
    if (cungSo && cungSo.id !== k.id) nc.loi('dienThoai', CAU.trungSoDt(cungSo.ten));
    const giam = cu.soKm !== null && dl.soKm !== null && dl.soKm < cu.soKm;
    if (giam && !dl.thayDongHo) nc.loi('soKm', CAU_BAN.lanTruocKm(dinhDangSo(cu.soKm ?? 0)));
    nc.dungNeuLoi();
    if (k.dienThoai !== dl.dienThoai) {
      db.update(khach).set({ dienThoai: dl.dienThoai }).where(eq(khach.id, k.id)).run();
      nc.ghi('Sửa khách', { loai: 'khach', id: k.id, truocSau: `${k.ten}: điện thoại ${dinhDangDienThoai(k.dienThoai) || 'để trống'} thành ${dinhDangDienThoai(dl.dienThoai)}` });
    }
    // Ô để trống thì giữ cái đang có trong hồ sơ.
    const moi = { dongXe: dl.dongXe ?? cu.dongXe, soKhung: dl.soKhung ?? cu.soKhung };
    const doi = doiThanh(cu, moi, { dongXe: 'loại xe', soKhung: 'số khung' } as never);
    if (doi) {
      nhoDongXe(nc, moi.dongXe);
      nc.ghi('Sửa hồ sơ xe', { loai: 'xe', id: cu.id, truocSau: `${cu.bienSo}: ${doi}` });
    }
    const soKm = dl.soKm ?? cu.soKm;
    if (doi || cu.soKm !== soKm) db.update(xe).set({ ...moi, soKm }).where(eq(xe.id, cu.id)).run();
    if (giam) nc.ghi('Xe đã thay đồng hồ', { loai: 'xe', id: cu.id, truocSau: `${cu.bienSo}: số km ${dinhDangSo(cu.soKm ?? 0)} thành ${dinhDangSo(dl.soKm ?? 0)}` });
    return { xe: { ...cu, ...moi, soKm }, khach: { ...k, dienThoai: dl.dienThoai }, moi: false };
  }
  if (!dl.dongXe) nc.loi('dongXe', 'Chọn loại xe');
  if (cungSo && boDau(cungSo.ten) !== boDau(dl.tenKhach)) nc.loi('dienThoai', CAU.trungSoDt(cungSo.ten));
  nc.dungNeuLoi();
  const k = cungSo ?? db.insert(khach).values({ ten: dl.tenKhach, dienThoai: dl.dienThoai, loai: 'le', taoLuc: nc.luc }).returning().get();
  const dong = dl.dongXe as string;
  nhoDongXe(nc, dong);
  const x = db.insert(xe).values({ bienSo: dl.bienSo, dongXe: dong, khachId: k.id, soKm: dl.soKm, soKhung: dl.soKhung ?? null, taoLuc: nc.luc }).returning().get();
  db.insert(chuXe).values({ xeId: x.id, khachId: k.id, tuNgay: nc.homNay }).run();
  nc.ghi(cungSo ? 'Thêm xe cho khách' : 'Thêm khách và xe', { loai: 'xe', id: x.id, truocSau: `${k.ten}, ${x.bienSo}, ${x.dongXe}` });
  return { xe: x, khach: k, moi: true };
}

const TEN_COT = {
  ten: 'tên', dienThoai: ['điện thoại', dinhDangDienThoai], diaChi: 'địa chỉ', maSoThue: 'mã số thuế', ghiChu: 'ghi chú',
} as const;

viec({
  duong: '/khach-xe/them',
  ten: 'Thêm khách và xe',
  quyen: 'ca_hai',
  schema: QtKhachXe,
  lam: (nc, dl) => {
    const { db } = nc;
    const coSan = dl.khachId ? layKhach(db, dl.khachId) : undefined;
    if (dl.khachId && !coSan) throw khongCo('khách này');
    kiemKhach(nc, dl, coSan?.id);
    kiemXe(nc, dl);
    nc.dungNeuLoi();
    const cotKhach = { ten: dl.ten, dienThoai: dl.dienThoai };
    const k = coSan ? db.update(khach).set(cotKhach).where(eq(khach.id, coSan.id)).returning().get() : db.insert(khach).values({ ...cotKhach, loai: 'le', taoLuc: nc.luc }).returning().get();
    nhoDongXe(nc, dl.dongXe);
    const x = db.insert(xe).values({ bienSo: dl.bienSo, dongXe: dl.dongXe, soKm: dl.soKm, soKhung: dl.soKhung, khachId: k.id, taoLuc: nc.luc }).returning().get();
    db.insert(chuXe).values({ xeId: x.id, khachId: k.id, tuNgay: nc.homNay }).run();
    nc.ghi(coSan ? 'Thêm xe cho khách' : 'Thêm khách và xe', { loai: 'xe', id: x.id, truocSau: `${k.ten}, ${x.bienSo}, ${x.dongXe}` });
    return { khachId: k.id, xeId: x.id };
  },
});

viec({
  duong: '/khach/luu',
  ten: 'Lưu khách',
  quyen: 'ca_hai',
  schema: QtKhach,
  lam: (nc, { id, ...dl }) => {
    const { db } = nc;
    const cu = id ? layKhach(db, id) : undefined;
    if (id && (!cu || cu.loai === 'cong_ty_bh')) throw khongCo('khách này');
    kiemKhach(nc, dl, cu?.id);
    nc.dungNeuLoi();
    if (!cu) {
      const k = db.insert(khach).values({ ...dl, loai: 'le', taoLuc: nc.luc }).returning().get();
      nc.ghi('Thêm khách', { loai: 'khach', id: k.id, truocSau: k.ten });
      return { id: k.id };
    }
    db.update(khach).set(dl).where(eq(khach.id, cu.id)).run();
    nc.ghi('Sửa khách', { loai: 'khach', id: cu.id, truocSau: `${cu.ten}: ${doiThanh(cu, dl, TEN_COT as never) || 'không đổi gì'}` });
    return { id: cu.id };
  },
});

viec({
  duong: '/khach/luu-bao-hiem',
  ten: 'Lưu công ty bảo hiểm',
  quyen: 'ca_hai',
  schema: QtCongTyBh,
  lam: (nc, { id, ...dl }) => {
    const { db } = nc;
    const trung = db.select().from(khach).where(and(eq(khach.loai, 'cong_ty_bh'), ne(khach.id, id ?? 0))).all().find((k) => boDau(k.ten) === boDau(dl.ten));
    if (trung) nc.loi('ten', 'Đã có công ty này');
    nc.dungNeuLoi();
    if (!id) {
      const k = db.insert(khach).values({ ...dl, loai: 'cong_ty_bh', taoLuc: nc.luc }).returning().get();
      nc.ghi('Thêm công ty bảo hiểm', { loai: 'khach', id: k.id, truocSau: k.ten });
      return { id: k.id };
    }
    const cu = layKhach(db, id);
    if (cu?.loai !== 'cong_ty_bh') throw khongCo('công ty bảo hiểm này');
    db.update(khach).set(dl).where(eq(khach.id, id)).run();
    nc.ghi('Sửa công ty bảo hiểm', { loai: 'khach', id, truocSau: `${cu.ten}: ${doiThanh(cu, dl, TEN_COT as never) || 'không đổi gì'}` });
    return { id };
  },
});

viec({
  duong: '/xe/luu',
  ten: 'Sửa hồ sơ xe',
  quyen: 'ca_hai',
  schema: QtXe,
  lam: (nc, { id, ...dl }) => {
    const cu = nc.db.select().from(xe).where(eq(xe.id, id)).get();
    if (!cu) throw khongCo('xe này');
    kiemXe(nc, dl, id);
    nc.dungNeuLoi();
    nhoDongXe(nc, dl.dongXe);
    nc.db.update(xe).set(dl).where(eq(xe.id, id)).run();
    nc.ghi('Sửa hồ sơ xe', { loai: 'xe', id, truocSau: `${cu.bienSo}: ${doiThanh(cu, dl, { bienSo: 'biển số', dongXe: 'loại xe', soKhung: 'số khung', soKm: 'số km' }) || 'không đổi gì'}` });
    return { id };
  },
});

viec({
  duong: '/xe/doi-chu',
  ten: 'Đổi chủ xe',
  quyen: 'ca_hai',
  schema: QtDoiChu,
  lam: (nc, dl) => {
    const { db } = nc;
    const x = db.select().from(xe).where(eq(xe.id, dl.xeId)).get();
    if (!x) throw khongCo('xe này');
    const cu = layKhach(db, x.khachId);
    const moi = layKhach(db, dl.khachId);
    if (!cu || !moi) throw khongCo('khách này');
    if (moi.id === cu.id) nc.loi('khachId', CAU.khacChuCu);
    if (moi.loai === 'cong_ty_bh') nc.loi('khachId', 'Chọn khách, hoặc thêm khách mới');
    if (dl.tuNgay > nc.homNay) nc.loi('tuNgay', CAU.chuaToi);
    const doi = db.select().from(chuXe).where(and(eq(chuXe.xeId, x.id), isNull(chuXe.denNgay))).orderBy(desc(chuXe.id)).get();
    if (doi && dl.tuNgay < doi.tuNgay) nc.loi('tuNgay', `${cu.ten} là chủ xe từ ${dinhDangNgay(doi.tuNgay)}`);
    nc.dungNeuLoi();

    if (doi) db.update(chuXe).set({ denNgay: dl.tuNgay }).where(eq(chuXe.id, doi.id)).run();
    const dong = db.insert(chuXe).values({ xeId: x.id, khachId: moi.id, tuNgay: dl.tuNgay }).returning().get();
    db.update(xe).set({ khachId: moi.id }).where(eq(xe.id, x.id)).run();

    const no = khoanPhaiThu(db).filter((k) => k.khachId === cu.id && k.xeId === x.id);
    if (dl.noCu === 'chu_moi' && no.length) {
      // Nợ chuyển sang chủ mới bằng hai dòng trong sổ công nợ, tổng phải thu không đổi.
      ghiSo(nc, {
        ct: { loai: 'doi_chu_xe', id: dong.id, so: x.bienSo },
        ngay: nc.homNay,
        dienGiai: `Đổi chủ xe ${x.bienSo} từ ${cu.ten} sang ${moi.ten}`,
        xeId: x.id,
        no: no.flatMap((k) => {
          const { khoanId: _bo, con, ...goc } = k;
          return [{ khoanId: k.khoanId, soTien: -con, loai: 'chuyen_no' as const }, { khoanId: moKhoan(nc, { ...goc, so: 'phai_thu', khachId: moi.id }), soTien: con, loai: 'chuyen_no' as const }];
        }),
      });
    }
    nc.ghi('Đổi chủ xe', { loai: 'xe', id: x.id, truocSau: `${x.bienSo}: ${cu.ten} thành ${moi.ten} từ ${dinhDangNgay(dl.tuNgay)}${no.length ? `. Nợ cũ ${dinhDangTien(cong(no, (k) => k.con))} do ${dl.noCu === 'chu_moi' ? moi.ten : cu.ten} trả` : ''}` });
    return { id: x.id };
  },
});

viec({
  duong: '/khach/gop',
  ten: 'Gộp khách',
  quyen: 'ca_hai',
  schema: QtGopKhach,
  lam: (nc, dl) => {
    const { db } = nc;
    const giu = layKhach(db, dl.giuId);
    const gop = layKhach(db, dl.gopId);
    if (!giu || !gop) throw khongCo('khách này');
    if ((giu.loai === 'cong_ty_bh') !== (gop.loai === 'cong_ty_bh')) nc.loi('gopId', 'Không gộp công ty bảo hiểm với khách');
    if (![giu.dienThoai, gop.dienThoai].includes(chiSo(dl.dienThoai))) nc.loi('dienThoai', 'Chọn số điện thoại đúng');
    nc.dungNeuLoi();
    // Hồ sơ gộp vào nhả số điện thoại trước, để số đó chỉ còn ở hồ sơ giữ lại.
    for (const { bang, cot } of troToi(db, 'khach')) db.$client.prepare(`UPDATE "${bang}" SET "${cot}" = ? WHERE "${cot}" = ?`).run(giu.id, gop.id);
    db.update(khach).set({ congTyBhId: giu.id }).where(eq(khach.congTyBhId, gop.id)).run();
    db.update(khach).set({ gopVaoId: giu.id, hoatDong: false }).where(eq(khach.id, gop.id)).run();
    db.update(khach).set({ dienThoai: chiSo(dl.dienThoai), diaChi: dl.diaChi ?? giu.diaChi ?? gop.diaChi, maSoThue: giu.maSoThue ?? gop.maSoThue }).where(eq(khach.id, giu.id)).run();
    const viet = (k: typeof giu) => `${k.ten}, ${dinhDangDienThoai(k.dienThoai) || 'không có số'}, ${k.diaChi ?? 'không có địa chỉ'}`;
    nc.ghi('Gộp khách', { loai: 'khach', id: giu.id, truocSau: `Giữ lại: ${viet(giu)}. Gộp vào: ${viet(gop)}` });
    return { id: giu.id };
  },
});

xem({
  duong: '/khach',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db }) => {
    const no = khoanPhaiThu(db);
    const moiXe = db.select().from(xe).orderBy(asc(xe.bienSo)).all();
    const moiKhach = db.select().from(khach).where(isNull(khach.gopVaoId)).orderBy(asc(khach.ten)).all();
    return moiKhach.map((k) => ({ ...k, xe: moiXe.filter((x) => x.khachId === k.id), dangNo: cong(no.filter((n) => n.khachId === k.id), (n) => n.con) }));
  },
});

xem({
  duong: '/xe/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db }, { id }) => {
    const x = db.select().from(xe).where(eq(xe.id, id)).get();
    if (!x) throw khongCo('xe này');
    const chu = db.select().from(khach).where(eq(khach.id, x.khachId)).get();
    const no = khoanPhaiThu(db).filter((k) => k.xeId === id);
    const tenKhach = new Map(db.select({ id: khach.id, ten: khach.ten }).from(khach).all().map((k) => [k.id, k.ten]));
    return {
      xe: x,
      chu,
      cacChu: db.select().from(chuXe).where(eq(chuXe.xeId, id)).orderBy(desc(chuXe.id)).all().map((c) => ({ ...c, ten: tenKhach.get(c.khachId) ?? '' })),
      no: no.map((k) => ({ ...k, ten: tenKhach.get(k.khachId ?? 0) ?? '' })),
    };
  },
});
