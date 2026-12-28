import {
  type BanTien, CACH_XAC_NHAN, CAU_BAN, chiaNhieuBan, congNgay, dinhDangNgayGio, dinhDangSoLuong, dinhDangTien, giaSauGiam, type KhiBo, lucTu, QtBanMoi, QtBaoGia, QtDoiHang, QtDuyet, QtGuiBaoGia, QtHuy, QtPhatSinh,
  QtTuChoi, tienDongBan, tongBan, tongNhieuBan, thuongDau, type TrangThaiBg,
} from '@garapro/core';
import { and, asc, desc, eq, inArray, max, ne } from 'drizzle-orm';
import { baoGia, baoGiaBan, baoGiaDong, congTho, donBan, hoSoBaoHiem, khach, matHang, nhanVien, phanCong, tepDinhKem, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec } from '../khung/viec.ts';
import { nhanCoc } from './coc.ts';
import { chuaThuXong } from './donBanChung.ts';
import { boGiu, giuCho, thieuHang } from './giuHang.ts';
import { xeVaKhach } from './khachXe.ts';
import { xoaNhap } from './nhap.ts';
import { capSo } from './soChungTu.ts';
import { ganTep } from './tep.ts';
import { layTiepNhan, phieuDangMo } from './tiepNhan.ts';

export type BaoGia = typeof baoGia.$inferSelect;
export type Ban = typeof baoGiaBan.$inferSelect;
export type DongBg = typeof baoGiaDong.$inferSelect;
const tien = dinhDangTien;
const sl = dinhDangSoLuong;

export const layBaoGia = (db: Db, id: number): BaoGia => {
  const b = db.select().from(baoGia).where(eq(baoGia.id, id)).get();
  if (!b) throw khongCo('báo giá này');
  return b;
};
export const cacBan = (db: Db, baoGiaId: number): Ban[] => db.select().from(baoGiaBan).where(eq(baoGiaBan.baoGiaId, baoGiaId)).orderBy(asc(baoGiaBan.id)).all();
/** Bản mới nhất của phần chính. */
export function banChinh(db: Db, baoGiaId: number): Ban {
  const b = db.select().from(baoGiaBan).where(and(eq(baoGiaBan.baoGiaId, baoGiaId), eq(baoGiaBan.loai, 'chinh'))).orderBy(desc(baoGiaBan.ban)).get();
  if (!b) throw khongCo('báo giá này');
  return b;
}
export const dongCuaBan = (db: Db, banId: number): DongBg[] => db.select().from(baoGiaDong).where(eq(baoGiaDong.banId, banId)).orderBy(asc(baoGiaDong.id)).all();
export const donCuaBaoGia = (db: Db, id: number) => db.select().from(donBan).where(and(eq(donBan.baoGiaId, id), eq(donBan.trangThai, 'da_ghi'))).get();
export const hoSoCua = (db: Db, id: number) => db.select().from(hoSoBaoHiem).where(eq(hoSoBaoHiem.baoGiaId, id)).get();

/** Các hạng mục khách đã đồng ý, kể cả phát sinh. Đây là phần được làm và được tính tiền. */
export const banDaDuyet = (db: Db, baoGiaId: number): { ban: Ban; chietKhau: number; dong: DongBg[] }[] =>
  cacBan(db, baoGiaId).filter((b) => b.trangThai === 'da_duyet').map((ban) => ({ ban, chietKhau: ban.chietKhau, dong: dongCuaBan(db, ban.id).filter((d) => d.dongY) }));
export const tongDaDuyet = (db: Db, baoGiaId: number): number => tongNhieuBan(banDaDuyet(db, baoGiaId)).tong;

/** Tiền của một báo giá: đã duyệt thì tính phần khách đồng ý, chưa duyệt thì tính bản mới nhất. */
export function tienBaoGia(db: Db, b: BaoGia) {
  const duyet = banDaDuyet(db, b.id);
  const chinh = banChinh(db, b.id);
  const ds: BanTien[] = duyet.length ? duyet : [{ chietKhau: chinh.chietKhau, dong: dongCuaBan(db, chinh.id) }];
  return { ...tongNhieuBan(ds), chia: b.loaiKhach === 'bao_hiem' ? chiaNhieuBan(ds, hoSoCua(db, b.id)?.mucTuTra ?? 0) : null };
}

