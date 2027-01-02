import type { AiChiuChenh, AiTra, CachXacNhan, HoaDonDoc, KhiBo, LapLai, LoaiDong, LoaiKho, LoaiNo, LuongMotNguoi, PhuongAn, SoNo } from '@garapro/core';
import { sql } from 'drizzle-orm';
import { type AnySQLiteColumn, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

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
    /** Giấy tờ công ty bảo hiểm này cần để trả tiền. Để trống thì theo danh sách chung bốn giấy. */
    giayTo: text('giay_to', { mode: 'json' }).$type<string[]>(),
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
  /** Xuất xứ ghi ở báo giá gần nhất, để lần sau tự điền. */
  xuatXu: text('xuat_xu'),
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
    /** Đơn vị đã dùng lần trước với tên này. */
    dvt: text(),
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

/** Giá bán đổi theo ngày. Giá đang dùng là dòng gần nhất đã đến ngày áp dụng, chưa có dòng nào thì lấy giá ở mặt hàng. */
export const giaBan = sqliteTable(
  'gia_ban',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    matHangId: integer('mat_hang_id').notNull().references(() => matHang.id),
    gia: integer().notNull(),
    tuNgay: text('tu_ngay').notNull(),
    lyDo: text('ly_do'),
    nguoiId: integer('nguoi_id').notNull(),
    luc: integer().notNull(),
  },
  (t) => [index('gia_ban_hang').on(t.matHangId, t.tuNgay)],
);

// ---------- Nhân viên
export const nhanVien = sqliteTable('nhan_vien', {
  id: integer().primaryKey({ autoIncrement: true }),
  ten: text().notNull(),
  dienThoai: text('dien_thoai'),
  viTri: text('vi_tri'),
  ngayVao: text('ngay_vao'),
  nhanQua: text('nhan_qua', { enum: ['tien_mat', 'chuyen_khoan'] }).notNull().default('tien_mat'),
  hoatDong: integer('hoat_dong', { mode: 'boolean' }).notNull().default(true),
  /** Ngày nghỉ việc, đi làm lại thì xóa. */
  ngayNghi: text('ngay_nghi'),
  taoLuc: integer('tao_luc').notNull(),
});
/** Lương tháng có hiệu lực từ một tháng. Đổi lương tháng này không làm đổi các tháng trước. */
export const mucLuong = sqliteTable(
  'muc_luong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    nhanVienId: integer('nhan_vien_id').notNull().references(() => nhanVien.id),
    tuThang: text('tu_thang').notNull(),
    soTien: integer('so_tien').notNull(),
  },
  (t) => [uniqueIndex('muc_luong_mot_thang').on(t.nhanVienId, t.tuThang)],
);

// ---------- Mua hàng
const cotHuy = () => ({ huyLuc: integer('huy_luc'), huyNguoi: text('huy_nguoi'), huyLyDo: text('huy_ly_do') });
const cotGhi = () => ({ luc: integer().notNull(), nguoiId: integer('nguoi_id').notNull() });

export const phieuMua = sqliteTable(
  'phieu_mua',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().notNull().unique(),
    nccId: integer('ncc_id').notNull().references(() => nhaCungCap.id),
    ngayDat: text('ngay_dat').notNull(),
    henGiao: text('hen_giao').notNull(),
    nguoiDatId: integer('nguoi_dat_id').references(() => nhanVien.id),
    kyHieu: text('ky_hieu'),
    soHoaDon: text('so_hoa_don'),
    ngayHoaDon: text('ngay_hoa_don'),
    /** Cách trả dự định lúc đặt. Tiền chỉ đổi khi nhận hàng. */
    cachTra: text('cach_tra', { enum: ['quy', 'ghi_no', 'tra_truoc'] }).notNull(),
    quyId: integer('quy_id').references(() => quy.id),
    hanTra: text('han_tra'),
    vanChuyen: integer('van_chuyen').notNull().default(0),
    ghiChu: text('ghi_chu'),
    trangThai: text('trang_thai', { enum: ['cho_giao', 'nhan_mot_phan', 'da_nhap', 'da_huy'] }).notNull().default('cho_giao'),
    ...cotGhi(),
    ...cotHuy(),
  },
  (t) => [
    index('phieu_mua_ncc').on(t.nccId),
    index('phieu_mua_ngay').on(t.ngayDat),
    uniqueIndex('phieu_mua_hoa_don').on(t.nccId, t.kyHieu, t.soHoaDon).where(sql`trang_thai <> 'da_huy' AND so_hoa_don IS NOT NULL`),
  ],
);

export const phieuMuaDong = sqliteTable(
  'phieu_mua_dong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    phieuMuaId: integer('phieu_mua_id').notNull().references(() => phieuMua.id),
    matHangId: integer('mat_hang_id').notNull().references(() => matHang.id),
    /** Đơn vị khi mua. heSo là số đơn vị kho trong một đơn vị mua, nhân 1.000. */
    dvt: text().notNull(),
    heSo: integer('he_so').notNull(),
    soLuong: integer('so_luong').notNull(),
    donGia: integer('don_gia').notNull(),
    giam: integer().notNull().default(0),
    /** Phần không chờ giao nữa: hàng lỗi trả lại, hoặc đóng phiếu khi còn thiếu. */
    soLuongBo: integer('so_luong_bo').notNull().default(0),
    baoGiaId: integer('bao_gia_id'),
  },
  (t) => [index('phieu_mua_dong_phieu').on(t.phieuMuaId)],
);

