import { CACH_TRA_HANG, CAU_BAN, CAU_MUA, cong, dinhDangNgay, dinhDangSoLuong, dinhDangTien, choSoLe, laSoTron, QtHangLoi, QtHuy, QtTraHang, thuongDau, tienTraLai, TINH_TRANG_HANG_TRA, XU_LY_HANG_LOI } from '@garapro/core';
import { and, asc, desc, eq, gte, sql } from 'drizzle-orm';
import { z } from 'zod';
import { baoHanh, donBan, donBanDong, hangLoi, khach, khoanNo, matHang, nhaCungCap, nhanVien, phanCong, traHang, traHangDong } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec, xem } from '../khung/viec.ts';
import { dongCuaDon } from './donBan.ts';
import { type DonBan, khoanCuaDon, layDon } from './donBanChung.ts';
import { conNo, type DongKho, type DongNo, type DongQuy, ghiSo, huySo, soDuQuy } from './ghiSo.ts';
import { lieuKho } from './giuHang.ts';
import { kiemMaGiaoDich, noCuaNcc } from './muaHang.ts';
import { kiemNgay } from './ngaySo.ts';
import { layQuy } from './quy.ts';
import { capSo } from './soChungTu.ts';
import { ganTep } from './tep.ts';

const tien = dinhDangTien;
const sl = dinhDangSoLuong;

/** Đã trả lại bao nhiêu và bao nhiêu tiền ở mỗi dòng của đơn. Lần đổi cái mới không tính, vì món đổi vẫn còn ở xe. */
export const daTraCuaDon = (db: Db, donId: number): Map<number, { soLuong: number; soTien: number }> =>
  new Map(
    db
      .select({ id: traHangDong.donBanDongId, soLuong: sql<number>`sum(${traHangDong.soLuong})`, soTien: sql<number>`sum(${traHangDong.soTien})` })
      .from(traHangDong)
      .innerJoin(traHang, eq(traHang.id, traHangDong.traHangId))
      .where(and(eq(traHang.donBanId, donId), eq(traHang.trangThai, 'da_ghi'), sql`${traHang.cachXuLy} <> 'doi'`))
      .groupBy(traHangDong.donBanDongId)
      .all()
      .map((d) => [d.id, { soLuong: d.soLuong, soTien: d.soTien }]),
  );

/** Tiền trả lại của từng dòng. Trả hết cả đơn thì tổng đúng bằng tổng đơn, không lệch vì làm tròn chiết khấu. */
function tienTungDong(db: Db, don: DonBan, dong: (typeof donBanDong.$inferSelect)[], tra: { id: number; soLuong: number }[]): Map<number, number> {
  const da = daTraCuaDon(db, don.id);
  const kq = new Map(tra.map((t) => {
    const d = dong.find((x) => x.id === t.id) as typeof donBanDong.$inferSelect;
    return [t.id, tienTraLai(d, d.chietKhau, da.get(d.id)?.soLuong ?? 0, t.soLuong)];
  }));
  const hetDon = dong.every((d) => (da.get(d.id)?.soLuong ?? 0) + (tra.find((t) => t.id === d.id)?.soLuong ?? 0) === d.soLuong);
  const cuoi = tra.at(-1);
  if (hetDon && cuoi) {
    const lech = don.tong - cong([...da.values()], (x) => x.soTien) - cong([...kq.values()], (x) => x);
    kq.set(cuoi.id, (kq.get(cuoi.id) ?? 0) + lech);
  }
  return kq;
}

