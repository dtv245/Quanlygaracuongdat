import {
  boDau, cachNgay, CAU_BAN, CAU_DOI_NGAY, CAU_MUA, CAU_THU, chiaNhieuBan, chiaTheoTiLe, cong, congThangNgay, dinhDangNgay, dinhDangNgayNgan, dinhDangSo, dinhDangSoLuong, dinhDangTien, giaThat, gioCua, gioThu, lucTu, ngayCua, ngayGioCua, phanTram,
  QtDonTuBaoGia, QtGiaoXe, QtHuy, QtThuDon, taoQtDonLe, TEN_VANG_LAI, thuongDau, tienTungDongBan, tongBan, tongNhieuBan, VI_SAO_KHOA,
} from '@garapro/core';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { baoHanh, datCoc, donBan, donBanDong, giaoXe, khach, khoanNo, matHang, soNgay, soQuy, tiepNhan, traHang, xe } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { viec } from '../khung/viec.ts';
import { banDaDuyet, choTraLoi, donCuaBaoGia, giuTheoDuyet, hoSoCua, kiemDongBan, layBaoGia } from './baoGia.ts';
import { dsDonVi, quyTac } from './caiDat.ts';
import { donChuaGiao, kiemGiaoXe } from './choXeRa.ts';
import { kiemCocCuaDon } from './coc.ts';
import { chuaThuXong, ctDon, type DonBan, khoanCuaDon, layDon, noQuaHan, quyThe } from './donBanChung.ts';
import { conNo, type DongKho, type DongNo, type DongQuy, ghiSo, huySo, moKhoan, soDuQuy } from './ghiSo.ts';
import { boGiu, lieuKho } from './giuHang.ts';
import { kiemPinNgayThu, xetPin } from './matKhau6So.ts';
import { kiemMaGiaoDich } from './muaHang.ts';
import { daChot, kiemNgay, lucThu } from './ngaySo.ts';
import { xoaNhap } from './nhap.ts';
import { layQuy } from './quy.ts';
import { capSo } from './soChungTu.ts';
import { ganTep } from './tep.ts';
import { phieuDangMo } from './tiepNhan.ts';
import { xuLyLech } from './xeChung.ts';

const tien = dinhDangTien;
const sl = dinhDangSoLuong;
type DongMoi = Omit<typeof donBanDong.$inferInsert, 'id' | 'donBanId'>;

export const dongCuaDon = (db: Db, id: number) => db.select().from(donBanDong).where(eq(donBanDong.donBanId, id)).orderBy(donBanDong.id).all();

/** Ghi hạn bảo hành của các dòng có số tháng, tính từ ngày khách nhận. Trả về các dòng đó. */
function ghiHanBaoHanh(db: Db, don: DonBan, tuNgay: string) {
  const coBh = dongCuaDon(db, don.id).filter((d) => d.baoHanhThang > 0);
  for (const d of coBh) db.insert(baoHanh).values({ donBanId: don.id, donBanDongId: d.id, xeId: don.xeId, ten: d.ten, tuNgay, denNgay: congThangNgay(tuNgay, d.baoHanhThang) }).run();
  return coBh;
}

function kiemNgayBan(nc: NguCanh, ngay: string) {
  if (ngay <= nc.homNay && daChot(nc.db, ngay)) nc.loi('ngay', CAU_BAN.daChotBan(ngay));
  else kiemNgay(nc, ngay);
}