export const nhanHang = sqliteTable(
  'nhan_hang',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    phieuMuaId: integer('phieu_mua_id').notNull().references(() => phieuMua.id),
    ngay: text().notNull(),
    nguoiNhanId: integer('nguoi_nhan_id').references(() => nhanVien.id),
    nguoiGiao: text('nguoi_giao'),
    xuLyLoi: text('xu_ly_loi', { enum: ['doi', 'tra'] }),
    ...cotGhi(),
  },
  (t) => [index('nhan_hang_phieu').on(t.phieuMuaId)],
);
export const nhanHangDong = sqliteTable(
  'nhan_hang_dong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    nhanHangId: integer('nhan_hang_id').notNull().references(() => nhanHang.id),
    phieuMuaDongId: integer('phieu_mua_dong_id').notNull().references(() => phieuMuaDong.id),
    thucNhan: integer('thuc_nhan').notNull(),
    loi: integer().notNull().default(0),
    loiGi: text('loi_gi'),
    /** Hàng tốt vào kho, tính theo đơn vị mua. */
    vaoKho: integer('vao_kho').notNull(),
    /** Trong số vào kho, phần nhà cung cấp đổi cho hàng đã trả nên không tính tiền lần nữa. */
    hangDoi: integer('hang_doi').notNull().default(0),
    donGia: integer('don_gia').notNull(),
    thanhTien: integer('thanh_tien').notNull(),
  },
  (t) => [index('nhan_hang_dong_nhan').on(t.nhanHangId), index('nhan_hang_dong_mua').on(t.phieuMuaDongId)],
);

export const traNcc = sqliteTable(
  'tra_ncc',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().notNull().unique(),
    phieuMuaId: integer('phieu_mua_id').notNull().references(() => phieuMua.id),
    phieuMuaDongId: integer('phieu_mua_dong_id').notNull().references(() => phieuMuaDong.id),
    ngay: text().notNull(),
    /** Theo đơn vị mua của dòng. */
    soLuong: integer('so_luong').notNull(),
    lyDo: text('ly_do').notNull(),
    cachXuLy: text('cach_xu_ly', { enum: ['doi', 'tru_no', 'nhan_tien'] }).notNull(),
    quyId: integer('quy_id').references(() => quy.id),
    soTien: integer('so_tien').notNull(),
    trangThai: text('trang_thai', { enum: ['da_ghi', 'da_huy'] }).notNull().default('da_ghi'),
    ...cotGhi(),
    ...cotHuy(),
  },
  (t) => [index('tra_ncc_phieu').on(t.phieuMuaId)],
);

// ---------- Kho nội bộ
export const xuatKho = sqliteTable(
  'xuat_kho',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().notNull().unique(),
    ngay: text().notNull(),
    nguoiNhanId: integer('nguoi_nhan_id').notNull().references(() => nhanVien.id),
    /** Để trống cả hai là Dùng chung cho cả xưởng. */
    xeId: integer('xe_id').references(() => xe.id),
    baoGiaId: integer('bao_gia_id'),
    ghiChu: text('ghi_chu'),
    trangThai: text('trang_thai', { enum: ['da_ghi', 'da_huy'] }).notNull().default('da_ghi'),
    ...cotGhi(),
    ...cotHuy(),
  },
  (t) => [index('xuat_kho_ngay').on(t.ngay), index('xuat_kho_bao_gia').on(t.baoGiaId)],
);
export const xuatKhoDong = sqliteTable(
  'xuat_kho_dong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    xuatKhoId: integer('xuat_kho_id').notNull().references(() => xuatKho.id),
    matHangId: integer('mat_hang_id').notNull().references(() => matHang.id),
    soLuong: integer('so_luong').notNull(),
    /** Giá vốn lúc xuất, giữ nguyên từ đó. */
    giaVon: integer('gia_von').notNull(),
  },
  (t) => [index('xuat_kho_dong_phieu').on(t.xuatKhoId)],
);
/** Thợ trả lại vật tư thừa. Hàng hỏng thì chỉ ghi nhớ, không cộng lại kho. */
export const traXuong = sqliteTable(
  'tra_xuong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().notNull().unique(),
    ngay: text().notNull(),
    xuatKhoId: integer('xuat_kho_id').notNull().references(() => xuatKho.id),
    xuatKhoDongId: integer('xuat_kho_dong_id').notNull().references(() => xuatKhoDong.id),
    soLuong: integer('so_luong').notNull(),
    tinhTrang: text('tinh_trang', { enum: ['dung_duoc', 'hong'] }).notNull(),
    nguoiTraId: integer('nguoi_tra_id').notNull().references(() => nhanVien.id),
    ...cotGhi(),
  },
  (t) => [index('tra_xuong_phieu').on(t.xuatKhoId)],
);
export const chuyenKho = sqliteTable('chuyen_kho', {
  id: integer().primaryKey({ autoIncrement: true }),
  so: text().notNull().unique(),
  ngay: text().notNull(),
  matHangId: integer('mat_hang_id').notNull().references(() => matHang.id),
  tuKho: text('tu_kho', { enum: ['phu_tung', 'son_go'] }).notNull(),
  denKho: text('den_kho', { enum: ['phu_tung', 'son_go'] }).notNull(),
  soLuong: integer('so_luong').notNull(),
  nguoiChuyenId: integer('nguoi_chuyen_id').notNull().references(() => nhanVien.id),
  ghiChu: text('ghi_chu'),
  ...cotGhi(),
});

export const kiemKe = sqliteTable('kiem_ke', {
  id: integer().primaryKey({ autoIncrement: true }),
  so: text().notNull().unique(),
  kho: text({ enum: ['ca_hai', 'phu_tung', 'son_go'] }).notNull(),
  ngay: text().notNull(),
  nguoiDemId: integer('nguoi_dem_id').notNull().references(() => nhanVien.id),
  /** Ẩn số trên sổ để người đếm không chép theo. */
  anSo: integer('an_so', { mode: 'boolean' }).notNull(),
  trangThai: text('trang_thai', { enum: ['dang_dem', 'cho_duyet', 'da_chinh', 'da_huy'] }).notNull().default('dang_dem'),
  ...cotGhi(),
  guiLuc: integer('gui_luc'),
  duyetLuc: integer('duyet_luc'),
  nguoiDuyet: text('nguoi_duyet'),
});
export const kiemKeDong = sqliteTable(
  'kiem_ke_dong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    kiemKeId: integer('kiem_ke_id').notNull().references(() => kiemKe.id),
    matHangId: integer('mat_hang_id').notNull().references(() => matHang.id),
    kho: text({ enum: ['phu_tung', 'son_go'] }).notNull(),
    /** Số trên sổ đúng lúc nhập số đếm, nên bán hàng trong lúc đếm không làm lệch. */
    trenSo: integer('tren_so'),
    demDuoc: integer('dem_duoc'),
    lyDo: text('ly_do'),
    giaVon: integer('gia_von'),
  },
  (t) => [uniqueIndex('kiem_ke_dong_mot_mon').on(t.kiemKeId, t.matHangId, t.kho)],
);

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
    /** Nhóm của khoản đầu tiên. Phiếu chia nhiều khoản thì nhóm từng khoản nằm ở sổ quỹ. */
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
    /** Phiếu trả cho kỳ nào của khoản chi định kỳ nào. */
    dinhKyId: integer('dinh_ky_id').references((): AnySQLiteColumn => khoanDinhKy.id),
    ky: text(),
  },
  (t) => [index('phieu_ngay').on(t.ngay), index('phieu_nguon').on(t.nguonLoai, t.nguonId), index('phieu_giao_dich').on(t.maGiaoDich)],
);

