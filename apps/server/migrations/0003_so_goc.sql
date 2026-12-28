CREATE TABLE `ban_nhap` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`loai` text NOT NULL,
	`ten` text NOT NULL,
	`ngay` text NOT NULL,
	`du_lieu` text NOT NULL,
	`nguoi_id` integer NOT NULL,
	`nguoi` text NOT NULL,
	`luc` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ban_nhap_loai` ON `ban_nhap` (`loai`);--> statement-breakpoint
CREATE TABLE `chu_xe` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`xe_id` integer NOT NULL,
	`khach_id` integer NOT NULL,
	`tu_ngay` text NOT NULL,
	`den_ngay` text,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `chuyen_quy` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`tu_quy_id` integer NOT NULL,
	`den_quy_id` integer NOT NULL,
	`so_tien` integer NOT NULL,
	`phi` integer DEFAULT 0 NOT NULL,
	`ly_do` text NOT NULL,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	FOREIGN KEY (`tu_quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`den_quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `chuyen_quy_so_unique` ON `chuyen_quy` (`so`);--> statement-breakpoint
CREATE TABLE `cong_no` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ngay` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`ct_loai` text NOT NULL,
	`ct_id` integer NOT NULL,
	`ct_so` text NOT NULL,
	`dien_giai` text NOT NULL,
	`xe_id` integer,
	`bao_gia_id` integer,
	`dao_cua` integer,
	`khoan_id` integer NOT NULL,
	`so_tien` integer NOT NULL,
	`loai` text NOT NULL,
	FOREIGN KEY (`khoan_id`) REFERENCES `khoan_no`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cong_no_dao_cua_unique` ON `cong_no` (`dao_cua`);--> statement-breakpoint
CREATE INDEX `cong_no_khoan` ON `cong_no` (`khoan_id`);--> statement-breakpoint
CREATE INDEX `cong_no_ct` ON `cong_no` (`ct_loai`,`ct_id`);--> statement-breakpoint
CREATE INDEX `cong_no_ngay` ON `cong_no` (`ngay`);--> statement-breakpoint
CREATE TABLE `cong_tho` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`nhom` text NOT NULL,
	`don_gia` integer NOT NULL,
	`bao_hanh_thang` integer DEFAULT 0 NOT NULL,
	`hoat_dong` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE `don_vi_quy_doi` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`dvt_mua` text NOT NULL,
	`he_so` integer NOT NULL,
	`gia_mua` integer NOT NULL,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `quy_doi_mot_dvt` ON `don_vi_quy_doi` (`mat_hang_id`,`dvt_mua`);--> statement-breakpoint
CREATE TABLE `dong_xe` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dong_xe_ten_unique` ON `dong_xe` (`ten`);--> statement-breakpoint
CREATE TABLE `giu_hang` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bao_gia_id` integer NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`so_luong` integer NOT NULL,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `giu_hang_mot_mon` ON `giu_hang` (`bao_gia_id`,`mat_hang_id`);--> statement-breakpoint
CREATE TABLE `goi_mau` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`dong_xe` text,
	`nhac_km` integer,
	`hoat_dong` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE `goi_mau_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`goi_id` integer NOT NULL,
	`loai` text NOT NULL,
	`cong_tho_id` integer,
	`mat_hang_id` integer,
	`ten` text NOT NULL,
	`so_luong` integer NOT NULL,
	`don_gia` integer NOT NULL,
	FOREIGN KEY (`goi_id`) REFERENCES `goi_mau`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cong_tho_id`) REFERENCES `cong_tho`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `khach` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`dien_thoai` text,
	`loai` text NOT NULL,
	`cong_ty_bh_id` integer,
	`dia_chi` text,
	`ma_so_thue` text,
	`ghi_chu` text,
	`gop_vao_id` integer,
	`hoat_dong` integer DEFAULT true NOT NULL,
	`tao_luc` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `khach_dien_thoai` ON `khach` (`dien_thoai`);--> statement-breakpoint
CREATE TABLE `khoan_no` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`khach_id` integer,
	`ncc_id` integer,
	`nhan_vien_id` integer,
	`goc_loai` text NOT NULL,
	`goc_id` integer NOT NULL,
	`goc_so` text NOT NULL,
	`ngay` text NOT NULL,
	`han_tra` text,
	`xe_id` integer,
	`dien_giai` text DEFAULT '' NOT NULL,
	`luc` integer NOT NULL,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ncc_id`) REFERENCES `nha_cung_cap`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `khoan_no_khach` ON `khoan_no` (`khach_id`);--> statement-breakpoint
CREATE INDEX `khoan_no_ncc` ON `khoan_no` (`ncc_id`);--> statement-breakpoint
CREATE INDEX `khoan_no_goc` ON `khoan_no` (`goc_loai`,`goc_id`);--> statement-breakpoint
CREATE TABLE `mat_hang` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ma` text NOT NULL,
	`ten` text NOT NULL,
	`kho` text NOT NULL,
	`dvt` text NOT NULL,
	`gia_von` integer NOT NULL,
	`gia_von_dau` integer NOT NULL,
	`gia_ban` integer NOT NULL,
	`ton_toi_thieu` integer,
	`vi_tri` text,
	`hoat_dong` integer DEFAULT true NOT NULL,
	`tao_luc` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `mat_hang_ma_unique` ON `mat_hang` (`ma`);--> statement-breakpoint
CREATE TABLE `nha_cung_cap` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`ma_so_thue` text,
	`dien_thoai` text NOT NULL,
	`email` text,
	`nhom_hang` text NOT NULL,
	`so_ngay_no` integer NOT NULL,
	`han_muc_no` integer,
	`ngan_hang` text,
	`so_tai_khoan` text,
	`hoat_dong` integer DEFAULT true NOT NULL,
	`tao_luc` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `nhom_thu_chi` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ma` text,
	`ten` text NOT NULL,
	`chieu` text NOT NULL,
	`muc_bao_cao` text NOT NULL,
	`vi_du` text,
	`hoat_dong` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `nhom_thu_chi_ma_unique` ON `nhom_thu_chi` (`ma`);--> statement-breakpoint
