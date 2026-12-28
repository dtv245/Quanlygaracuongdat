CREATE TABLE `chuyen_kho` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`tu_kho` text NOT NULL,
	`den_kho` text NOT NULL,
	`so_luong` integer NOT NULL,
	`nguoi_chuyen_id` integer NOT NULL,
	`ghi_chu` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nguoi_chuyen_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `chuyen_kho_so_unique` ON `chuyen_kho` (`so`);--> statement-breakpoint
CREATE TABLE `gia_ban` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`gia` integer NOT NULL,
	`tu_ngay` text NOT NULL,
	`ly_do` text,
	`nguoi_id` integer NOT NULL,
	`luc` integer NOT NULL,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `gia_ban_hang` ON `gia_ban` (`mat_hang_id`,`tu_ngay`);--> statement-breakpoint
CREATE TABLE `kiem_ke` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`kho` text NOT NULL,
	`ngay` text NOT NULL,
	`nguoi_dem_id` integer NOT NULL,
	`an_so` integer NOT NULL,
	`trang_thai` text DEFAULT 'dang_dem' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`gui_luc` integer,
	`duyet_luc` integer,
	`nguoi_duyet` text,
	FOREIGN KEY (`nguoi_dem_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `kiem_ke_so_unique` ON `kiem_ke` (`so`);--> statement-breakpoint
CREATE TABLE `kiem_ke_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kiem_ke_id` integer NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`kho` text NOT NULL,
	`tren_so` integer,
	`dem_duoc` integer,
	`ly_do` text,
	`gia_von` integer,
	FOREIGN KEY (`kiem_ke_id`) REFERENCES `kiem_ke`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `kiem_ke_dong_mot_mon` ON `kiem_ke_dong` (`kiem_ke_id`,`mat_hang_id`,`kho`);--> statement-breakpoint
CREATE TABLE `muc_luong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nhan_vien_id` integer NOT NULL,
	`tu_thang` text NOT NULL,
	`so_tien` integer NOT NULL,
	FOREIGN KEY (`nhan_vien_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `muc_luong_mot_thang` ON `muc_luong` (`nhan_vien_id`,`tu_thang`);--> statement-breakpoint
CREATE TABLE `nhan_hang` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`phieu_mua_id` integer NOT NULL,
	`ngay` text NOT NULL,
	`nguoi_nhan_id` integer,
	`nguoi_giao` text,
	`xu_ly_loi` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`phieu_mua_id`) REFERENCES `phieu_mua`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nguoi_nhan_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `nhan_hang_phieu` ON `nhan_hang` (`phieu_mua_id`);--> statement-breakpoint
CREATE TABLE `nhan_hang_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nhan_hang_id` integer NOT NULL,
	`phieu_mua_dong_id` integer NOT NULL,
	`thuc_nhan` integer NOT NULL,
	`loi` integer DEFAULT 0 NOT NULL,
	`loi_gi` text,
	`vao_kho` integer NOT NULL,
	`hang_doi` integer DEFAULT 0 NOT NULL,
	`don_gia` integer NOT NULL,
	`thanh_tien` integer NOT NULL,
	FOREIGN KEY (`nhan_hang_id`) REFERENCES `nhan_hang`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`phieu_mua_dong_id`) REFERENCES `phieu_mua_dong`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `nhan_hang_dong_nhan` ON `nhan_hang_dong` (`nhan_hang_id`);--> statement-breakpoint