/** Khoản chi lặp lại hằng tháng, quý, năm. Đến ngày thì nhắc và điền sẵn phiếu chi, không tự trừ tiền. */
export const khoanDinhKy = sqliteTable('khoan_dinh_ky', {
  id: integer().primaryKey({ autoIncrement: true }),
  ten: text().notNull(),
  nhomId: integer('nhom_id').notNull().references(() => nhomThuChi.id),
  /** Để trống khi mỗi kỳ một số tiền khác. */
  soTien: integer('so_tien'),
  lapLai: text('lap_lai').$type<LapLai>().notNull(),
  ngayTra: integer('ngay_tra').notNull(),
  /** Kỳ đầu tiên phải trả, dạng "2026-12". Các kỳ sau tính từ đây. */
  kyDau: text('ky_dau').notNull(),
  nhacTruoc: integer('nhac_truoc').notNull(),
  quyId: integer('quy_id').notNull().references(() => quy.id),
  nguoiNhan: text('nguoi_nhan'),
  hoatDong: integer('hoat_dong', { mode: 'boolean' }).notNull().default(true),
  /** Bấm Nhắc lại ngày mai thì không nhắc trước ngày này. */
  nhacTu: text('nhac_tu'),
  ...cotGhi(),
});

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
    mucBaoCao: text('muc_bao_cao', { enum: ['chi_phi', 'thu_khac', 'khong', 'gia_von'] }).notNull(),
    /** Dòng ngược sinh ra do sửa nhóm, lý do của phiếu, không phải do hủy phiếu. */
    doSua: integer('do_sua', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('so_quy_quy').on(t.quyId, t.ngay), index('so_quy_ct').on(t.ctLoai, t.ctId), index('so_quy_ngay').on(t.ngay), index('so_quy_phieu').on(t.phieuId)],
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
    /** Dòng ngược sinh ra do đổi ngày thu, không phải do hủy phiếu. */
    doSua: integer('do_sua', { mode: 'boolean' }).notNull().default(false),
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

// ---------- Nhận xe
export const tiepNhan = sqliteTable(
  'tiep_nhan',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().notNull().unique(),
    ngay: text().notNull(),
    xeId: integer('xe_id').notNull().references(() => xe.id),
    khachId: integer('khach_id').notNull().references(() => khach.id),
    /** Để trống khi lúc đó chưa đọc được đồng hồ. */
    soKm: integer('so_km'),
    mucXang: text('muc_xang').$type<'het' | 'mot_phan_tu' | 'nua' | 'ba_phan_tu' | 'day'>(),
    /** Ngày và giờ hẹn: "2026-12-31T17:00" */
    henTra: text('hen_tra'),
    yeuCau: text('yeu_cau').notNull(),
    doDeLai: text('do_de_lai'),
    kiemTra: text('kiem_tra', { mode: 'json' }).$type<string[]>().notNull(),
    trangThai: text('trang_thai', { enum: ['dang_o_xuong', 'da_giao', 'da_tra'] }).notNull().default('dang_o_xuong'),
    dongLuc: integer('dong_luc'),
    lyDoTra: text('ly_do_tra'),
    /** Người nhận xe bảo hành không có đơn bán. Xe có đơn thì người nhận nằm ở lần giao xe. */
    nguoiLay: text('nguoi_lay'),
    dienThoaiLay: text('dien_thoai_lay'),
    kmRa: integer('km_ra'),
    ...cotGhi(),
  },
  // Một xe chỉ có một phiếu đang mở.
  (t) => [uniqueIndex('tiep_nhan_dang_mo').on(t.xeId).where(sql`trang_thai = 'dang_o_xuong'`), index('tiep_nhan_ngay').on(t.ngay)],
);

/** Xe ra tạm rồi quay lại: chạy thử, đưa sang xưởng khác, đi đăng kiểm. Xe vẫn tính là còn trong gara. */
export const xeRaTam = sqliteTable(
  'xe_ra_tam',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    tiepNhanId: integer('tiep_nhan_id').notNull().references(() => tiepNhan.id),
    nguoiLai: text('nguoi_lai').notNull(),
    raLuc: integer('ra_luc').notNull(),
    /** Ngày và giờ hẹn: "2026-12-31T17:00" */
    henVe: text('hen_ve').notNull(),
    veLuc: integer('ve_luc'),
    ...cotGhi(),
  },
  // Một xe chỉ có một lần đang ở ngoài.
  (t) => [uniqueIndex('xe_ra_tam_dang_mo').on(t.tiepNhanId).where(sql`ve_luc IS NULL`), index('xe_ra_tam_ra_luc').on(t.raLuc)],
);

/** Một lần đi quanh bãi đếm xe. Không đụng đến tiền, kho, công nợ. */
export const kiemXe = sqliteTable(
  'kiem_xe',
  { id: integer().primaryKey({ autoIncrement: true }), ngay: text().notNull(), nguoi: text().notNull(), may: text({ enum: ['may_tinh', 'dien_thoai'] }).notNull(), ...cotGhi() },
  (t) => [index('kiem_xe_ngay').on(t.ngay)],
);
export const kiemXeDong = sqliteTable(
  'kiem_xe_dong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    kiemXeId: integer('kiem_xe_id').notNull().references(() => kiemXe.id),
    /** Xe lạ ngoài bãi thì chưa có phiếu nhận. */
    tiepNhanId: integer('tiep_nhan_id').references(() => tiepNhan.id),
    bienSo: text('bien_so').notNull(),
    ketQua: text('ket_qua', { enum: ['co_xe', 'khong_thay', 'ra_tam', 'xe_la'] }).notNull(),
    /** Chỗ lệch đã xử lý ra sao: "đã nhận xe", "ra tạm". */
    xuLy: text('xu_ly'),
    xuLyLuc: integer('xu_ly_luc'),
    xuLyNguoi: text('xu_ly_nguoi'),
  },
  (t) => [index('kiem_xe_dong_lan').on(t.kiemXeId)],
);

