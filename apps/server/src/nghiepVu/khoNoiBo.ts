import {
  boDau, CAU_LUONG, CAU_MUA, choSoLe, cong, dinhDangNgay, dinhDangSoLuong, dinhDangTien, laSoTron, QtChuyenKho, QtGiaBan, QtHuy, QtIdHoi, QtTraXuong, QtXuatKho, TEN_KHO, TINH_TRANG_TRA, thanhTien, thuongDau, trungDong,
} from '@garapro/core';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { chuyenKho, donBan, giaBan, matHang, nguoiDung, nhanVien, theKho, traNcc, traXuong, xe, xuatKho, xuatKhoDong } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec, xem } from '../khung/viec.ts';
import { dsDonVi } from './caiDat.ts';
import { banDaDuyet, baoGiaDangLam, layBaoGia } from './baoGia.ts';
import { nghiNgay } from './chamCong.ts';
import { ghiSo, huySo, tonKho } from './ghiSo.ts';
import { dangGiu, lieuKho } from './giuHang.ts';
import { kiemNgay } from './ngaySo.ts';
import { capSo } from './soChungTu.ts';
import { baoHanhDangLam, phieuDangMo } from './tiepNhan.ts';

const tien = dinhDangTien;
const sl = dinhDangSoLuong;
const layHang = (db: Db, id: number) => {
  const m = db.select().from(matHang).where(eq(matHang.id, id)).get();
  if (!m) throw khongCo('mặt hàng này');
  return m;
};
const layNguoi = (nc: NguCanh, id: number, o: string, cau: string) => {
  const n = nc.db.select().from(nhanVien).where(eq(nhanVien.id, id)).get();
  if (!n?.hoatDong) nc.loi(o, cau);
  return n;
};

/** Giá bán đang áp dụng: dòng đổi giá gần nhất đã đến ngày. Chưa đổi giá lần nào thì lấy giá ở mặt hàng. */
export const giaBanHienTai = (db: Db, homNay: string): Map<number, number> =>
  new Map((db.$client.prepare("SELECT mat_hang_id id, gia, max(tu_ngay || printf('%012d', id)) k FROM gia_ban WHERE tu_ngay <= ? GROUP BY mat_hang_id").all(homNay) as { id: number; gia: number }[]).map((x) => [x.id, x.gia]));

// ---------- Xuất cho xưởng
/** "xe:12" là xe đang làm, "chung" là vật tư cả xưởng dùng. */
function docDungCho(nc: NguCanh, v: string): { xeId: number | null; baoGiaId: number | null; ten: string; baoHanh: boolean } {
  if (v === 'chung') return { xeId: null, baoGiaId: null, ten: 'dùng chung', baoHanh: false };
  const [loai, id] = v.split(':');
  const x = loai === 'xe' ? nc.db.select().from(xe).where(eq(xe.id, Number(id))).get() : undefined;
  if (!x) nc.loi('dungCho', 'Chọn xe, hoặc chọn Dùng chung');
  else if (!phieuDangMo(nc.db, x.id) && !baoGiaDangLam(nc.db, x.id)) nc.loi('dungCho', `Xe ${x.bienSo} không ở xưởng. Nhận xe trước, hoặc chọn Dùng chung.`);
  // Xe quay lại bảo hành mà khách không trả tiền: vật tư tính vào chi phí bảo hành của lần sửa trước.
  const bh = x && baoHanhDangLam(nc.db, x.id);
  const goc = bh && nc.db.select().from(donBan).where(eq(donBan.id, bh.donBanId)).get();
  return { xeId: x?.id ?? null, baoGiaId: bh ? (goc?.baoGiaId ?? null) : x ? (baoGiaDangLam(nc.db, x.id)?.id ?? null) : null, ten: `xe ${x?.bienSo ?? ''}`, baoHanh: Boolean(bh) };
}

