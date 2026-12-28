CREATE TABLE `ma_xac_nhan` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nguoi_id` integer NOT NULL,
	`muc_dich` text NOT NULL,
	`bam` text NOT NULL,
	`tao_luc` integer NOT NULL,
	`het_han` integer NOT NULL,
	`dung_luc` integer,
	`sai_lan` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`nguoi_id`) REFERENCES `nguoi_dung`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `nguoi_dung` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`vai_tro` text NOT NULL,
	`ten_dang_nhap` text NOT NULL,
	`gmail` text,
	`mat_khau` text NOT NULL,
	`hoat_dong` integer DEFAULT true NOT NULL,
	`tao_luc` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `nguoi_dung_ten_dang_nhap_unique` ON `nguoi_dung` (`ten_dang_nhap`);--> statement-breakpoint
CREATE TABLE `nhap_sai` (
	`khoa` text PRIMARY KEY NOT NULL,
	`so_lan` integer NOT NULL,
	`khoa_den` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `nhat_ky` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`luc` integer NOT NULL,
	`ngay` text NOT NULL,
	`nguoi_id` integer,
	`nguoi` text NOT NULL,
	`viec` text NOT NULL,
	`loai` text,
	`doi_tuong_id` integer,
	`truoc_sau` text,
	`ly_do` text
);
--> statement-breakpoint
CREATE INDEX `nhat_ky_ngay` ON `nhat_ky` (`ngay`);--> statement-breakpoint
CREATE INDEX `nhat_ky_doi_tuong` ON `nhat_ky` (`loai`,`doi_tuong_id`);--> statement-breakpoint
CREATE TABLE `phien` (
	`bam` text PRIMARY KEY NOT NULL,
	`nguoi_id` integer NOT NULL,
	`may` text DEFAULT '' NOT NULL,
	`tao_luc` integer NOT NULL,
	`dung_luc` integer NOT NULL,
	FOREIGN KEY (`nguoi_id`) REFERENCES `nguoi_dung`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `so_chung_tu` (
	`loai` text PRIMARY KEY NOT NULL,
	`tiep_theo` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tep_dinh_kem` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`kieu` text NOT NULL,
	`kich_thuoc` integer NOT NULL,
	`bam` text NOT NULL,
	`loai` text,
	`doi_tuong_id` integer,
	`nhom` text,
	`nguoi_id` integer NOT NULL,
	`luc` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `tep_doi_tuong` ON `tep_dinh_kem` (`loai`,`doi_tuong_id`);--> statement-breakpoint
CREATE TABLE `yeu_cau_da_lam` (
	`khoa` text PRIMARY KEY NOT NULL,
	`nguoi_id` integer NOT NULL,
	`duong` text NOT NULL,
	`ket_qua` text,
	`luc` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `yeu_cau_duyet` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`duong` text NOT NULL,
	`du_lieu` text NOT NULL,
	`xac_nhan` text NOT NULL,
	`mo_ta` text NOT NULL,
	`trang_thai` text DEFAULT 'cho' NOT NULL,
	`nguoi_duyet_id` integer,
	`duyet_luc` integer,
	`ly_do` text,
	FOREIGN KEY (`nguoi_id`) REFERENCES `nguoi_dung`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nguoi_duyet_id`) REFERENCES `nguoi_dung`(`id`) ON UPDATE no action ON DELETE no action
);
