CREATE TABLE `kiem_xe` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ngay` text NOT NULL,
	`nguoi` text NOT NULL,
	`may` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `kiem_xe_ngay` ON `kiem_xe` (`ngay`);--> statement-breakpoint
CREATE TABLE `kiem_xe_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kiem_xe_id` integer NOT NULL,
	`tiep_nhan_id` integer,
	`bien_so` text NOT NULL,
	`ket_qua` text NOT NULL,
	`xu_ly` text,
	`xu_ly_luc` integer,
	`xu_ly_nguoi` text,
	FOREIGN KEY (`kiem_xe_id`) REFERENCES `kiem_xe`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tiep_nhan_id`) REFERENCES `tiep_nhan`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `kiem_xe_dong_lan` ON `kiem_xe_dong` (`kiem_xe_id`);--> statement-breakpoint
CREATE TABLE `xe_ra_tam` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tiep_nhan_id` integer NOT NULL,
	`nguoi_lai` text NOT NULL,
	`ra_luc` integer NOT NULL,
	`hen_ve` text NOT NULL,
	`ve_luc` integer,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`tiep_nhan_id`) REFERENCES `tiep_nhan`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `xe_ra_tam_dang_mo` ON `xe_ra_tam` (`tiep_nhan_id`) WHERE ve_luc IS NULL;--> statement-breakpoint
CREATE INDEX `xe_ra_tam_ra_luc` ON `xe_ra_tam` (`ra_luc`);--> statement-breakpoint
ALTER TABLE `ma_chup` ADD `viec` text DEFAULT 'hoa_don' NOT NULL;--> statement-breakpoint
ALTER TABLE `tiep_nhan` ADD `nguoi_lay` text;--> statement-breakpoint
ALTER TABLE `tiep_nhan` ADD `dien_thoai_lay` text;--> statement-breakpoint
ALTER TABLE `tiep_nhan` ADD `km_ra` integer;