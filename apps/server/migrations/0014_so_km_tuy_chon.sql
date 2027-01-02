ALTER TABLE `tiep_nhan` ALTER COLUMN `so_km` DROP NOT NULL;--> statement-breakpoint
ALTER TABLE `bao_gia` ALTER COLUMN `so_km` DROP NOT NULL;--> statement-breakpoint
ALTER TABLE `cong_no` ADD `do_sua` integer DEFAULT false NOT NULL;
