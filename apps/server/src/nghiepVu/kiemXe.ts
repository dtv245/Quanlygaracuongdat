import { CAU_XE, dinhDangNgayNgan, KHOA_XE, type KetQuaKiem, lucTu, ngayCua, QtIdHoi, QtKiemXe, QtMoLaiPhieu, QtXuLyLech, thangCua, tomTatKiem, vietThang, XU_LY_DA_RA } from '@garapro/core';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { baoGia, baoGiaBan, khach, kiemXe, kiemXeDong, tiepNhan, xe, xeRaTam } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { ghiRaTheoKiem, moLaiDuoc, vuongKhiRa } from './choXeRa.ts';
import { lechChuaXuLy, raTamDangMo, xeTrongGara } from './xeChung.ts';

/**
 * Ghi một lần đi quanh bãi, rồi cho sổ khớp với bãi: xe không thấy mà người kiểm xác nhận đã ra thì đóng phiếu, xe ra tạm mà thấy ngoài bãi thì ghi đã về.
 * Không đụng tới tiền, kho, công nợ. Xe chưa tính tiền xong thì không cho ra, để lại thành chỗ lệch.
 */
export function luuKiemXe(nc: NguCanh, dl: { thay: number[]; xeLa: string[]; ra: number[] }, may: 'may_tinh' | 'dien_thoai') {
  const { db } = nc;
  const trong = xeTrongGara(db);
  const xeLa = [...new Set(dl.xeLa)];
  const thay = new Set(dl.thay);
  // Gõ tay hoặc chụp biển một xe đang có trong sổ thì đó là xe đã thấy, không phải xe lạ.
  const ketQua = (x: (typeof trong)[number]): KetQuaKiem => (thay.has(x.tiepNhanId) || xeLa.includes(x.bienSo) ? 'co_xe' : x.raTam ? 'ra_tam' : 'khong_thay');
  const daVe = trong.filter((x) => x.raTam && ketQua(x) === 'co_xe');
  for (const x of daVe) db.update(xeRaTam).set({ veLuc: nc.luc }).where(eq(xeRaTam.id, x.raTam?.id as number)).run();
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
  const [daRa, chuaRa]: [string[], { bienSo: string; viSao: string }[]] = [[], []];
  for (const d of dong) {
    const viSao = d.ketQua === 'khong_thay' && d.tiepNhanId && dl.ra.includes(d.tiepNhanId) ? ghiRaTheoKiem(nc, d.tiepNhanId) : undefined;
    if (viSao === null) daRa.push(d.bienSo);
    else if (viSao) chuaRa.push({ bienSo: d.bienSo, viSao });
    db.insert(kiemXeDong).values({ kiemXeId: k.id, ...d, ...(viSao === null ? { xuLy: XU_LY_DA_RA, xuLyLuc: nc.luc, xuLyNguoi: nc.nguoi.ten } : {}) }).run();
  }
  const t = tomTatKiem(dong.map((d) => d.ketQua));
  const lech = dong.filter((d) => (d.ketQua === 'khong_thay' && !daRa.includes(d.bienSo)) || d.ketQua === 'xe_la').map((d) => `${d.bienSo} ${d.ketQua === 'xe_la' ? 'chưa có trong sổ' : 'không thấy'}`);
  nc.ghi('Kiểm xe', { loai: 'kiem_xe', id: k.id, truocSau: `${t.khop} xe khớp, ${t.raTam} xe ra tạm, ${daRa.length ? `đã ra: ${daRa.join(', ')}, ` : ''}${daVe.length ? `ra tạm đã về: ${daVe.map((x) => x.bienSo).join(', ')}, ` : ''}${lech.length ? `lệch: ${lech.join(', ')}` : 'không lệch xe nào'}` });
  return { id: k.id, luc: k.luc, nguoi: k.nguoi, ...t, lech: lech.length, daRa, daVe: daVe.map((x) => x.bienSo), chuaRa };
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

/** Lỡ ghi xe đã ra mà xe vẫn ở gara: mở lại đúng phiếu cũ, báo giá và đơn bán của lần đó vẫn nối với phiếu. */
export function moLaiPhieu(nc: NguCanh, dongId: number) {
  const { db } = nc;
  const d = db.select().from(kiemXeDong).where(eq(kiemXeDong.id, dongId)).get();
  if (!d) throw khongCo('chỗ lệch này');
  const tn = d.xuLy === XU_LY_DA_RA ? moLaiDuoc(db, d.tiepNhanId) : undefined;
  if (!tn) throw new LoiNghiepVu('KHONG_MO_LAI', CAU_XE.khongMoLai);
  db.update(tiepNhan).set({ trangThai: 'dang_o_xuong', dongLuc: null, lyDoTra: null }).where(eq(tiepNhan.id, tn.id)).run();
  db.update(kiemXeDong).set({ xuLy: 'ghi nhầm là đã ra, đã mở lại phiếu', xuLyLuc: nc.luc, xuLyNguoi: nc.nguoi.ten }).where(eq(kiemXeDong.id, d.id)).run();
  nc.ghi('Mở lại phiếu nhận xe', { loai: 'tiep_nhan', id: tn.id, truocSau: `Xe ${d.bienSo}, ${tn.so} về lại danh sách Trong gara`, lyDo: 'Kiểm xe ghi nhầm là đã ra' });
  return { id: tn.id, so: tn.so, bienSo: d.bienSo };
}
viec({ duong: '/xe-trong-gara/mo-lai', ten: 'Mở lại phiếu nhận xe', quyen: 'ca_hai', schema: QtMoLaiPhieu, lam: (nc, dl) => moLaiPhieu(nc, dl.dongId) });

// ---------- Xem
const dongCua = (db: Db, id: number) => db.select().from(kiemXeDong).where(eq(kiemXeDong.kiemXeId, id)).orderBy(asc(kiemXeDong.id)).all();
const demChuaXuLy = (dong: ReturnType<typeof dongCua>) => dong.filter((d) => !d.xuLy && (d.ketQua === 'khong_thay' || d.ketQua === 'xe_la')).length;
const ho = (db: Db, bienSo: string) => db.select({ xeId: xe.id, dongXe: xe.dongXe, khach: khach.ten }).from(xe).innerJoin(khach, eq(khach.id, xe.khachId)).where(eq(xe.bienSo, bienSo)).get();
/** "Khách không sửa từ 23/12, có thể đã lấy xe mà quên ghi." */
function doanKhongThay(db: Db, tiepNhanId: number): string {
  const tn = db.select().from(tiepNhan).where(eq(tiepNhan.id, tiepNhanId)).get();
  const vuong = tn?.trangThai === 'dang_o_xuong' ? vuongKhiRa(db, tn) : null;
  if (vuong) return `Xe không còn ngoài bãi mà chưa tính tiền xong. ${vuong}`;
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
  return { id: k.id, luc: k.luc, ngay: k.ngay, nguoi: k.nguoi, ...t, viec: viecCan, xuLy: dong.filter((d) => d.xuLy).map((d) => `${d.bienSo} ${d.xuLy}`), chuaXuLy: demChuaXuLy(dong), moLai: dong.filter((d) => d.xuLy === XU_LY_DA_RA && moLaiDuoc(db, d.tiepNhanId)).map((d) => ({ dongId: d.id, bienSo: d.bienSo })) };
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

/** Xe này vừa bị lần kiểm trước ghi là đã ra. Thấy lại ngoài bãi thì mở lại phiếu cũ, không lập phiếu mới. */
const dongMoLai = (db: Db, bienSo: string) => db.select().from(kiemXeDong).where(and(eq(kiemXeDong.bienSo, bienSo), eq(kiemXeDong.xuLy, XU_LY_DA_RA))).orderBy(desc(kiemXeDong.id)).all().find((d) => moLaiDuoc(db, d.tiepNhanId))?.id ?? null;
/** Xe lạ ngoài bãi: "Xe này từng đến gara, tháng 11. Lần này chưa có phiếu nhận xe." */
export function doiChieuBien(db: Db, bienSo: string) {
  const x = db.select().from(xe).where(eq(xe.bienSo, bienSo)).get();
  if (!x) return { bienSo, trongSo: null, lanTruoc: null, moLai: null };
  const mo = db.select().from(tiepNhan).where(and(eq(tiepNhan.xeId, x.id), eq(tiepNhan.trangThai, 'dang_o_xuong'))).get();
  const cu = db.select({ ngay: sql<string | null>`max(${tiepNhan.ngay})` }).from(tiepNhan).where(eq(tiepNhan.xeId, x.id)).get()?.ngay;
  return { bienSo, trongSo: mo ? { tiepNhanId: mo.id, raTam: Boolean(raTamDangMo(db, mo.id)) } : null, lanTruoc: !mo && cu ? vietThang(thangCua(cu)) : null, moLai: mo ? null : dongMoLai(db, bienSo) };
}
