import type { LoaiKho, LoaiNo, SoNo } from '@garapro/core';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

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

// ---------- Khách, xe
export const dongXe = sqliteTable('dong_xe', { id: integer().primaryKey({ autoIncrement: true }), ten: text().notNull().unique() });

/** Khách lẻ, công ty, khách sửa bằng bảo hiểm, và cả công ty bảo hiểm (người trả tiền). */
export const khach = sqliteTable(
  'khach',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    ten: text().notNull(),
    dienThoai: text('dien_thoai'),
    loai: text({ enum: ['le', 'cong_ty', 'bao_hiem', 'cong_ty_bh'] }).notNull(),
    congTyBhId: integer('cong_ty_bh_id'),
    diaChi: text('dia_chi'),
    maSoThue: text('ma_so_thue'),
    ghiChu: text('ghi_chu'),
    /** Hồ sơ trùng đã gộp vào hồ sơ này, không hiện trong danh sách nữa. */
    gopVaoId: integer('gop_vao_id'),
    hoatDong: integer('hoat_dong', { mode: 'boolean' }).notNull().default(true),
    taoLuc: integer('tao_luc').notNull(),
  },
  (t) => [index('khach_dien_thoai').on(t.dienThoai)],
);

export const xe = sqliteTable(
  'xe',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    bienSo: text('bien_so').notNull().unique(),
    dongXe: text('dong_xe').notNull(),
    namSx: integer('nam_sx'),
    soKhung: text('so_khung'),
    khachId: integer('khach_id').notNull().references(() => khach.id),
    soKm: integer('so_km'),
    baoDuongKm: integer('bao_duong_km'),
    taoLuc: integer('tao_luc').notNull(),
  },
  (t) => [index('xe_khach').on(t.khachId)],
);

/** Các đời chủ của một xe. Lịch sử sửa chữa đi theo xe, không theo chủ. */
export const chuXe = sqliteTable('chu_xe', {
  id: integer().primaryKey({ autoIncrement: true }),
  xeId: integer('xe_id').notNull().references(() => xe.id),
  khachId: integer('khach_id').notNull().references(() => khach.id),
  tuNgay: text('tu_ngay').notNull(),
  denNgay: text('den_ngay'),
});

// ---------- Danh mục
export const nhaCungCap = sqliteTable('nha_cung_cap', {
  id: integer().primaryKey({ autoIncrement: true }),
  ten: text().notNull(),
  maSoThue: text('ma_so_thue'),
  dienThoai: text('dien_thoai').notNull(),
  email: text(),
  nhomHang: text('nhom_hang', { mode: 'json' }).$type<string[]>().notNull(),
  soNgayNo: integer('so_ngay_no').notNull(),
  hanMucNo: integer('han_muc_no'),
  nganHang: text('ngan_hang'),
  soTaiKhoan: text('so_tai_khoan'),
  hoatDong: integer('hoat_dong', { mode: 'boolean' }).notNull().default(true),
  taoLuc: integer('tao_luc').notNull(),
});

export const matHang = sqliteTable('mat_hang', {
  id: integer().primaryKey({ autoIncrement: true }),
  ma: text().notNull().unique(),
  ten: text().notNull(),
  kho: text({ enum: ['phu_tung', 'son_go'] }).notNull(),
  dvt: text().notNull(),
  /** Giá nhập mới nhất. Chỉ hàm ghi sổ và hàm hủy đổi được. */
  giaVon: integer('gia_von').notNull(),
  /** Giá vốn lúc tạo mã, dùng lại khi mọi phiếu mua đều đã hủy. */
  giaVonDau: integer('gia_von_dau').notNull(),
  giaBan: integer('gia_ban').notNull(),
  tonToiThieu: integer('ton_toi_thieu'),
  viTri: text('vi_tri'),
  hoatDong: integer('hoat_dong', { mode: 'boolean' }).notNull().default(true),
  taoLuc: integer('tao_luc').notNull(),
});

/** Mua theo can, thùng nhưng dùng theo lít, tờ. heSo là số đơn vị kho trong một đơn vị mua, nhân 1.000. */
export const donViQuyDoi = sqliteTable(
  'don_vi_quy_doi',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    matHangId: integer('mat_hang_id').notNull().references(() => matHang.id),
    dvtMua: text('dvt_mua').notNull(),
    heSo: integer('he_so').notNull(),
    giaMua: integer('gia_mua').notNull(),
  },
  (t) => [uniqueIndex('quy_doi_mot_dvt').on(t.matHangId, t.dvtMua)],
);

/** Tên hàng nhà cung cấp hay ghi trên hóa đơn, để lần sau tự ghép với mã trong kho. */
export const tenHangNcc = sqliteTable(
  'ten_hang_ncc',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    nccId: integer('ncc_id').notNull().references(() => nhaCungCap.id),
    ten: text().notNull(),
    tenTim: text('ten_tim').notNull(),
    matHangId: integer('mat_hang_id').notNull().references(() => matHang.id),
  },
  (t) => [uniqueIndex('ten_hang_mot_ncc').on(t.nccId, t.tenTim)],
);