// ---------- Báo giá
export const baoGia = sqliteTable(
  'bao_gia',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().notNull().unique(),
    ngay: text().notNull(),
    tiepNhanId: integer('tiep_nhan_id').references(() => tiepNhan.id),
    xeId: integer('xe_id').notNull().references(() => xe.id),
    khachId: integer('khach_id').notNull().references(() => khach.id),
    loaiKhach: text('loai_khach', { enum: ['le', 'cong_ty', 'bao_hiem'] }).notNull(),
    /** Để trống khi lúc đó chưa đọc được đồng hồ. */
    soKm: integer('so_km'),
    hieuLuc: text('hieu_luc').notNull(),
    henXong: text('hen_xong').notNull(),
    ghiChuNoiBo: text('ghi_chu_noi_bo'),
    nhacKm: integer('nhac_km'),
    /** Chỉ in trên báo giá, không thuộc hồ sơ khách và xe. */
    diaChi: text('dia_chi'),
    tinhTrang: text('tinh_trang'),
    /** Các bước sau khi khách duyệt (Chờ hàng, Chờ thu tiền, Đã xong) tính từ hàng giữ và đơn bán. */
    trangThai: text('trang_thai', { enum: ['nhap', 'cho_duyet', 'da_duyet', 'tu_choi', 'da_huy'] }).notNull().default('nhap'),
    lyDoTuChoi: text('ly_do_tu_choi'),
    ...cotGhi(),
    ...cotHuy(),
  },
  (t) => [index('bao_gia_ngay').on(t.ngay), index('bao_gia_xe').on(t.xeId)],
);

/** Mỗi lần sửa báo giá đã gửi là một bản mới. Phần phát sinh cũng là một bản, chỉ gồm việc thêm. */
export const baoGiaBan = sqliteTable(
  'bao_gia_ban',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    baoGiaId: integer('bao_gia_id').notNull().references(() => baoGia.id),
    loai: text({ enum: ['chinh', 'phat_sinh'] }).notNull(),
    ban: integer().notNull(),
    chietKhau: integer('chiet_khau').notNull().default(0),
    trangThai: text('trang_thai', { enum: ['nhap', 'cho_duyet', 'da_duyet', 'tu_choi', 'thay_the'] }).notNull().default('nhap'),
    lyDo: text('ly_do'),
    ghiChuKhach: text('ghi_chu_khach'),
    /** Chỉ có ở phần phát sinh. */
    moTa: text('mo_ta'),
    nguoiPhatHienId: integer('nguoi_phat_hien_id').references(() => nhanVien.id),
    henXong: text('hen_xong'),
    guiLuc: integer('gui_luc'),
    traLoiLuc: integer('tra_loi_luc'),
    cach: text().$type<CachXacNhan>(),
    nguoiDongY: text('nguoi_dong_y'),
    ...cotGhi(),
  },
  (t) => [uniqueIndex('bao_gia_ban_mot').on(t.baoGiaId, t.loai, t.ban)],
);
export const baoGiaDong = sqliteTable(
  'bao_gia_dong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    banId: integer('ban_id').notNull().references(() => baoGiaBan.id),
    /** Dòng tương ứng ở bản trước, để so hai bản. */
    gocId: integer('goc_id'),
    loai: text().$type<LoaiDong>().notNull(),
    congThoId: integer('cong_tho_id').references(() => congTho.id),
    matHangId: integer('mat_hang_id').references(() => matHang.id),
    ten: text().notNull(),
    dvt: text().notNull(),
    soLuong: integer('so_luong').notNull(),
    donGia: integer('don_gia').notNull(),
    giam: integer().notNull().default(0),
    /** Phần của dòng này trong số tiền giảm trên tổng. Cộng cả bản là số đã nhập ở ô Giảm tiền. */
    giamTien: integer('giam_tien').notNull().default(0),
    /** Phiếu lập trước Giai đoạn 10 không có phương án. */
    phuongAn: text('phuong_an').$type<PhuongAn>(),
    xuatXu: text('xuat_xu'),
    /** Vẫn giữ đơn giá, không cộng vào tổng, đơn bán và công nợ. */
    mienPhi: integer('mien_phi', { mode: 'boolean' }).notNull().default(false),
    aiTra: text('ai_tra').$type<AiTra>().notNull(),
    thoId: integer('tho_id').references(() => nhanVien.id),
    baoHanhThang: integer('bao_hanh_thang').notNull().default(0),
    ghiChuTho: text('ghi_chu_tho'),
    /** Khách đã trả lời dòng này chưa: null là chưa. */
    dongY: integer('dong_y', { mode: 'boolean' }),
    lyDoBo: text('ly_do_bo'),
    /** Chủ gara đã đồng ý bán dòng này dưới giá vốn. */
    choBanLo: integer('cho_ban_lo', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('bao_gia_dong_ban').on(t.banId), index('bao_gia_dong_hang').on(t.matHangId)],
);

/** Hồ sơ bồi thường của một lần sửa bằng bảo hiểm. */
export const hoSoBaoHiem = sqliteTable(
  'ho_so_bao_hiem',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    baoGiaId: integer('bao_gia_id').notNull().unique().references(() => baoGia.id),
    congTyId: integer('cong_ty_id').notNull().references(() => khach.id),
    xeId: integer('xe_id').notNull().references(() => xe.id),
    soHoSo: text('so_ho_so').notNull(),
    mucTuTra: integer('muc_tu_tra').notNull().default(0),
    giamDinh: text('giam_dinh'),
    dienThoaiGiamDinh: text('dien_thoai_giam_dinh'),
    ...cotGhi(),
  },
  (t) => [index('ho_so_bao_hiem_so').on(t.soHoSo)],
);

