CREATE TABLE `bao_gia` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`tiep_nhan_id` integer,
	`xe_id` integer NOT NULL,
	`khach_id` integer NOT NULL,
	`loai_khach` text NOT NULL,
	`so_km` integer NOT NULL,
	`hieu_luc` text NOT NULL,
	`hen_xong` text NOT NULL,
	`ghi_chu_noi_bo` text,
	`nhac_km` integer,
	`trang_thai` text DEFAULT 'nhap' NOT NULL,
	`ly_do_tu_choi` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`tiep_nhan_id`) REFERENCES `tiep_nhan`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bao_gia_so_unique` ON `bao_gia` (`so`);--> statement-breakpoint
CREATE INDEX `bao_gia_ngay` ON `bao_gia` (`ngay`);--> statement-breakpoint
CREATE INDEX `bao_gia_xe` ON `bao_gia` (`xe_id`);--> statement-breakpoint
CREATE TABLE `bao_gia_ban` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bao_gia_id` integer NOT NULL,
	`loai` text NOT NULL,
	`ban` integer NOT NULL,
	`chiet_khau` integer DEFAULT 0 NOT NULL,
	`trang_thai` text DEFAULT 'nhap' NOT NULL,
	`ly_do` text,
	`ghi_chu_khach` text,
	`mo_ta` text,
	`nguoi_phat_hien_id` integer,
	`hen_xong` text,
	`gui_luc` integer,
	`tra_loi_luc` integer,
	`cach` text,
	`nguoi_dong_y` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`bao_gia_id`) REFERENCES `bao_gia`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nguoi_phat_hien_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bao_gia_ban_mot` ON `bao_gia_ban` (`bao_gia_id`,`loai`,`ban`);--> statement-breakpoint
CREATE TABLE `bao_gia_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ban_id` integer NOT NULL,
	`goc_id` integer,
	`loai` text NOT NULL,
	`cong_tho_id` integer,
	`mat_hang_id` integer,
	`ten` text NOT NULL,
	`dvt` text NOT NULL,
	`so_luong` integer NOT NULL,
	`don_gia` integer NOT NULL,
	`giam` integer DEFAULT 0 NOT NULL,
	`ai_tra` text NOT NULL,
	`tho_id` integer,
	`bao_hanh_thang` integer DEFAULT 0 NOT NULL,
	`ghi_chu_tho` text,
	`dong_y` integer,
	`ly_do_bo` text,
	`cho_ban_lo` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`ban_id`) REFERENCES `bao_gia_ban`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cong_tho_id`) REFERENCES `cong_tho`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tho_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `bao_gia_dong_ban` ON `bao_gia_dong` (`ban_id`);--> statement-breakpoint
CREATE INDEX `bao_gia_dong_hang` ON `bao_gia_dong` (`mat_hang_id`);--> statement-breakpoint
CREATE TABLE `bao_hanh` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`don_ban_id` integer NOT NULL,
	`don_ban_dong_id` integer NOT NULL,
	`xe_id` integer,
	`ten` text NOT NULL,
	`tu_ngay` text NOT NULL,
	`den_ngay` text NOT NULL,
	FOREIGN KEY (`don_ban_id`) REFERENCES `don_ban`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`don_ban_dong_id`) REFERENCES `don_ban_dong`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bao_hanh_don_ban_dong_id_unique` ON `bao_hanh` (`don_ban_dong_id`);--> statement-breakpoint
CREATE INDEX `bao_hanh_xe` ON `bao_hanh` (`xe_id`);--> statement-breakpoint
CREATE TABLE `dat_coc` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`khoan_id` integer NOT NULL,
	`bao_gia_id` integer,
	`phieu_id` integer NOT NULL,
	`khi_bo` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`khoan_id`) REFERENCES `khoan_no`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`bao_gia_id`) REFERENCES `bao_gia`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`phieu_id`) REFERENCES `phieu_thu_chi`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dat_coc_khoan_id_unique` ON `dat_coc` (`khoan_id`);--> statement-breakpoint