export const congTho = sqliteTable('cong_tho', {
  id: integer().primaryKey({ autoIncrement: true }),
  ten: text().notNull(),
  nhom: text({ enum: ['go', 'son', 'may', 'dien', 'khac'] }).notNull(),
  donGia: integer('don_gia').notNull(),
  baoHanhThang: integer('bao_hanh_thang').notNull().default(0),
  hoatDong: integer('hoat_dong', { mode: 'boolean' }).notNull().default(true),
});

export const goiMau = sqliteTable('goi_mau', {
  id: integer().primaryKey({ autoIncrement: true }),
  ten: text().notNull(),
  dongXe: text('dong_xe'),
  nhacKm: integer('nhac_km'),
  hoatDong: integer('hoat_dong', { mode: 'boolean' }).notNull().default(true),
});
export const goiMauDong = sqliteTable('goi_mau_dong', {
  id: integer().primaryKey({ autoIncrement: true }),
  goiId: integer('goi_id').notNull().references(() => goiMau.id),
  loai: text({ enum: ['dich_vu', 'hang_hoa'] }).notNull(),
  congThoId: integer('cong_tho_id').references(() => congTho.id),
  matHangId: integer('mat_hang_id').references(() => matHang.id),
  ten: text().notNull(),
  soLuong: integer('so_luong').notNull(),
  donGia: integer('don_gia').notNull(),
});

export const quy = sqliteTable('quy', {
  id: integer().primaryKey({ autoIncrement: true }),
  ten: text().notNull().unique(),
  loai: text({ enum: ['tien_mat', 'ngan_hang'] }).notNull(),
  nganHang: text('ngan_hang'),
  soTaiKhoan: text('so_tai_khoan'),
  chuTaiKhoan: text('chu_tai_khoan'),
  hoatDong: integer('hoat_dong', { mode: 'boolean' }).notNull().default(true),
});

/** Nhóm có mã là nhóm phần mềm tự dùng, không sửa, không ngừng dùng được. */
export const nhomThuChi = sqliteTable('nhom_thu_chi', {
  id: integer().primaryKey({ autoIncrement: true }),
  ma: text().unique(),
  ten: text().notNull(),
  chieu: text({ enum: ['thu', 'chi'] }).notNull(),
  mucBaoCao: text('muc_bao_cao', { enum: ['chi_phi', 'thu_khac', 'khong'] }).notNull(),
  viDu: text('vi_du'),
  hoatDong: integer('hoat_dong', { mode: 'boolean' }).notNull().default(true),
});

// ---------- Tiền
/** Mỗi lần tiền vào hoặc ra khỏi một quỹ là một phiếu. Chuyển quỹ và số dư ban đầu thì không có phiếu. */
export const phieuThuChi = sqliteTable(
  'phieu_thu_chi',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().notNull().unique(),
    chieu: text({ enum: ['thu', 'chi'] }).notNull(),
    ngay: text().notNull(),
    luc: integer().notNull(),
    nguoiId: integer('nguoi_id').notNull(),
    quyId: integer('quy_id').notNull().references(() => quy.id),
    soTien: integer('so_tien').notNull(),
    nhomId: integer('nhom_id').notNull().references(() => nhomThuChi.id),
    doiTuong: text('doi_tuong'),
    dienGiai: text('dien_giai').notNull(),
    maGiaoDich: text('ma_giao_dich'),
    /** Chứng từ sinh ra phiếu này. Phiếu nhập tay thì chính phiếu là chứng từ. */
    nguonLoai: text('nguon_loai').notNull(),
    nguonId: integer('nguon_id').notNull(),
    nguonSo: text('nguon_so').notNull(),
    trangThai: text('trang_thai', { enum: ['da_ghi', 'da_huy'] }).notNull().default('da_ghi'),
    huyLuc: integer('huy_luc'),
    huyNguoi: text('huy_nguoi'),
    huyLyDo: text('huy_ly_do'),
  },
  (t) => [index('phieu_ngay').on(t.ngay), index('phieu_nguon').on(t.nguonLoai, t.nguonId), index('phieu_giao_dich').on(t.maGiaoDich)],
);

export const chuyenQuy = sqliteTable('chuyen_quy', {
  id: integer().primaryKey({ autoIncrement: true }),
  so: text().notNull().unique(),
  ngay: text().notNull(),
  luc: integer().notNull(),
  nguoiId: integer('nguoi_id').notNull(),
  tuQuyId: integer('tu_quy_id').notNull().references(() => quy.id),
  denQuyId: integer('den_quy_id').notNull().references(() => quy.id),
  soTien: integer('so_tien').notNull(),
  phi: integer().notNull().default(0),
  lyDo: text('ly_do').notNull(),
  trangThai: text('trang_thai', { enum: ['da_ghi', 'da_huy'] }).notNull().default('da_ghi'),
});

