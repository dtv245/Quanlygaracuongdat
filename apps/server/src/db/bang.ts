import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Cài đặt chung, mỗi dòng một mục, giá trị là JSON. */
export const caiDat = sqliteTable('cai_dat', {
  khoa: text().primaryKey(),
  giaTri: text('gia_tri', { mode: 'json' }).notNull(),
  luc: integer().notNull(),
});

// ---------- Người dùng
export const nguoiDung = sqliteTable('nguoi_dung', {
  id: integer().primaryKey({ autoIncrement: true }),
  ten: text().notNull(),
  vaiTro: text('vai_tro', { enum: ['chu_gara', 'ke_toan'] }).notNull(),
  tenDangNhap: text('ten_dang_nhap').notNull().unique(),
  gmail: text(),
  matKhau: text('mat_khau').notNull(),
  hoatDong: integer('hoat_dong', { mode: 'boolean' }).notNull().default(true),
  taoLuc: integer('tao_luc').notNull(),
});

/** Khóa là mã băm của mã phiên, ai đọc được bảng này cũng không giả được phiên. */
export const phien = sqliteTable('phien', {
  bam: text().primaryKey(),
  nguoiId: integer('nguoi_id').notNull().references(() => nguoiDung.id),
  may: text().notNull().default(''),
  taoLuc: integer('tao_luc').notNull(),
  dungLuc: integer('dung_luc').notNull(),
});

/** Đếm số lần nhập sai mật khẩu, theo tên đăng nhập hoặc theo việc. */
export const nhapSai = sqliteTable('nhap_sai', {
  khoa: text().primaryKey(),
  soLan: integer('so_lan').notNull(),
  khoaDen: integer('khoa_den').notNull().default(0),
});

export const maXacNhan = sqliteTable('ma_xac_nhan', {
  id: integer().primaryKey({ autoIncrement: true }),
  nguoiId: integer('nguoi_id').notNull().references(() => nguoiDung.id),
  mucDich: text('muc_dich', { enum: ['dang_nhap', 'chot_so'] }).notNull(),
  bam: text().notNull(),
  taoLuc: integer('tao_luc').notNull(),
  hetHan: integer('het_han').notNull(),
  dungLuc: integer('dung_luc'),
  saiLan: integer('sai_lan').notNull().default(0),
});

// ---------- Kiểm soát
/** Nhật ký chỉ thêm dòng. Trigger trong migration chặn sửa và xóa. */
export const nhatKy = sqliteTable(
  'nhat_ky',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    luc: integer().notNull(),
    ngay: text().notNull(),
    nguoiId: integer('nguoi_id'),
    nguoi: text().notNull(),
    viec: text().notNull(),
    loai: text(),
    doiTuongId: integer('doi_tuong_id'),
    truocSau: text('truoc_sau'),
    lyDo: text('ly_do'),
  },
  (t) => [index('nhat_ky_ngay').on(t.ngay), index('nhat_ky_doi_tuong').on(t.loai, t.doiTuongId)],
);

export const yeuCauDuyet = sqliteTable('yeu_cau_duyet', {
  id: integer().primaryKey({ autoIncrement: true }),
  luc: integer().notNull(),
  nguoiId: integer('nguoi_id').notNull().references(() => nguoiDung.id),
  duong: text().notNull(),
  duLieu: text('du_lieu', { mode: 'json' }).notNull(),
  xacNhan: text('xac_nhan', { mode: 'json' }).notNull(),
  moTa: text('mo_ta').notNull(),
  trangThai: text('trang_thai', { enum: ['cho', 'da_duyet', 'tu_choi'] }).notNull().default('cho'),
  nguoiDuyetId: integer('nguoi_duyet_id').references(() => nguoiDung.id),
  duyetLuc: integer('duyet_luc'),
  lyDo: text('ly_do'),
});

/** Số chứng từ tăng liên tục, không dùng lại số đã hủy. */
export const soChungTu = sqliteTable('so_chung_tu', {
  loai: text().primaryKey(),
  tiepTheo: integer('tiep_theo').notNull(),
});

/** Mỗi lần bấm lưu có một khóa. Gửi lại cùng khóa thì trả kết quả cũ, không ghi lần hai. */
export const yeuCauDaLam = sqliteTable('yeu_cau_da_lam', {
  khoa: text().primaryKey(),
  nguoiId: integer('nguoi_id').notNull(),
  duong: text().notNull(),
  ketQua: text('ket_qua', { mode: 'json' }),
  luc: integer().notNull(),
});

/** Nội dung file nằm trong thư mục tep/, đã mã hóa. */
export const tepDinhKem = sqliteTable(
  'tep_dinh_kem',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    ten: text().notNull(),
    kieu: text().notNull(),
    kichThuoc: integer('kich_thuoc').notNull(),
    bam: text().notNull(),
    loai: text(),
    doiTuongId: integer('doi_tuong_id'),
    nhom: text(),
    nguoiId: integer('nguoi_id').notNull(),
    luc: integer().notNull(),
  },
  (t) => [index('tep_doi_tuong').on(t.loai, t.doiTuongId)],
);
