CREATE TABLE `khoa_ky` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`cong_khai` text NOT NULL,
	`bi_mat` text,
	`nguoi_id` integer NOT NULL,
	`luc` integer NOT NULL,
	FOREIGN KEY (`nguoi_id`) REFERENCES `nguoi_dung`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `nguoi` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `tien_dem` integer;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `tien_so` integer;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `nguoi_dem` text;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `ly_do_lech` text;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `so_lan_sua` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `ban_chup` text;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `chu_ky` text;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `khoa_id` integer REFERENCES khoa_ky(id);--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `mo_luc` integer;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `mo_nguoi` text;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `mo_ly_do` text;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `mo_chu_ky` text;--> statement-breakpoint
ALTER TABLE `so_ngay` ADD `mo_khoa_id` integer REFERENCES khoa_ky(id);