/** Tiền cọc của một báo giá: tiền nằm ở khoản cọc trong sổ công nợ, ở đây giữ điều đã hẹn với khách. */
export const datCoc = sqliteTable('dat_coc', {
  id: integer().primaryKey({ autoIncrement: true }),
  khoanId: integer('khoan_id').notNull().unique().references(() => khoanNo.id),
  /** Để trống khi là tiền khách trả thừa giữ lại. */
  baoGiaId: integer('bao_gia_id').references(() => baoGia.id),
  phieuId: integer('phieu_id').notNull().references(() => phieuThuChi.id),
  khiBo: text('khi_bo').$type<KhiBo>(),
  ...cotGhi(),
});
/** Một lần trả lại tiền cọc. Phần giữ lại vào thu nhập khác. */
export const hoanCoc = sqliteTable('hoan_coc', {
  id: integer().primaryKey({ autoIncrement: true }),
  datCocId: integer('dat_coc_id').notNull().references(() => datCoc.id),
  soTien: integer('so_tien').notNull(),
  khauTru: integer('khau_tru').notNull(),
  lyDo: text('ly_do').notNull(),
  ...cotGhi(),
});

// ---------- Việc của thợ. Từ giai đoạn 10 không ghi, không hiện nữa, chỉ giữ dữ liệu cũ.
export const phanCong = sqliteTable(
  'phan_cong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    xeId: integer('xe_id').notNull().references(() => xe.id),
    baoGiaId: integer('bao_gia_id').references(() => baoGia.id),
    baoGiaDongId: integer('bao_gia_dong_id').unique().references(() => baoGiaDong.id),
    viec: text().notNull(),
    ghiChu: text('ghi_chu'),
    thoId: integer('tho_id').references(() => nhanVien.id),
    henXong: text('hen_xong'),
    trangThai: text('trang_thai').$type<'cho_lam' | 'dang_lam' | 'da_xong'>().notNull().default('cho_lam'),
    xongLuc: integer('xong_luc'),
    ...cotGhi(),
  },
  (t) => [index('phan_cong_bao_gia').on(t.baoGiaId), index('phan_cong_xe').on(t.xeId)],
);

// ---------- Bán hàng
export const donBan = sqliteTable(
  'don_ban',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().notNull().unique(),
    ngay: text().notNull(),
    baoGiaId: integer('bao_gia_id').references(() => baoGia.id),
    khachId: integer('khach_id').notNull().references(() => khach.id),
    xeId: integer('xe_id').references(() => xe.id),
    loaiKhach: text('loai_khach', { enum: ['le', 'cong_ty', 'bao_hiem'] }).notNull(),
    congTyBhId: integer('cong_ty_bh_id').references(() => khach.id),
    tienHang: integer('tien_hang').notNull(),
    /** Chiết khấu của báo giá, để tính lại tiền khi khách trả hàng. Phần phát sinh không chiết khấu. */
    chietKhau: integer('chiet_khau').notNull().default(0),
    tong: integer().notNull(),
    ghiChu: text('ghi_chu'),
    /** Lúc xác nhận thu tiền, hoặc ghi nợ phần còn lại. */
    thuLuc: integer('thu_luc'),
    trangThai: text('trang_thai', { enum: ['da_ghi', 'da_huy'] }).notNull().default('da_ghi'),
    ...cotGhi(),
    ...cotHuy(),
  },
  // Một báo giá chỉ tạo được một đơn.
  (t) => [uniqueIndex('don_ban_mot_bao_gia').on(t.baoGiaId).where(sql`trang_thai = 'da_ghi'`), index('don_ban_ngay').on(t.ngay), index('don_ban_xe').on(t.xeId)],
);
export const donBanDong = sqliteTable(
  'don_ban_dong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    donBanId: integer('don_ban_id').notNull().references(() => donBan.id),
    baoGiaDongId: integer('bao_gia_dong_id').references(() => baoGiaDong.id),
    loai: text().$type<LoaiDong>().notNull(),
    congThoId: integer('cong_tho_id').references(() => congTho.id),
    matHangId: integer('mat_hang_id').references(() => matHang.id),
    ten: text().notNull(),
    dvt: text().notNull(),
    soLuong: integer('so_luong').notNull(),
    donGia: integer('don_gia').notNull(),
    giam: integer().notNull().default(0),
    chietKhau: integer('chiet_khau').notNull().default(0),
    /** Phần của dòng này trong số tiền giảm ở báo giá và lúc lập đơn. */
    giamTien: integer('giam_tien').notNull().default(0),
    phuongAn: text('phuong_an').$type<PhuongAn>(),
    xuatXu: text('xuat_xu'),
    /** Vẫn giữ đơn giá, không cộng vào tổng, đơn bán và công nợ. */
    mienPhi: integer('mien_phi', { mode: 'boolean' }).notNull().default(false),
    aiTra: text('ai_tra').$type<AiTra>().notNull(),
    /** Giá vốn lúc lưu đơn, giữ nguyên từ đó. */
    giaVon: integer('gia_von').notNull().default(0),
    thoId: integer('tho_id').references(() => nhanVien.id),
    baoHanhThang: integer('bao_hanh_thang').notNull().default(0),
  },
  (t) => [index('don_ban_dong_don').on(t.donBanId), index('don_ban_dong_hang').on(t.matHangId)],
);

