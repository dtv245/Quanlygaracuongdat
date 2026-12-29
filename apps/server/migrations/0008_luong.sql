CREATE TABLE `cham_cong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nhan_vien_id` integer NOT NULL,
	`ngay` text NOT NULL,
	`loai` text NOT NULL,
	`so_cong` integer NOT NULL,
	`ghi_chu` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`nhan_vien_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cham_cong_mot_ngay` ON `cham_cong` (`nhan_vien_id`,`ngay`);--> statement-breakpoint
CREATE INDEX `cham_cong_ngay` ON `cham_cong` (`ngay`);--> statement-breakpoint
CREATE TABLE `khoan_luong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`dau` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `khoan_luong_nguoi` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`khoan_id` integer NOT NULL,
	`nhan_vien_id` integer NOT NULL,
	`theo` text NOT NULL,
	`so_tien` integer NOT NULL,
	`tu_thang` text NOT NULL,
	`den_thang` text,
	FOREIGN KEY (`khoan_id`) REFERENCES `khoan_luong`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nhan_vien_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `khoan_luong_nguoi_nv` ON `khoan_luong_nguoi` (`nhan_vien_id`);--> statement-breakpoint
CREATE INDEX `khoan_luong_nguoi_khoan` ON `khoan_luong_nguoi` (`khoan_id`);--> statement-breakpoint
CREATE TABLE `luong_sua_tay` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nhan_vien_id` integer NOT NULL,
	`thang` text NOT NULL,
	`khoan_id` integer NOT NULL,
	`gia_tri` integer NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`nhan_vien_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `luong_sua_tay_mot_o` ON `luong_sua_tay` (`nhan_vien_id`,`thang`,`khoan_id`);--> statement-breakpoint
CREATE TABLE `tra_luong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nhan_vien_id` integer NOT NULL,
	`thang` text NOT NULL,
	`ngay` text NOT NULL,
	`quy_id` integer,
	`con_nhan` integer NOT NULL,
	`bang` text NOT NULL,
	`trang_thai` text DEFAULT 'da_tra' NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`nhan_vien_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tra_luong_mot_lan` ON `tra_luong` (`nhan_vien_id`,`thang`) WHERE trang_thai = 'da_tra';--> statement-breakpoint
CREATE TABLE `ung_luong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`nhan_vien_id` integer NOT NULL,
	`thang` text NOT NULL,
	`ngay` text NOT NULL,
	`so_tien` integer NOT NULL,
	`quy_id` integer NOT NULL,
	`ghi_chu` text,
	`khoan_id` integer NOT NULL,
	`trang_thai` text DEFAULT 'da_chi' NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`nhan_vien_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`khoan_id`) REFERENCES `khoan_no`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ung_luong_so_unique` ON `ung_luong` (`so`);--> statement-breakpoint
CREATE INDEX `ung_luong_nv` ON `ung_luong` (`nhan_vien_id`);--> statement-breakpoint
ALTER TABLE `nhan_vien` ADD `ngay_nghi` text;