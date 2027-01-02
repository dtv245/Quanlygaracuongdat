import { boDau, CAU_BAN, CAU_XE, LY_DO_KIEM_XE, viSaoChuaRa, cong, dinhDangNgayGio, dinhDangSo, gioCua, KHOA_XE, type KhoaXe, lucTu, QtDaVe, QtGiaoBaoHanh, QtIdHoi, QtKhongSua, QtRaTam, QtSuaHenVe, xetChoRa } from '@garapro/core';
import { and, asc, desc, eq, gt, gte, isNull } from 'drizzle-orm';
import { baoGia, donBan, giaoXe, khach, tiepNhan, xe, xeRaTam } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec, xem } from '../khung/viec.ts';
import { donCuaBaoGia, tienBaoGia } from './baoGia.ts';
import { tongCoc } from './coc.ts';
import { chuaThuXong, type DonBan, khoanCuaDon } from './donBanChung.ts';
import { baoHanhDangLam, layTiepNhan } from './tiepNhan.ts';
import { raTamDangMo, xuLyLech } from './xeChung.ts';

export type TiepNhan = typeof tiepNhan.$inferSelect;
export const LY_DO_KHONG_SUA = 'Khách không sửa nữa';

/** Báo giá khách đã duyệt của xe mà chưa lập đơn bán. */
const duyetChuaCoDon = (db: Db, xeId: number) => db.select().from(baoGia).where(and(eq(baoGia.xeId, xeId), eq(baoGia.trangThai, 'da_duyet'))).orderBy(desc(baoGia.id)).all().find((b) => !donCuaBaoGia(db, b.id));

/** Đơn chưa giao xe của lần vào gara này. Đơn cũ hơn mà chưa thu tiền thì cũng tính, vì xe ra là khó đòi. */
export const donChuaGiao = (db: Db, tn: Pick<TiepNhan, 'id' | 'xeId' | 'luc'>): DonBan[] =>
  db
    .select({ d: donBan, tiepNhanId: baoGia.tiepNhanId })
    .from(donBan)
    .leftJoin(giaoXe, eq(giaoXe.donBanId, donBan.id))
    .leftJoin(baoGia, eq(baoGia.id, donBan.baoGiaId))
    .where(and(eq(donBan.xeId, tn.xeId), eq(donBan.trangThai, 'da_ghi'), isNull(giaoXe.id)))
    .orderBy(asc(donBan.id))
    .all()
    .filter((x) => x.tiepNhanId === tn.id || x.d.luc >= tn.luc || chuaThuXong(db, x.d.id))
    .map((x) => x.d);

/** Số món phụ tùng đã xuất kho cho xe trong lần này mà thợ chưa trả lại kho. */
const soMonXuat = (db: Db, tn: TiepNhan): number =>
  (db.$client
    .prepare(
      `SELECT count(*) n FROM xuat_kho x JOIN xuat_kho_dong d ON d.xuat_kho_id = x.id
       WHERE x.xe_id = ? AND x.trang_thai = 'da_ghi' AND d.so_luong > coalesce((SELECT sum(t.so_luong) FROM tra_xuong t WHERE t.xuat_kho_dong_id = d.id), 0)
         AND (x.luc >= ? OR (x.bao_gia_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM don_ban b WHERE b.bao_gia_id = x.bao_gia_id AND b.trang_thai = 'da_ghi')))`,
    )
    .get(tn.xeId, tn.luc) as { n: number }).n;

/** Xe ra được vì lý do nào, tính từ báo giá, đơn bán, phụ tùng đã xuất của lần này. */
export function xetPhieu(db: Db, tn: TiepNhan, boDon?: number): KhoaXe & { don: DonBan[]; duyet: typeof baoGia.$inferSelect | undefined; soMon: number } {
  const don = donChuaGiao(db, tn).filter((d) => d.id !== boDon);
  const duyet = duyetChuaCoDon(db, tn.xeId);
  const soMon = soMonXuat(db, tn);
  return {
    ...xetChoRa({ dangRaTam: Boolean(raTamDangMo(db, tn.id)), duyetChuaCoDon: Boolean(duyet), coDon: don.length > 0, donChuaThu: don.some((d) => chuaThuXong(db, d.id)), daXuat: soMon > 0, baoHanh: Boolean(baoHanhDangLam(db, tn.xeId)) }),
    don, duyet, soMon,
  };
}

