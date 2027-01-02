import {
  BIEN_BAN_GIAO_XE, CAU, CAU_THU, cong, dinhDangNgay, dinhDangTien, giayToCua, ngayCua, QtBoSungHoSo, QtDoiHan, QtGiamNo, QtGiayToBh, QtHenNhac, QtHoSoBh, QtHuy, QtNhacNo, QtThuNo, QtViecNho, thuongDau,
} from '@garapro/core';
import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import { datCoc, doiHan, donBan, giamNo, giayToHoSo, hoSoBaoHiem, khach, khoanNo, nhacNo, tepDinhKem, viecNho } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec } from '../khung/viec.ts';
import { layDon } from './donBanChung.ts';
import { conNo, type DongNo, type DongQuy, ghiSo, huySo, moKhoan, soDuQuy } from './ghiSo.ts';
import { kiemPinNgayThu, xetPin } from './matKhau6So.ts';
import { daChot, kiemNgay } from './ngaySo.ts';
import { ganTep } from './tep.ts';
import { ghiThuNo, kiemAnh, kiemQuyNhan, layKhoanThu } from './thuChi.ts';

const tien = dinhDangTien;
export const layKhach = (db: Db, id: number) => {
  const k = db.select().from(khach).where(eq(khach.id, id)).get();
  if (!k) throw khongCo('khách này');
  return k;
};
/** Mọi khoản một khách còn nợ, khoản bán trước đứng trước để tiền trả vào đơn cũ nhất trước. */
export const khoanConNo = (db: Db, khachId: number) =>
  db.select().from(khoanNo).where(and(eq(khoanNo.so, 'phai_thu'), eq(khoanNo.khachId, khachId))).orderBy(khoanNo.ngay, khoanNo.id).all().map((k) => ({ ...k, con: conNo(db, k.id) })).filter((k) => k.con > 0);