/** Trạng thái người dùng thấy, tính từ hàng giữ, việc của thợ và đơn bán nên không bao giờ lệch với sổ. */
export function trangThaiBaoGia(db: Db, b: BaoGia): TrangThaiBg {
  if (b.trangThai !== 'da_duyet') return b.trangThai;
  const don = donCuaBaoGia(db, b.id);
  if (don) return chuaThuXong(db, don.id) ? 'cho_thu' : 'da_xong';
  const viecTho = db.select({ t: phanCong.trangThai }).from(phanCong).where(eq(phanCong.baoGiaId, b.id)).all();
  const xong = viecTho.every((v) => v.t === 'da_xong');
  if (!xong && viecTho.some((v) => v.t !== 'cho_lam')) return 'dang_lam';
  if (thieuHang(db, b.id).length) return 'cho_hang';
  return xong ? 'cho_thu' : 'da_duyet';
}

// ---------- Kiểm từng dòng, dùng chung cho báo giá, bản mới, phát sinh và bán lẻ
export type DongVao = { loai: 'dich_vu' | 'hang_hoa'; congThoId: number | null; matHangId: number | null; ten: string; dvt: string; soLuong: number; donGia: number; giam?: number; aiTra?: 'bao_hiem' | 'khach' | null; thoId?: number | null; baoHanhThang?: number; ghiChuTho?: string | null; gocId?: number | null };

export function kiemDongBan(nc: NguCanh, dong: readonly DongVao[], chietKhau: number, daChoLo: readonly DongBg[] = []) {
  const { db } = nc;
  const day = dong.map((d, i) => {
    const chung = { loai: d.loai, soLuong: d.soLuong, donGia: d.donGia, giam: d.giam ?? 0, aiTra: d.aiTra ?? ('khach' as const), thoId: d.thoId ?? null, baoHanhThang: d.baoHanhThang ?? 0, ghiChuTho: d.ghiChuTho ?? null, gocId: d.gocId ?? null };
    if (d.thoId && !db.select().from(nhanVien).where(eq(nhanVien.id, d.thoId)).get()) nc.loi(`dong.${i}.thoId`, 'Chọn thợ');
    if (d.loai === 'dich_vu') {
      const c = d.congThoId ? db.select().from(congTho).where(eq(congTho.id, d.congThoId)).get() : undefined;
      return { ...chung, congThoId: c?.id ?? null, matHangId: null, ten: d.ten, dvt: d.dvt, choBanLo: false, m: undefined };
    }
    const m = db.select().from(matHang).where(eq(matHang.id, d.matHangId as number)).get();
    if (!m) throw khongCo('mặt hàng này');
    const that = giaSauGiam(d.donGia, chung.giam, chietKhau);
    const lo = that < m.giaVon;
    // Chủ gara đã đồng ý món này ở mức giá thấp hơn hoặc bằng rồi thì không hỏi lại.
    const daCho = lo && daChoLo.some((c) => c.choBanLo && c.matHangId === m.id && giaSauGiam(c.donGia, c.giam) <= giaSauGiam(d.donGia, chung.giam));
    if (lo && !daCho && d.donGia > 0) {
      nc.canhBao({
        ma: `BAN_LO_${m.ma}`, o: `dong.${i}.donGia`, ngan: CAU_BAN.duoiVon(m.giaVon), tieuDe: 'Giá bán thấp hơn giá vốn',
        noiDung: `${m.ten}: bán ${tien(that)}, vốn ${tien(m.giaVon)}, lỗ ${tien(m.giaVon - that)} mỗi ${m.dvt.toLowerCase()}.`, nutTiep: 'Vẫn bán giá này', nutLui: 'Sửa giá', canLyDo: true,
      });
      nc.canDuyet(`Bán dưới giá vốn: ${m.ten} ${tien(that)}, vốn ${tien(m.giaVon)}.`);
    }
    return { ...chung, congThoId: null, matHangId: m.id, ten: m.ten, dvt: m.dvt, choBanLo: lo, m };
  });
  day.forEach((d, i) => {
    const j = d.m ? day.findIndex((x, k) => k > i && x.matHangId === d.matHangId && x.donGia === d.donGia) : -1;
    if (d.m && j > 0) nc.canhBao({ ma: `GOP_${d.m.ma}`, o: `dong.${j}.matHangId`, ngan: `${d.m.ma} đã có ở dòng ${i + 1}, gộp lại`, tieuDe: 'Hai dòng cùng một món', noiDung: `${d.m.ten} có ở dòng ${i + 1} và dòng ${j + 1}, cùng giá. Nên gộp lại thành một dòng.`, nutTiep: 'Vẫn để hai dòng', nutLui: 'Gộp lại' });
  });
  return day;
}
const luuDong = (db: Db, banId: number, day: ReturnType<typeof kiemDongBan>) => {
  for (const { m: _m, ...d } of day) db.insert(baoGiaDong).values({ ...d, banId }).run();
};