viec({
  duong: '/kho/xuat',
  ten: 'Xuất kho nội bộ',
  quyen: 'ca_hai',
  schema: QtXuatKho,
  lam: (nc, dl) => {
    const { db } = nc;
    const nguoi = layNguoi(nc, dl.nguoiNhanId, 'nguoiNhanId', 'Chọn người nhận');
    if (nguoi && nghiNgay(db, dl.ngay).some((n) => n.nhanVienId === nguoi.id && n.loai === 'nghi')) nc.loi('nguoiNhanId', CAU_LUONG.dangNghiPhep(nguoi.ten, dl.ngay));
    const cho = docDungCho(nc, dl.dungCho);
    kiemNgay(nc, dl.ngay);
    const day = dl.dong.map((d, i) => {
      const m = layHang(db, d.matHangId);
      const trung = trungDong(dl.dong, i);
      if (trung) nc.loi(`dong.${i}.matHangId`, CAU_MUA.trungDong(m.ma, trung));
      if (!choSoLe(m.dvt, dsDonVi(db)) && !laSoTron(d.soLuong)) nc.loi(`dong.${i}.soLuong`, CAU_MUA.soTron(m.dvt));
      return { m, soLuong: d.soLuong, i, kho: lieuKho(nc, m, d.soLuong, `dong.${i}.soLuong`, cho.baoGiaId ?? 0) };
    });
    if (cho.baoGiaId && !cho.baoHanh) {
      const bg = layBaoGia(db, cho.baoGiaId);
      const coTrongBg = new Set(banDaDuyet(db, bg.id).flatMap((b) => b.dong).map((d) => d.matHangId));
      for (const d of day) if (coTrongBg.has(d.m.id)) nc.canhBao({ ma: `CO_TRONG_BAO_GIA_${d.m.ma}`, o: `dong.${d.i}.matHangId`, tieuDe: 'Món này đã có trong báo giá', ngan: `Đã có trong ${bg.so}, lưu đơn bán mới trừ kho`, noiDung: `${d.m.ten} có trong báo giá ${bg.so}. Lưu đơn bán sẽ trừ kho món này. Xuất thêm ở đây là trừ thêm một lần nữa.`, nutTiep: 'Vẫn xuất thêm', nutLui: 'Không xuất' });
    }
    nc.dungNeuLoi();
    const so = capSo(db, 'XK');
    const x = db.insert(xuatKho).values({ so, ngay: dl.ngay, nguoiNhanId: dl.nguoiNhanId, xeId: cho.xeId, baoGiaId: cho.baoGiaId, ghiChu: dl.ghiChu, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    for (const d of day) db.insert(xuatKhoDong).values({ xuatKhoId: x.id, matHangId: d.m.id, soLuong: d.soLuong, giaVon: d.m.giaVon }).run();
    ghiSo(nc, {
      ct: { loai: 'xuat_kho', id: x.id, so }, ngay: dl.ngay, xeId: cho.xeId, baoGiaId: cho.baoGiaId, dienGiai: `Xuất cho ${nguoi?.ten}, ${cho.ten}`,
      kho: day.flatMap((d) => d.kho.map((k) => ({ matHangId: d.m.id, kho: k.kho, soLuong: -k.soLuong, loai: cho.baoHanh ? ('bao_hanh' as const) : ('xuat_xuong' as const), giaVon: d.m.giaVon, o: `dong.${d.i}.soLuong` }))),
    });
    const giaVon = cong(day, (d) => thanhTien(d.soLuong, d.m.giaVon));
    nc.ghi('Xuất kho nội bộ', { loai: 'xuat_kho', id: x.id, truocSau: `${so}, ${nguoi?.ten} nhận, ${cho.ten}: ${day.map((d) => `${sl(d.soLuong)} ${d.m.dvt.toLowerCase()} ${thuongDau(d.m.ten)}`).join(', ')}. Giá vốn ${tien(giaVon)}` });
    return { id: x.id, so, giaVon };
  },
});

const daTraLai = (db: Db, dongId: number): number => db.select({ s: sql<number>`coalesce(sum(${traXuong.soLuong}), 0)` }).from(traXuong).where(eq(traXuong.xuatKhoDongId, dongId)).get()?.s ?? 0;

viec({
  duong: '/kho/huy-xuat',
  ten: 'Hủy phiếu xuất kho',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const x = nc.db.select().from(xuatKho).where(eq(xuatKho.id, id)).get();
    if (!x) throw khongCo('phiếu xuất này');
    const tra = nc.db.select().from(traXuong).where(eq(traXuong.xuatKhoId, id)).get();
    if (tra) nc.loi('id', `Phiếu này đã trả lại kho ở ${tra.so}. Trả nốt phần còn lại, không hủy được nữa.`);
    nc.dungNeuLoi();
    huySo(nc, { loai: 'xuat_kho', id, so: x.so }, { lyDo, o: 'id' });
    nc.db.update(xuatKho).set({ trangThai: 'da_huy', huyLuc: nc.luc, huyNguoi: nc.nguoi.ten, huyLyDo: lyDo }).where(eq(xuatKho.id, id)).run();
    nc.canDuyet(`Hủy phiếu xuất kho ${x.so} ngày ${dinhDangNgay(x.ngay)}. Lý do: ${lyDo}.`);
    nc.ghi(`Hủy ${x.so}`, { loai: 'xuat_kho', id, truocSau: 'Hàng trở lại kho như trước khi xuất', lyDo: [lyDo, ghiChu].filter(Boolean).join('. ') });
    return { so: x.so };
  },
});

viec({
  duong: '/kho/tra-lai',
  ten: 'Thợ trả lại vật tư thừa',
  quyen: 'ca_hai',
  schema: QtTraXuong,
  lam: (nc, dl) => {
    const { db } = nc;
    const x = db.select().from(xuatKho).where(eq(xuatKho.id, dl.xuatKhoId)).get();
    if (!x || x.trangThai !== 'da_ghi') nc.loi('xuatKhoId', 'Chọn phiếu xuất');
    const d = db.select().from(xuatKhoDong).where(and(eq(xuatKhoDong.id, dl.dongId), eq(xuatKhoDong.xuatKhoId, dl.xuatKhoId))).get();
    if (!d) nc.loi('dongId', 'Chọn món trả lại');
    const nguoi = layNguoi(nc, dl.nguoiTraId, 'nguoiTraId', 'Chọn người trả');
    nc.dungNeuLoi();
    if (!x || !d) throw khongCo('phiếu xuất này');
    const m = layHang(db, d.matHangId);
    const da = daTraLai(db, d.id);
    if (!choSoLe(m.dvt, dsDonVi(db)) && !laSoTron(dl.soLuong)) nc.loi('soLuong', CAU_MUA.soTron(m.dvt));
    if (dl.soLuong > d.soLuong) nc.loi('soLuong', CAU_MUA.chiXuat(sl(d.soLuong), m.dvt));
    else if (dl.soLuong > d.soLuong - da) nc.loi('soLuong', `Phiếu chỉ còn ${sl(d.soLuong - da)} ${m.dvt.toLowerCase()} chưa trả`);
    kiemNgay(nc, nc.homNay, 'soLuong');
    nc.dungNeuLoi();
    const so = capSo(db, 'NK');
    const t = db.insert(traXuong).values({ so, ngay: nc.homNay, xuatKhoId: x.id, xuatKhoDongId: d.id, soLuong: dl.soLuong, tinhTrang: dl.tinhTrang, nguoiTraId: dl.nguoiTraId, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    const dungDuoc = dl.tinhTrang === 'dung_duoc';
    const laBaoHanh = db.select({ loai: theKho.loai }).from(theKho).where(and(eq(theKho.ctLoai, 'xuat_kho'), eq(theKho.ctId, x.id))).get()?.loai === 'bao_hanh';
    // Cộng lại theo đúng giá vốn lúc xuất, để giá vốn của xe giảm đúng phần đã tính.
    if (dungDuoc) ghiSo(nc, { ct: { loai: 'tra_xuong', id: t.id, so }, ngay: nc.homNay, xeId: x.xeId, baoGiaId: x.baoGiaId, dienGiai: `${nguoi?.ten} trả lại vật tư thừa của ${x.so}`, kho: [{ matHangId: m.id, kho: m.kho, soLuong: dl.soLuong, loai: laBaoHanh ? 'bao_hanh' : 'tra_xuong', giaVon: d.giaVon }] });
    nc.ghi('Thợ trả lại vật tư thừa', { loai: 'xuat_kho', id: x.id, truocSau: `${so}, ${nguoi?.ten} trả ${sl(dl.soLuong)} ${m.dvt.toLowerCase()} ${thuongDau(m.ten)} của ${x.so}, ${thuongDau(TINH_TRANG_TRA[dl.tinhTrang])}${dungDuoc ? '' : ', không cộng lại kho'}` });
    return { id: t.id, so, giamGiaVon: dungDuoc ? thanhTien(dl.soLuong, d.giaVon) : 0, ton: tonKho(db, m.id) };
  },
});

// ---------- Chuyển kho
viec({
  duong: '/kho/chuyen',
  ten: 'Chuyển kho',
  quyen: 'ca_hai',
  schema: QtChuyenKho,
  lam: (nc, dl) => {
    const { db } = nc;
    const m = layHang(db, dl.matHangId);
    const nguoi = layNguoi(nc, dl.nguoiChuyenId, 'nguoiChuyenId', 'Chọn người chuyển');
    if (!choSoLe(m.dvt, dsDonVi(db)) && !laSoTron(dl.soLuong)) nc.loi('soLuong', CAU_MUA.soTron(m.dvt));
    const con = tonKho(db, m.id, dl.tuKho);
    if (dl.soLuong > con) nc.loi('soLuong', `${TEN_KHO[dl.tuKho]} còn ${sl(con)} ${m.dvt.toLowerCase()}, thiếu ${sl(dl.soLuong - con)}`);
    kiemNgay(nc, nc.homNay, 'soLuong');
    nc.dungNeuLoi();
    const so = capSo(db, 'CK');
    const c = db.insert(chuyenKho).values({ so, ngay: nc.homNay, ...dl, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    ghiSo(nc, {
      ct: { loai: 'chuyen_kho', id: c.id, so }, ngay: nc.homNay, dienGiai: `Chuyển từ ${thuongDau(TEN_KHO[dl.tuKho])} sang ${thuongDau(TEN_KHO[dl.denKho])}`,
      kho: [{ matHangId: m.id, kho: dl.tuKho, soLuong: -dl.soLuong, loai: 'chuyen', o: 'soLuong' }, { matHangId: m.id, kho: dl.denKho, soLuong: dl.soLuong, loai: 'chuyen' }],
    });
    nc.ghi('Chuyển kho', { loai: 'mat_hang', id: m.id, truocSau: `${so}, ${sl(dl.soLuong)} ${m.dvt.toLowerCase()} ${thuongDau(m.ten)} từ ${thuongDau(TEN_KHO[dl.tuKho])} sang ${thuongDau(TEN_KHO[dl.denKho])}, ${nguoi?.ten} chuyển`, lyDo: dl.ghiChu });
    return { id: c.id, so };
  },
});

// ---------- Giá bán
viec({
  duong: '/mat-hang/gia-ban',
  ten: 'Sửa giá bán',
  quyen: 'ca_hai',
  schema: QtGiaBan,
  lam: (nc, dl) => {
    const { db } = nc;
    const m = layHang(db, dl.matHangId);
    if (dl.tuNgay < nc.homNay) nc.loi('tuNgay', CAU_MUA.tuHomNay);
    nc.dungNeuLoi();
    if (dl.giaMoi < m.giaVon) {
      // Gõ thiếu một số 0 thì giá nhân 10 lại vào khoảng giá cũ.
      const cau = CAU_MUA.thapHonVon(m.giaVon, dl.giaMoi * 10 >= m.giaVon);
      nc.canhBao({ ma: 'BAN_LO', o: 'giaMoi', tieuDe: 'Giá bán thấp hơn giá vốn', ngan: cau, noiDung: `${m.ten}: bán ${tien(dl.giaMoi)}, vốn ${tien(m.giaVon)}, lỗ ${tien(m.giaVon - dl.giaMoi)} mỗi ${m.dvt.toLowerCase()}.`, nutTiep: 'Vẫn lưu giá này', nutLui: 'Sửa giá' });
    }
    const cu = giaBanHienTai(db, nc.homNay).get(m.id) ?? m.giaBan;
    db.insert(giaBan).values({ matHangId: m.id, gia: dl.giaMoi, tuNgay: dl.tuNgay, lyDo: dl.lyDo, nguoiId: nc.nguoi.id, luc: nc.luc }).run();
    nc.ghi('Sửa giá bán', { loai: 'mat_hang', id: m.id, truocSau: `${m.ma}: giá bán ${tien(cu)} thành ${tien(dl.giaMoi)}, từ ngày ${dinhDangNgay(dl.tuNgay)}`, lyDo: dl.lyDo });
    return { id: m.id };
  },
});

// ---------- Xem
/** Thẻ kho: mọi lần nhập xuất của một món, tính tồn sau mỗi lần. Phiếu đã hủy và dòng ngược của nó không hiện, vì cộng lại bằng 0. */
xem({
  duong: '/kho/the',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db, homNay }, { id }) => {
    const m = layHang(db, id);
    const dong = db
      .select({ ngay: theKho.ngay, ctLoai: theKho.ctLoai, ctId: theKho.ctId, so: theKho.ctSo, loai: theKho.loai, dienGiai: sql<string>`min(${theKho.dienGiai})`, soLuong: sql<number>`sum(${theKho.soLuong})`, nhap: sql<number>`sum(CASE WHEN ${theKho.soLuong} > 0 THEN ${theKho.soLuong} ELSE 0 END)`, xuat: sql<number>`-sum(CASE WHEN ${theKho.soLuong} < 0 THEN ${theKho.soLuong} ELSE 0 END)`, giaVon: sql<number>`max(${theKho.giaVon})` })
      .from(theKho)
      .where(and(eq(theKho.matHangId, id), sql`${theKho.daoCua} IS NULL`, sql`NOT EXISTS (SELECT 1 FROM the_kho d WHERE d.dao_cua = ${theKho.id})`))
      .groupBy(theKho.ngay, theKho.ctLoai, theKho.ctId, theKho.loai)
      .orderBy(asc(theKho.ngay), sql`min(${theKho.id})`)
      .all();
    let ton = 0;
    const sapTo = db.select().from(giaBan).where(and(eq(giaBan.matHangId, id), sql`${giaBan.tuNgay} > ${homNay}`)).orderBy(asc(giaBan.tuNgay), asc(giaBan.id)).all().at(-1);
    return {
      matHang: { ...m, giaBan: giaBanHienTai(db, homNay).get(id) ?? m.giaBan },
      ton: tonKho(db, id),
      tonKho: { phu_tung: tonKho(db, id, 'phu_tung'), son_go: tonKho(db, id, 'son_go') },
      giu: dangGiu(db, id),
      giaSapDoi: sapTo ? { gia: sapTo.gia, tuNgay: sapTo.tuNgay } : null,
      // Phiếu trả hàng, trả lại vật tư mở về phiếu mua, phiếu xuất gốc.
      dong: dong.map((d) => ({ ...d, ton: (ton += d.soLuong), gocId: d.ctLoai === 'tra_ncc' ? db.select().from(traNcc).where(eq(traNcc.id, d.ctId)).get()?.phieuMuaId ?? 0 : d.ctLoai === 'tra_xuong' ? db.select().from(traXuong).where(eq(traXuong.id, d.ctId)).get()?.xuatKhoId ?? 0 : d.ctId })),
    };
  },
});

const tomTatXuat = (db: Db, x: typeof xuatKho.$inferSelect) => {
  const dong = db
    .select({ d: xuatKhoDong, ma: matHang.ma, ten: matHang.ten, dvt: matHang.dvt, kho: matHang.kho })
    .from(xuatKhoDong)
    .innerJoin(matHang, eq(matHang.id, xuatKhoDong.matHangId))
    .where(eq(xuatKhoDong.xuatKhoId, x.id))
    .orderBy(asc(xuatKhoDong.id))
    .all()
    .map(({ d, ...m }) => ({ ...d, ...m, daTra: daTraLai(db, d.id), thanhTien: thanhTien(d.soLuong, d.giaVon) }));
  const traLai = db.select().from(traXuong).where(eq(traXuong.xuatKhoId, x.id)).orderBy(asc(traXuong.id)).all().map((t) => ({ ...t, nguoiTra: db.select().from(nhanVien).where(eq(nhanVien.id, t.nguoiTraId)).get()?.ten ?? '', ten: dong.find((d) => d.id === t.xuatKhoDongId)?.ten ?? '', dvt: dong.find((d) => d.id === t.xuatKhoDongId)?.dvt ?? '' }));
  return {
    ...x,
    nguoiNhan: db.select().from(nhanVien).where(eq(nhanVien.id, x.nguoiNhanId)).get()?.ten ?? '',
    nguoiLap: db.select().from(nguoiDung).where(eq(nguoiDung.id, x.nguoiId)).get()?.ten ?? '',
    bienSo: x.xeId ? (db.select().from(xe).where(eq(xe.id, x.xeId)).get()?.bienSo ?? null) : null,
    dong,
    traLai,
    giaVon: cong(dong, (d) => d.thanhTien) - cong(traLai.filter((t) => t.tinhTrang === 'dung_duoc'), (t) => thanhTien(t.soLuong, dong.find((d) => d.id === t.xuatKhoDongId)?.giaVon ?? 0)),
  };
};
export type PhieuXuatXem = ReturnType<typeof tomTatXuat>;

xem({
  duong: '/kho/phieu-xuat',
  quyen: 'ca_hai',
  hoi: z.object({ tim: z.string().optional() }),
  lam: ({ db }, { tim }) => {
    const ds = db.select().from(xuatKho).orderBy(desc(xuatKho.ngay), desc(xuatKho.id)).limit(200).all().map((x) => tomTatXuat(db, x));
    return tim ? ds.filter((x) => boDau(`${x.so} ${x.nguoiNhan} ${x.bienSo ?? ''}`).includes(boDau(tim))) : ds;
  },
});
xem({
  duong: '/kho/phieu-xuat/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db }, { id }) => {
    const x = db.select().from(xuatKho).where(eq(xuatKho.id, id)).get();
    if (!x) throw khongCo('phiếu xuất này');
    return tomTatXuat(db, x);
  },
});