// ---------- Thu nợ
viec({
  duong: '/cong-no/thu',
  ten: 'Thu nợ khách',
  quyen: 'ca_hai',
  schema: QtThuNo,
  truoc: kiemPinNgayThu,
  lam: (nc, dl) => {
    const { db } = nc;
    xetPin(nc);
    const ai = layKhach(db, dl.khachId);
    const ds = khoanConNo(db, ai.id);
    const tongNo = cong(ds, (k) => k.con);
    const thua = dl.soTien - tongNo;
    if (thua > 0 && !dl.xuLyThua) nc.loi('soTien', CAU_THU.nhieuHonNo(thua));
    kiemNgay(nc, dl.ngay);
    const q = kiemQuyNhan(nc, dl);
    kiemAnh(nc, dl.tepIds, 'tepIds');
    const cac = dl.chia.flatMap((c, i) => {
      const k = ds.find((x) => x.id === c.khoanId);
      if (!k) return c.soTien > 0 ? (nc.loi(`chia.${i}.soTien`, CAU_THU.daTraDu), []) : [];
      if (c.soTien > k.con) nc.loi(`chia.${i}.soTien`, CAU_THU.hetNoDon(k.con));
      return c.soTien > 0 ? [{ k, soTien: c.soTien, o: `chia.${i}.soTien` }] : [];
    });
    if (new Set(cac.map((c) => c.k.id)).size !== cac.length) nc.loi('chia', 'Mỗi đơn chỉ ghi một dòng');
    const daChia = cong(cac, (c) => c.soTien);
    const canChia = Math.min(dl.soTien, tongNo);
    if (daChia !== canChia) nc.loi('chia', daChia > canChia ? CAU_THU.chiaThua(daChia - canChia) : CAU_THU.chuaChia(canChia - daChia));
    const truocBan = cac.find((c) => dl.ngay < c.k.ngay);
    if (truocBan) nc.loi('ngay', CAU_THU.truocBan(truocBan.k.gocSo, truocBan.k.ngay));
    nc.dungNeuLoi();

    const quyThem: DongQuy[] = [];
    const noThem: DongNo[] = [];
    let cocId: number | null = null;
    if (thua > 0 && dl.xuLyThua === 'giu_coc') {
      cocId = moKhoan(nc, { so: 'coc', khachId: ai.id, gocLoai: 'khach', gocId: ai.id, gocSo: 'Tiền trả thừa', ngay: dl.ngay, dienGiai: `Tiền ${ai.ten} trả thừa` });
      noThem.push({ khoanId: cocId, soTien: thua, loai: 'nhan_coc', dienGiai: `Giữ ${tien(thua)} trả thừa làm tiền cọc` });
    } else if (thua > 0) {
      quyThem.push({ quyId: dl.quyId, soTien: -thua, nhom: 'hoan_tien', doiTuong: ai.ten, dienGiai: `Trả lại tiền thừa cho ${ai.ten}` });
      nc.canDuyet(`Trả lại ${tien(thua)} tiền thừa cho ${ai.ten}.`);
    }
    const don = cac.map((c) => c.k.gocSo).join(', ');
    const { phieu, ct } = ghiThuNo(nc, { ngay: dl.ngay, quyId: dl.quyId, soTien: dl.soTien, maGiaoDich: dl.maGiaoDich, dienGiai: `${ai.ten} trả nợ ${don}${dl.noiDung ? `, nội dung ${dl.noiDung}` : ''}`, doiTuong: ai.ten, cac, quyThem, noThem });
    if (cocId) db.insert(datCoc).values({ khoanId: cocId, phieuId: ct.id, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
    ganTep(nc, dl.tepIds, 'phieu', ct.id, 'chung_tu');
    const con = tongNo - daChia;
    nc.ghi('Thu nợ khách', { loai: 'khach', id: ai.id, truocSau: `${phieu[0]?.so}, ${ai.ten} trả ${tien(dl.soTien)} vào ${q?.ten}: ${cac.map((c) => `${c.k.gocSo} ${tien(c.soTien)}`).join(', ')}. Còn nợ ${tien(con)}${thua > 0 ? `, thừa ${tien(thua)} ${dl.xuLyThua === 'giu_coc' ? 'giữ làm tiền cọc' : 'trả lại khách'}` : ''}` });
    return { id: ct.id, so: phieu[0]?.so ?? '', phieu, conNo: con, quy: { ten: q?.ten ?? '', con: soDuQuy(db, dl.quyId) } };
  },
});

// ---------- Đổi hạn, giảm nợ
/** Khoản còn nợ và đã hẹn ngày trả. Đơn chưa thu lần nào thì phải làm ở bước Thu tiền của đơn. */
function khoanDangNo(nc: NguCanh, id: number) {
  const k = layKhoanThu(nc.db, id);
  const con = conNo(nc.db, k.id);
  if (con <= 0) throw new LoiNghiepVu('DA_TRA_DU', CAU_THU.daTraDu);
  if (k.gocLoai === 'don_ban' && !k.hanTra) throw new LoiNghiepVu('CHUA_GHI_NO', CAU_THU.chuaGhiNo);
  return { k, con };
}

viec({
  duong: '/cong-no/doi-han',
  ten: 'Đổi hạn trả',
  quyen: 'ca_hai',
  schema: QtDoiHan,
  lam: (nc, dl) => {
    const { db } = nc;
    const { k } = khoanDangNo(nc, dl.khoanId);
    if (k.hanTra && dl.hanMoi <= k.hanTra) nc.loi('hanMoi', CAU_THU.hanCu(k.hanTra));
    nc.dungNeuLoi();
    db.insert(doiHan).values({ ...dl, hanCu: k.hanTra, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
    db.update(khoanNo).set({ hanTra: dl.hanMoi }).where(eq(khoanNo.id, k.id)).run();
    const soLan = db.select().from(doiHan).where(eq(doiHan.khoanId, k.id)).all().length;
    nc.ghi('Đổi hạn trả', { loai: k.gocLoai === 'don_ban' ? 'don_ban' : 'khach', id: k.gocLoai === 'don_ban' ? k.gocId : (k.khachId ?? 0), truocSau: `${k.gocSo}: hạn trả từ ${k.hanTra ? dinhDangNgay(k.hanTra) : 'chưa hẹn'} thành ${dinhDangNgay(dl.hanMoi)}${dl.nguoiDongY ? `, ${dl.nguoiDongY} đồng ý` : ''}`, lyDo: dl.lyDo });
    return { id: k.id, soLan };
  },
});

viec({
  duong: '/cong-no/giam',
  ten: 'Giảm số tiền khách nợ',
  quyen: 'ca_hai',
  schema: QtGiamNo,
  lam: (nc, dl) => {
    const { db } = nc;
    const { k, con } = khoanDangNo(nc, dl.khoanId);
    const chenh = con - dl.soDuyet;
    if (chenh < 0) nc.loi('soDuyet', CAU_THU.nhieuHonDangNo(con));
    else if (chenh === 0) nc.loi('soDuyet', CAU_THU.khongChenh);
    const don = k.gocLoai === 'don_ban' ? layDon(db, k.gocId) : undefined;
    const chuXe = dl.aiChiu === 'chu_xe';
    if (chuXe && (!don || don.khachId === k.khachId)) nc.loi('aiChiu', CAU_THU.laChuXe);
    if (chuXe && dl.hanTra && dl.hanTra < nc.homNay) nc.loi('hanTra', 'Hạn trả phải từ hôm nay trở đi');
    if (daChot(db, nc.homNay)) nc.loi('', CAU_THU.daChotSo);
    kiemAnh(nc, dl.tepIds, 'tepIds');
    nc.dungNeuLoi();
    const khoanMoiId = chuXe && don ? moKhoan(nc, { so: 'phai_thu', khachId: don.khachId, gocLoai: 'don_ban', gocId: don.id, gocSo: don.so, ngay: nc.homNay, hanTra: dl.hanTra, xeId: don.xeId, dienGiai: `Phần bảo hiểm không trả của đơn ${don.so}` }) : null;
    const g = db.insert(giamNo).values({ khoanId: k.id, soTien: chenh, aiChiu: dl.aiChiu, khoanMoiId, lyDo: dl.lyDo, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    ghiSo(nc, {
      ct: { loai: 'giam_no', id: g.id, so: k.gocSo }, ngay: nc.homNay, oNgay: '', xeId: don?.xeId ?? k.xeId, baoGiaId: don?.baoGiaId ?? null, dienGiai: `${chuXe ? 'Chuyển sang nợ của chủ xe' : 'Giảm nợ, gara chịu'}, đơn ${k.gocSo}: ${dl.lyDo}`,
      no: khoanMoiId ? [{ khoanId: k.id, soTien: -chenh, loai: 'chuyen_no' }, { khoanId: khoanMoiId, soTien: chenh, loai: 'chuyen_no' }] : [{ khoanId: k.id, soTien: -chenh, loai: 'giam_no' }],
    });
    ganTep(nc, dl.tepIds, 'giam_no', g.id, 'van_ban');
    nc.ghi('Giảm số tiền khách nợ', { loai: don ? 'don_ban' : 'khach', id: don?.id ?? k.khachId ?? 0, truocSau: `${k.gocSo}: nợ từ ${tien(con)} còn ${tien(dl.soDuyet)}, ${chuXe && don ? `${tien(chenh)} chuyển sang ${layKhach(db, don.khachId).ten}` : `gara chịu ${tien(chenh)}`}`, lyDo: dl.lyDo });
    return { id: g.id, chenh, con: dl.soDuyet };
  },
});

viec({
  duong: '/cong-no/huy-giam',
  ten: 'Hủy giảm nợ',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const { db } = nc;
    const g = db.select().from(giamNo).where(eq(giamNo.id, id)).get();
    if (!g) throw khongCo('lần giảm nợ này');
    if (g.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', 'Lần giảm nợ này đã hủy rồi');
    const k = layKhoanThu(db, g.khoanId);
    huySo(nc, { loai: 'giam_no', id: g.id, so: k.gocSo }, { lyDo, o: 'id' });
    db.update(giamNo).set({ trangThai: 'da_huy', huyLuc: nc.luc, huyNguoi: nc.nguoi.ten, huyLyDo: lyDo }).where(eq(giamNo.id, g.id)).run();
    nc.canDuyet(`Hủy giảm nợ ${tien(g.soTien)} của đơn ${k.gocSo}. Lý do: ${lyDo}.`);
    nc.ghi('Hủy giảm nợ', { loai: k.gocLoai === 'don_ban' ? 'don_ban' : 'khach', id: k.gocLoai === 'don_ban' ? k.gocId : (k.khachId ?? 0), truocSau: `${k.gocSo} nợ lại ${tien(g.soTien)}`, lyDo: [lyDo, ghiChu].filter(Boolean).join('. ') });
    return { id: g.id };
  },
});

// ---------- Nhắc nợ
export const lanNhacCuoi = (db: Db, khachId: number, khoanId: number) => db.select().from(nhacNo).where(eq(nhacNo.khachId, khachId)).orderBy(desc(nhacNo.id)).all().find((n) => n.khoanIds.includes(khoanId));
const cacKhoan = (nc: NguCanh, khachId: number, ids: number[]) => {
  const ds = khoanConNo(nc.db, khachId).filter((k) => ids.includes(k.id));
  if (ds.length !== new Set(ids).size) nc.loi('khoanIds', CAU_THU.daTraDu);
  nc.dungNeuLoi();
  return ds;
};
const dongViecNhac = (nc: NguCanh, khachId: number, ids: number[]) => nc.db.update(viecNho).set({ xongLuc: nc.luc }).where(and(eq(viecNho.loai, 'nhac_no'), eq(viecNho.khachId, khachId), inArray(viecNho.khoanId, ids), isNull(viecNho.xongLuc))).run();

viec({
  duong: '/cong-no/nhac',
  ten: 'Nhắc nợ',
  quyen: 'ca_hai',
  schema: QtNhacNo,
  lam: (nc, dl) => {
    const { db } = nc;
    const ai = layKhach(db, dl.khachId);
    const ds = cacKhoan(nc, ai.id, dl.khoanIds);
    for (const k of ds) {
      const cu = lanNhacCuoi(db, ai.id, k.id);
      if (cu && nc.luc - cu.luc < 3 * 86_400_000) nc.canhBao({ ma: `VUA_NHAC_${k.id}`, o: 'khoanIds', tieuDe: 'Vừa nhắc khách này', ngan: CAU_THU.vuaNhac(k.gocSo, ngayCua(cu.luc)), noiDung: CAU_THU.vuaNhac(k.gocSo, ngayCua(cu.luc)), nutTiep: 'Vẫn nhắc', nutLui: 'Để sau' });
    }
    const n = db.insert(nhacNo).values({ ...dl, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    dongViecNhac(nc, ai.id, dl.khoanIds);
    nc.ghi('Nhắc nợ', { loai: 'khach', id: ai.id, truocSau: `Gửi tin nhắc đơn ${ds.map((k) => k.gocSo).join(', ')} qua Zalo cho ${dl.nguoiNhan}, ${dl.dienThoai}` });
    return { id: n.id };
  },
});

viec({
  duong: '/cong-no/hen-nhac',
  ten: 'Hẹn nhắc nợ',
  quyen: 'ca_hai',
  schema: QtHenNhac,
  lam: (nc, dl) => {
    const { db } = nc;
    const ai = layKhach(db, dl.khachId);
    if (dl.ngay <= nc.homNay) nc.loi('ngay', CAU_THU.henTuMai);
    const ds = cacKhoan(nc, ai.id, dl.khoanIds);
    dongViecNhac(nc, ai.id, dl.khoanIds);
    for (const k of ds) db.insert(viecNho).values({ loai: 'nhac_no', khachId: ai.id, khoanId: k.id, noiDung: `Nhắc ${ai.ten} trả đơn ${k.gocSo}`, ngay: dl.ngay, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
    nc.ghi('Hẹn nhắc nợ', { loai: 'khach', id: ai.id, truocSau: `Nhắc ${ds.map((k) => k.gocSo).join(', ')} vào ngày ${dinhDangNgay(dl.ngay)}` });
    return { ngay: dl.ngay };
  },
});

viec({
  duong: '/viec-nho/xong',
  ten: 'Xong việc cần nhớ',
  quyen: 'ca_hai',
  schema: QtViecNho,
  lam: (nc, { id }) => {
    const v = nc.db.select().from(viecNho).where(eq(viecNho.id, id)).get();
    if (!v) throw khongCo('việc này');
    nc.db.update(viecNho).set({ xongLuc: nc.luc }).where(eq(viecNho.id, id)).run();
    nc.ghi('Xong việc cần nhớ', { loai: 'khach', id: v.khachId, truocSau: v.noiDung });
    return { id };
  },
});

// ---------- Hồ sơ bảo hiểm của một đơn
/** Hồ sơ bảo hiểm của khoản nợ này, kèm giấy nào có rồi, giấy nào còn thiếu. Khách tự trả thì không có hồ sơ. */
export function hoSoCuaKhoan(db: Db, k: { gocLoai: string; gocId: number; khachId: number | null }) {
  if (k.gocLoai !== 'don_ban') return null;
  const don = db.select().from(donBan).where(eq(donBan.id, k.gocId)).get();
  const hs = don?.baoGiaId ? db.select().from(hoSoBaoHiem).where(eq(hoSoBaoHiem.baoGiaId, don.baoGiaId)).get() : undefined;
  if (!don || !hs || hs.congTyId !== k.khachId) return null;
  const co = db.select({ ten: giayToHoSo.ten, ngay: giayToHoSo.ngay, tepId: giayToHoSo.tepId, tep: tepDinhKem.ten, kieu: tepDinhKem.kieu }).from(giayToHoSo).innerJoin(tepDinhKem, eq(tepDinhKem.id, giayToHoSo.tepId)).where(eq(giayToHoSo.hoSoId, hs.id)).all();
  const giay = giayToCua(layKhach(db, hs.congTyId)).map((ten) => ({ ten, co: co.find((c) => c.ten === ten) ?? null }));
  return { id: hs.id, soHoSo: hs.soHoSo, giamDinh: hs.giamDinh, dienThoaiGiamDinh: hs.dienThoaiGiamDinh, donId: don.id, so: don.so, ngayBan: don.ngay, giay, thieu: giay.filter((g) => !g.co).map((g) => g.ten) };
}

viec({
  duong: '/cong-no/ho-so',
  ten: 'Lưu hồ sơ bảo hiểm',
  quyen: 'ca_hai',
  schema: QtHoSoBh,
  lam: (nc, dl) => {
    const { db } = nc;
    const hs = db.select().from(hoSoBaoHiem).where(eq(hoSoBaoHiem.id, dl.hoSoId)).get();
    if (!hs) throw khongCo('hồ sơ này');
    const don = db.select().from(donBan).where(and(eq(donBan.baoGiaId, hs.baoGiaId), eq(donBan.trangThai, 'da_ghi'))).get();
    if (!don) throw khongCo('đơn bán của hồ sơ này');
    const ten = giayToCua(layKhach(db, hs.congTyId));
    const cu = db.select().from(giayToHoSo).where(eq(giayToHoSo.hoSoId, hs.id)).all();
    const doi: string[] = [];
    dl.giay.forEach((g, i) => {
      const c = cu.find((x) => x.ten === g.ten);
      if (!ten.includes(g.ten)) return;
      if (!g.tepId || !g.ngay) {
        if (c) {
          db.delete(giayToHoSo).where(eq(giayToHoSo.id, c.id)).run();
          doi.push(`bỏ ${thuongDau(g.ten)}`);
        }
        return;
      }
      if (g.ngay > nc.homNay) nc.loi(`giay.${i}.ngay`, CAU.chuaToi);
      else if (g.ten === BIEN_BAN_GIAO_XE && g.ngay < don.ngay) nc.loi(`giay.${i}.ngay`, CAU_THU.truocNgayBan(don.ngay));
      const t = db.select().from(tepDinhKem).where(eq(tepDinhKem.id, g.tepId)).get();
      // Hóa đơn điện tử là file XML, các giấy khác phải là ảnh chụp hoặc PDF.
      if (t?.kieu === 'application/xml' && !g.ten.startsWith('Hóa đơn')) nc.loi(`giay.${i}.tepId`, CAU_THU.loaiAnh);
      if (Object.keys(nc.loiO).length) return;
      if (c?.tepId !== g.tepId) ganTep(nc, [g.tepId], 'giay_to', hs.id, g.ten);
      if (c && (c.tepId !== g.tepId || c.ngay !== g.ngay)) db.update(giayToHoSo).set({ ngay: g.ngay, tepId: g.tepId, luc: nc.luc, nguoiId: nc.nguoi.id }).where(eq(giayToHoSo.id, c.id)).run();
      else if (!c) db.insert(giayToHoSo).values({ hoSoId: hs.id, ten: g.ten, ngay: g.ngay, tepId: g.tepId, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
      if (!c || c.tepId !== g.tepId || c.ngay !== g.ngay) doi.push(`${c ? 'đổi' : 'thêm'} ${thuongDau(g.ten)}`);
    });
    nc.dungNeuLoi();
    const sau = hoSoCuaKhoan(db, { gocLoai: 'don_ban', gocId: don.id, khachId: hs.congTyId });
    const thieu = sau?.thieu ?? [];
    if (!thieu.length) db.update(viecNho).set({ xongLuc: nc.luc }).where(and(eq(viecNho.loai, 'bo_sung_ho_so'), inArray(viecNho.khoanId, db.select({ id: khoanNo.id }).from(khoanNo).where(and(eq(khoanNo.gocLoai, 'don_ban'), eq(khoanNo.gocId, don.id)))), isNull(viecNho.xongLuc))).run();
    nc.ghi('Lưu hồ sơ bảo hiểm', { loai: 'don_ban', id: don.id, truocSau: `Hồ sơ ${hs.soHoSo}, đơn ${don.so}: ${doi.join(', ') || 'không đổi gì'}. ${thieu.length ? `Còn thiếu ${thieu.map(thuongDau).join(', ')}` : `Đủ ${ten.length} trên ${ten.length}`}` });
    return { id: hs.id, du: ten.length - thieu.length, tong: ten.length, thieu };
  },
});

viec({
  duong: '/cong-no/giay-to',
  ten: 'Sửa danh sách giấy tờ bảo hiểm',
  quyen: 'ca_hai',
  schema: QtGiayToBh,
  lam: (nc, dl) => {
    const k = layKhach(nc.db, dl.khachId);
    if (k.loai !== 'cong_ty_bh') nc.loi('khachId', 'Chọn công ty bảo hiểm');
    const trung = dl.giayTo.findIndex((t, i) => dl.giayTo.indexOf(t) !== i);
    if (trung >= 0) nc.loi(`giayTo.${trung}`, 'Giấy này đã có ở dòng trên');
    nc.dungNeuLoi();
    nc.db.update(khach).set({ giayTo: dl.giayTo }).where(eq(khach.id, k.id)).run();
    nc.ghi('Sửa danh sách giấy tờ bảo hiểm', { loai: 'khach', id: k.id, truocSau: `${k.ten} cần: ${dl.giayTo.join(', ')}` });
    return { id: k.id };
  },
});

viec({
  duong: '/cong-no/viec-ho-so',
  ten: 'Tạo việc bổ sung hồ sơ',
  quyen: 'ca_hai',
  schema: QtBoSungHoSo,
  lam: (nc, { khoanId }) => {
    const { db } = nc;
    const k = layKhoanThu(db, khoanId);
    const hs = hoSoCuaKhoan(db, k);
    if (!hs?.thieu.length) throw new LoiNghiepVu('DU_HO_SO', `Đã đủ ${hs?.giay.length ?? 0} giấy tờ`);
    if (db.select().from(viecNho).where(and(eq(viecNho.loai, 'bo_sung_ho_so'), eq(viecNho.khoanId, k.id), isNull(viecNho.xongLuc))).get()) throw new LoiNghiepVu('DA_CO', 'Đã có việc bổ sung hồ sơ cho đơn này');
    const noiDung = `Bổ sung ${hs.thieu.map(thuongDau).join(', ')} cho đơn ${k.gocSo}, hồ sơ ${hs.soHoSo}`;
    const v = db.insert(viecNho).values({ loai: 'bo_sung_ho_so', khachId: k.khachId as number, khoanId: k.id, noiDung, ngay: nc.homNay, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    nc.ghi('Tạo việc bổ sung hồ sơ', { loai: 'khach', id: k.khachId as number, truocSau: noiDung });
    return { id: v.id, noiDung };
  },
});