const kiemHenXong = (nc: NguCanh, hen: string, o = 'henXong') => void (lucTu(hen) <= nc.luc && nc.loi(o, CAU_BAN.gioNayQua));

// ---------- Lập báo giá
viec({
  duong: '/bao-gia/luu',
  ten: 'Lưu báo giá',
  quyen: 'ca_hai',
  schema: QtBaoGia,
  lam: (nc, dl) => {
    const { db } = nc;
    const cu = dl.id ? layBaoGia(db, dl.id) : undefined;
    if (cu && cu.trangThai !== 'nhap') throw new LoiNghiepVu('KHONG_SUA_DUOC', cu.trangThai === 'da_duyet' ? 'Giá đã chốt với khách. Muốn thêm việc thì báo phát sinh.' : 'Báo giá đã gửi khách, sửa thì tạo bản mới.', { tieuDe: `${cu.so} không sửa thẳng được` });
    const laBaoHiem = dl.loaiKhach === 'bao_hiem';
    const ngayLap = cu?.ngay ?? nc.homNay;
    if (dl.hieuLuc <= ngayLap) nc.loi('hieuLuc', CAU_BAN.sauNgayLap(ngayLap));
    kiemHenXong(nc, dl.henXong);
    const bh = laBaoHiem ? db.select().from(khach).where(eq(khach.id, dl.congTyBhId ?? 0)).get() : undefined;
    if (laBaoHiem && bh?.loai !== 'cong_ty_bh') nc.loi('congTyBhId', 'Chọn công ty bảo hiểm');
    const { xe: x, khach: k } = xeVaKhach(nc, dl, { loai: dl.loaiKhach, congTyBhId: dl.congTyBhId });
    // Không chọn phiếu tiếp nhận mà xe đang ở xưởng thì tự nối vào phiếu đang mở.
    const tn = dl.tiepNhanId ? layTiepNhan(db, dl.tiepNhanId) : phieuDangMo(db, x.id);
    if (tn && tn.xeId !== x.id) nc.loi('tiepNhanId', `Phiếu ${tn.so} là của xe khác`);
    if (laBaoHiem && dl.soHoSo) {
      const trung = db.select({ bienSo: xe.bienSo }).from(hoSoBaoHiem).innerJoin(xe, eq(xe.id, hoSoBaoHiem.xeId)).where(and(eq(hoSoBaoHiem.soHoSo, dl.soHoSo), ne(hoSoBaoHiem.xeId, x.id))).get();
      if (trung) nc.loi('soHoSo', CAU_BAN.hoSoTrung(trung.bienSo));
    }
    const day = kiemDongBan(nc, dl.dong, dl.chietKhau, cu ? dongCuaBan(db, banChinh(db, cu.id).id) : []);
    nc.dungNeuLoi();

    const cot = { tiepNhanId: tn?.id ?? null, xeId: x.id, khachId: k.id, loaiKhach: dl.loaiKhach, soKm: dl.soKm, hieuLuc: dl.hieuLuc, henXong: dl.henXong, ghiChuNoiBo: dl.ghiChuNoiBo, nhacKm: dl.nhacKm };
    const b = cu ? db.update(baoGia).set(cot).where(eq(baoGia.id, cu.id)).returning().get() : db.insert(baoGia).values({ ...cot, so: capSo(db, 'BG'), ngay: nc.homNay, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    let ban: Ban;
    if (cu) {
      ban = banChinh(db, cu.id);
      db.delete(baoGiaDong).where(eq(baoGiaDong.banId, ban.id)).run();
      ban = db.update(baoGiaBan).set({ chietKhau: dl.chietKhau, ghiChuKhach: dl.ghiChuKhach }).where(eq(baoGiaBan.id, ban.id)).returning().get();
    } else ban = db.insert(baoGiaBan).values({ baoGiaId: b.id, loai: 'chinh', ban: 1, chietKhau: dl.chietKhau, ghiChuKhach: dl.ghiChuKhach, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    luuDong(db, ban.id, day);

    if (laBaoHiem) {
      const hs = { congTyId: dl.congTyBhId as number, xeId: x.id, soHoSo: dl.soHoSo as string, mucTuTra: dl.chia.mucTuTra, giamDinh: dl.chia.giamDinh, dienThoaiGiamDinh: dl.chia.dienThoaiGiamDinh };
      db.insert(hoSoBaoHiem).values({ ...hs, baoGiaId: b.id, luc: nc.luc, nguoiId: nc.nguoi.id }).onConflictDoUpdate({ target: hoSoBaoHiem.baoGiaId, set: hs }).run();
    } else db.delete(hoSoBaoHiem).where(eq(hoSoBaoHiem.baoGiaId, b.id)).run();
    ganTep(nc, dl.tepIds, 'bao_gia', b.id, 'hong');
    ganTep(nc, dl.chia.tepIds, 'bao_gia', b.id, 'bao_lanh');
    if (laBaoHiem && !anhHong(db, b)) nc.loi('tepIds', 'Chưa có ảnh hư hỏng cho bảo hiểm');
    nc.dungNeuLoi();
    if (dl.nhapId) xoaNhap(nc, dl.nhapId);
    const { tong } = tongBan(dl.dong, dl.chietKhau);
    nc.ghi(cu ? 'Sửa báo giá' : 'Lập báo giá', { loai: 'bao_gia', id: b.id, truocSau: `${b.so}, xe ${x.bienSo}, ${dl.dong.length} hạng mục, ${tien(tong)}` });
    return { id: b.id, so: b.so, tong };
  },
});

/** Số ảnh hư hỏng của báo giá, tính cả ảnh chụp lúc nhận xe. */
function anhHong(db: Db, b: BaoGia): number {
  return db.select({ loai: tepDinhKem.loai, dt: tepDinhKem.doiTuongId }).from(tepDinhKem).where(eq(tepDinhKem.nhom, 'hong')).all().filter((t) => (t.loai === 'bao_gia' && t.dt === b.id) || (t.loai === 'tiep_nhan' && t.dt === b.tiepNhanId)).length;
}

const layBan = (db: Db, b: BaoGia, banId: number | null): Ban => {
  const ban = banId ? cacBan(db, b.id).find((x) => x.id === banId) : banChinh(db, b.id);
  if (!ban) throw khongCo('bản báo giá này');
  return ban;
};
const tenBan = (b: BaoGia, ban: Ban) => (ban.loai === 'phat_sinh' ? `phát sinh lần ${ban.ban} của ${b.so}` : ban.ban > 1 ? `${b.so} bản ${ban.ban}` : b.so);

viec({
  duong: '/bao-gia/gui',
  ten: 'Gửi báo giá',
  quyen: 'ca_hai',
  schema: QtGuiBaoGia,
  lam: (nc, dl) => {
    const { db } = nc;
    const b = layBaoGia(db, dl.id);
    const ban = layBan(db, b, dl.banId);
    if (!['nhap', 'cho_duyet'].includes(ban.trangThai) || b.trangThai === 'da_huy' || donCuaBaoGia(db, b.id)) throw new LoiNghiepVu('KHONG_GUI_DUOC', 'Bản này khách đã trả lời rồi');
    db.update(baoGiaBan).set({ trangThai: 'cho_duyet', guiLuc: nc.luc }).where(eq(baoGiaBan.id, ban.id)).run();
    if (ban.loai === 'chinh') db.update(baoGia).set({ trangThai: 'cho_duyet' }).where(eq(baoGia.id, b.id)).run();
    nc.ghi(ban.guiLuc ? 'Gửi lại báo giá' : ban.loai === 'phat_sinh' ? 'Gửi báo phát sinh' : 'Gửi báo giá', { loai: 'bao_gia', id: b.id, truocSau: `Gửi ${tenBan(b, ban)} qua Zalo${dl.nguoiNhan.length ? ` cho ${dl.nguoiNhan.join(', ')}` : ''}` });
    return { id: b.id, so: b.so };
  },
});

/** Sửa báo giá đã gửi: giữ bản cũ để đối chiếu, bản mới phải gửi lại cho khách. */
viec({
  duong: '/bao-gia/ban-moi',
  ten: 'Sửa báo giá đã gửi',
  quyen: 'ca_hai',
  schema: QtBanMoi,
  lam: (nc, dl) => {
    const { db } = nc;
    const b = layBaoGia(db, dl.id);
    if (!['cho_duyet', 'tu_choi'].includes(b.trangThai)) throw new LoiNghiepVu('KHONG_SUA_DUOC', b.trangThai === 'da_duyet' ? 'Khách đã duyệt thì không sửa giá, chỉ báo phát sinh.' : 'Báo giá này chưa gửi, sửa thẳng được.', { tieuDe: `${b.so} không tạo bản mới được` });
    const truoc = banChinh(db, b.id);
    const dongCu = dongCuaBan(db, truoc.id);
    if (b.loaiKhach === 'bao_hiem') dl.dong.forEach((d, i) => !d.aiTra && nc.loi(`dong.${i}.aiTra`, 'Chọn ai trả'));
    const day = kiemDongBan(nc, dl.dong.map((d) => ({ ...d, gocId: dongCu.some((c) => c.id === d.gocId) ? d.gocId : null })), dl.chietKhau, dongCu);
    nc.dungNeuLoi();
    db.update(baoGiaBan).set({ trangThai: 'thay_the' }).where(eq(baoGiaBan.id, truoc.id)).run();
    const ban = db.insert(baoGiaBan).values({ baoGiaId: b.id, loai: 'chinh', ban: truoc.ban + 1, chietKhau: dl.chietKhau, lyDo: dl.lyDo, ghiChuKhach: dl.ghiChuKhach, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    luuDong(db, ban.id, day);
    // Bản cũ hết hạn thì bản mới có hạn mới, vì giá vừa được xem lại.
    db.update(baoGia).set({ trangThai: 'nhap', lyDoTuChoi: null, ...(b.hieuLuc < nc.homNay ? { hieuLuc: congNgay(nc.homNay, 15) } : {}) }).where(eq(baoGia.id, b.id)).run();
    const [tCu, tMoi] = [tongBan(dongCu, truoc.chietKhau).tong, tongBan(dl.dong, dl.chietKhau).tong];
    const doi = day.flatMap((d) => {
      const c = dongCu.find((x) => x.id === d.gocId);
      return !c ? [`thêm ${thuongDau(d.ten)}`] : c.donGia !== d.donGia || c.soLuong !== d.soLuong || c.giam !== d.giam ? [`${thuongDau(d.ten)} ${tien(tienDongBan(c))} thành ${tien(tienDongBan(d))}`] : [];
    });
    nc.ghi(`Sửa báo giá, tạo bản ${ban.ban}`, { loai: 'bao_gia', id: b.id, truocSau: `${[...doi, ...dongCu.filter((c) => !day.some((d) => d.gocId === c.id)).map((c) => `bỏ ${thuongDau(c.ten)}`)].join(', ') || 'không đổi giá'}. Tổng ${tien(tCu)} thành ${tien(tMoi)}`, lyDo: dl.lyDo });
    return { id: b.id, banId: ban.id, ban: ban.ban, tong: tMoi };
  },
});

viec({
  duong: '/bao-gia/tu-choi',
  ten: 'Khách từ chối báo giá',
  quyen: 'ca_hai',
  schema: QtTuChoi,
  lam: (nc, dl) => {
    const { db } = nc;
    const b = layBaoGia(db, dl.id);
    const ban = layBan(db, b, dl.banId);
    if (ban.trangThai !== 'cho_duyet') throw new LoiNghiepVu('CHUA_GUI', 'Khách chưa nhận được báo giá.');
    db.update(baoGiaBan).set({ trangThai: 'tu_choi', traLoiLuc: nc.luc, lyDo: dl.lyDo }).where(eq(baoGiaBan.id, ban.id)).run();
    db.update(baoGiaDong).set({ dongY: false, lyDoBo: dl.lyDo }).where(eq(baoGiaDong.banId, ban.id)).run();
    if (ban.loai === 'chinh') {
      db.update(baoGia).set({ trangThai: 'tu_choi', lyDoTuChoi: dl.lyDo }).where(eq(baoGia.id, b.id)).run();
      boGiu(nc, b.id);
    }
    nc.ghi(ban.loai === 'chinh' ? 'Khách từ chối báo giá' : 'Khách từ chối phát sinh', { loai: 'bao_gia', id: b.id, truocSau: tenBan(b, ban), lyDo: [dl.lyDo, dl.ghiChu].filter(Boolean).join('. ') });
    return { id: b.id };
  },
});

/** Giữ lại đủ phụ tùng của mọi hạng mục khách đã duyệt. */
export const giuTheoDuyet = (nc: NguCanh, baoGiaId: number): void =>
  giuCho(nc, baoGiaId, banDaDuyet(nc.db, baoGiaId).flatMap((b) => b.dong).flatMap((d) => (d.matHangId ? [{ matHangId: d.matHangId, soLuong: d.soLuong }] : [])));

viec({
  duong: '/bao-gia/duyet',
  ten: 'Khách đồng ý báo giá',
  quyen: 'ca_hai',
  schema: QtDuyet,
  lam: (nc, dl) => {
    const { db } = nc;
    const b = layBaoGia(db, dl.id);
    const ban = layBan(db, b, dl.banId);
    if (ban.trangThai !== 'cho_duyet' || (ban.loai === 'phat_sinh' && b.trangThai !== 'da_duyet')) throw new LoiNghiepVu('CHUA_GUI', ban.trangThai === 'da_duyet' ? 'Khách đã đồng ý bản này rồi' : 'Khách chưa nhận được báo giá.');
    if (donCuaBaoGia(db, b.id)) throw new LoiNghiepVu('DA_CO_DON', 'Báo giá này đã có đơn bán');
    if (ban.loai === 'chinh' && b.hieuLuc < nc.homNay) throw new LoiNghiepVu('HET_HIEU_LUC', CAU_BAN.hetHieuLuc(b.hieuLuc), { tieuDe: `${b.so} đã quá hạn` });
    const dong = dongCuaBan(db, ban.id);
    if (dl.dong.length !== dong.length || dong.some((d) => !dl.dong.some((x) => x.id === d.id))) throw new LoiNghiepVu('CU', 'Báo giá vừa được sửa. Tải lại để xem bản mới.');
    if (lucTu(dl.luc) > nc.luc) nc.loi('luc', CAU_BAN.chuaToiGio);
    kiemHenXong(nc, dl.henXong);
    nc.dungNeuLoi();
    for (const d of dl.dong) db.update(baoGiaDong).set({ dongY: d.dongY, lyDoBo: d.dongY ? null : d.lyDoBo }).where(eq(baoGiaDong.id, d.id)).run();
    db.update(baoGiaBan).set({ trangThai: 'da_duyet', traLoiLuc: lucTu(dl.luc), cach: dl.cach, nguoiDongY: dl.nguoi }).where(eq(baoGiaBan.id, ban.id)).run();
    db.update(baoGia).set({ trangThai: 'da_duyet', henXong: dl.henXong }).where(eq(baoGia.id, b.id)).run();
    const dongY = dong.filter((d) => dl.dong.find((x) => x.id === d.id)?.dongY);
    for (const d of dongY) if (d.loai === 'dich_vu') db.insert(phanCong).values({ xeId: b.xeId, baoGiaId: b.id, baoGiaDongId: d.id, viec: d.ten, ghiChu: d.ghiChuTho, thoId: d.thoId, henXong: dl.henXong, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
    giuTheoDuyet(nc, b.id);
    ganTep(nc, dl.tepIds, 'bao_gia', b.id, 'dong_y');
    const tong = tongDaDuyet(db, b.id);
    nc.ghi(ban.loai === 'chinh' ? 'Khách đồng ý báo giá' : 'Khách đồng ý phát sinh', {
      loai: 'bao_gia', id: b.id,
      truocSau: `${tenBan(b, ban)}: ${dongY.length} trên ${dong.length} hạng mục, tổng duyệt ${tien(tong)}. ${dl.nguoi} xác nhận bằng ${CACH_XAC_NHAN[dl.cach].toLowerCase()} lúc ${dinhDangNgayGio(dl.luc)}`,
    });
    const coc = dl.coc && dl.coc.soTien > 0 ? nhanCoc(nc, { baoGiaId: b.id, soTien: dl.coc.soTien, quyId: dl.coc.quyId as number, maGiaoDich: dl.coc.maGiaoDich, ngay: nc.homNay, khiBo: dl.coc.khiBo as KhiBo }, tong, 'coc.') : null;
    return { id: b.id, tong, thieu: thieuHang(db, b.id), coc };
  },
});

// ---------- Phát sinh, đổi hàng, hủy
viec({
  duong: '/bao-gia/phat-sinh',
  ten: 'Báo phát sinh',
  quyen: 'ca_hai',
  schema: QtPhatSinh,
  lam: (nc, dl) => {
    const { db } = nc;
    const b = layBaoGia(db, dl.id);
    if (b.trangThai !== 'da_duyet') throw new LoiNghiepVu('CHUA_DUYET', 'Khách chưa duyệt báo giá này');
    const don = donCuaBaoGia(db, b.id);
    if (don) throw new LoiNghiepVu('DA_CO_DON', `Đã có đơn ${don.so}. Lập báo giá mới cho việc thêm.`);
    if (choTraLoi(db, b.id)) throw new LoiNghiepVu('CON_PHAT_SINH', CAU_BAN.phatSinhCho);
    if (lucTu(dl.henXong) < nc.luc + 3_600_000) nc.loi('henXong', CAU_BAN.phatSinhGio);
    if (!db.select().from(nhanVien).where(eq(nhanVien.id, dl.nguoiPhatHienId)).get()?.hoatDong) nc.loi('nguoiPhatHienId', 'Chọn người phát hiện');
    if (b.loaiKhach === 'bao_hiem') dl.dong.forEach((d, i) => !d.aiTra && nc.loi(`dong.${i}.aiTra`, 'Chọn ai trả'));
    const day = kiemDongBan(nc, dl.dong, 0);
    nc.dungNeuLoi();
    const lan = (db.select({ m: max(baoGiaBan.ban) }).from(baoGiaBan).where(and(eq(baoGiaBan.baoGiaId, b.id), eq(baoGiaBan.loai, 'phat_sinh'))).get()?.m ?? 0) + 1;
    const ban = db.insert(baoGiaBan).values({ baoGiaId: b.id, loai: 'phat_sinh', ban: lan, moTa: dl.moTa, nguoiPhatHienId: dl.nguoiPhatHienId, henXong: dl.henXong, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    luuDong(db, ban.id, day);
    ganTep(nc, dl.tepIds, 'phat_sinh', ban.id, 'hong');
    const them = tongBan(dl.dong).tong;
    const tong = tongDaDuyet(db, b.id) + them;
    nc.ghi('Báo phát sinh', { loai: 'bao_gia', id: b.id, truocSau: `${b.so}: thêm ${tien(them)}, tổng mới ${tien(tong)}`, lyDo: dl.moTa });
    return { id: b.id, banId: ban.id, them, tong };
  },
});
/** Phần phát sinh khách chưa trả lời. Chưa đồng ý thì không giao việc, không xuất hàng, không lên đơn. */
export const choTraLoi = (db: Db, baoGiaId: number): Ban | undefined =>
  db.select().from(baoGiaBan).where(and(eq(baoGiaBan.baoGiaId, baoGiaId), eq(baoGiaBan.loai, 'phat_sinh'), inArray(baoGiaBan.trangThai, ['nhap', 'cho_duyet']))).get();

/** Món khách đã duyệt đang hết: thay bằng món khác, giá với khách giữ nguyên. */
viec({
  duong: '/bao-gia/doi-hang',
  ten: 'Đổi hàng khác',
  quyen: 'ca_hai',
  schema: QtDoiHang,
  lam: (nc, dl) => {
    const { db } = nc;
    const b = layBaoGia(db, dl.id);
    const d = banDaDuyet(db, b.id).flatMap((x) => x.dong.map((y) => ({ ...y, chietKhau: x.chietKhau }))).find((x) => x.id === dl.dongId);
    if (!d?.matHangId || b.trangThai !== 'da_duyet' || donCuaBaoGia(db, b.id)) throw khongCo('hàng cần đổi này');
    const m = db.select().from(matHang).where(eq(matHang.id, dl.matHangId)).get();
    if (!m?.hoatDong) nc.loi('matHangId', 'Chọn mã hàng');
    else if (m.id === d.matHangId) nc.loi('matHangId', 'Chọn món khác với món đang hết');
    else if (m.dvt !== d.dvt) nc.loi('matHangId', `Món này tính theo ${m.dvt.toLowerCase()}, khách duyệt theo ${d.dvt.toLowerCase()}`);
    nc.dungNeuLoi();
    const [moi] = kiemDongBan(nc, [{ ...d, matHangId: dl.matHangId, dvt: m?.dvt ?? d.dvt }], d.chietKhau);
    db.update(baoGiaDong).set({ matHangId: dl.matHangId, ten: m?.ten ?? d.ten, choBanLo: moi?.choBanLo ?? false }).where(eq(baoGiaDong.id, d.id)).run();
    giuTheoDuyet(nc, b.id);
    nc.ghi('Đổi hàng khác', { loai: 'bao_gia', id: b.id, truocSau: `${b.so}: ${thuongDau(d.ten)} thành ${thuongDau(m?.ten ?? '')}, ${sl(d.soLuong)} ${d.dvt.toLowerCase()}, giá với khách giữ nguyên ${tien(d.donGia)}` });
    return { id: b.id };
  },
});

viec({
  duong: '/bao-gia/huy',
  ten: 'Hủy báo giá',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const { db } = nc;
    const b = layBaoGia(db, id);
    if (b.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', `${b.so} đã hủy rồi`);
    const don = donCuaBaoGia(db, id);
    if (don) nc.loi('id', `Báo giá này đã có đơn ${don.so}. Hủy đơn trước.`);
    nc.dungNeuLoi();
    db.update(baoGia).set({ trangThai: 'da_huy', huyLuc: nc.luc, huyNguoi: nc.nguoi.ten, huyLyDo: lyDo }).where(eq(baoGia.id, id)).run();
    boGiu(nc, id);
    // Việc chưa làm thì bỏ khỏi danh sách của thợ. Việc đã làm giữ lại để tra cứu.
    db.delete(phanCong).where(and(eq(phanCong.baoGiaId, id), eq(phanCong.trangThai, 'cho_lam'))).run();
    nc.ghi(`Hủy ${b.so}`, { loai: 'bao_gia', id, truocSau: 'Bỏ giữ hàng cho xe này', lyDo: [lyDo, ghiChu].filter(Boolean).join('. ') });
    return { so: b.so };
  },
});

/** Báo giá của xe đang làm, để vật tư xuất cho thợ tính đúng vào xe đó. */
export const baoGiaDangLam = (db: Db, xeId: number): BaoGia | undefined => {
  const ds = db.select().from(baoGia).where(and(eq(baoGia.xeId, xeId), inArray(baoGia.trangThai, ['nhap', 'cho_duyet', 'da_duyet']))).orderBy(desc(baoGia.id)).all();
  return ds.find((b) => b.trangThai === 'da_duyet' && !donCuaBaoGia(db, b.id)) ?? ds.find((b) => b.trangThai !== 'da_duyet');
};