CREATE TABLE `don_ban` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`bao_gia_id` integer,
	`khach_id` integer NOT NULL,
	`xe_id` integer,
	`loai_khach` text NOT NULL,
	`cong_ty_bh_id` integer,
	`tien_hang` integer NOT NULL,
	`chiet_khau` integer DEFAULT 0 NOT NULL,
	`tong` integer NOT NULL,
	`ghi_chu` text,
	`thu_luc` integer,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`bao_gia_id`) REFERENCES `bao_gia`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cong_ty_bh_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `don_ban_so_unique` ON `don_ban` (`so`);--> statement-breakpoint
CREATE UNIQUE INDEX `don_ban_mot_bao_gia` ON `don_ban` (`bao_gia_id`) WHERE trang_thai = 'da_ghi';--> statement-breakpoint
CREATE INDEX `don_ban_ngay` ON `don_ban` (`ngay`);--> statement-breakpoint
CREATE INDEX `don_ban_xe` ON `don_ban` (`xe_id`);--> statement-breakpoint
CREATE TABLE `don_ban_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`don_ban_id` integer NOT NULL,
	`bao_gia_dong_id` integer,
	`loai` text NOT NULL,
	`cong_tho_id` integer,
	`mat_hang_id` integer,
	`ten` text NOT NULL,
	`dvt` text NOT NULL,
	`so_luong` integer NOT NULL,
	`don_gia` integer NOT NULL,
	`giam` integer DEFAULT 0 NOT NULL,
	`chiet_khau` integer DEFAULT 0 NOT NULL,
	`ai_tra` text NOT NULL,
	`gia_von` integer DEFAULT 0 NOT NULL,
	`tho_id` integer,
	`bao_hanh_thang` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`don_ban_id`) REFERENCES `don_ban`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`bao_gia_dong_id`) REFERENCES `bao_gia_dong`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cong_tho_id`) REFERENCES `cong_tho`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tho_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `don_ban_dong_don` ON `don_ban_dong` (`don_ban_id`);--> statement-breakpoint
CREATE INDEX `don_ban_dong_hang` ON `don_ban_dong` (`mat_hang_id`);--> statement-breakpoint
CREATE TABLE `giao_xe` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`don_ban_id` integer NOT NULL,
	`nguoi_nhan` text NOT NULL,
	`dien_thoai_nhan` text,
	`so_km` integer,
	`giao_luc` integer NOT NULL,
	`phu_tung_cu` text NOT NULL,
	`kiem_tra` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`don_ban_id`) REFERENCES `don_ban`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `giao_xe_don_ban_id_unique` ON `giao_xe` (`don_ban_id`);--> statement-breakpoint
CREATE TABLE `hang_loi` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tra_hang_id` integer NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`so_luong` integer NOT NULL,
	`gia_von` integer NOT NULL,
	`ncc_id` integer NOT NULL,
	`cach` text,
	`xu_ly_luc` integer,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`tra_hang_id`) REFERENCES `tra_hang`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ncc_id`) REFERENCES `nha_cung_cap`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `ho_so_bao_hiem` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bao_gia_id` integer NOT NULL,
	`cong_ty_id` integer NOT NULL,
	`xe_id` integer NOT NULL,
	`so_ho_so` text NOT NULL,
	`muc_tu_tra` integer DEFAULT 0 NOT NULL,
	`giam_dinh` text,
	`dien_thoai_giam_dinh` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`bao_gia_id`) REFERENCES `bao_gia`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cong_ty_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ho_so_bao_hiem_bao_gia_id_unique` ON `ho_so_bao_hiem` (`bao_gia_id`);--> statement-breakpoint
