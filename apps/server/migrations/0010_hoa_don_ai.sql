CREATE TABLE `ai_goi` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`luc` integer NOT NULL,
	`ngay` text NOT NULL,
	`viec` text NOT NULL,
	`nguoi_id` integer,
	`hoa_don_id` integer,
	`mo_hinh` text NOT NULL,
	`vao` integer NOT NULL,
	`ra` integer NOT NULL,
	`ghi_nho` integer NOT NULL,
	`doc_nho` integer NOT NULL,
	`chi_phi` integer NOT NULL,
	`mat_ms` integer NOT NULL,
	`ket_qua` text NOT NULL,
	FOREIGN KEY (`hoa_don_id`) REFERENCES `hoa_don_vao`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `ai_goi_ngay` ON `ai_goi` (`ngay`);--> statement-breakpoint
CREATE INDEX `ai_goi_hoa_don` ON `ai_goi` (`hoa_don_id`);--> statement-breakpoint
CREATE TABLE `hoa_don_vao` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nguon` text NOT NULL,
	`trang_thai` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`nguoi` text NOT NULL,
	`doc` text,
	`form` text,
	`loi` text,
	`so_lan_doc` integer DEFAULT 0 NOT NULL,
	`phieu_mua_id` integer,
	`ma_chup_id` integer,
	FOREIGN KEY (`nguoi_id`) REFERENCES `nguoi_dung`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`phieu_mua_id`) REFERENCES `phieu_mua`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `hoa_don_vao_trang_thai` ON `hoa_don_vao` (`trang_thai`);--> statement-breakpoint
CREATE INDEX `hoa_don_vao_phieu` ON `hoa_don_vao` (`phieu_mua_id`);--> statement-breakpoint
CREATE TABLE `ma_chup` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bam` text NOT NULL,
	`nguoi_id` integer NOT NULL,
	`tao_luc` integer NOT NULL,
	`het_han` integer NOT NULL,
	`noi_luc` integer,
	`may` text,
	`phien_bam` text,
	FOREIGN KEY (`nguoi_id`) REFERENCES `nguoi_dung`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ma_chup_bam_unique` ON `ma_chup` (`bam`);--> statement-breakpoint
CREATE UNIQUE INDEX `ma_chup_phien_bam_unique` ON `ma_chup` (`phien_bam`);--> statement-breakpoint
ALTER TABLE `ten_hang_ncc` ADD `dvt` text;