// ---------- Ba sổ gốc. Chỉ thêm dòng, trigger chặn sửa, xóa và chặn ghi vào ngày đã chốt.
const cotSo = () => ({
  id: integer().primaryKey({ autoIncrement: true }),
  /** Ngày nghiệp vụ, khác với giờ bấm lưu ở cột luc. */
  ngay: text().notNull(),
  luc: integer().notNull(),
  nguoiId: integer('nguoi_id').notNull(),
  ctLoai: text('ct_loai').notNull(),
  ctId: integer('ct_id').notNull(),
  ctSo: text('ct_so').notNull(),
  dienGiai: text('dien_giai').notNull(),
  /** Xe và báo giá mà dòng này tính vào, để ra lãi của từng xe. */
  xeId: integer('xe_id'),
  baoGiaId: integer('bao_gia_id'),
  /** Dòng ngược của dòng nào, có khi chứng từ bị hủy. */
  daoCua: integer('dao_cua').unique(),
});

export const soQuy = sqliteTable(
  'so_quy',
  {
    ...cotSo(),
    quyId: integer('quy_id').notNull().references(() => quy.id),
    soTien: integer('so_tien').notNull(),
    phieuId: integer('phieu_id').references(() => phieuThuChi.id),
    nhomId: integer('nhom_id').references(() => nhomThuChi.id),
    /** Chép từ nhóm lúc ghi, để đổi nhóm sau này không làm đổi báo cáo cũ. */
    mucBaoCao: text('muc_bao_cao', { enum: ['chi_phi', 'thu_khac', 'khong'] }).notNull(),
  },
  (t) => [index('so_quy_quy').on(t.quyId, t.ngay), index('so_quy_ct').on(t.ctLoai, t.ctId), index('so_quy_ngay').on(t.ngay)],
);

export const theKho = sqliteTable(
  'the_kho',
  {
    ...cotSo(),
    matHangId: integer('mat_hang_id').notNull().references(() => matHang.id),
    kho: text({ enum: ['phu_tung', 'son_go'] }).notNull(),
    soLuong: integer('so_luong').notNull(),
    giaVon: integer('gia_von').notNull(),
    giaTri: integer('gia_tri').notNull(),
    loai: text().$type<LoaiKho>().notNull(),
  },
  (t) => [index('the_kho_hang').on(t.matHangId, t.kho, t.ngay), index('the_kho_ct').on(t.ctLoai, t.ctId), index('the_kho_ngay').on(t.ngay)],
);

/** Một khoản nợ của một người ở một chứng từ gốc. Còn nợ bao nhiêu thì cộng các dòng trong cong_no. */
export const khoanNo = sqliteTable(
  'khoan_no',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().$type<SoNo>().notNull(),
    khachId: integer('khach_id').references(() => khach.id),
    nccId: integer('ncc_id').references(() => nhaCungCap.id),
    nhanVienId: integer('nhan_vien_id'),
    gocLoai: text('goc_loai').notNull(),
    gocId: integer('goc_id').notNull(),
    gocSo: text('goc_so').notNull(),
    ngay: text().notNull(),
    hanTra: text('han_tra'),
    xeId: integer('xe_id').references(() => xe.id),
    dienGiai: text('dien_giai').notNull().default(''),
    luc: integer().notNull(),
  },
  (t) => [index('khoan_no_khach').on(t.khachId), index('khoan_no_ncc').on(t.nccId), index('khoan_no_goc').on(t.gocLoai, t.gocId)],
);

export const congNo = sqliteTable(
  'cong_no',
  {
    ...cotSo(),
    khoanId: integer('khoan_id').notNull().references(() => khoanNo.id),
    soTien: integer('so_tien').notNull(),
    loai: text().$type<LoaiNo>().notNull(),
  },
  (t) => [index('cong_no_khoan').on(t.khoanId), index('cong_no_ct').on(t.ctLoai, t.ctId), index('cong_no_ngay').on(t.ngay)],
);

/** Hàng đang giữ cho xe đã duyệt báo giá. Chưa trừ kho, chỉ không cho xe khác lấy mất. */
export const giuHang = sqliteTable(
  'giu_hang',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    baoGiaId: integer('bao_gia_id').notNull(),
    matHangId: integer('mat_hang_id').notNull().references(() => matHang.id),
    soLuong: integer('so_luong').notNull(),
  },
  (t) => [uniqueIndex('giu_hang_mot_mon').on(t.baoGiaId, t.matHangId)],
);

/** Ngày đã chốt sổ. Không có dòng thì ngày đó đang mở. */
export const soNgay = sqliteTable('so_ngay', {
  ngay: text().primaryKey(),
  trangThai: text('trang_thai', { enum: ['da_chot', 'dang_sua'] }).notNull(),
  luc: integer().notNull(),
});

/** Phiếu đang nhập dở. Chưa có số chứng từ, chưa đụng đến sổ nào. */
export const banNhap = sqliteTable(
  'ban_nhap',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    loai: text().notNull(),
    ten: text().notNull(),
    ngay: text().notNull(),
    duLieu: text('du_lieu', { mode: 'json' }).notNull(),
    nguoiId: integer('nguoi_id').notNull(),
    nguoi: text().notNull(),
    luc: integer().notNull(),
  },
  (t) => [index('ban_nhap_loai').on(t.loai)],
);