export const traHang = sqliteTable(
  'tra_hang',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().notNull().unique(),
    ngay: text().notNull(),
    donBanId: integer('don_ban_id').notNull().references(() => donBan.id),
    lyDo: text('ly_do').notNull(),
    cachXuLy: text('cach_xu_ly', { enum: ['doi', 'tru_no', 'hoan_tien'] }).notNull(),
    soTien: integer('so_tien').notNull(),
    nccId: integer('ncc_id').references(() => nhaCungCap.id),
    thoId: integer('tho_id').references(() => nhanVien.id),
    quyId: integer('quy_id').references(() => quy.id),
    trangThai: text('trang_thai', { enum: ['da_ghi', 'da_huy'] }).notNull().default('da_ghi'),
    ...cotGhi(),
    ...cotHuy(),
  },
  (t) => [index('tra_hang_don').on(t.donBanId)],
);
export const traHangDong = sqliteTable(
  'tra_hang_dong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    traHangId: integer('tra_hang_id').notNull().references(() => traHang.id),
    donBanDongId: integer('don_ban_dong_id').notNull().references(() => donBanDong.id),
    soLuong: integer('so_luong').notNull(),
    /** Để trống khi là tiền công, không có hàng để nhập lại kho. */
    tinhTrang: text('tinh_trang', { enum: ['dung_duoc', 'loi', 'hong'] }),
    soTien: integer('so_tien').notNull(),
  },
  (t) => [index('tra_hang_dong_phieu').on(t.traHangId), index('tra_hang_dong_don').on(t.donBanDongId)],
);
/** Hàng lỗi khách trả, đang chờ gửi nhà cung cấp. Không nằm trong tồn kho vì không bán được. */
export const hangLoi = sqliteTable('hang_loi', {
  id: integer().primaryKey({ autoIncrement: true }),
  traHangId: integer('tra_hang_id').notNull().references(() => traHang.id),
  matHangId: integer('mat_hang_id').notNull().references(() => matHang.id),
  soLuong: integer('so_luong').notNull(),
  giaVon: integer('gia_von').notNull(),
  nccId: integer('ncc_id').notNull().references(() => nhaCungCap.id),
  cach: text({ enum: ['doi', 'tru_no', 'nhan_tien', 'bo'] }),
  xuLyLuc: integer('xu_ly_luc'),
  ...cotGhi(),
});

export const giaoXe = sqliteTable('giao_xe', {
  id: integer().primaryKey({ autoIncrement: true }),
  donBanId: integer('don_ban_id').notNull().unique().references(() => donBan.id),
  nguoiNhan: text('nguoi_nhan').notNull(),
  dienThoaiNhan: text('dien_thoai_nhan'),
  soKm: integer('so_km'),
  giaoLuc: integer('giao_luc').notNull(),
  phuTungCu: text('phu_tung_cu', { enum: ['tra_khach', 'khach_bo', 'bao_hiem_thu'] }).notNull(),
  kiemTra: text('kiem_tra', { mode: 'json' }).$type<string[]>().notNull(),
  ...cotGhi(),
});

/** Từng việc, từng món còn bảo hành, tính từ ngày giao xe. */
export const baoHanh = sqliteTable(
  'bao_hanh',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    donBanId: integer('don_ban_id').notNull().references(() => donBan.id),
    donBanDongId: integer('don_ban_dong_id').notNull().unique().references(() => donBanDong.id),
    xeId: integer('xe_id').references(() => xe.id),
    ten: text().notNull(),
    tuNgay: text('tu_ngay').notNull(),
    denNgay: text('den_ngay').notNull(),
  },
  (t) => [index('bao_hanh_xe').on(t.xeId)],
);
/** Xe quay lại vì lỗi của lần sửa trước. */
export const nhanBaoHanh = sqliteTable('nhan_bao_hanh', {
  id: integer().primaryKey({ autoIncrement: true }),
  tiepNhanId: integer('tiep_nhan_id').notNull().unique().references(() => tiepNhan.id),
  donBanId: integer('don_ban_id').notNull().references(() => donBan.id),
  donBanDongId: integer('don_ban_dong_id').notNull().references(() => donBanDong.id),
  loiGi: text('loi_gi').notNull(),
  aiChiu: text('ai_chiu', { enum: ['gara', 'ncc', 'khach'] }).notNull(),
});

/** Đếm số lần in, để bản in lại có dòng chữ báo. */
export const lanIn = sqliteTable('lan_in', { loai: text().notNull(), doiTuongId: integer('doi_tuong_id').notNull(), soLan: integer('so_lan').notNull(), luc: integer().notNull() }, (t) => [uniqueIndex('lan_in_mot').on(t.loai, t.doiTuongId)]);

/** Khóa ký sổ ngày. Đổi mật khẩu bằng mã Gmail thì có khóa mới, khóa công khai cũ giữ lại để kiểm các ngày đã chốt trước đó. */
export const khoaKy = sqliteTable('khoa_ky', {
  id: integer().primaryKey({ autoIncrement: true }),
  congKhai: text('cong_khai').notNull(),
  /** Khóa riêng đã mã hóa bằng mật khẩu chốt sổ. Khóa thôi dùng thì bỏ phần này. */
  biMat: text('bi_mat'),
  nguoiId: integer('nguoi_id').notNull().references(() => nguoiDung.id),
  luc: integer().notNull(),
});