CREATE INDEX `nhan_hang_dong_mua` ON `nhan_hang_dong` (`phieu_mua_dong_id`);--> statement-breakpoint
CREATE TABLE `nhan_vien` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`dien_thoai` text,
	`vi_tri` text,
	`ngay_vao` text,
	`nhan_qua` text DEFAULT 'tien_mat' NOT NULL,
	`hoat_dong` integer DEFAULT true NOT NULL,
	`tao_luc` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `phieu_mua` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ncc_id` integer NOT NULL,
	`ngay_dat` text NOT NULL,
	`hen_giao` text NOT NULL,
	`nguoi_dat_id` integer,
	`ky_hieu` text,
	`so_hoa_don` text,
	`ngay_hoa_don` text,
	`cach_tra` text NOT NULL,
	`quy_id` integer,
	`han_tra` text,
	`van_chuyen` integer DEFAULT 0 NOT NULL,
	`ghi_chu` text,
	`trang_thai` text DEFAULT 'cho_giao' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`ncc_id`) REFERENCES `nha_cung_cap`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nguoi_dat_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `phieu_mua_so_unique` ON `phieu_mua` (`so`);--> statement-breakpoint
CREATE INDEX `phieu_mua_ncc` ON `phieu_mua` (`ncc_id`);--> statement-breakpoint
CREATE INDEX `phieu_mua_ngay` ON `phieu_mua` (`ngay_dat`);--> statement-breakpoint
CREATE UNIQUE INDEX `phieu_mua_hoa_don` ON `phieu_mua` (`ncc_id`,`ky_hieu`,`so_hoa_don`) WHERE trang_thai <> 'da_huy' AND so_hoa_don IS NOT NULL;--> statement-breakpoint
CREATE TABLE `phieu_mua_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`phieu_mua_id` integer NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`dvt` text NOT NULL,
	`he_so` integer NOT NULL,
	`so_luong` integer NOT NULL,
	`don_gia` integer NOT NULL,
	`giam` integer DEFAULT 0 NOT NULL,
	`so_luong_bo` integer DEFAULT 0 NOT NULL,
	`bao_gia_id` integer,
	FOREIGN KEY (`phieu_mua_id`) REFERENCES `phieu_mua`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `phieu_mua_dong_phieu` ON `phieu_mua_dong` (`phieu_mua_id`);--> statement-breakpoint
CREATE TABLE `tra_ncc` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`phieu_mua_id` integer NOT NULL,
	`phieu_mua_dong_id` integer NOT NULL,
	`ngay` text NOT NULL,
	`so_luong` integer NOT NULL,
	`ly_do` text NOT NULL,
	`cach_xu_ly` text NOT NULL,
	`quy_id` integer,
	`so_tien` integer NOT NULL,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`phieu_mua_id`) REFERENCES `phieu_mua`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`phieu_mua_dong_id`) REFERENCES `phieu_mua_dong`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tra_ncc_so_unique` ON `tra_ncc` (`so`);--> statement-breakpoint
CREATE INDEX `tra_ncc_phieu` ON `tra_ncc` (`phieu_mua_id`);--> statement-breakpoint
CREATE TABLE `tra_xuong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`xuat_kho_id` integer NOT NULL,
	`xuat_kho_dong_id` integer NOT NULL,
	`so_luong` integer NOT NULL,
	`tinh_trang` text NOT NULL,
	`nguoi_tra_id` integer NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`xuat_kho_id`) REFERENCES `xuat_kho`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`xuat_kho_dong_id`) REFERENCES `xuat_kho_dong`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nguoi_tra_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tra_xuong_so_unique` ON `tra_xuong` (`so`);--> statement-breakpoint
CREATE INDEX `tra_xuong_phieu` ON `tra_xuong` (`xuat_kho_id`);--> statement-breakpoint
CREATE TABLE `xuat_kho` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`nguoi_nhan_id` integer NOT NULL,
	`xe_id` integer,
	`bao_gia_id` integer,
	`ghi_chu` text,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`nguoi_nhan_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `xuat_kho_so_unique` ON `xuat_kho` (`so`);--> statement-breakpoint
CREATE INDEX `xuat_kho_ngay` ON `xuat_kho` (`ngay`);--> statement-breakpoint
CREATE INDEX `xuat_kho_bao_gia` ON `xuat_kho` (`bao_gia_id`);--> statement-breakpoint
CREATE TABLE `xuat_kho_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`xuat_kho_id` integer NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`so_luong` integer NOT NULL,
	`gia_von` integer NOT NULL,
	FOREIGN KEY (`xuat_kho_id`) REFERENCES `xuat_kho`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `xuat_kho_dong_phieu` ON `xuat_kho_dong` (`xuat_kho_id`);