import { dinhDangNgayNgan, KHOA_XE, type KetQuaKiem, lucTu, ngayCua, QtIdHoi, QtKiemXe, QtXuLyLech, thangCua, tomTatKiem, vietThang } from '@garapro/core';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { baoGia, baoGiaBan, khach, kiemXe, kiemXeDong, tiepNhan, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { lechChuaXuLy, raTamDangMo, xeTrongGara } from './xeChung.ts';

/** Ghi một lần đi quanh bãi. Chỉ ghi kết quả đếm, không đụng tới tiền, kho, công nợ. */
export function luuKiemXe(nc: NguCanh, dl: { thay: number[]; xeLa: string[] }, may: 'may_tinh' | 'dien_thoai') {
  const { db } = nc;
  const trong = xeTrongGara(db);
  const xeLa = [...new Set(dl.xeLa)];
  const thay = new Set(dl.thay);
  // Gõ tay hoặc chụp biển một xe đang có trong sổ thì đó là xe đã thấy, không phải xe lạ.
  const ketQua = (x: (typeof trong)[number]): KetQuaKiem => (x.raTam ? 'ra_tam' : thay.has(x.tiepNhanId) || xeLa.includes(x.bienSo) ? 'co_xe' : 'khong_thay');
  const dong = [
    ...trong.map((x) => ({ tiepNhanId: x.tiepNhanId, bienSo: x.bienSo, ketQua: ketQua(x) })),
    ...xeLa.filter((b) => !trong.some((x) => x.bienSo === b)).map((bienSo) => ({ tiepNhanId: null, bienSo, ketQua: 'xe_la' as const })),
  ];
  // Kiểm lại thì chỗ lệch cũ theo kết quả lần này, để không phải xử lý hai nơi.
  for (const cu of lechChuaXuLy(db)) {
    const nay = dong.find((d) => (cu.tiepNhanId ? d.tiepNhanId === cu.tiepNhanId : d.bienSo === cu.bienSo))?.ketQua;
    const xuLy = nay === undefined ? 'kiểm lại không còn thấy' : nay === cu.ketQua ? 'kiểm lại vẫn lệch' : 'kiểm lại đã thấy xe';
    db.update(kiemXeDong).set({ xuLy, xuLyLuc: nc.luc, xuLyNguoi: nc.nguoi.ten }).where(eq(kiemXeDong.id, cu.id)).run();
  }
  const k = db.insert(kiemXe).values({ ngay: nc.homNay, nguoi: nc.nguoi.ten, may, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
  for (const d of dong) db.insert(kiemXeDong).values({ kiemXeId: k.id, ...d }).run();
  const t = tomTatKiem(dong.map((d) => d.ketQua));
  const lech = dong.filter((d) => d.ketQua === 'khong_thay' || d.ketQua === 'xe_la').map((d) => `${d.bienSo} ${d.ketQua === 'xe_la' ? 'chưa có trong sổ' : 'không thấy'}`);
  nc.ghi('Kiểm xe', { loai: 'kiem_xe', id: k.id, truocSau: `${t.khop} xe khớp, ${t.raTam} xe ra tạm, ${lech.length ? `lệch: ${lech.join(', ')}` : 'không lệch xe nào'}` });
  return { id: k.id, luc: k.luc, nguoi: k.nguoi, ...t };
}
viec({ duong: '/xe-trong-gara/kiem', ten: 'Kiểm xe', quyen: 'ca_hai', schema: QtKiemXe, lam: (nc, dl) => luuKiemXe(nc, dl, 'may_tinh') });

viec({
  duong: '/xe-trong-gara/xu-ly',
  ten: 'Xử lý chỗ lệch',
  quyen: 'ca_hai',
  schema: QtXuLyLech,
  lam: (nc, dl) => {
    const d = nc.db.select().from(kiemXeDong).where(eq(kiemXeDong.id, dl.dongId)).get();
    if (!d) throw khongCo('chỗ lệch này');
    if (d.xuLy) throw new LoiNghiepVu('DA_XU_LY', KHOA_XE.daKiem);
    if (d.ketQua !== (dl.cach === 'da_thay' ? 'khong_thay' : 'xe_la')) throw new LoiNghiepVu('SAI_CACH', KHOA_XE.daKiem);
    const xuLy = dl.cach === 'da_thay' ? 'đã tìm thấy' : 'khách gửi nhờ, bỏ qua';
    nc.db.update(kiemXeDong).set({ xuLy, xuLyLuc: nc.luc, xuLyNguoi: nc.nguoi.ten }).where(eq(kiemXeDong.id, d.id)).run();
    nc.ghi('Xử lý chỗ lệch kiểm xe', { loai: 'kiem_xe', id: d.kiemXeId, truocSau: `${d.bienSo} ${xuLy}` });
    return { bienSo: d.bienSo };
  },
});

// ---------- Xem
const dongCua = (db: Db, id: number) => db.select().from(kiemXeDong).where(eq(kiemXeDong.kiemXeId, id)).orderBy(asc(kiemXeDong.id)).all();
const demChuaXuLy = (dong: ReturnType<typeof dongCua>) => dong.filter((d) => !d.xuLy && (d.ketQua === 'khong_thay' || d.ketQua === 'xe_la')).length;
const ho = (db: Db, bienSo: string) => db.select({ xeId: xe.id, dongXe: xe.dongXe, khach: khach.ten }).from(xe).innerJoin(khach, eq(khach.id, xe.khachId)).where(eq(xe.bienSo, bienSo)).get();
/** "Khách không sửa từ 23/12, có thể đã lấy xe mà quên ghi." */
function doanKhongThay(db: Db, tiepNhanId: number): string {
  const tn = db.select().from(tiepNhan).where(eq(tiepNhan.id, tiepNhanId)).get();
  const tuChoi = db.select({ luc: sql<number | null>`max(${baoGiaBan.traLoiLuc})` }).from(baoGia).innerJoin(baoGiaBan, eq(baoGiaBan.baoGiaId, baoGia.id)).where(and(eq(baoGia.tiepNhanId, tiepNhanId), eq(baoGia.trangThai, 'tu_choi'))).get()?.luc;
  return `${tuChoi ? 'Khách không sửa từ' : 'Xe vào từ'} ${dinhDangNgayNgan(ngayCua(tuChoi ?? tn?.luc ?? 0))}, có thể đã lấy xe mà quên ghi.`;
}
type ViecLech = { dongId: number; bienSo: string; tiepNhanId: number | null; khach: string | null; dongXe: string | null; loai: 'khong_thay' | 'xe_la' | 'tre_hen'; ke: string; raTam: { henVe: string; raLuc: number; nguoiLai: string } | null };
function mot(db: Db, k: typeof kiemXe.$inferSelect, luc: number) {
  const dong = dongCua(db, k.id);
  const t = tomTatKiem(dong.map((d) => d.ketQua));
  const viecCan = dong.flatMap((d): ViecLech[] => {
    const h = ho(db, d.bienSo);
    const chung = { dongId: d.id, bienSo: d.bienSo, tiepNhanId: d.tiepNhanId, khach: h?.khach ?? null, dongXe: h?.dongXe ?? null };
    if (d.ketQua === 'khong_thay' && !d.xuLy) return [{ ...chung, loai: 'khong_thay', ke: doanKhongThay(db, d.tiepNhanId as number), raTam: null }];
    if (d.ketQua === 'xe_la' && !d.xuLy) return [{ ...chung, loai: 'xe_la', ke: '', raTam: null }];
    const r = d.ketQua === 'ra_tam' && d.tiepNhanId ? raTamDangMo(db, d.tiepNhanId) : undefined;
    return r && lucTu(r.henVe) <= luc ? [{ ...chung, loai: 'tre_hen', ke: '', raTam: { henVe: r.henVe, raLuc: r.raLuc, nguoiLai: r.nguoiLai } }] : [];
  });
  return { id: k.id, luc: k.luc, ngay: k.ngay, nguoi: k.nguoi, ...t, viec: viecCan, xuLy: dong.filter((d) => d.xuLy).map((d) => `${d.bienSo} ${d.xuLy}`), chuaXuLy: demChuaXuLy(dong) };
}
xem({ duong: '/xe-trong-gara/lan-kiem', quyen: 'ca_hai', hoi: KHONG_CO_DL, lam: ({ db, luc }) => db.select().from(kiemXe).orderBy(desc(kiemXe.id)).limit(60).all().map((k) => mot(db, k, luc)) });
xem({
  duong: '/in/kiem-xe',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db, luc }, { id }) => {
    const k = db.select().from(kiemXe).where(eq(kiemXe.id, id)).get();
    if (!k) throw khongCo('lần kiểm xe này');
    return { ...mot(db, k, luc), dong: dongCua(db, id).map((d) => ({ ...d, ...(ho(db, d.bienSo) ?? { khach: null, dongXe: null }) })) };
  },
});

/** Kết quả lần kiểm cuối trong ngày, để màn Chốt sổ hiện. Chưa kiểm thì null. */
export function kiemXeTrongNgay(db: Db, ng: string) {
  const k = db.select().from(kiemXe).where(eq(kiemXe.ngay, ng)).orderBy(desc(kiemXe.id)).get();
  if (!k) return null;
  const dong = dongCua(db, k.id);
  return { luc: k.luc, nguoi: k.nguoi, ...tomTatKiem(dong.map((d) => d.ketQua)), chuaXuLy: demChuaXuLy(dong) };
}

/** Xe lạ ngoài bãi: "Xe này từng đến gara, tháng 11. Lần này chưa có phiếu nhận xe." */
export function doiChieuBien(db: Db, bienSo: string) {
  const x = db.select().from(xe).where(eq(xe.bienSo, bienSo)).get();
  if (!x) return { bienSo, trongSo: null, lanTruoc: null };
  const mo = db.select().from(tiepNhan).where(and(eq(tiepNhan.xeId, x.id), eq(tiepNhan.trangThai, 'dang_o_xuong'))).get();
  const cu = db.select({ ngay: sql<string | null>`max(${tiepNhan.ngay})` }).from(tiepNhan).where(eq(tiepNhan.xeId, x.id)).get()?.ngay;
  return { bienSo, trongSo: mo ? { tiepNhanId: mo.id, raTam: Boolean(raTamDangMo(db, mo.id)) } : null, lanTruoc: !mo && cu ? vietThang(thangCua(cu)) : null };
}