/** Xe không còn ngoài bãi thì ghi là đã ra được không, null là được. */
export const vuongKhiRa = (db: Db, tn: TiepNhan): string | null => viSaoChuaRa(xetPhieu(db, tn));

/**
 * Kiểm xe không thấy, người kiểm xác nhận xe đã ra: đóng phiếu nhận xe để số xe trong gara đúng ngay.
 * Không tự ghi lần giao xe, vì không ai biết người nhận, số km. Đơn bán vẫn nằm ở Chờ giao xe để ghi bù.
 * Trả câu còn vướng gì khi chưa cho ra được, lúc đó không đổi gì.
 */
export function ghiRaTheoKiem(nc: NguCanh, tiepNhanId: number): string | null {
  const tn = layTiepNhan(nc.db, tiepNhanId);
  if (tn.trangThai !== 'dang_o_xuong') return KHOA_XE.daRa;
  const x = xetPhieu(nc.db, tn);
  const vuong = viSaoChuaRa(x);
  if (vuong) return vuong;
  const trangThai = x.tinhTrang === 'chua_duyet' ? 'da_tra' : 'da_giao';
  nc.db.update(tiepNhan).set({ trangThai, dongLuc: nc.luc, lyDoTra: LY_DO_KIEM_XE }).where(eq(tiepNhan.id, tn.id)).run();
  nc.ghi('Cho xe ra', { loai: 'tiep_nhan', id: tn.id, truocSau: `Xe ${bienCua(nc.db, tn)}, ${tn.so} đóng lại${x.tinhTrang === 'giao_duoc' ? `. Đơn ${x.don.map((d) => d.so).join(', ')} chờ ghi người nhận, số km` : ''}`, lyDo: LY_DO_KIEM_XE });
  return null;
}

/** Phiếu do kiểm xe đóng mà mở lại được: xe chưa có phiếu mới, và chưa ai ghi giao xe sau đó. */
export function moLaiDuoc(db: Db, tiepNhanId: number | null): TiepNhan | undefined {
  const tn = tiepNhanId === null ? undefined : db.select().from(tiepNhan).where(eq(tiepNhan.id, tiepNhanId)).get();
  if (!tn || tn.trangThai === 'dang_o_xuong' || tn.lyDoTra !== LY_DO_KIEM_XE) return undefined;
  if (db.select({ id: tiepNhan.id }).from(tiepNhan).where(and(eq(tiepNhan.xeId, tn.xeId), gt(tiepNhan.id, tn.id))).get()) return undefined;
  const daGiao = db.select({ id: giaoXe.id }).from(giaoXe).innerJoin(donBan, eq(donBan.id, giaoXe.donBanId)).where(and(eq(donBan.xeId, tn.xeId), eq(donBan.trangThai, 'da_ghi'), gte(giaoXe.luc, tn.dongLuc ?? tn.luc))).get();
  return daGiao ? undefined : tn;
}

/** Giao xe từ đơn bán: xe phải ở trong gara, và lần này không còn báo giá nào chưa tính tiền. */
export function kiemGiaoXe(db: Db, tn: TiepNhan | undefined, donId: number): void {
  if (tn?.trangThai !== 'dang_o_xuong') return;
  const { tinhTrang, giao } = xetPhieu(db, tn, donId);
  if (giao && (tinhTrang === 'ra_tam' || tinhTrang === 'da_duyet' || tinhTrang === 'cho_thu')) throw new LoiNghiepVu('CHUA_RA_DUOC', giao);
}

/** Phiếu của xe đang ở trong gara. Báo ngay ở ô Biển số khi xe đã ra rồi. */
function layXeTrong(nc: NguCanh, id: number): TiepNhan {
  const tn = layTiepNhan(nc.db, id);
  if (tn.trangThai !== 'dang_o_xuong') throw new LoiNghiepVu('DA_RA', KHOA_XE.daRa);
  return tn;
}
const chan = (cau: string | null) => { if (cau) throw new LoiNghiepVu('CHUA_RA_DUOC', cau); };
const bienCua = (db: Db, tn: TiepNhan) => db.select().from(xe).where(eq(xe.id, tn.xeId)).get()?.bienSo ?? '';