/** Ngày đã chốt sổ. Không có dòng thì ngày đó đang mở. */
export const soNgay = sqliteTable('so_ngay', {
  ngay: text().primaryKey(),
  trangThai: text('trang_thai', { enum: ['da_chot', 'dang_sua'] }).notNull(),
  /** Lúc chốt gần nhất. */
  luc: integer().notNull(),
  nguoi: text().notNull().default(''),
  /** Tiền đếm trong két hôm chốt, và tiền trên sổ lúc đó, trước khi ghi phần lệch. */
  tienDem: integer('tien_dem'),
  tienSo: integer('tien_so'),
  nguoiDem: text('nguoi_dem'),
  lyDoLech: text('ly_do_lech'),
  soLanSua: integer('so_lan_sua').notNull().default(0),
  /** Bản chụp các dòng của ngày, mã hóa AES-256-GCM, và chữ ký Ed25519 của kế toán. */
  banChup: text('ban_chup'),
  chuKy: text('chu_ky'),
  khoaId: integer('khoa_id').references(() => khoaKy.id),
  moLuc: integer('mo_luc'),
  moNguoi: text('mo_nguoi'),
  moLyDo: text('mo_ly_do'),
  moChuKy: text('mo_chu_ky'),
  moKhoaId: integer('mo_khoa_id').references(() => khoaKy.id),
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

// ---------- Theo dõi công nợ khách
export const doiHan = sqliteTable(
  'doi_han',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    khoanId: integer('khoan_id').notNull().references(() => khoanNo.id),
    hanCu: text('han_cu'),
    hanMoi: text('han_moi').notNull(),
    lyDo: text('ly_do').notNull(),
    nguoiDongY: text('nguoi_dong_y'),
    ...cotGhi(),
  },
  (t) => [index('doi_han_khoan').on(t.khoanId)],
);
/** Giảm số tiền khách nợ. Gara chịu thì trừ vào lãi, không thì chuyển thành nợ của chủ xe. */
export const giamNo = sqliteTable(
  'giam_no',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    khoanId: integer('khoan_id').notNull().references(() => khoanNo.id),
    soTien: integer('so_tien').notNull(),
    aiChiu: text('ai_chiu').$type<AiChiuChenh>().notNull(),
    /** Khoản nợ của chủ xe nhận phần chênh. */
    khoanMoiId: integer('khoan_moi_id').references(() => khoanNo.id),
    lyDo: text('ly_do').notNull(),
    trangThai: text('trang_thai', { enum: ['da_ghi', 'da_huy'] }).notNull().default('da_ghi'),
    ...cotGhi(),
    ...cotHuy(),
  },
  (t) => [index('giam_no_khoan').on(t.khoanId)],
);
/** Một lần gửi tin nhắc nợ. Phần mềm chỉ soạn tin, người dùng tự gửi rồi bấm Đã nhắc. */
export const nhacNo = sqliteTable(
  'nhac_no',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    khachId: integer('khach_id').notNull().references(() => khach.id),
    nguoiNhan: text('nguoi_nhan').notNull(),
    dienThoai: text('dien_thoai').notNull(),
    noiDung: text('noi_dung').notNull(),
    khoanIds: text('khoan_ids', { mode: 'json' }).$type<number[]>().notNull(),
    ...cotGhi(),
  },
  (t) => [index('nhac_no_khach').on(t.khachId)],
);
/** Việc phải nhớ làm: bổ sung hồ sơ bảo hiểm, nhắc nợ vào một ngày đã hẹn. */
export const viecNho = sqliteTable(
  'viec_nho',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    loai: text({ enum: ['bo_sung_ho_so', 'nhac_no'] }).notNull(),
    khachId: integer('khach_id').notNull().references(() => khach.id),
    khoanId: integer('khoan_id').references(() => khoanNo.id),
    noiDung: text('noi_dung').notNull(),
    ngay: text().notNull(),
    xongLuc: integer('xong_luc'),
    ...cotGhi(),
  },
  (t) => [index('viec_nho_khach').on(t.khachId)],
);
/** Từng giấy tờ của một hồ sơ bảo hiểm. */
export const giayToHoSo = sqliteTable(
  'giay_to_ho_so',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    hoSoId: integer('ho_so_id').notNull().references(() => hoSoBaoHiem.id),
    ten: text().notNull(),
    ngay: text().notNull(),
    tepId: integer('tep_id').notNull().references(() => tepDinhKem.id),
    ...cotGhi(),
  },
  (t) => [uniqueIndex('giay_to_mot').on(t.hoSoId, t.ten)],
);

// ---------- Chấm công và lương
/** Mỗi người mỗi ngày một dòng. Số công chép lại lúc chấm, để đổi quy tắc nửa ngày không làm đổi tháng cũ. */
export const chamCong = sqliteTable(
  'cham_cong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    nhanVienId: integer('nhan_vien_id').notNull().references(() => nhanVien.id),
    ngay: text().notNull(),
    loai: text({ enum: ['ca_ngay', 'nua_ngay', 'nghi'] }).notNull(),
    soCong: integer('so_cong').notNull(),
    /** Phần trong soCong được cộng thêm vì làm chủ nhật. */
    congThem: integer('cong_them').notNull().default(0),
    ghiChu: text('ghi_chu'),
    ...cotGhi(),
  },
  (t) => [uniqueIndex('cham_cong_mot_ngay').on(t.nhanVienId, t.ngay), index('cham_cong_ngay').on(t.ngay)],
);
/** Tên khoản cộng, khoản trừ. Mỗi khoản là một cột trong bảng lương. */
export const khoanLuong = sqliteTable('khoan_luong', {
  id: integer().primaryKey({ autoIncrement: true }),
  ten: text().notNull(),
  dau: text({ enum: ['cong', 'tru'] }).notNull(),
  ...cotGhi(),
});
/** Mức của từng người trong một khoảng tháng. Đến tháng để trống là dùng cho mọi tháng về sau. */
export const khoanLuongNguoi = sqliteTable(
  'khoan_luong_nguoi',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    khoanId: integer('khoan_id').notNull().references(() => khoanLuong.id),
    nhanVienId: integer('nhan_vien_id').notNull().references(() => nhanVien.id),
    theo: text({ enum: ['thang', 'ngay'] }).notNull(),
    soTien: integer('so_tien').notNull(),
    tuThang: text('tu_thang').notNull(),
    denThang: text('den_thang'),
  },
  (t) => [index('khoan_luong_nguoi_nv').on(t.nhanVienId), index('khoan_luong_nguoi_khoan').on(t.khoanId)],
);
/** Ô sửa tay trên bảng lương của một tháng. khoan_id bằng 0 là ô ngày công. */
export const luongSuaTay = sqliteTable(
  'luong_sua_tay',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    nhanVienId: integer('nhan_vien_id').notNull().references(() => nhanVien.id),
    thang: text().notNull(),
    khoanId: integer('khoan_id').notNull(),
    giaTri: integer('gia_tri').notNull(),
    ...cotGhi(),
  },
  (t) => [uniqueIndex('luong_sua_tay_mot_o').on(t.nhanVienId, t.thang, t.khoanId)],
);
export const ungLuong = sqliteTable(
  'ung_luong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    so: text().notNull().unique(),
    nhanVienId: integer('nhan_vien_id').notNull().references(() => nhanVien.id),
    /** Tháng lương sẽ trừ khoản này. */
    thang: text().notNull(),
    ngay: text().notNull(),
    soTien: integer('so_tien').notNull(),
    quyId: integer('quy_id').notNull().references(() => quy.id),
    ghiChu: text('ghi_chu'),
    khoanId: integer('khoan_id').notNull().references(() => khoanNo.id),
    trangThai: text('trang_thai', { enum: ['da_chi', 'da_huy'] }).notNull().default('da_chi'),
    ...cotHuy(),
    ...cotGhi(),
  },
  (t) => [index('ung_luong_nv').on(t.nhanVienId)],
);
/** Một lần trả lương của một người. Chép nguyên bảng lương lúc trả, sau này đổi quy tắc cũng không đổi số đã trả. */
export const traLuong = sqliteTable(
  'tra_luong',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    nhanVienId: integer('nhan_vien_id').notNull().references(() => nhanVien.id),
    thang: text().notNull(),
    ngay: text().notNull(),
    /** Tiền ứng đã trừ hết lương thì không chi đồng nào, không có quỹ. */
    quyId: integer('quy_id').references(() => quy.id),
    conNhan: integer('con_nhan').notNull(),
    bang: text({ mode: 'json' }).$type<LuongMotNguoi>().notNull(),
    trangThai: text('trang_thai', { enum: ['da_tra', 'da_huy'] }).notNull().default('da_tra'),
    ...cotHuy(),
    ...cotGhi(),
  },
  // Mỗi người mỗi tháng chỉ có một lần trả còn hiệu lực, khóa ngay trong cơ sở dữ liệu.
  (t) => [uniqueIndex('tra_luong_mot_lan').on(t.nhanVienId, t.thang).where(sql`trang_thai = 'da_tra'`)],
);

