import { CAU_MUA, choSoLe, cong, COT_PHIEU_DEM, dinhDangNgayNgan, dinhDangSoLuong, dinhDangTien, type Kho, laSoTron, QtDem, QtId, QtIdHoi, QtKiemKe, TEN_KHO, thanhTien } from '@garapro/core';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { kiemKe, kiemKeDong, matHang, nhanVien, theKho } from '../db/bang.ts';
import type { Db } from '../db/mo.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import type { NguCanh } from '../khung/nguCanh.ts';
import { taoExcel } from '../khung/excel.ts';
import { KHONG_CO_DL, taiVe, viec, xem } from '../khung/viec.ts';
import { dsDonVi } from './caiDat.ts';
import { timQuenGhi } from './duBao.ts';
import { ghiSo, tonKho } from './ghiSo.ts';
import { daChot, kiemNgay } from './ngaySo.ts';
import { capSo } from './soChungTu.ts';

const layDot = (db: Db, id: number) => {
  const k = db.select().from(kiemKe).where(eq(kiemKe.id, id)).get();
  if (!k) throw khongCo('đợt kiểm kê này');
  return k;
};
const dungLuc = (k: typeof kiemKe.$inferSelect, trangThai: (typeof kiemKe.$inferSelect)['trangThai'], cau: string) => {
  if (k.trangThai !== trangThai) throw new LoiNghiepVu('SAI_LUC', k.trangThai === 'da_chinh' ? 'Kho đã đổi. Sai thì lập đợt mới.' : k.trangThai === 'da_huy' ? `${k.so} đã hủy rồi` : cau);
};
/** Tồn trên sổ tính đến hết ngày đếm. */
const tonDen = (db: Db, matHangId: number, kho: Kho, ngay: string): number =>
  db.select({ s: sql<number>`coalesce(sum(${theKho.soLuong}), 0)` }).from(theKho).where(and(eq(theKho.matHangId, matHangId), eq(theKho.kho, kho), sql`${theKho.ngay} <= ${ngay}`)).get()?.s ?? 0;

viec({
  duong: '/kiem-ke/tao',
  ten: 'Tạo đợt kiểm kê',
  quyen: 'ca_hai',
  schema: QtKiemKe,
  lam: (nc, dl) => {
    const { db } = nc;
    const mo = db.select().from(kiemKe).where(inArray(kiemKe.trangThai, ['dang_dem', 'cho_duyet'])).get();
    if (mo) throw new LoiNghiepVu('DANG_DEM', `${mo.so} chưa xong. Đếm nốt và duyệt, hoặc hủy đợt đó trước.`, { tieuDe: 'Đang có đợt kiểm kê khác' });
    kiemNgay(nc, dl.ngay);
    if (!db.select().from(nhanVien).where(eq(nhanVien.id, dl.nguoiDemId)).get()?.hoatDong) nc.loi('nguoiDemId', 'Chọn người đếm');
    const truoc = db.select().from(kiemKe).where(eq(kiemKe.trangThai, 'da_chinh')).orderBy(desc(kiemKe.ngay), desc(kiemKe.id)).all().find((k) => k.kho === 'ca_hai' || dl.kho === 'ca_hai' || k.kho === dl.kho);
    if (truoc && dl.ngay < truoc.ngay) nc.loi('ngay', `Đợt ${truoc.so} đã chỉnh kho ngày ${dinhDangNgayNgan(truoc.ngay)}. Chọn từ ${dinhDangNgayNgan(truoc.ngay)}.`);
    const khoDem: Kho[] = dl.kho === 'ca_hai' ? ['phu_tung', 'son_go'] : [dl.kho];
    const dong = db.select().from(matHang).orderBy(asc(matHang.ma)).all().filter((m) => dl.demGi === 'tat_ca' || dl.hang.includes(m.id)).flatMap((m) => khoDem.filter((kho) => (kho === m.kho && m.hoatDong) || tonKho(db, m.id, kho) !== 0).map((kho) => ({ matHangId: m.id, kho })));
    if (!dong.length) nc.loi(dl.demGi === 'chon' ? 'hang' : 'kho', dl.demGi === 'chon' ? 'Chọn ít nhất 1 món' : 'Kho này chưa có mặt hàng nào');
    nc.dungNeuLoi();
    const so = capSo(db, 'KK');
    const k = db.insert(kiemKe).values({ so, kho: dl.kho, ngay: dl.ngay, nguoiDemId: dl.nguoiDemId, anSo: dl.anSo, luc: nc.luc, nguoiId: nc.nguoi.id }).returning().get();
    for (const d of dong) db.insert(kiemKeDong).values({ ...d, kiemKeId: k.id }).run();
    nc.ghi('Tạo đợt kiểm kê', { loai: 'kiem_ke', id: k.id, truocSau: `${so}, ${dong.length} món` });
    return { id: k.id, so };
  },
});