/** Mọi thứ hộp Cho xe ra cần biết: xe được ra vì lý do nào, còn nợ bao nhiêu, đang vướng ở đâu. */
xem({
  duong: '/xe-trong-gara/cho-ra',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db }, { id }) => {
    const tn = layTiepNhan(db, id);
    const { don, duyet, soMon, ...khoa } = xetPhieu(db, tn);
    const x = db.select().from(xe).where(eq(xe.id, tn.xeId)).get();
    const k = db.select().from(khach).where(eq(khach.id, tn.khachId)).get();
    // Còn đơn chưa thu thì đưa đơn đó ra trước, xong hết mới đến đơn để giao.
    const d = don.find((y) => chuaThuXong(db, y.id)) ?? don.at(-1);
    const khoan = d ? khoanCuaDon(db, d.id) : [];
    const con = cong(khoan, (y) => y.con);
    return {
      ...khoa, tiepNhanId: tn.id, so: tn.so, daRa: tn.trangThai !== 'dang_o_xuong', bienSo: x?.bienSo ?? '', dongXe: x?.dongXe ?? '', soKm: tn.soKm, khach: k?.ten ?? '', dienThoai: k?.dienThoai ?? null, soMon,
      don: d ? { id: d.id, so: d.so, tong: cong(khoan, (y) => y.phaiTra), daThu: cong(khoan, (y) => y.phaiTra) - con, no: khoan.filter((y) => y.con > 0).map((y) => ({ ten: y.ten, con: y.con, hanTra: y.hanTra })) } : null,
      baoGia: duyet ? { id: duyet.id, so: duyet.so, tong: tienBaoGia(db, duyet).tong, daThu: tongCoc(db, duyet.id) } : null,
    };
  },
});