/** Ghi đơn: trừ kho, tính doanh thu và giá vốn, mỗi người trả một khoản phải thu. Tiền thu ghi thêm ở bước Thu tiền. */
function ghiDon(
  nc: NguCanh,
  cot: Omit<typeof donBan.$inferInsert, 'id' | 'so' | 'luc' | 'nguoiId'>,
  dong: (DongMoi & { kho: { kho: DongKho['kho']; soLuong: number }[]; o: string })[],
  nguoiTra: { khachId: number; soTien: number }[],
  them: (don: DonBan, khoan: number[]) => { quy: DongQuy[]; no: DongNo[] } = () => ({ quy: [], no: [] }),
) {
  const { db } = nc;
  const don = db.insert(donBan).values({ ...cot, so: capSo(db, 'BH'), luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
  for (const { kho: _k, o: _o, ...d } of dong) db.insert(donBanDong).values({ ...d, donBanId: don.id }).run();
  const khoan = nguoiTra.map((n) => moKhoan(nc, { so: 'phai_thu', khachId: n.khachId, gocLoai: 'don_ban', gocId: don.id, gocSo: don.so, ngay: don.ngay, xeId: don.xeId ?? null, dienGiai: `Đơn bán ${don.so}` }));
  const t = them(don, khoan);
  const bienSo = don.xeId ? db.select().from(xe).where(eq(xe.id, don.xeId)).get()?.bienSo : null;
  const ten = db.select().from(khach).where(eq(khach.id, don.khachId)).get()?.ten ?? '';
  // Đơn miễn phí hoàn toàn, chỉ có tiền công, thì không có dòng sổ nào để ghi.
  const coGhi = nguoiTra.some((n) => n.soTien > 0) || dong.some((d) => d.kho.length);
  const { phieu } = !coGhi ? { phieu: [] } : ghiSo(nc, {
    ct: ctDon(don), ngay: don.ngay, xeId: don.xeId, baoGiaId: don.baoGiaId, dienGiai: `Bán cho ${ten}${bienSo ? `, xe ${bienSo}` : ''}`,
    kho: dong.flatMap((d) => d.kho.map((k) => ({ matHangId: d.matHangId as number, kho: k.kho, soLuong: -k.soLuong, loai: 'ban' as const, giaVon: d.giaVon ?? 0, o: d.o }))),
    no: [...nguoiTra.flatMap((n, i) => (n.soTien > 0 ? [{ khoanId: khoan[i] as number, soTien: n.soTien, loai: 'ban' as const }] : [])), ...t.no],
    quy: t.quy,
  });
  return { don, khoan, phieu, ten, bienSo };
}

// ---------- Đơn từ báo giá
viec({
  duong: '/don-ban/tu-bao-gia',
  ten: 'Lưu đơn bán',
  quyen: 'ca_hai',
  schema: QtDonTuBaoGia,
  lam: (nc, dl) => {
    const { db } = nc;
    const b = layBaoGia(db, dl.baoGiaId);
    if (b.trangThai !== 'da_duyet') throw new LoiNghiepVu('CHUA_DUYET', VI_SAO_KHOA.chuaDuyet);
    const co = donCuaBaoGia(db, b.id);
    if (co) throw new LoiNghiepVu('DA_CO_DON', `Báo giá này đã có đơn ${co.so}`);
    if (choTraLoi(db, b.id)) throw new LoiNghiepVu('CON_PHAT_SINH', CAU_BAN.phatSinhCho);
    kiemNgayBan(nc, dl.ngay);
    const daDuyet = banDaDuyet(db, b.id);
    const khachDuyet = tongNhieuBan(daDuyet).tong;
    if (dl.giamTien && b.loaiKhach === 'bao_hiem') nc.loi('giamTien', CAU_BAN.giamDonBaoHiem);
    else if (dl.giamTien > khachDuyet) nc.loi('giamTien', CAU_BAN.vuotDon(khachDuyet));
    // Bớt thêm lúc lập đơn cũng chia vào từng dòng, cộng với phần đã giảm ở báo giá.
    const themGiam = chiaTheoTiLe(dl.giamTien, daDuyet.flatMap((x) => tienTungDongBan(x.dong, x.chietKhau)));
    const duyet = daDuyet.map((x) => ({ ...x, dong: x.dong.map((d) => { const them = themGiam.shift() ?? 0; return { ...d, giamTien: d.giamTien + them, them }; }) }));
    const dong = duyet.flatMap((x) =>
      x.dong.map((d) => {
        const chung = { baoGiaDongId: d.id, loai: d.loai, congThoId: d.congThoId, matHangId: d.matHangId, ten: d.ten, dvt: d.dvt, soLuong: d.soLuong, donGia: d.donGia, giam: d.giam, phuongAn: d.phuongAn, xuatXu: d.xuatXu, mienPhi: d.mienPhi, chietKhau: x.chietKhau, giamTien: d.giamTien, aiTra: d.aiTra, baoHanhThang: d.baoHanhThang };
        if (!d.matHangId) return { ...chung, giaVon: 0, kho: [], o: '' };
        const m = db.select().from(matHang).where(eq(matHang.id, d.matHangId)).get();
        if (!m) throw khongCo('mặt hàng này');
        const i = dl.dong.findIndex((v) => v.id === d.id);
        const xuat = i < 0 ? d.soLuong : (dl.dong[i]?.soLuong ?? 0);
        const o = `dong.${Math.max(i, 0)}.soLuong`;
        if (xuat > d.soLuong) nc.loi(o, CAU_BAN.chiDuyet(sl(d.soLuong), d.dvt));
        else if (xuat < d.soLuong) nc.loi(o, CAU_BAN.duyetNhieuHon(sl(d.soLuong), d.dvt));
        const that = giaThat(d, x.chietKhau);
        if (that < m.giaVon && (!d.choBanLo || d.them > 0) && !d.mienPhi) {
          // Giá đã chốt với khách, nhưng giá nhập mới cao hơn hoặc vừa bớt thêm nên bán ra bị lỗ.
          nc.canhBao({ ma: `BAN_LO_${m.ma}`, o, ngan: CAU_BAN.duoiVon(m.giaVon), tieuDe: 'Giá bán thấp hơn giá vốn', noiDung: `${m.ten}: bán ${tien(that)}, vốn ${tien(m.giaVon)}, lỗ ${tien(m.giaVon - that)} mỗi ${m.dvt.toLowerCase()}.`, nutTiep: 'Vẫn bán giá này', nutLui: 'Quay lại', canLyDo: true });
          nc.canDuyet(`Bán dưới giá vốn: ${m.ten} ${tien(that)}, vốn ${tien(m.giaVon)}.`);
        }
        return { ...chung, giaVon: m.giaVon, kho: lieuKho(nc, m, d.soLuong, o, b.id), o };
      }),
    );
    kiemTonChung(nc, dong);
    nc.dungNeuLoi();
    const t = tongNhieuBan(duyet);
    const hs = b.loaiKhach === 'bao_hiem' ? hoSoCua(db, b.id) : undefined;
    const chia = hs ? chiaNhieuBan(duyet, hs.mucTuTra) : null;
    const nguoiTra = hs && chia ? [{ khachId: b.khachId, soTien: chia.khach }, { khachId: hs.congTyId, soTien: chia.baoHiem }].filter((n) => n.soTien > 0) : [{ khachId: b.khachId, soTien: t.tong }];
    const { don, bienSo } = ghiDon(nc, { ngay: dl.ngay, baoGiaId: b.id, khachId: b.khachId, xeId: b.xeId, loaiKhach: b.loaiKhach, congTyBhId: hs?.congTyId ?? null, tienHang: t.tienHang, chietKhau: duyet[0]?.chietKhau ?? 0, tong: t.tong, ghiChu: dl.ghiChu }, dong, nguoiTra);
    boGiu(nc, b.id);
    if (dl.nhapId) xoaNhap(nc, dl.nhapId);
    nc.ghi('Lưu đơn bán', { loai: 'don_ban', id: don.id, truocSau: `${don.so} từ ${b.so}, xe ${bienSo}, tổng ${tien(t.tong)}${dl.giamTien ? `, bớt thêm ${tien(dl.giamTien)}` : ''}. ${xuatGi(dong)}` });
    return { id: don.id, so: don.so, tong: t.tong };
  },
});

const xuatGi = (dong: { matHangId?: number | null | undefined; ten: string; dvt: string; soLuong: number }[]) => {
  const h = dong.filter((d) => d.matHangId);
  return h.length ? `Kho trừ ${h.map((d) => `${sl(d.soLuong)} ${thuongDau(d.ten)}`).join(', ')}` : 'Không xuất hàng';
};
/** Một món nằm ở hai dòng thì phải đủ cho cả hai. ghiSo cũng chặn, ở đây chỉ để báo đúng ô. */
function kiemTonChung(nc: NguCanh, dong: { matHangId?: number | null | undefined; kho: { kho: DongKho['kho']; soLuong: number }[]; soLuong: number; o: string }[], baoGiaId = 0) {
  const theoMon = new Map<number, typeof dong>();
  for (const d of dong) if (d.matHangId) theoMon.set(d.matHangId, [...(theoMon.get(d.matHangId) ?? []), d]);
  for (const [id, ds] of theoMon) {
    if (ds.length < 2) continue;
    const m = nc.db.select().from(matHang).where(eq(matHang.id, id)).get();
    if (!m) continue;
    const chia = lieuKho(nc, m, cong(ds, (d) => d.soLuong), ds.at(-1)?.o ?? '', baoGiaId);
    // Chia lại hàng ở từng kho cho các dòng, dòng trước lấy trước.
    for (const d of ds) {
      let can = d.soLuong;
      d.kho = chia.flatMap((k) => {
        const lay = Math.min(k.soLuong, can);
        k.soLuong -= lay;
        can -= lay;
        return lay > 0 ? [{ kho: k.kho, soLuong: lay }] : [];
      });
    }
  }
}

// ---------- Bán lẻ
viec({
  duong: '/don-ban/ban-le',
  ten: 'Lưu đơn bán lẻ',
  quyen: 'ca_hai',
  schema: (nc) => taoQtDonLe(dsDonVi(nc.db)),
  lam: (nc, dl) => {
    const { db } = nc;
    const k = dl.vangLai ? khachVangLai(nc) : db.select().from(khach).where(eq(khach.id, dl.khachId ?? 0)).get();
    if (!k || k.loai === 'cong_ty_bh') nc.loi('khachId', 'Chọn khách, hoặc thêm khách mới');
    const khachId = k?.id ?? 0;
    const x = dl.xeId && !dl.vangLai ? db.select().from(xe).where(eq(xe.id, dl.xeId)).get() : undefined;
    if (dl.xeId && !dl.vangLai && x?.khachId !== khachId) nc.loi('xeId', 'Xe này của khách khác');
    kiemNgayBan(nc, dl.ngay);
    const day = kiemDongBan(nc, dl.dong, 0, dl.giamTien).map((d, i) => ({ d, o: `dong.${i}.soLuong`, kho: d.m ? lieuKho(nc, d.m, d.soLuong, `dong.${i}.soLuong`) : [] }));
    const dong = day.map(({ d, o, kho }) => ({ loai: d.loai, congThoId: d.congThoId, matHangId: d.matHangId, ten: d.ten, dvt: d.dvt, soLuong: d.soLuong, donGia: d.donGia, giamTien: d.giamTien, aiTra: 'khach' as const, giaVon: d.m?.giaVon ?? 0, baoHanhThang: d.baoHanhThang, kho, o }));
    kiemTonChung(nc, dong);
    const { tienHang, tong } = tongBan(dong);
    if (dl.thuNgay + dl.ghiNo !== tong) nc.loi(dl.vangLai ? 'thuNgay' : 'ghiNo', dl.vangLai ? CAU_BAN.vangLaiTraDu(tong) : CAU_BAN.thieuDon(tong, dl.thuNgay + dl.ghiNo));
    let q: ReturnType<typeof layQuy>;
    if (dl.thuNgay > 0) {
      q = layQuy(db, dl.quyId as number);
      if (!q?.hoatDong) nc.loi('quyId', 'Chọn quỹ nhận tiền');
      else if (q.loai === 'ngan_hang' && !dl.maGiaoDich) nc.loi('maGiaoDich', CAU_MUA.thieuMaGd);
      kiemMaGiaoDich(nc, dl.maGiaoDich, 'maGiaoDich');
    }
    if (dl.ghiNo > 0 && k) kiemChoNo(nc, k, dl.ghiNo, 'ghiNo');
    nc.dungNeuLoi();
    const { don, phieu, ten } = ghiDon(
      nc, { ngay: dl.ngay, khachId, xeId: x?.id ?? null, loaiKhach: dl.vangLai ? 'le' : dl.loaiKhach, tienHang, tong, ghiChu: dl.ghiChu, thuLuc: nc.luc }, dong, [{ khachId, soTien: tong }],
      (d, [khoanId]) => (dl.thuNgay > 0 ? { quy: [{ quyId: dl.quyId as number, soTien: dl.thuNgay, nhom: 'khach_tra', doiTuong: k?.ten, maGiaoDich: dl.maGiaoDich, dienGiai: `${k?.ten} trả tiền đơn ${d.so}` }], no: [{ khoanId: khoanId as number, soTien: -dl.thuNgay, loai: 'thu' }] } : { quy: [], no: [] }),
    );
    if (dl.ghiNo > 0) db.update(khoanNo).set({ hanTra: dl.hanTra }).where(and(eq(khoanNo.gocLoai, 'don_ban'), eq(khoanNo.gocId, don.id))).run();
    // Bán hàng mang về thì không có lần giao xe nào, khách cầm hàng ngay ngày bán.
    if (!don.xeId) ghiHanBaoHanh(db, don, don.ngay);
    if (dl.nhapId) xoaNhap(nc, dl.nhapId);
    nc.ghi('Lưu đơn bán', { loai: 'don_ban', id: don.id, truocSau: `${don.so}, ${ten}, tổng ${tien(tong)}${dl.giamTien ? `, đã giảm ${tien(dl.giamTien)}` : ''}. ${xuatGi(dong)}. ${dl.thuNgay ? `Thu ${tien(dl.thuNgay)} vào ${q?.ten}` : 'Chưa thu tiền'}${dl.ghiNo ? `, ghi nợ ${tien(dl.ghiNo)} đến ${dinhDangNgay(dl.hanTra as string)}` : ''}` });
    return { id: don.id, so: don.so, tong, phieu };
  },
});

/** Hồ sơ chung của khách vãng lai. Lần bán đầu tiên thì tự lập. */
function khachVangLai(nc: NguCanh): typeof khach.$inferSelect {
  const cu = nc.db.select().from(khach).where(and(eq(khach.ten, TEN_VANG_LAI), isNull(khach.dienThoai), isNull(khach.gopVaoId))).get();
  return cu ?? nc.db.insert(khach).values({ ten: TEN_VANG_LAI, loai: 'le', taoLuc: nc.luc }).returning().get();
}

/** Cho nợ thì phải biết gọi ai. Đang có nợ quá hạn thì hỏi lại chứ không chặn. */
function kiemChoNo(nc: NguCanh, k: { id: number; ten: string; loai: string; dienThoai: string | null }, them: number, o: string) {
  if (k.loai !== 'cong_ty_bh' && !k.dienThoai) nc.loi(o, CAU_BAN.noKhongSdt);
  const { quaHan, tongNo } = noQuaHan(nc.db, k.id, nc.homNay);
  const cu = quaHan[0];
  if (!cu) return;
  const tongQuaHan = cong(quaHan, (x) => x.con);
  nc.canhBao({
    ma: `NO_QUA_HAN_${k.id}`, o, tieuDe: 'Khách đang nợ quá hạn', noiDung: `${k.ten} còn ${tien(tongQuaHan)} quá hạn ${cachNgay(cu.hanTra, nc.homNay)} ngày ở đơn ${cu.gocSo}.`,
    ngan: `${k.ten} còn ${tien(tongQuaHan)} quá hạn ở đơn ${cu.gocSo}, vẫn ghi nợ được. Tổng nợ mới ${tien(tongNo + them)}.`, nutTiep: 'Vẫn ghi nợ thêm', nutLui: 'Thu nợ cũ trước',
  });
}

// ---------- Thu tiền
viec({
  duong: '/don-ban/thu',
  ten: 'Thu tiền đơn bán',
  quyen: 'ca_hai',
  schema: QtThuDon,
  truoc: kiemPinNgayThu,
  lam: (nc, dl) => {
    const { db } = nc;
    xetPin(nc);
    const don = layDon(db, dl.donBanId);
    const ngay = dl.ngay ?? nc.homNay;
    if (don.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', `${don.so} đã hủy rồi`);
    const cho = khoanCuaDon(db, don.id).filter((k) => k.con > 0 && !k.hanTra);
    if (!cho.length) throw new LoiNghiepVu('HET_PHAI_THU', VI_SAO_KHOA.hetPhaiThu);
    if (ngay !== nc.homNay) kiemNgay(nc, ngay);
    if (ngay < don.ngay) nc.loi('ngay', CAU_THU.truocBan(don.so, don.ngay));
    if (ngay === nc.homNay && daChot(db, ngay)) nc.loi('', `Sổ hôm nay đã chốt lúc ${gioCua(db.select().from(soNgay).where(eq(soNgay.ngay, nc.homNay)).get()?.luc ?? nc.luc)}. Nhờ kế toán mở khóa.`);
    const the = { phi: quyTac(db).phiThe };
    const maDaDung = new Map<string, number>();

    const quyDong: (DongQuy & { khoanId: number })[] = [];
    const no: DongNo[] = [];
    const hanMoi: { khoanId: number; hanTra: string }[] = [];
    const daChia = new Map<number, number>();
    let [thuNgay, ghiNo, truCoc] = [0, 0, 0];
    dl.dong.forEach((d, i) => {
      const o = (x: string) => `dong.${i}.${x}`;
      const k = cho.find((x) => x.id === d.khoanId);
      if (!k) return nc.loi(o('khoanId'), 'Chọn người trả');
      daChia.set(k.id, (daChia.get(k.id) ?? 0) + d.soTien);
      if (d.cach === 'ghi_no') {
        if (d.hanTra && d.hanTra < don.ngay) nc.loi(o('hanTra'), CAU_BAN.hanTruocBan(d.hanTra));
        if (hanMoi.some((h) => h.khoanId === k.id)) nc.loi(o('cach'), 'Mỗi người chỉ một dòng ghi nợ');
        kiemChoNo(nc, { id: k.khachId ?? 0, ten: k.ten, loai: k.loaiKhach ?? 'le', dienThoai: k.dienThoai }, d.soTien - (noDonNay(db, don.id, k.khachId) ?? 0), o('hanTra'));
        hanMoi.push({ khoanId: k.id, hanTra: d.hanTra as string });
        ghiNo += d.soTien;
        return;
      }
      if (typeof d.cach === 'string' && d.cach.startsWith('coc:')) {
        const cocId = Number(d.cach.slice(4));
        const c = kiemCocCuaDon(nc, cocId, don, k.khachId, o('cach'));
        if (ngay < c.k.ngay) nc.loi('ngay', CAU_DOI_NGAY.truocNhanCoc(c.k.ngay));
        const con = conNo(db, c.k.id) + cong(no.filter((x) => x.khoanId === cocId), (x) => x.soTien);
        if (d.soTien > con) nc.loi(o('soTien'), CAU_BAN.cocThieu(con, d.soTien));
        no.push({ khoanId: cocId, soTien: -d.soTien, loai: 'tru_coc', o: o('soTien'), dienGiai: `Trừ cọc vào đơn ${don.so}` }, { khoanId: k.id, soTien: -d.soTien, loai: 'tru_coc', dienGiai: `Trừ tiền cọc của ${c.bg ?? k.ten}` });
        truCoc += d.soTien;
        return;
      }
      const q = d.cach === 'the' ? quyThe(nc) : layQuy(db, d.cach as number);
      if (!q?.hoatDong) return nc.loi(o('cach'), 'Chọn cách trả');
      if (q.loai === 'ngan_hang' && !d.maGiaoDich) nc.loi(o('maGiaoDich'), 'Nhập mã giao dịch sau khi thấy tiền về tài khoản');
      if (d.maGiaoDich) {
        const cu = maDaDung.get(d.maGiaoDich);
        if (cu !== undefined) nc.loi(o('maGiaoDich'), `Mã này đã ghi ở dòng ${cu + 1}`);
        maDaDung.set(d.maGiaoDich, i);
        kiemMaGiaoDich(nc, d.maGiaoDich, o('maGiaoDich'));
      }
      if (q.loai === 'tien_mat' && d.khachDua !== null) {
        const thoi = d.khachDua - d.soTien;
        if (thoi < 0) nc.loi(o('khachDua'), CAU_BAN.khachThieu(d.khachDua, -thoi));
        else if (thoi > soDuQuy(db, q.id)) nc.loi(o('khachDua'), CAU_BAN.thoiThieu(thoi, q.ten, soDuQuy(db, q.id)));
      }
      const vao = quyDong.find((x) => x.khoanId === k.id && x.quyId === q.id && (x.maGiaoDich ?? null) === d.maGiaoDich);
      if (vao) vao.soTien += d.soTien;
      else quyDong.push({ khoanId: k.id, quyId: q.id, soTien: d.soTien, nhom: 'khach_tra', doiTuong: k.ten, maGiaoDich: d.maGiaoDich, dienGiai: `${k.ten} trả tiền đơn ${don.so}` });
      if (d.cach === 'the') {
        const phi = phanTram(d.soTien, the.phi);
        if (phi > 0) quyDong.push({ khoanId: 0, quyId: q.id, soTien: -phi, nhom: 'phi_ngan_hang', dienGiai: `Phí quẹt thẻ đơn ${don.so}` });
      }
      thuNgay += d.soTien;
    });

    // Cộng mọi dòng của một người phải đúng bằng số người đó phải trả. Trả tiền thật nhiều hơn thì chọn cách xử lý phần thừa.
    let thua = 0;
    for (const k of cho) {
      const chia = daChia.get(k.id) ?? 0;
      const i = dl.dong.findLastIndex((d) => d.khoanId === k.id);
      if (chia < k.con) nc.loi(i < 0 ? 'dong' : `dong.${i}.soTien`, CAU_BAN.phaiTra(k.ten, k.con));
      if (chia <= k.con) continue;
      const tienThat = cong(quyDong.filter((x) => x.khoanId === k.id), (x) => x.soTien);
      const du = chia - k.con;
      if (du > tienThat || hanMoi.some((h) => h.khoanId === k.id)) {
        nc.loi(`dong.${i}.soTien`, CAU_BAN.phaiTra(k.ten, k.con));
        continue;
      }
      thua += du;
      if (!dl.xuLyThua) nc.loi('xuLyThua', CAU_BAN.xuLyThua(du));
      else if (dl.xuLyThua === 'giu_coc') {
        const khoanId = moKhoan(nc, { so: 'coc', khachId: k.khachId, gocLoai: 'don_ban', gocId: don.id, gocSo: don.so, ngay, xeId: don.xeId, dienGiai: `Tiền trả thừa của đơn ${don.so}` });
        no.push({ khoanId, soTien: du, loai: 'nhan_coc', dienGiai: `Giữ ${tien(du)} trả thừa làm tiền cọc` });
      } else {
        const cuoi = quyDong.findLast((x) => x.khoanId === k.id);
        quyDong.push({ khoanId: 0, quyId: cuoi?.quyId as number, soTien: -du, nhom: 'hoan_tien', doiTuong: k.ten, dienGiai: `Trả lại tiền thừa đơn ${don.so}` });
        nc.canDuyet(`Trả lại ${tien(du)} tiền thừa của đơn ${don.so} cho ${k.ten}.`);
      }
      const thu = tienThat - du;
      if (thu > 0) no.push({ khoanId: k.id, soTien: -thu, loai: 'thu' });
      daChia.delete(k.id);
    }
    nc.dungNeuLoi();
    for (const k of cho) {
      const thu = daChia.has(k.id) ? cong(quyDong.filter((x) => x.khoanId === k.id), (x) => x.soTien) : 0;
      if (thu > 0) no.push({ khoanId: k.id, soTien: -thu, loai: 'thu' });
    }

    let phieu: { id: number; so: string }[] = [];
    if (quyDong.length || no.length) {
      ({ phieu } = ghiSo(nc, { ct: ctDon(don), ngay, oNgay: '', xeId: don.xeId, baoGiaId: don.baoGiaId, dienGiai: `Thu tiền đơn ${don.so}`, quy: quyDong.map(({ khoanId: _k, ...d }) => d), no }));
      for (const x of no) if (x.loai === 'nhan_coc') db.insert(datCoc).values({ khoanId: x.khoanId, phieuId: phieu[0]?.id as number, luc: nc.luc, nguoiId: nc.nguoi.id }).run();
    }
    for (const h of hanMoi) db.update(khoanNo).set({ hanTra: h.hanTra }).where(eq(khoanNo.id, h.khoanId)).run();
    db.update(donBan).set({ thuLuc: lucThu(nc, ngay) }).where(eq(donBan.id, don.id)).run();
    const thu = phieu.filter((p) => p.so.startsWith('PT'));
    nc.ghi('Thu tiền đơn bán', { loai: 'don_ban', id: don.id, truocSau: [`${don.so}: thu ngay ${tien(thuNgay)}${thu.length ? `, ${thu.map((p) => p.so).join(', ')}` : ''}`, truCoc && `trừ cọc ${tien(truCoc)}`, ngay !== nc.homNay && `ngày thu ${dinhDangNgay(ngay)}`, ghiNo && `ghi nợ ${tien(ghiNo)}`, thua && `thừa ${tien(thua)} ${dl.xuLyThua === 'giu_coc' ? 'giữ làm tiền cọc' : 'trả lại khách'}`].filter(Boolean).join(', ') });
    return { id: don.id, so: don.so, phieu, thuNgay, ghiNo };
  },
});
/** Phần nợ của chính đơn này đã nằm trong tổng nợ, trừ ra để không cộng hai lần khi báo tổng nợ mới. */
const noDonNay = (db: Db, donId: number, khachId: number | null) => cong(khoanCuaDon(db, donId).filter((k) => k.khachId === khachId), (k) => k.con);

// ---------- Hủy đơn
/** Những gì đổi lại khi hủy đơn, để ghi rõ trong popup trước khi làm. */
export function doiLaiKhiHuy(db: Db, don: DonBan) {
  const hang = dongCuaDon(db, don.id).filter((d) => d.matHangId);
  const quyDong = db.select({ quyId: soQuy.quyId, soTien: soQuy.soTien }).from(soQuy).where(and(eq(soQuy.ctLoai, 'don_ban'), eq(soQuy.ctId, don.id))).all();
  const quyTong = new Map<number, number>();
  for (const q of quyDong) quyTong.set(q.quyId, (quyTong.get(q.quyId) ?? 0) + q.soTien);
  return {
    kho: hang.map((d) => `${sl(d.soLuong)} ${thuongDau(d.ten)}`),
    quy: [...quyTong].filter(([, s]) => s !== 0).map(([id, soTien]) => ({ ten: layQuy(db, id)?.ten ?? '', soTien })),
    no: khoanCuaDon(db, don.id).filter((k) => k.con > 0).map((k) => ({ ten: k.ten, soTien: k.con })),
  };
}

viec({
  duong: '/don-ban/huy',
  ten: 'Hủy đơn bán',
  quyen: 'ca_hai',
  schema: QtHuy,
  lam: (nc, { id, lyDo, ghiChu }) => {
    const { db } = nc;
    const don = layDon(db, id);
    if (don.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', `${don.so} đã hủy rồi`);
    const tra = db.select().from(traHang).where(and(eq(traHang.donBanId, id), eq(traHang.trangThai, 'da_ghi'))).get();
    if (tra) nc.loi('id', CAU_BAN.coTraHang(tra.so));
    if (daChot(db, don.ngay)) nc.loi('id', `Ngày ${dinhDangNgayNgan(don.ngay)} đã chốt sổ. Dùng Trả hàng, hoặc nhờ kế toán mở khóa ngày đó.`);
    nc.dungNeuLoi();
    const doi = doiLaiKhiHuy(db, don);
    if (don.tong > 0 || doi.kho.length) huySo(nc, ctDon(don), { lyDo, o: 'id' });
    db.update(donBan).set({ trangThai: 'da_huy', huyLuc: nc.luc, huyNguoi: nc.nguoi.ten, huyLyDo: lyDo }).where(eq(donBan.id, id)).run();
    if (don.baoGiaId) giuTheoDuyet(nc, don.baoGiaId);
    const giao = db.select().from(giaoXe).where(eq(giaoXe.donBanId, id)).get();
    if (giao && don.xeId && !phieuDangMo(db, don.xeId)) {
      // Đơn hủy thì lần giao xe đó cũng không còn, phiếu tiếp nhận mở lại nếu xe chưa vào lần khác.
      const goc = don.baoGiaId ? layBaoGia(db, don.baoGiaId).tiepNhanId : null;
      const tn = db.select().from(tiepNhan).where(and(eq(tiepNhan.xeId, don.xeId), eq(tiepNhan.trangThai, 'da_giao'))).orderBy(desc(tiepNhan.id)).all().find((t) => t.id === goc || t.dongLuc === giao.giaoLuc);
      if (tn) db.update(tiepNhan).set({ trangThai: 'dang_o_xuong', dongLuc: null, lyDoTra: null }).where(eq(tiepNhan.id, tn.id)).run();
    }
    nc.canDuyet(`Hủy đơn ${don.so}, ${tien(don.tong)}. Lý do: ${lyDo}.`);
    nc.ghi(`Hủy đơn ${don.so}`, {
      loai: 'don_ban', id, lyDo: [lyDo, ghiChu].filter(Boolean).join('. '),
      truocSau: [doi.kho.length && `Kho cộng lại ${doi.kho.join(', ')}`, ...doi.quy.map((q) => `${q.ten} trừ ${tien(q.soTien)}`), ...doi.no.map((n) => `Công nợ ${n.ten} giảm ${tien(n.soTien)}`)].filter(Boolean).join('. '),
    });
    return { so: don.so };
  },
});

// ---------- Giao xe
viec({
  duong: '/don-ban/giao-xe',
  ten: 'Giao xe',
  quyen: 'ca_hai',
  schema: QtGiaoXe,
  lam: (nc, dl) => {
    const { db } = nc;
    const don = layDon(db, dl.donBanId);
    if (don.trangThai === 'da_huy') throw new LoiNghiepVu('DA_HUY', VI_SAO_KHOA.daHuy);
    if (db.select().from(giaoXe).where(eq(giaoXe.donBanId, don.id)).get()) throw new LoiNghiepVu('DA_GIAO', 'Xe này đã giao cho khách rồi');
    const x = don.xeId ? db.select().from(xe).where(eq(xe.id, don.xeId)).get() : undefined;
    if (!x) throw new LoiNghiepVu('KHONG_XE', 'Đơn này không có xe để giao');
    const chuXe = db.select().from(khach).where(eq(khach.id, don.khachId)).get();
    if (boDau(dl.nguoiNhan) !== boDau(chuXe?.ten ?? '') && !dl.dienThoaiNhan) nc.loi('dienThoaiNhan', CAU_BAN.khachKhac);
    // Lần này không ghi số km lúc nhận thì chỉ so với số km của lần trước, không hỏi vì sao tăng nhiều.
    const lucNhan = don.baoGiaId ? layBaoGia(db, don.baoGiaId).soKm : x.soKm;
    if (dl.soKm === null) nc.loi('soKm', 'Nhập số km trên đồng hồ');
    else if (lucNhan === null) { if (x.soKm !== null && dl.soKm < x.soKm) nc.loi('soKm', CAU_BAN.lanTruocKm(dinhDangSo(x.soKm))); }
    else if (dl.soKm < lucNhan) nc.loi('soKm', CAU_BAN.kmGiao(dinhDangSo(lucNhan)));
    else if (dl.soKm - lucNhan > 50) nc.canhBao({ ma: 'KM_TANG', o: 'soKm', tieuDe: 'Số km tăng nhiều', ngan: `Tăng ${dinhDangSo(dl.soKm - lucNhan)} km so với lúc nhận. Kiểm tra lại.`, noiDung: `Lúc nhận ${dinhDangSo(lucNhan)} km, lúc giao ${dinhDangSo(dl.soKm)} km, tăng ${dinhDangSo(dl.soKm - lucNhan)} km. Kiểm tra lại đồng hồ.`, nutTiep: 'Số này đúng', nutLui: 'Sửa số km' });
    const b = don.baoGiaId ? layBaoGia(db, don.baoGiaId) : undefined;
    const mo = phieuDangMo(db, x.id);
    const tn = mo && donChuaGiao(db, mo).some((d) => d.id === don.id) ? mo : undefined;
    kiemGiaoXe(db, tn, don.id);
    if (chuaThuXong(db, don.id)) nc.loi('thanhToan', CAU_BAN.chuaGiaoDuoc);
    else if (don.thuLuc && lucTu(dl.luc) < lucTu(ngayGioCua(don.thuLuc))) nc.loi('luc', CAU_BAN.truocGioThu(gioThu(don.thuLuc, dl.luc)));
    if (lucTu(dl.luc) > nc.luc) nc.loi('luc', CAU_BAN.chuaToiGio);
    nc.dungNeuLoi();
    const g = db.insert(giaoXe).values({ donBanId: don.id, nguoiNhan: dl.nguoiNhan, dienThoaiNhan: dl.dienThoaiNhan, soKm: dl.soKm, giaoLuc: lucTu(dl.luc), phuTungCu: dl.phuTungCu, kiemTra: dl.kiemTra, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    ganTep(nc, dl.tepIds, 'giao_xe', g.id, 'ky_giao');
    const tuNgay = ngayCua(g.giaoLuc);
    const coBh = ghiHanBaoHanh(db, don, tuNgay);
    db.update(xe).set({ soKm: dl.soKm, ...(b?.nhacKm ? { baoDuongKm: b.nhacKm } : {}) }).where(eq(xe.id, x.id)).run();
    if (tn) {
      // Gõ giờ giao sớm hơn giờ nhận thì lấy giờ nhận, để số xe còn trong gara theo ngày không bị âm.
      db.update(tiepNhan).set({ trangThai: 'da_giao', dongLuc: Math.max(g.giaoLuc, tn.luc) }).where(eq(tiepNhan.id, tn.id)).run();
      xuLyLech(nc, { tiepNhanId: tn.id }, 'đã giao xe');
    }
    nc.ghi('Giao xe', { loai: 'don_ban', id: don.id, truocSau: `${don.so}, xe ${x.bienSo} giao ${dl.nguoiNhan} lúc ${gioCua(g.giaoLuc)} ngày ${dinhDangNgay(tuNgay)}, ${dinhDangSo(dl.soKm ?? 0)} km${coBh.length ? `. Bảo hành ${coBh.map((d) => `${thuongDau(d.ten)} đến ${dinhDangNgay(congThangNgay(tuNgay, d.baoHanhThang))}`).join(', ')}` : ''}` });
    return { id: g.id, so: don.so };
  },
});