// ---------- Hóa đơn mua vào đang chờ xử lý, và các lần gọi AI
export const hoaDonVao = sqliteTable(
  'hoa_don_vao',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    nguon: text({ enum: ['dien_thoai', 'anh', 'xml'] }).notNull(),
    trangThai: text('trang_thai', { enum: ['cho_doc', 'dang_doc', 'doc_xong', 'chua_doc_duoc', 'da_luu', 'da_bo'] }).notNull(),
    luc: integer().notNull(),
    nguoiId: integer('nguoi_id').notNull().references(() => nguoiDung.id),
    nguoi: text().notNull(),
    /** Đúng như AI hoặc XML đọc ra, giữ nguyên để so lại. */
    doc: text({ mode: 'json' }).$type<HoaDonDoc>(),
    /** Phiếu đang sửa dở, lưu nháp. */
    form: text({ mode: 'json' }).$type<Record<string, unknown>>(),
    /** Vì sao chưa đọc được. */
    loi: text(),
    soLanDoc: integer('so_lan_doc').notNull().default(0),
    phieuMuaId: integer('phieu_mua_id').references(() => phieuMua.id),
    maChupId: integer('ma_chup_id'),
  },
  (t) => [index('hoa_don_vao_trang_thai').on(t.trangThai), index('hoa_don_vao_phieu').on(t.phieuMuaId)],
);
/** Mã QR nối điện thoại, dùng một lần. Chỉ lưu mã băm. */
export const maChup = sqliteTable('ma_chup', {
  id: integer().primaryKey({ autoIncrement: true }),
  bam: text().notNull().unique(),
  nguoiId: integer('nguoi_id').notNull().references(() => nguoiDung.id),
  taoLuc: integer('tao_luc').notNull(),
  hetHan: integer('het_han').notNull(),
  /** Mã mở để làm gì. Điện thoại nối bằng mã nào thì chỉ làm được việc đó. */
  viec: text({ enum: ['hoa_don', 'kiem_xe'] }).notNull().default('hoa_don'),
  noiLuc: integer('noi_luc'),
  may: text(),
  phienBam: text('phien_bam').unique(),
});
export const aiGoi = sqliteTable(
  'ai_goi',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    luc: integer().notNull(),
    ngay: text().notNull(),
    viec: text().notNull(),
    nguoiId: integer('nguoi_id'),
    hoaDonId: integer('hoa_don_id').references(() => hoaDonVao.id),
    moHinh: text('mo_hinh').notNull(),
    vao: integer().notNull(),
    ra: integer().notNull(),
    ghiNho: integer('ghi_nho').notNull(),
    docNho: integer('doc_nho').notNull(),
    /** Phần triệu đô la. */
    chiPhi: integer('chi_phi').notNull(),
    matMs: integer('mat_ms').notNull(),
    ketQua: text('ket_qua').notNull(),
  },
  (t) => [index('ai_goi_ngay').on(t.ngay), index('ai_goi_hoa_don').on(t.hoaDonId)],
);

// ---------- Dữ liệu từ bản HTML cũ
/** Mỗi lần chuyển dữ liệu. Chạy lần hai thì ghi ngược lần trước rồi mới ghi lần mới, nên không bao giờ cộng hai lần. */
export const lanChuyen = sqliteTable('lan_chuyen', {
  id: integer().primaryKey({ autoIncrement: true }),
  luc: integer().notNull(),
  nguoiId: integer('nguoi_id').notNull(),
  nguoi: text().notNull(),
  tenTep: text('ten_tep').notNull(),
  bam: text().notNull(),
  ngay: text().notNull(),
  trangThai: text('trang_thai', { enum: ['dang_dung', 'da_thay'] }).notNull(),
  /** Các chứng từ số đầu kỳ đã ghi, để ghi ngược khi thay. */
  chungTu: text('chung_tu', { mode: 'json' }).$type<{ loai: string; id: number; so: string }[]>().notNull(),
  tong: text({ mode: 'json' }).$type<{ quy: number; phaiThu: number; phaiTra: number; soMon: number }>().notNull(),
});
/** Phiếu của bản HTML cũ, chỉ để tra cứu. Không vào sổ quỹ, kho, công nợ hay báo cáo nào. */
export const phieuCu = sqliteTable(
  'phieu_cu',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    lanId: integer('lan_id').notNull().references(() => lanChuyen.id),
    loai: text({ enum: ['quy', 'mua', 'ban', 'bao_gia'] }).notNull(),
    so: text().notNull(),
    ngay: text(),
    doiTuong: text('doi_tuong').notNull(),
    noiDung: text('noi_dung').notNull(),
    soTien: integer('so_tien').notNull(),
    thanhToan: text('thanh_toan').notNull(),
    chiTiet: text('chi_tiet', { mode: 'json' }).$type<string[]>().notNull(),
  },
  (t) => [index('phieu_cu_ngay').on(t.ngay)],
);
