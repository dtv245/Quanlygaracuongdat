CREATE TABLE `lan_chuyen` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`nguoi` text NOT NULL,
	`ten_tep` text NOT NULL,
	`bam` text NOT NULL,
	`ngay` text NOT NULL,
	`trang_thai` text NOT NULL,
	`chung_tu` text NOT NULL,
	`tong` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `phieu_cu` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`lan_id` integer NOT NULL,
	`loai` text NOT NULL,
	`so` text NOT NULL,
	`ngay` text,
	`doi_tuong` text NOT NULL,
	`noi_dung` text NOT NULL,
	`so_tien` integer NOT NULL,
	`thanh_toan` text NOT NULL,
	`chi_tiet` text NOT NULL,
	FOREIGN KEY (`lan_id`) REFERENCES `lan_chuyen`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `phieu_cu_ngay` ON `phieu_cu` (`ngay`);