CREATE INDEX `ho_so_bao_hiem_so` ON `ho_so_bao_hiem` (`so_ho_so`);--> statement-breakpoint
CREATE TABLE `hoan_coc` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dat_coc_id` integer NOT NULL,
	`so_tien` integer NOT NULL,
	`khau_tru` integer NOT NULL,
	`ly_do` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`dat_coc_id`) REFERENCES `dat_coc`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `lan_in` (
	`loai` text NOT NULL,
	`doi_tuong_id` integer NOT NULL,
	`so_lan` integer NOT NULL,
	`luc` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `lan_in_mot` ON `lan_in` (`loai`,`doi_tuong_id`);--> statement-breakpoint
CREATE TABLE `nhan_bao_hanh` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tiep_nhan_id` integer NOT NULL,
	`don_ban_id` integer NOT NULL,
	`don_ban_dong_id` integer NOT NULL,
	`loi_gi` text NOT NULL,
	`ai_chiu` text NOT NULL,
	FOREIGN KEY (`tiep_nhan_id`) REFERENCES `tiep_nhan`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`don_ban_id`) REFERENCES `don_ban`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`don_ban_dong_id`) REFERENCES `don_ban_dong`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `nhan_bao_hanh_tiep_nhan_id_unique` ON `nhan_bao_hanh` (`tiep_nhan_id`);--> statement-breakpoint
CREATE TABLE `phan_cong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`xe_id` integer NOT NULL,
	`bao_gia_id` integer,
	`bao_gia_dong_id` integer,
	`viec` text NOT NULL,
	`ghi_chu` text,
	`tho_id` integer,
	`hen_xong` text,
	`trang_thai` text DEFAULT 'cho_lam' NOT NULL,
	`xong_luc` integer,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`bao_gia_id`) REFERENCES `bao_gia`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`bao_gia_dong_id`) REFERENCES `bao_gia_dong`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tho_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `phan_cong_bao_gia_dong_id_unique` ON `phan_cong` (`bao_gia_dong_id`);--> statement-breakpoint
CREATE INDEX `phan_cong_bao_gia` ON `phan_cong` (`bao_gia_id`);--> statement-breakpoint
CREATE INDEX `phan_cong_xe` ON `phan_cong` (`xe_id`);--> statement-breakpoint
CREATE TABLE `tiep_nhan` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`xe_id` integer NOT NULL,
	`khach_id` integer NOT NULL,
	`so_km` integer NOT NULL,
	`muc_xang` text,
	`hen_tra` text,
	`yeu_cau` text NOT NULL,
	`do_de_lai` text,
	`kiem_tra` text NOT NULL,
	`trang_thai` text DEFAULT 'dang_o_xuong' NOT NULL,
	`dong_luc` integer,
	`ly_do_tra` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tiep_nhan_so_unique` ON `tiep_nhan` (`so`);--> statement-breakpoint
CREATE UNIQUE INDEX `tiep_nhan_dang_mo` ON `tiep_nhan` (`xe_id`) WHERE trang_thai = 'dang_o_xuong';--> statement-breakpoint
CREATE INDEX `tiep_nhan_ngay` ON `tiep_nhan` (`ngay`);--> statement-breakpoint
CREATE TABLE `tra_hang` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`don_ban_id` integer NOT NULL,
	`ly_do` text NOT NULL,
	`cach_xu_ly` text NOT NULL,
	`so_tien` integer NOT NULL,
	`ncc_id` integer,
	`tho_id` integer,
	`quy_id` integer,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`don_ban_id`) REFERENCES `don_ban`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ncc_id`) REFERENCES `nha_cung_cap`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tho_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tra_hang_so_unique` ON `tra_hang` (`so`);--> statement-breakpoint
CREATE INDEX `tra_hang_don` ON `tra_hang` (`don_ban_id`);--> statement-breakpoint
CREATE TABLE `tra_hang_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tra_hang_id` integer NOT NULL,
	`don_ban_dong_id` integer NOT NULL,
	`so_luong` integer NOT NULL,
	`tinh_trang` text,
	`so_tien` integer NOT NULL,
	FOREIGN KEY (`tra_hang_id`) REFERENCES `tra_hang`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`don_ban_dong_id`) REFERENCES `don_ban_dong`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `tra_hang_dong_phieu` ON `tra_hang_dong` (`tra_hang_id`);--> statement-breakpoint
CREATE INDEX `tra_hang_dong_don` ON `tra_hang_dong` (`don_ban_dong_id`);