viec({
  duong: '/xe-trong-gara/ra-tam',
  ten: 'Cho xe ra tạm',
  quyen: 'ca_hai',
  schema: QtRaTam,
  lam: (nc, dl) => {
    const tn = nc.db.select().from(tiepNhan).where(eq(tiepNhan.id, dl.tiepNhanId)).get();
    if (tn?.trangThai !== 'dang_o_xuong' || raTamDangMo(nc.db, tn.id)) nc.loi('tiepNhanId', CAU_XE.chonXe);
    if (lucTu(dl.henVe) <= nc.luc) nc.loi('henVe', CAU_XE.gioQua);
    nc.dungNeuLoi();
    if (!tn) return {};
    nc.db.insert(xeRaTam).values({ tiepNhanId: tn.id, nguoiLai: dl.nguoiLai, raLuc: nc.luc, henVe: dl.henVe, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
    xuLyLech(nc, { tiepNhanId: tn.id }, 'xe ra tạm');
    const bienSo = bienCua(nc.db, tn);
    nc.ghi('Cho xe ra tạm', { loai: 'tiep_nhan', id: tn.id, truocSau: `Xe ${bienSo}, ${dl.nguoiLai} lái, hẹn về ${dinhDangNgayGio(dl.henVe)}. Kho, quỹ, công nợ không đổi` });
    return { bienSo };
  },
});

viec({
  duong: '/xe-trong-gara/da-ve',
  ten: 'Xe đã về',
  quyen: 'ca_hai',
  schema: QtDaVe,
  lam: (nc, dl) => {
    const tn = layXeTrong(nc, dl.tiepNhanId);
    const r = raTamDangMo(nc.db, tn.id);
    if (!r) throw new LoiNghiepVu('DA_VE', 'Xe này đang ở gara');
    nc.db.update(xeRaTam).set({ veLuc: nc.luc }).where(eq(xeRaTam.id, r.id)).run();
    const bienSo = bienCua(nc.db, tn);
    nc.ghi('Xe đã về', { loai: 'tiep_nhan', id: tn.id, truocSau: `Xe ${bienSo} ra tạm lúc ${gioCua(r.raLuc)}, về lúc ${gioCua(nc.luc)}` });
    return { bienSo };
  },
});

viec({
  duong: '/xe-trong-gara/sua-hen',
  ten: 'Sửa giờ hẹn về',
  quyen: 'ca_hai',
  schema: QtSuaHenVe,
  lam: (nc, dl) => {
    const tn = layXeTrong(nc, dl.tiepNhanId);
    const r = raTamDangMo(nc.db, tn.id);
    if (!r) throw new LoiNghiepVu('DA_VE', 'Xe này đang ở gara');
    if (lucTu(dl.henVe) <= nc.luc) nc.loi('henVe', CAU_XE.gioQua);
    nc.dungNeuLoi();
    nc.db.update(xeRaTam).set({ henVe: dl.henVe }).where(eq(xeRaTam.id, r.id)).run();
    const bienSo = bienCua(nc.db, tn);
    nc.ghi('Sửa giờ hẹn về', { loai: 'tiep_nhan', id: tn.id, truocSau: `Xe ${bienSo}: ${dinhDangNgayGio(r.henVe)} thành ${dinhDangNgayGio(dl.henVe)}` });
    return { bienSo };
  },
});

viec({
  duong: '/xe-trong-gara/khong-sua',
  ten: 'Khách không sửa nữa',
  quyen: 'ca_hai',
  schema: QtKhongSua,
  lam: (nc, dl) => {
    const tn = layXeTrong(nc, dl.tiepNhanId);
    chan(xetPhieu(nc.db, tn).khongSua);
    nc.db.update(tiepNhan).set({ trangThai: 'da_tra', dongLuc: nc.luc, lyDoTra: LY_DO_KHONG_SUA }).where(eq(tiepNhan.id, tn.id)).run();
    xuLyLech(nc, { tiepNhanId: tn.id }, 'khách đã lấy xe');
    const bienSo = bienCua(nc.db, tn);
    nc.ghi('Cho xe ra', { loai: 'tiep_nhan', id: tn.id, truocSau: `Xe ${bienSo}, ${tn.so} đóng lại`, lyDo: LY_DO_KHONG_SUA });
    return { bienSo, so: tn.so };
  },
});

viec({
  duong: '/xe-trong-gara/giao-bao-hanh',
  ten: 'Giao xe bảo hành',
  quyen: 'ca_hai',
  schema: QtGiaoBaoHanh,
  lam: (nc, dl) => {
    const { db } = nc;
    const tn = layXeTrong(nc, dl.tiepNhanId);
    const x = xetPhieu(db, tn);
    // Có đơn bán thì giao từ đơn, để biết khách đã trả tiền chưa.
    chan(x.giao ?? (x.tinhTrang === 'bao_hanh' ? null : KHOA_XE.daCoDon));
    const chuXe = db.select().from(khach).where(eq(khach.id, tn.khachId)).get();
    if (boDau(dl.nguoiNhan) !== boDau(chuXe?.ten ?? '') && !dl.dienThoaiNhan) nc.loi('dienThoaiNhan', CAU_BAN.khachKhac);
    if (dl.soKm === null) nc.loi('soKm', 'Nhập số km trên đồng hồ');
    else if (tn.soKm !== null && dl.soKm < tn.soKm) nc.loi('soKm', CAU_BAN.kmGiao(dinhDangSo(tn.soKm)));
    const luc = lucTu(dl.luc);
    if (luc > nc.luc) nc.loi('luc', CAU_BAN.chuaToiGio);
    nc.dungNeuLoi();
    db.update(tiepNhan).set({ trangThai: 'da_giao', dongLuc: Math.max(luc, tn.luc), nguoiLay: dl.nguoiNhan, dienThoaiLay: dl.dienThoaiNhan, kmRa: dl.soKm }).where(eq(tiepNhan.id, tn.id)).run();
    db.update(xe).set({ soKm: dl.soKm }).where(eq(xe.id, tn.xeId)).run();
    xuLyLech(nc, { tiepNhanId: tn.id }, 'đã giao xe');
    const bienSo = bienCua(db, tn);
    nc.ghi('Giao xe', { loai: 'tiep_nhan', id: tn.id, truocSau: `${tn.so}, xe ${bienSo} làm xong bảo hành, giao ${dl.nguoiNhan} lúc ${gioCua(luc)}, ${dinhDangSo(dl.soKm ?? 0)} km. Khách không phải trả tiền` });
    return { bienSo, so: tn.so };
  },
});
