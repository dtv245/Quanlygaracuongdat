import { boDau, CAU_THIEU_KHOA, cuoiThang, dauThang, DIA_CHI_AI, dinhDangSo, DUNG_CHO_DON_VI, MO_HINH_AI, MO_HINH_GEMINI, QtCaiDatAi, QtDonVi, QtGuiThu, QtQuyTac, QtThongTinGara, QtXoaDonVi, type QuyTac, thang, thangCua } from '@garapro/core';
import { and, count, desc, eq, gte, like, lte, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { aiGoi, nguoiDung, nhatKy, tepDinhKem, yeuCauDuyet } from '../db/bang.ts';
import { cauHinhAi, tinhTrangAi } from '../khung/ai.ts';
import { khongCo, LoiNghiepVu } from '../khung/loi.ts';
import { NguCanh } from '../khung/nguCanh.ts';
import { chayViec, dsViec, KHONG_CO_DL, viec, xem } from '../khung/viec.ts';
import { docCaiDat, dsDonVi, ghiCaiDat, quyTac } from './caiDat.ts';
import type { Db } from '../db/mo.ts';
import { docLaiHangCho } from './docHoaDon.ts';
import { soTiepTheo } from './soChungTu.ts';

// ---------- Cài đặt
xem({
  duong: '/cai-dat',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: (nc) => {
    const thu = docCaiDat(nc.db, 'gui_thu');
    return { gara: docCaiDat(nc.db, 'gara'), quyTac: quyTac(nc.db), donVi: dsDonVi(nc.db), soTiepTheo: soTiepTheo(nc.db, nc.homNay), guiThu: thu && { gmail: thu.gmail } };
  },
});

viec({
  duong: '/cai-dat/gara',
  ten: 'Sửa thông tin gara',
  quyen: 'chu_gara',
  schema: QtThongTinGara,
  lam: (nc, dl) => {
    if (dl.logoId) {
      const t = nc.db.select().from(tepDinhKem).where(eq(tepDinhKem.id, dl.logoId)).get();
      if (!t || !/^image\/(png|jpeg)$/.test(t.kieu) || t.kichThuoc >= 2 * 1024 * 1024) nc.loi('logoId', 'Chỉ nhận PNG hoặc JPG dưới 2 MB');
    }
    nc.dungNeuLoi();
    ghiCaiDat(nc.db, 'gara', dl, nc.luc);
    nc.ghi('Sửa thông tin gara', { loai: 'cai_dat', truocSau: `${dl.ten}, ${dl.diaChi}` });
  },
});

const viet = (v: number | number[]) => (Array.isArray(v) ? v.join(' và ') || 'không' : dinhDangSo(v));
const TEN_QUY_TAC: Record<keyof QuyTac, string> = {
  congDuThang: 'số công đủ tháng',
  congNuaNgay: 'nửa ngày tính là',
  lechGiaNhap: 'giá nhập lệch lần trước',
  nhacNoTruoc: 'nhắc nợ trước hạn',
  ngayNghi: 'ngày nghỉ trong tuần',
  heSoGiaBan: 'giá bán gợi ý',
  lechHoaDon: 'tiền nhập lệch hóa đơn tối đa',
  phiThe: 'phí quẹt thẻ',
};

viec({
  duong: '/cai-dat/quy-tac',
  ten: 'Sửa quy tắc',
  quyen: 'chu_gara',
  schema: QtQuyTac,
  lam: (nc, dl) => {
    const cu = quyTac(nc.db);
    const doi = (Object.keys(TEN_QUY_TAC) as (keyof QuyTac)[]).filter((k) => String(cu[k]) !== String(dl[k])).map((k) => `${TEN_QUY_TAC[k]}: ${viet(cu[k])} thành ${viet(dl[k])}`);
    ghiCaiDat(nc.db, 'quy_tac', dl, nc.luc);
    nc.ghi('Sửa quy tắc', { loai: 'cai_dat', truocSau: doi.join(', ') || 'Không đổi gì' });
  },
});

viec({
  duong: '/cai-dat/ai',
  ten: 'Sửa cài đặt trợ lý AI',
  quyen: 'chu_gara',
  schema: QtCaiDatAi,
  lam: (nc, dl) => {
    const cu = cauHinhAi(nc.ht);
    const khoaGemini = dl.khoaGemini ?? cu.khoa;
    if (dl.nguon === 'gemini' && !khoaGemini) nc.loi('khoaGemini', CAU_THIEU_KHOA);
    nc.dungNeuLoi();
    ghiCaiDat(nc.db, 'ai', { bat: dl.bat, nguon: dl.nguon, diaChi: dl.diaChi, moHinh: dl.moHinh, moHinhGemini: dl.moHinhGemini, khoaGemini }, nc.luc);
    const moHinh = dl.nguon === 'gemini' ? dl.moHinhGemini : dl.moHinh;
    // Nhật ký chỉ ghi có đổi khóa, không ghi khóa.
    nc.ghi('Sửa cài đặt trợ lý AI', { loai: 'cai_dat', truocSau: [dl.bat ? 'Bật AI' : 'Tắt AI', cu.nguon !== dl.nguon && (dl.nguon === 'gemini' ? 'dùng Google Gemini' : 'dùng Ollama trên máy chính'), cu.moHinh !== moHinh && `mô hình ${moHinh}`, dl.khoaGemini && 'đổi khóa API Gemini'].filter(Boolean).join(', ') });
  },
  sau: docLaiHangCho,
});
/** AI đã làm bao nhiêu việc trong tháng, và từng tờ hóa đơn đã đọc mất bao lâu. */
xem({
  duong: '/cai-dat/ai',
  quyen: 'ca_hai',
  hoi: z.object({ thang: thang() }),
  lam: ({ db, ht }, h) => {
    const trong = and(gte(aiGoi.ngay, dauThang(h.thang)), lte(aiGoi.ngay, cuoiThang(h.thang)));
    const viecAi = db.select({ viec: aiGoi.viec, soLan: count() }).from(aiGoi).where(trong).groupBy(aiGoi.viec).all();
    const hoaDon = db.$client.prepare(`SELECT h.id, h.luc, h.nguon, json_extract(h.doc, '$.soHoaDon.giaTri') soHoaDon, json_extract(h.doc, '$.nhaCungCap.giaTri') ncc, p.so phieu, count(g.id) soLan, max(g.mat_ms) matMs
      FROM ai_goi g JOIN hoa_don_vao h ON h.id = g.hoa_don_id LEFT JOIN phieu_mua p ON p.id = h.phieu_mua_id WHERE g.ngay BETWEEN ? AND ? GROUP BY h.id ORDER BY h.id DESC LIMIT 200`).all(dauThang(h.thang), cuoiThang(h.thang)) as { id: number; luc: number; nguon: string; soHoaDon: string | null; ncc: string | null; phieu: string | null; soLan: number; matMs: number }[];
    const gemini = db.select({ soLan: count(), token: sql<number>`coalesce(sum(${aiGoi.vao} + ${aiGoi.ra}), 0)` }).from(aiGoi).where(and(trong, like(aiGoi.moHinh, 'gemini%'))).get() ?? { soLan: 0, token: 0 };
    const c = docCaiDat(db, 'ai');
    return { bat: tinhTrangAi(db) === 'san_sang', nguon: cauHinhAi(ht).nguon, diaChi: c?.diaChi ?? DIA_CHI_AI, moHinh: c?.moHinh ?? MO_HINH_AI, moHinhGemini: c?.moHinhGemini ?? MO_HINH_GEMINI, cuoiKhoa: c?.khoaGemini?.slice(-4) ?? null, gemini, viec: viecAi, hoaDon };
  },
});

viec({
  duong: '/cai-dat/gui-thu',
  ten: 'Sửa Gmail gửi mã',
  quyen: 'chu_gara',
  schema: QtGuiThu,
  lam: (nc, dl) => {
    const matKhauUngDung = dl.matKhauUngDung?.replace(/\s/g, '') ?? docCaiDat(nc.db, 'gui_thu')?.matKhauUngDung;
    if (!matKhauUngDung) nc.loi('matKhauUngDung', 'Nhập mật khẩu ứng dụng 16 chữ cái của Gmail');
    nc.dungNeuLoi();
    ghiCaiDat(nc.db, 'gui_thu', { gmail: dl.gmail, matKhauUngDung: matKhauUngDung as string }, nc.luc);
    nc.ghi('Sửa Gmail gửi mã', { loai: 'cai_dat', truocSau: dl.gmail });
  },
});

// ---------- Đơn vị tính
function soLanDungDonVi(db: Db): Map<string, number> {
  const ds = db.$client.prepare(`
    SELECT dvt, count(*) n FROM (
      SELECT dvt FROM mat_hang
      UNION ALL SELECT dvt_mua AS dvt FROM don_vi_quy_doi
      UNION ALL SELECT dvt FROM phieu_mua_dong
      UNION ALL SELECT dvt FROM bao_gia_dong
      UNION ALL SELECT dvt FROM don_ban_dong
    ) GROUP BY dvt
  `).all() as { dvt: string; n: number }[];
  return new Map(ds.map((x) => [x.dvt, x.n]));
}

xem({
  duong: '/cai-dat/don-vi',
  quyen: 'ca_hai',
  hoi: KHONG_CO_DL,
  lam: ({ db }) => {
    const dung = soLanDungDonVi(db);
    return dsDonVi(db).map((d) => ({ ...d, soLanDung: dung.get(d.ten) ?? 0 }));
  },
});

viec({
  duong: '/cai-dat/don-vi/luu',
  ten: 'Lưu đơn vị tính',
  quyen: 'ca_hai',
  schema: QtDonVi,
  lam: (nc, dl) => {
    const { db } = nc;
    const ds = dsDonVi(db);
    const cuIdx = dl.tenCu ? ds.findIndex((x) => x.ten === dl.tenCu) : -1;
    if (dl.tenCu && cuIdx < 0) throw khongCo('đơn vị này');
    const cu = cuIdx >= 0 ? ds[cuIdx] : undefined;
    const trung = ds.find((x, i) => i !== cuIdx && boDau(x.ten) === boDau(dl.ten));
    if (trung) nc.loi('ten', `Đã có đơn vị ${trung.ten}`);
    const dung = cu ? (soLanDungDonVi(db).get(cu.ten) ?? 0) : 0;
    if (cu && dung > 0 && dl.ten !== cu.ten) nc.loi('ten', 'Đơn vị này đã có hàng hóa hoặc phiếu dùng, không đổi tên được');
    const moi = cu ? ds.map((x, i) => (i === cuIdx ? { ten: dl.ten, choSoLe: dl.choSoLe, dungCho: dl.dungCho } : x)) : [...ds, { ten: dl.ten, choSoLe: dl.choSoLe, dungCho: dl.dungCho }];
    if (!moi.some((x) => x.dungCho !== 'cong')) nc.loi('dungCho', 'Phải còn ít nhất 1 đơn vị cho phụ tùng, vật tư');
    if (!moi.some((x) => x.dungCho !== 'hang')) nc.loi('dungCho', 'Phải còn ít nhất 1 đơn vị cho công thợ, dịch vụ');
    nc.dungNeuLoi();
    ghiCaiDat(db, 'don_vi', moi, nc.luc);
    const moTa = `${dl.ten} (${dl.choSoLe ? 'cho số lẻ' : 'số tròn'}, ${DUNG_CHO_DON_VI[dl.dungCho].toLowerCase()})`;
    nc.ghi(cu ? 'Sửa đơn vị tính' : 'Thêm đơn vị tính', { loai: 'cai_dat', truocSau: cu ? `${cu.ten} thành ${moTa}` : moTa });
    return { ten: dl.ten };
  },
});

viec({
  duong: '/cai-dat/don-vi/xoa',
  ten: 'Xóa đơn vị tính',
  quyen: 'ca_hai',
  schema: QtXoaDonVi,
  lam: (nc, { ten }) => {
    const { db } = nc;
    const ds = dsDonVi(db);
    const cu = ds.find((x) => x.ten === ten);
    if (!cu) throw khongCo('đơn vị này');
    const dung = soLanDungDonVi(db).get(cu.ten) ?? 0;
    if (dung > 0) throw new LoiNghiepVu('DANG_DUNG', `Đơn vị ${cu.ten} đang có mặt hàng hoặc phiếu dùng, không xóa được.`);
    const moi = ds.filter((x) => x.ten !== ten);
    if (!moi.some((x) => x.dungCho !== 'cong') || !moi.some((x) => x.dungCho !== 'hang')) {
      throw new LoiNghiepVu('KHONG_XOA_DUOC', 'Phải giữ lại ít nhất 1 đơn vị cho hàng hóa và 1 đơn vị cho công thợ.');
    }
    ghiCaiDat(db, 'don_vi', moi, nc.luc);
    nc.ghi('Xóa đơn vị tính', { loai: 'cai_dat', truocSau: cu.ten });
  },
});

// ---------- Nhật ký
xem({
  duong: '/nhat-ky',
  quyen: 'ca_hai',
  hoi: z.object({
    thang: z.string().regex(/^\d{4}-\d{2}$/).optional(),
    tim: z.string().trim().max(100).optional(),
    nguoiId: z.coerce.number().int().optional(),
    loai: z.string().max(40).optional(),
    id: z.coerce.number().int().optional(),
    trang: z.coerce.number().int().min(1).default(1),
  }),
  lam: (nc, h) => {
    const thang = h.thang ?? (h.loai ? undefined : thangCua(nc.homNay));
    const tim = h.tim && `%${h.tim.replace(/[%_]/g, '')}%`;
    const dk = and(
      thang ? and(gte(nhatKy.ngay, dauThang(thang)), lte(nhatKy.ngay, cuoiThang(thang))) : undefined,
      tim ? or(like(nhatKy.viec, tim), like(nhatKy.truocSau, tim), like(nhatKy.lyDo, tim)) : undefined,
      h.nguoiId ? eq(nhatKy.nguoiId, h.nguoiId) : undefined,
      h.loai ? eq(nhatKy.loai, h.loai) : undefined,
      h.id ? eq(nhatKy.doiTuongId, h.id) : undefined,
    );
    return {
      tong: nc.db.select({ n: count() }).from(nhatKy).where(dk).get()?.n ?? 0,
      dong: nc.db.select().from(nhatKy).where(dk).orderBy(desc(nhatKy.id)).limit(50).offset((h.trang - 1) * 50).all(),
    };
  },
});

// ---------- Yêu cầu chờ duyệt
xem({
  duong: '/yeu-cau-duyet',
  quyen: 'ca_hai',
  hoi: z.object({ trangThai: z.enum(['cho', 'da_duyet', 'tu_choi']).default('cho') }),
  lam: (nc, h) =>
    nc.db
      .select({ id: yeuCauDuyet.id, luc: yeuCauDuyet.luc, nguoi: nguoiDung.ten, moTa: yeuCauDuyet.moTa, trangThai: yeuCauDuyet.trangThai, duyetLuc: yeuCauDuyet.duyetLuc, lyDo: yeuCauDuyet.lyDo })
      .from(yeuCauDuyet)
      .innerJoin(nguoiDung, eq(nguoiDung.id, yeuCauDuyet.nguoiId))
      .where(eq(yeuCauDuyet.trangThai, h.trangThai))
      .orderBy(desc(yeuCauDuyet.id))
      .limit(100)
      .all(),
});

function layYeuCau(nc: NguCanh, id: number) {
  const yc = nc.db.select().from(yeuCauDuyet).where(eq(yeuCauDuyet.id, id)).get();
  if (!yc) throw khongCo('yêu cầu');
  if (yc.trangThai !== 'cho') throw new LoiNghiepVu('DA_XU_LY', 'Yêu cầu này đã xử lý rồi');
  return yc;
}

viec({
  duong: '/yeu-cau-duyet/duyet',
  ten: 'Duyệt yêu cầu',
  quyen: 'chu_gara',
  schema: z.object({ id: z.number().int() }),
  lam: (nc, dl) => {
    const yc = layYeuCau(nc, dl.id);
    const v = dsViec().find((x) => x.duong === yc.duong);
    const nguoi = nc.db.select().from(nguoiDung).where(eq(nguoiDung.id, yc.nguoiId)).get();
    if (!v || !nguoi) throw khongCo('việc cần duyệt');
    // Chạy lại đúng việc kế toán đã gửi, người làm là kế toán, người duyệt là chủ gara.
    const cua = new NguCanh({
      ht: nc.ht,
      nguoi: { id: nguoi.id, ten: nguoi.ten, vaiTro: nguoi.vaiTro },
      nguoiDuyet: nc.nguoi,
      xacNhan: yc.xacNhan as Record<string, string | true>,
      luc: nc.luc,
    });
    const ketQua = chayViec(v, cua, yc.duLieu);
    nc.db.update(yeuCauDuyet).set({ trangThai: 'da_duyet', nguoiDuyetId: nc.nguoi.id, duyetLuc: nc.luc }).where(eq(yeuCauDuyet.id, yc.id)).run();
    nc.ghi('Duyệt yêu cầu', { loai: 'yeu_cau_duyet', id: yc.id, truocSau: yc.moTa });
    return { ketQua };
  },
});

viec({
  duong: '/yeu-cau-duyet/tu-choi',
  ten: 'Từ chối yêu cầu',
  quyen: 'chu_gara',
  schema: z.object({ id: z.number().int(), lyDo: z.string().trim().max(200).default('') }),
  lam: (nc, dl) => {
    const yc = layYeuCau(nc, dl.id);
    nc.db.update(yeuCauDuyet).set({ trangThai: 'tu_choi', nguoiDuyetId: nc.nguoi.id, duyetLuc: nc.luc, lyDo: dl.lyDo || null }).where(eq(yeuCauDuyet.id, yc.id)).run();
    nc.ghi('Từ chối yêu cầu', { loai: 'yeu_cau_duyet', id: yc.id, truocSau: yc.moTa, lyDo: dl.lyDo });
  },
});