viec({
  duong: '/don-ban/tra-hang',
  ten: 'Khách trả hàng',
  quyen: 'ca_hai',
  schema: QtTraHang,
  lam: (nc, dl) => {
    const { db } = nc;
    const don = layDon(db, dl.donBanId);
    if (don.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', `${don.so} đã hủy rồi`);
    if (khoanCuaDon(db, don.id).some((k) => k.con > 0 && !k.hanTra)) throw new LoiNghiepVu('CHUA_THU', 'Đơn này chưa thu tiền. Thu tiền trước, hoặc hủy đơn.');
    const dong = dongCuaDon(db, don.id);
    const da = daTraCuaDon(db, don.id);
    const day = dl.dong.flatMap((t, i) => {
      const d = dong.find((x) => x.id === t.id);
      if (!d) throw khongCo('hàng trong đơn này');
      if (!t.soLuong) return [];
      const con = d.soLuong - (da.get(d.id)?.soLuong ?? 0);
      const o = `dong.${i}.soLuong`;
      const m = d.matHangId ? db.select().from(matHang).where(eq(matHang.id, d.matHangId)).get() : undefined;
      if (m && !choSoLe(m.dvt) && !laSoTron(t.soLuong)) nc.loi(o, CAU_MUA.soTron(m.dvt));
      if (t.soLuong > d.soLuong) nc.loi(o, CAU_BAN.donChiBan(sl(d.soLuong), d.dvt));
      else if (t.soLuong > con) nc.loi(o, `Đơn chỉ còn ${sl(con)} ${d.dvt.toLowerCase()} chưa trả`);
      if (m && !t.tinhTrang) nc.loi(`dong.${i}.tinhTrang`, 'Chọn để biết có nhập lại kho không');
      if (!m && dl.cachXuLy === 'doi') nc.loi(o, 'Tiền công thì làm lại ở phiếu nhận bảo hành, không đổi được');
      return [{ d, m, soLuong: t.soLuong, tinhTrang: m ? t.tinhTrang : null, i, o }];
    });
    const ncc = dl.nccId ? db.select().from(nhaCungCap).where(eq(nhaCungCap.id, dl.nccId)).get() : undefined;
    if (dl.nccId && !ncc) nc.loi('nccId', 'Chọn nhà cung cấp');
    if (dl.thoId && !db.select().from(nhanVien).where(eq(nhanVien.id, dl.thoId)).get()?.hoatDong) nc.loi('thoId', 'Chọn thợ');
    if (dl.cachXuLy === 'doi') {
      for (const x of day) {
        const b = db.select().from(baoHanh).where(eq(baoHanh.donBanDongId, x.d.id)).get();
        // Bảo hành tính từ lúc giao xe, chưa giao thì hạn chưa bắt đầu nên vẫn còn.
        if (b ? b.denNgay >= nc.homNay : x.d.baoHanhThang > 0) continue;
        const cau = b ? `Hết bảo hành từ ngày ${dinhDangNgay(b.denNgay)}` : 'Món này không có bảo hành';
        nc.canhBao({ ma: `HET_BAO_HANH_${x.d.id}`, o: x.o, tieuDe: cau, ngan: `${cau}. Vẫn đổi được.`, noiDung: `${x.d.ten}: ${thuongDau(cau)}. Vẫn đổi cái mới mà không thu tiền?`, nutTiep: 'Vẫn đổi cái mới', nutLui: 'Quay lại' });
      }
    }
    kiemNgay(nc, nc.homNay, '');
    nc.dungNeuLoi();

    const tienDong = dl.cachXuLy === 'doi' ? new Map<number, number>() : tienTungDong(db, don, dong, day.map((x) => ({ id: x.d.id, soLuong: x.soLuong })));
    const soTien = cong([...tienDong.values()], (x) => x);
    const { no, quy, traMat } = dl.cachXuLy === 'doi' ? { no: [], quy: [], traMat: 0 } : chiaTienTra(nc, don, day.map((x) => ({ aiTra: x.d.aiTra, soTien: tienDong.get(x.d.id) ?? 0 })), dl);
    const loaiNhap = dl.cachXuLy === 'doi' ? ('bao_hanh' as const) : ('khach_tra' as const);
    const kho: DongKho[] = day.flatMap((x) => {
      if (!x.m) return [];
      const nhap: DongKho[] = x.tinhTrang === 'dung_duoc' ? [{ matHangId: x.m.id, kho: x.m.kho, soLuong: x.soLuong, loai: loaiNhap, giaVon: x.d.giaVon }] : [];
      if (dl.cachXuLy !== 'doi') return nhap;
      const xuat = lieuKho(nc, x.m, x.soLuong, x.o).map((k): DongKho => ({ matHangId: (x.m as { id: number }).id, kho: k.kho, soLuong: -k.soLuong, loai: 'bao_hanh', giaVon: x.m?.giaVon, dienGiai: `Đổi cái mới cho đơn ${don.so}`, o: x.o }));
      return [...nhap, ...xuat];
    });
    nc.dungNeuLoi();

    const t = db.insert(traHang).values({ so: capSo(db, 'TH'), ngay: nc.homNay, donBanId: don.id, lyDo: dl.lyDo, cachXuLy: dl.cachXuLy, soTien, nccId: dl.nccId, thoId: dl.thoId, quyId: traMat ? dl.quyId : null, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    for (const x of day) {
      db.insert(traHangDong).values({ traHangId: t.id, donBanDongId: x.d.id, soLuong: x.soLuong, tinhTrang: x.tinhTrang, soTien: tienDong.get(x.d.id) ?? 0 }).run();
      if (x.m && x.tinhTrang === 'loi') db.insert(hangLoi).values({ traHangId: t.id, matHangId: x.m.id, soLuong: x.soLuong, giaVon: x.d.giaVon, nccId: dl.nccId as number, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
    }
    const ten = db.select().from(khach).where(eq(khach.id, don.khachId)).get()?.ten ?? '';
    const { phieu } = kho.length || no.length ? ghiSo(nc, { ct: { loai: 'tra_hang', id: t.id, so: t.so }, ngay: nc.homNay, oNgay: '', xeId: don.xeId, baoGiaId: don.baoGiaId, dienGiai: `${ten} trả hàng đơn ${don.so}`, kho, no, quy }) : { phieu: [] };
    ganTep(nc, dl.tepIds, 'tra_hang', t.id);
    if (dl.thoId && don.xeId) db.insert(phanCong).values({ xeId: don.xeId, viec: `Làm lại: ${day.map((x) => x.d.ten).join(', ')}`, ghiChu: dl.lyDo, thoId: dl.thoId, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
    if (traMat > 0) nc.canDuyet(`Hoàn ${tien(traMat)} cho ${ten}, trả hàng đơn ${don.so}. Lý do: ${dl.lyDo}.`);
    nc.ghi('Khách trả hàng', {
      loai: 'don_ban', id: don.id, lyDo: dl.lyDo,
      truocSau: `${t.so} của ${don.so}: ${day.map((x) => `${sl(x.soLuong)} ${x.d.dvt.toLowerCase()} ${thuongDau(x.d.ten)}${x.tinhTrang ? `, ${thuongDau(TINH_TRANG_HANG_TRA[x.tinhTrang])}` : ''}`).join('; ')}. ${CACH_TRA_HANG[dl.cachXuLy]}${soTien ? ` ${tien(soTien)}` : ''}`,
    });
    return { id: t.id, so: t.so, soTien, traMat, phieu };
  },
});

/** Tiền hàng trả lại giảm nợ của người đã trả tiền món đó. Trả tiền mặt chỉ phần khách đã trả thật, không đưa tiền cho người còn nợ. */
function chiaTienTra(nc: NguCanh, don: DonBan, dong: { aiTra: 'bao_hiem' | 'khach'; soTien: number }[], dl: { cachXuLy: 'doi' | 'tru_no' | 'hoan_tien'; quyId: number | null; maGiaoDich: string | null }) {
  const { db } = nc;
  const khoan = khoanCuaDon(db, don.id).map((k) => ({ ...k, giam: 0 }));
  for (const d of dong) {
    let can = d.soTien;
    const cua = (k: (typeof khoan)[number]) => (k.loaiKhach === 'cong_ty_bh' ? 'bao_hiem' : 'khach');
    for (const k of [...khoan.filter((x) => cua(x) === d.aiTra), ...khoan.filter((x) => cua(x) !== d.aiTra)]) {
      const lay = Math.min(can, k.phaiTra - k.giam);
      k.giam += lay;
      can -= lay;
    }
  }
  const no: DongNo[] = [];
  const quy: DongQuy[] = [];
  let traMat = 0;
  for (const k of khoan.filter((x) => x.giam > 0)) {
    const du = Math.max(0, k.giam - k.con);
    if (dl.cachXuLy === 'tru_no' && du > 0) nc.loi('cachXuLy', k.con > 0 ? `${k.ten} chỉ còn nợ ${tien(k.con)}. Chọn Hoàn tiền để trả phần còn lại.` : `${k.ten} không còn nợ. Chọn Hoàn tiền.`);
    // Trả tiền trước rồi mới giảm nợ, để khoản nợ không lúc nào âm.
    if (du > 0) {
      no.push({ khoanId: k.id, soTien: du, loai: 'hoan_tien', dienGiai: `Hoàn tiền cho ${k.ten}` });
      quy.push({ quyId: dl.quyId as number, soTien: -du, nhom: 'hoan_tien', doiTuong: k.ten, maGiaoDich: dl.maGiaoDich, o: 'quyId', dienGiai: `Hoàn tiền hàng trả lại của ${don.so}` });
      traMat += du;
    }
    no.push({ khoanId: k.id, soTien: -k.giam, loai: 'khach_tra_hang', o: 'cachXuLy' });
  }
  if (traMat > 0 && dl.cachXuLy === 'hoan_tien') {
    const q = dl.quyId ? layQuy(db, dl.quyId) : undefined;
    if (!q?.hoatDong) nc.loi('quyId', 'Chọn quỹ trả tiền');
    else if (soDuQuy(db, q.id) < traMat) nc.loi('quyId', CAU_MUA.traNccThieu(q.ten, soDuQuy(db, q.id)));
    kiemMaGiaoDich(nc, dl.maGiaoDich, 'maGiaoDich');
  }
  return { no, quy, traMat };
}

viec({
  duong: '/don-ban/huy-tra-hang',
  ten: 'Hủy phiếu trả hàng',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const { db } = nc;
    const t = db.select().from(traHang).where(eq(traHang.id, id)).get();
    if (!t) throw khongCo('phiếu trả hàng này');
    if (t.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', `${t.so} đã hủy rồi`);
    if (db.select().from(hangLoi).where(and(eq(hangLoi.traHangId, id), sql`${hangLoi.cach} IS NOT NULL`)).get()) nc.loi('id', 'Hàng lỗi của phiếu này đã trả nhà cung cấp, không hủy được nữa');
    nc.dungNeuLoi();
    const soDong = db.select({ n: sql<number>`(SELECT count(*) FROM the_kho WHERE ct_loai = 'tra_hang' AND ct_id = ${id}) + (SELECT count(*) FROM cong_no WHERE ct_loai = 'tra_hang' AND ct_id = ${id})` }).from(traHang).where(eq(traHang.id, id)).get()?.n ?? 0;
    if (soDong) huySo(nc, { loai: 'tra_hang', id, so: t.so }, { lyDo, o: 'id' });
    db.delete(hangLoi).where(eq(hangLoi.traHangId, id)).run();
    db.update(traHang).set({ trangThai: 'da_huy', huyLuc: nc.luc, huyNguoi: nc.nguoi.ten, huyLyDo: lyDo }).where(eq(traHang.id, id)).run();
    nc.canDuyet(`Hủy phiếu trả hàng ${t.so}. Lý do: ${lyDo}.`);
    nc.ghi(`Hủy ${t.so}`, { loai: 'don_ban', id: t.donBanId, truocSau: 'Kho, quỹ và công nợ trở lại như trước khi khách trả hàng', lyDo: [lyDo, ghiChu].filter(Boolean).join('. ') });
    return { so: t.so };
  },
});

// ---------- Hàng lỗi chờ trả nhà cung cấp
viec({
  duong: '/hang-loi/xu-ly',
  ten: 'Trả hàng lỗi cho nhà cung cấp',
  quyen: 'ca_hai',
  schema: QtHangLoi,
  lam: (nc, dl) => {
    const { db } = nc;
    const h = db.select().from(hangLoi).where(eq(hangLoi.id, dl.id)).get();
    if (!h) throw khongCo('món lỗi này');
    if (h.cach) throw new LoiNghiepVu('DA_XU_LY', 'Món này đã xử lý rồi');
    const t = db.select().from(traHang).where(eq(traHang.id, h.traHangId)).get();
    const don = layDon(db, t?.donBanId ?? 0);
    const m = db.select().from(matHang).where(eq(matHang.id, h.matHangId)).get();
    const ncc = db.select().from(nhaCungCap).where(eq(nhaCungCap.id, h.nccId)).get();
    if (!m || !t) throw khongCo('món lỗi này');
    const giaTri = Math.round((h.soLuong * h.giaVon) / 1000);
    kiemNgay(nc, nc.homNay, '');
    const nhap: DongKho = { matHangId: m.id, kho: m.kho, soLuong: h.soLuong, loai: 'bao_hanh', giaVon: h.giaVon, dienGiai: `${ncc?.ten} đền ${thuongDau(m.ten)} lỗi` };
    const xuat: DongKho = { ...nhap, soLuong: -h.soLuong, loai: 'tra_ncc', dienGiai: `Trả ${ncc?.ten} ${thuongDau(m.ten)} lỗi` };
    const no: DongNo[] = [];
    const quy: DongQuy[] = [];
    if (dl.cach === 'tru_no') {
      const k = db.select().from(khoanNo).where(and(eq(khoanNo.id, dl.khoanId ?? 0), eq(khoanNo.so, 'phai_tra'), eq(khoanNo.nccId, h.nccId))).get();
      if (!k) nc.loi('khoanId', 'Chọn phiếu mua còn nợ');
      else if (conNo(db, k.id) < giaTri) nc.loi('khoanId', `Phiếu này chỉ còn nợ ${tien(conNo(db, k.id))}`);
      else no.push({ khoanId: k.id, soTien: -giaTri, loai: 'tra_hang_ncc', o: 'khoanId' });
    }
    if (dl.cach === 'nhan_tien') {
      if (!dl.quyId || !layQuy(db, dl.quyId)?.hoatDong) nc.loi('quyId', 'Chọn quỹ nhận tiền');
      else quy.push({ quyId: dl.quyId, soTien: giaTri, nhom: 'ncc_hoan', doiTuong: ncc?.ten });
    }
    nc.dungNeuLoi();
    if (dl.cach !== 'bo') ghiSo(nc, { ct: { loai: 'hang_loi', id: h.id, so: t.so }, ngay: nc.homNay, oNgay: '', xeId: don.xeId, baoGiaId: don.baoGiaId, dienGiai: `${ncc?.ten} đền hàng lỗi của ${t.so}`, kho: dl.cach === 'doi' ? [nhap] : [nhap, xuat], no, quy });
    db.update(hangLoi).set({ cach: dl.cach, xuLyLuc: nc.luc }).where(eq(hangLoi.id, h.id)).run();
    nc.ghi('Trả hàng lỗi cho nhà cung cấp', { loai: 'nha_cung_cap', id: h.nccId, truocSau: `${sl(h.soLuong)} ${m.dvt.toLowerCase()} ${thuongDau(m.ten)} của ${t.so}: ${thuongDau(XU_LY_HANG_LOI[dl.cach])}${dl.cach === 'tru_no' || dl.cach === 'nhan_tien' ? ` ${tien(giaTri)}` : ''}` });
    return { id: h.id, giaTri };
  },
});

xem({
  duong: '/hang-loi',
  quyen: 'ca_hai',
  hoi: z.object({}),
  lam: ({ db, luc }) =>
    db
      .select({ h: hangLoi, ma: matHang.ma, ten: matHang.ten, dvt: matHang.dvt, ncc: nhaCungCap.ten, phieu: traHang.so, lyDo: traHang.lyDo, ngay: traHang.ngay, donId: donBan.id, don: donBan.so })
      .from(hangLoi)
      .innerJoin(traHang, eq(traHang.id, hangLoi.traHangId))
      .innerJoin(donBan, eq(donBan.id, traHang.donBanId))
      .innerJoin(matHang, eq(matHang.id, hangLoi.matHangId))
      .innerJoin(nhaCungCap, eq(nhaCungCap.id, hangLoi.nccId))
      .where(sql`${hangLoi.cach} IS NULL OR ${gte(hangLoi.xuLyLuc, luc - 60 * 86_400_000)}`)
      .orderBy(asc(sql`${hangLoi.cach} IS NOT NULL`), desc(hangLoi.id))
      .all()
      .map(({ h, ...x }) => ({ ...h, ...x, noNcc: noCuaNcc(db, h.nccId) })),
});
