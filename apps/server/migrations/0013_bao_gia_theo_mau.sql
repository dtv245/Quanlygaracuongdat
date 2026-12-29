ALTER TABLE `bao_gia` ADD `dia_chi` text;--> statement-breakpoint
ALTER TABLE `bao_gia` ADD `tinh_trang` text;--> statement-breakpoint
ALTER TABLE `bao_gia_dong` ADD `phuong_an` text;--> statement-breakpoint
ALTER TABLE `bao_gia_dong` ADD `xuat_xu` text;--> statement-breakpoint
ALTER TABLE `bao_gia_dong` ADD `mien_phi` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `don_ban_dong` ADD `phuong_an` text;--> statement-breakpoint
ALTER TABLE `don_ban_dong` ADD `xuat_xu` text;--> statement-breakpoint
ALTER TABLE `don_ban_dong` ADD `mien_phi` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `mat_hang` ADD `xuat_xu` text;