CREATE TABLE `phieu_thu_chi` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`chieu` text NOT NULL,
	`ngay` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`quy_id` integer NOT NULL,
	`so_tien` integer NOT NULL,
	`nhom_id` integer NOT NULL,
	`doi_tuong` text,
	`dien_giai` text NOT NULL,
	`ma_giao_dich` text,
	`nguon_loai` text NOT NULL,
	`nguon_id` integer NOT NULL,
	`nguon_so` text NOT NULL,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nhom_id`) REFERENCES `nhom_thu_chi`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `phieu_thu_chi_so_unique` ON `phieu_thu_chi` (`so`);--> statement-breakpoint
CREATE INDEX `phieu_ngay` ON `phieu_thu_chi` (`ngay`);--> statement-breakpoint
CREATE INDEX `phieu_nguon` ON `phieu_thu_chi` (`nguon_loai`,`nguon_id`);--> statement-breakpoint
CREATE INDEX `phieu_giao_dich` ON `phieu_thu_chi` (`ma_giao_dich`);--> statement-breakpoint
CREATE TABLE `quy` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`loai` text NOT NULL,
	`ngan_hang` text,
	`so_tai_khoan` text,
	`chu_tai_khoan` text,
	`hoat_dong` integer DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `quy_ten_unique` ON `quy` (`ten`);--> statement-breakpoint
CREATE TABLE `so_ngay` (
	`ngay` text PRIMARY KEY NOT NULL,
	`trang_thai` text NOT NULL,
	`luc` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `so_quy` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ngay` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`ct_loai` text NOT NULL,
	`ct_id` integer NOT NULL,
	`ct_so` text NOT NULL,
	`dien_giai` text NOT NULL,
	`xe_id` integer,
	`bao_gia_id` integer,
	`dao_cua` integer,
	`quy_id` integer NOT NULL,
	`so_tien` integer NOT NULL,
	`phieu_id` integer,
	`nhom_id` integer,
	`muc_bao_cao` text NOT NULL,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`phieu_id`) REFERENCES `phieu_thu_chi`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nhom_id`) REFERENCES `nhom_thu_chi`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `so_quy_dao_cua_unique` ON `so_quy` (`dao_cua`);--> statement-breakpoint
CREATE INDEX `so_quy_quy` ON `so_quy` (`quy_id`,`ngay`);--> statement-breakpoint
CREATE INDEX `so_quy_ct` ON `so_quy` (`ct_loai`,`ct_id`);--> statement-breakpoint
CREATE INDEX `so_quy_ngay` ON `so_quy` (`ngay`);--> statement-breakpoint
CREATE TABLE `ten_hang_ncc` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ncc_id` integer NOT NULL,
	`ten` text NOT NULL,
	`ten_tim` text NOT NULL,
	`mat_hang_id` integer NOT NULL,
	FOREIGN KEY (`ncc_id`) REFERENCES `nha_cung_cap`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ten_hang_mot_ncc` ON `ten_hang_ncc` (`ncc_id`,`ten_tim`);--> statement-breakpoint
CREATE TABLE `the_kho` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ngay` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`ct_loai` text NOT NULL,
	`ct_id` integer NOT NULL,
	`ct_so` text NOT NULL,
	`dien_giai` text NOT NULL,
	`xe_id` integer,
	`bao_gia_id` integer,
	`dao_cua` integer,
	`mat_hang_id` integer NOT NULL,
	`kho` text NOT NULL,
	`so_luong` integer NOT NULL,
	`gia_von` integer NOT NULL,
	`gia_tri` integer NOT NULL,
	`loai` text NOT NULL,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `the_kho_dao_cua_unique` ON `the_kho` (`dao_cua`);--> statement-breakpoint
CREATE INDEX `the_kho_hang` ON `the_kho` (`mat_hang_id`,`kho`,`ngay`);--> statement-breakpoint
CREATE INDEX `the_kho_ct` ON `the_kho` (`ct_loai`,`ct_id`);--> statement-breakpoint
CREATE INDEX `the_kho_ngay` ON `the_kho` (`ngay`);--> statement-breakpoint
CREATE TABLE `xe` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bien_so` text NOT NULL,
	`dong_xe` text NOT NULL,
	`nam_sx` integer,
	`so_khung` text,
	`khach_id` integer NOT NULL,
	`so_km` integer,
	`bao_duong_km` integer,
	`tao_luc` integer NOT NULL,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `xe_bien_so_unique` ON `xe` (`bien_so`);--> statement-breakpoint
CREATE INDEX `xe_khach` ON `xe` (`khach_id`);