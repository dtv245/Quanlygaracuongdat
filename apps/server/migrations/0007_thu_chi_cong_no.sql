CREATE TABLE `doi_han` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`khoan_id` integer NOT NULL,
	`han_cu` text,
	`han_moi` text NOT NULL,
	`ly_do` text NOT NULL,
	`nguoi_dong_y` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`khoan_id`) REFERENCES `khoan_no`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `doi_han_khoan` ON `doi_han` (`khoan_id`);--> statement-breakpoint
CREATE TABLE `giam_no` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`khoan_id` integer NOT NULL,
	`so_tien` integer NOT NULL,
	`ai_chiu` text NOT NULL,
	`khoan_moi_id` integer,
	`ly_do` text NOT NULL,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`khoan_id`) REFERENCES `khoan_no`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`khoan_moi_id`) REFERENCES `khoan_no`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `giam_no_khoan` ON `giam_no` (`khoan_id`);--> statement-breakpoint
CREATE TABLE `giay_to_ho_so` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ho_so_id` integer NOT NULL,
	`ten` text NOT NULL,
	`ngay` text NOT NULL,
	`tep_id` integer NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`ho_so_id`) REFERENCES `ho_so_bao_hiem`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tep_id`) REFERENCES `tep_dinh_kem`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `giay_to_mot` ON `giay_to_ho_so` (`ho_so_id`,`ten`);--> statement-breakpoint
CREATE TABLE `khoan_dinh_ky` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`nhom_id` integer NOT NULL,
	`so_tien` integer,
	`lap_lai` text NOT NULL,
	`ngay_tra` integer NOT NULL,
	`ky_dau` text NOT NULL,
	`nhac_truoc` integer NOT NULL,
	`quy_id` integer NOT NULL,
	`nguoi_nhan` text,
	`hoat_dong` integer DEFAULT true NOT NULL,
	`nhac_tu` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`nhom_id`) REFERENCES `nhom_thu_chi`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `nhac_no` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`khach_id` integer NOT NULL,
	`nguoi_nhan` text NOT NULL,
	`dien_thoai` text NOT NULL,
	`noi_dung` text NOT NULL,
	`khoan_ids` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `nhac_no_khach` ON `nhac_no` (`khach_id`);--> statement-breakpoint
CREATE TABLE `viec_nho` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`loai` text NOT NULL,
	`khach_id` integer NOT NULL,
	`khoan_id` integer,
	`noi_dung` text NOT NULL,
	`ngay` text NOT NULL,
	`xong_luc` integer,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`khoan_id`) REFERENCES `khoan_no`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `viec_nho_khach` ON `viec_nho` (`khach_id`);--> statement-breakpoint
ALTER TABLE `khach` ADD `giay_to` text;--> statement-breakpoint
ALTER TABLE `phieu_thu_chi` ADD `dinh_ky_id` integer REFERENCES khoan_dinh_ky(id);--> statement-breakpoint
ALTER TABLE `phieu_thu_chi` ADD `ky` text;--> statement-breakpoint
ALTER TABLE `so_quy` ADD `do_sua` integer DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX `so_quy_phieu` ON `so_quy` (`phieu_id`);