viec({
  duong: '/kiem-ke/dem',
  ten: 'Lưu số đếm',
  quyen: 'ca_hai',
  schema: QtDem,
  lam: (nc, { id, dong }) => {
    const { db } = nc;
    const k = layDot(db, id);
    dungLuc(k, 'dang_dem', 'Đang chờ chủ gara.');
    let doi = 0;
    dong.forEach((d, i) => {
      const cu = db.select().from(kiemKeDong).where(and(eq(kiemKeDong.id, d.id), eq(kiemKeDong.kiemKeId, id))).get();
      if (!cu) throw khongCo('dòng này');
      const m = db.select().from(matHang).where(eq(matHang.id, cu.matHangId)).get();
      if (!m) throw khongCo('mặt hàng này');
      if (d.demDuoc !== null && !choSoLe(m.dvt, dsDonVi(db)) && !laSoTron(d.demDuoc)) nc.loi(`dong.${i}.demDuoc`, CAU_MUA.soTron(m.dvt));
      // Số trên sổ chụp lại đúng lúc nhập số đếm, nên bán hàng sau đó không làm lệch.
      const trenSo = d.demDuoc === null ? null : d.demDuoc === cu.demDuoc && cu.trenSo !== null ? cu.trenSo : tonDen(db, cu.matHangId, cu.kho, k.ngay);
      if (d.demDuoc === cu.demDuoc && d.lyDo === cu.lyDo) return;
      doi++;
      db.update(kiemKeDong).set({ demDuoc: d.demDuoc, trenSo, lyDo: d.lyDo, giaVon: m.giaVon }).where(eq(kiemKeDong.id, d.id)).run();
    });
    if (doi) nc.ghi('Lưu số đếm', { loai: 'kiem_ke', id, truocSau: `${k.so}, ${doi} món` });
    else nc.daGhi++;
    return { doi };
  },
});

/** Mọi món đã đếm, món lệch có lý do. */
function kiemDu(nc: NguCanh, id: number) {
  const dong = nc.db.select().from(kiemKeDong).where(eq(kiemKeDong.kiemKeId, id)).orderBy(asc(kiemKeDong.id)).all();
  dong.forEach((d, i) => {
    if (d.demDuoc === null) nc.loi(`dong.${i}.demDuoc`, CAU_MUA.chuaDem);
    else if (d.demDuoc !== d.trenSo && !d.lyDo) nc.loi(`dong.${i}.lyDo`, CAU_MUA.lechPhaiCoLyDo);
  });
  nc.dungNeuLoi();
  return dong.map((d) => ({ ...d, lech: (d.demDuoc ?? 0) - (d.trenSo ?? 0) }));
}
const giaTriLech = (dong: { lech: number; giaVon: number | null }[]) => cong(dong, (d) => thanhTien(d.lech, d.giaVon ?? 0));

viec({
  duong: '/kiem-ke/gui',
  ten: 'Gửi chủ gara duyệt kiểm kê',
  quyen: 'ca_hai',
  schema: QtId,
  lam: (nc, { id }) => {
    const k = layDot(nc.db, id);
    dungLuc(k, 'dang_dem', 'Đang chờ chủ gara.');
    const dong = kiemDu(nc, id);
    nc.db.update(kiemKe).set({ trangThai: 'cho_duyet', guiLuc: nc.luc }).where(eq(kiemKe.id, id)).run();
    nc.ghi('Gửi chủ gara duyệt kiểm kê', { loai: 'kiem_ke', id, truocSau: `${k.so}, lệch ${dong.filter((d) => d.lech !== 0).length} món, ${dinhDangTien(giaTriLech(dong))}` });
    return { so: k.so };
  },
});

viec({
  duong: '/kiem-ke/duyet',
  ten: 'Duyệt và chỉnh kho',
  quyen: 'chu_gara',
  schema: QtId,
  lam: (nc, { id }) => {
    const { db } = nc;
    const k = layDot(db, id);
    if (k.trangThai !== 'dang_dem') dungLuc(k, 'cho_duyet', 'Chưa đếm xong.');
    const dong = kiemDu(nc, id);
    const lech = dong.filter((d) => d.lech !== 0);
    if (lech.length) {
      // Ngày đếm đã chốt sổ thì chỉnh vào hôm nay, không mở lại ngày cũ.
      const ngay = daChot(db, k.ngay) ? nc.homNay : k.ngay;
      ghiSo(nc, {
        ct: { loai: 'kiem_ke', id, so: k.so }, ngay, oNgay: '', dienGiai: `Kiểm kê ${k.so}`,
        kho: lech.map((d) => ({ matHangId: d.matHangId, kho: d.kho, soLuong: d.lech, loai: 'kiem_ke', giaVon: d.giaVon ?? 0, dienGiai: `Kiểm kê ${k.so}: ${d.lyDo}` })),
      });
    }
    db.update(kiemKe).set({ trangThai: 'da_chinh', duyetLuc: nc.luc, nguoiDuyet: nc.nguoi.ten }).where(eq(kiemKe.id, id)).run();
    const giaTri = giaTriLech(lech);
    const chiTiet = lech.map((d) => `${db.select().from(matHang).where(eq(matHang.id, d.matHangId)).get()?.ma} ${dinhDangSoLuong(d.trenSo ?? 0)} thành ${dinhDangSoLuong(d.demDuoc ?? 0)}`).join(', ');
    nc.ghi('Duyệt kiểm kê, chỉnh kho', { loai: 'kiem_ke', id, truocSau: `${k.so}: ${chiTiet || 'không lệch món nào'}. Giá trị lệch ${dinhDangTien(giaTri)}` });
    return { so: k.so, soLech: lech.length, giaTri };
  },
});

for (const [duong, ten, tu, den, quyen, cau] of [
  ['/kiem-ke/tra-lai', 'Trả lại để đếm lại', 'cho_duyet', 'dang_dem', 'chu_gara', 'Chưa đếm xong.'],
  ['/kiem-ke/huy', 'Hủy đợt kiểm kê', 'dang_dem', 'da_huy', 'ca_hai', 'Đang chờ chủ gara.'],
] as const) {
  viec({
    duong,
    ten,
    quyen,
    schema: QtId,
    lam: (nc, { id }) => {
      const k = layDot(nc.db, id);
      dungLuc(k, tu, cau);
      nc.db.update(kiemKe).set({ trangThai: den, guiLuc: null }).where(eq(kiemKe.id, id)).run();
      nc.ghi(ten, { loai: 'kiem_ke', id, truocSau: `${k.so}${den === 'da_huy' ? ', kho không đổi' : ''}` });
      return { so: k.so };
    },
  });
}

const dongCua = (db: Db, k: typeof kiemKe.$inferSelect) =>
  db
    .select({ d: kiemKeDong, ma: matHang.ma, ten: matHang.ten, dvt: matHang.dvt, viTri: matHang.viTri, gia: matHang.giaVon })
    .from(kiemKeDong)
    .innerJoin(matHang, eq(matHang.id, kiemKeDong.matHangId))
    .where(eq(kiemKeDong.kiemKeId, k.id))
    .orderBy(asc(kiemKeDong.id))
    .all()
    .map(({ d, gia, ...m }) => {
      // Ẩn số trên sổ: chỉ hiện ra sau khi đã nhập số đếm của món đó.
      const trenSo = d.demDuoc === null ? (k.anSo ? null : tonDen(db, d.matHangId, d.kho, k.ngay)) : d.trenSo;
      const lech = d.demDuoc === null || d.trenSo === null ? null : d.demDuoc - d.trenSo;
      const giaVon = d.giaVon ?? gia;
      return { ...d, ...m, trenSo, giaVon, lech, giaTriLech: lech === null ? null : thanhTien(lech, giaVon) };
    });

xem({
  duong: '/kiem-ke',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db }) =>
    db.select({ k: kiemKe, nguoiDem: nhanVien.ten }).from(kiemKe).innerJoin(nhanVien, eq(nhanVien.id, kiemKe.nguoiDemId)).orderBy(desc(kiemKe.id)).limit(100).all().map(({ k, nguoiDem }) => {
      const dong = dongCua(db, k);
      return { ...k, nguoiDem, soMon: dong.length, daDem: dong.filter((d) => d.demDuoc !== null).length, soLech: dong.filter((d) => d.lech).length, giaTri: cong(dong, (d) => d.giaTriLech ?? 0) };
    }),
});
xem({
  duong: '/kiem-ke/chi-tiet',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db }, { id }) => {
    const k = layDot(db, id);
    const dong = dongCua(db, k);
    const quenGhi = ['dang_dem', 'cho_duyet'].includes(k.trangThai) ? timQuenGhi(db, dong.flatMap((d) => (d.lech ? [{ ...d, lech: d.lech }] : []))) : [];
    return { dot: k, quenGhi, nguoiDem: db.select().from(nhanVien).where(eq(nhanVien.id, k.nguoiDemId)).get()?.ten ?? '', dong };
  },
});

/** File để đếm trên Excel: có sẵn các món của đợt, cột số đếm để trống. Không in số trên sổ, để người đếm không chép theo. */
taiVe({
  duong: '/kiem-ke/mau-dem',
  quyen: 'ca_hai',
  hoi: QtIdHoi,
  lam: ({ db }, { id }) => {
    const k = layDot(db, id);
    return taoExcel(`Phieu dem ${k.so}.xlsx`, [{
      ten: `Kiểm kê ${k.so}`,
      cot: COT_PHIEU_DEM.map((ten, i) => ({ ten, rong: [12, 36, 16, 12, 14, 32][i] ?? 14 })),
      dong: dongCua(db, k).map((d) => [d.ma, d.ten, TEN_KHO[d.kho], d.dvt, d.demDuoc === null ? null : d.demDuoc / 1000, d.lyDo]),
    }]);
  },
});
