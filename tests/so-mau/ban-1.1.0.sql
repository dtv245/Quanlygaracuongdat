CREATE TABLE "__drizzle_migrations" (
				id SERIAL PRIMARY KEY,
				hash text NOT NULL,
				created_at numeric
			);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'cbc86b16e341f68e28e5fdb43b181401be1a1d77f1b3e3be36e5e2f48465f038',1798463405440);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'379b36865992dcf866a1a8a11d8ba53254c4b3bc684fcb15eeb17b67e41270ad',1798463680449);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'9e44a94c496ae76cc22fcdba30a523dc495b3ffeb725f368838b33daa82e6195',1798463680889);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'a08fe705baaa077b183078be4ad4437a0a688aa739ce265945adadbd57fed0e7',1798464971158);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'520dce663e5a77200977c3a41a1352aeb33688fa41d47e950e9298dced4c62f8',1798464971610);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'1d5c94cf9b6b0d8ad74f1276c40772304bb8c0254d3ed98fc97b8ed71d2e8e04',1798466624973);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'f1e4fe8e8776aa08198e1be081abc0e3bf51901dfd729119a3cba8b736599ea1',1798470806009);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'d251dc6983a02b9116f77b51815d04223486cc9eb09c909c59adc37725f3b75e',1798488622720);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'27e7c3de7ffa06d1935d313bd05d4aa8aeff53dad9a01e711d3b76b4e37de03c',1798491677030);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'31487df704a8c3dfddd63816e2f2ff3962ef894d92e1677889cd84f9ea792581',1798507371299);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'670a3104d2795aef0639a325f43b69883bd9ed6d54787ad6f26446da468ed3cb',1798509933761);
--
INSERT INTO "__drizzle_migrations" ("id","hash","created_at") VALUES (NULL,'7a0eb2eeeccbb56917a76f51048de9ce8d1516b27cf465c353b3b920493bb8ea',1798524661725);
--
CREATE TABLE `cai_dat` (
	`khoa` text PRIMARY KEY NOT NULL,
	`gia_tri` text NOT NULL,
	`luc` integer NOT NULL
);
--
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
--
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
--
INSERT INTO "nguoi_dung" ("id","ten","vai_tro","ten_dang_nhap","gmail","mat_khau","hoat_dong","tao_luc") VALUES (1,'Chủ gara','chu_gara','chugara','chu@example.com','',1,1798596000000);
--
INSERT INTO "nguoi_dung" ("id","ten","vai_tro","ten_dang_nhap","gmail","mat_khau","hoat_dong","tao_luc") VALUES (2,'Nguyễn Thị Hoa','ke_toan','hoakt','hoa.ke.toan@example.com','',1,1798596000000);
--
CREATE TABLE `nhap_sai` (
	`khoa` text PRIMARY KEY NOT NULL,
	`so_lan` integer NOT NULL,
	`khoa_den` integer DEFAULT 0 NOT NULL
);
--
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
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (1,1798596000000,'2026-12-30',1,'Chủ gara','Tạo tài khoản chủ gara','nguoi_dung',1,'chugara',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (2,1798596000000,'2026-12-30',1,'Chủ gara','Tạo tài khoản','nguoi_dung',2,'Nguyễn Thị Hoa, kế toán, tên đăng nhập hoakt',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (3,1798596000000,'2026-12-30',2,'Nguyễn Thị Hoa','Đăng nhập','nguoi_dung',2,'Máy tính, 127.0.0.1',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (4,1798596000000,'2026-12-30',2,'Nguyễn Thị Hoa','Thêm xe cho khách','xe',1,'A. Dũng, 89C-112.99, Toyota Vios',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (5,1798596000000,'2026-12-30',2,'Nguyễn Thị Hoa','Nhận xe','tiep_nhan',1,'TN-001, xe 89C-112.99, A. Dũng, 42.850 km, nửa bình, hẹn trả 02/01/2027, 17:00',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (6,1798596000000,'2026-12-30',2,'Nguyễn Thị Hoa','Lập báo giá','bao_gia',1,'BG-001, xe 89C-112.99, 5 hạng mục, 5.200.000 đ',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (7,1798596000000,'2026-12-30',2,'Nguyễn Thị Hoa','Gửi báo giá','bao_gia',1,'Gửi BG-001 qua Zalo',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (8,1798596000000,'2026-12-30',2,'Nguyễn Thị Hoa','Khách đồng ý báo giá','bao_gia',1,'BG-001: 4 trên 5 hạng mục, tổng duyệt 4.850.000 đ. A. Dũng xác nhận bằng gọi điện thoại lúc 30/12/2026, 08:50',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (9,1798596000000,'2026-12-30',2,'Nguyễn Thị Hoa','Xuất kho nội bộ','xuat_kho',1,'XK-001, Trần Văn Đạt nhận, xe 89C-112.99: 2 cái bả Matit trét Autowave, 0,5 lít dầu bóng 2K. Giá vốn 470.000 đ',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (10,1798618200000,'2026-12-30',2,'Nguyễn Thị Hoa','Phân công việc','bao_gia',1,'Gò nắn tai xe trước: chờ làm thành đã xong',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (11,1798618200000,'2026-12-30',2,'Nguyễn Thị Hoa','Phân công việc','bao_gia',1,'Sơn tai xe trước: chờ làm thành đã xong',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (12,1798618200000,'2026-12-30',2,'Nguyễn Thị Hoa','Lưu đơn bán','don_ban',1,'BH-001 từ BG-001, xe 89C-112.99, tổng 4.850.000 đ. Kho trừ 1 cản trước Toyota Vios, 1 đèn sương mù trái Vios',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (13,1798618200000,'2026-12-30',2,'Nguyễn Thị Hoa','Thu tiền đơn bán','don_ban',1,'BH-001: thu ngay 500.000 đ, PT-001, ghi nợ 4.350.000 đ',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (14,1798618800000,'2026-12-30',2,'Nguyễn Thị Hoa','Giao xe','don_ban',1,'BH-001, xe 89C-112.99 giao A. Dũng lúc 15:20 ngày 30/12/2026, 42.855 km. Bảo hành sơn tai xe trước đến 30/06/2027, đèn sương mù trái Vios đến 30/03/2027',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (15,1798618800000,'2026-12-30',2,'Nguyễn Thị Hoa','Thêm khách và xe','xe',2,'A. Hùng, 99A-318.20, Toyota Camry',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (16,1798618800000,'2026-12-30',2,'Nguyễn Thị Hoa','Nhận xe','tiep_nhan',2,'TN-002, xe 99A-318.20, A. Hùng, 70.100 km, nửa bình, hẹn trả 02/01/2027, 17:00',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (17,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Trả xe','tiep_nhan',2,'TN-002 đóng lại, xe rời danh sách đang làm','Khách không sửa nữa');
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (18,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Thêm khách và xe','xe',3,'A. Thắng, 89A-345.67, Toyota Vios',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (19,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Nhận xe','tiep_nhan',3,'TN-003, xe 89A-345.67, A. Thắng, 30.000 km, nửa bình, hẹn trả 02/01/2027, 17:00',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (20,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Lập báo giá','bao_gia',2,'BG-002, xe 89A-345.67, 3 hạng mục, 3.080.850 đ',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (21,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Gửi báo giá','bao_gia',2,'Gửi BG-002 qua Zalo',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (22,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Thêm khách và xe','xe',4,'C. Lan, 89A-204.55, Honda City',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (23,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Nhận xe','tiep_nhan',4,'TN-004, xe 89A-204.55, C. Lan, 35.400 km, nửa bình, hẹn trả 02/01/2027, 17:00',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (24,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Lập báo giá','bao_gia',3,'BG-003, xe 89A-204.55, 2 hạng mục, 1.490.000 đ',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (25,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Gửi báo giá','bao_gia',3,'Gửi BG-003 qua Zalo',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (26,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Khách đồng ý báo giá','bao_gia',3,'BG-003: 2 trên 2 hạng mục, tổng duyệt 1.490.000 đ. C. Lan xác nhận bằng gọi điện thoại lúc 30/12/2026, 15:55',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (27,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Phân công việc','bao_gia',3,'Gò nắn cản sau: chờ làm thành đang làm',NULL);
--
INSERT INTO "nhat_ky" ("id","luc","ngay","nguoi_id","nguoi","viec","loai","doi_tuong_id","truoc_sau","ly_do") VALUES (28,1798621200000,'2026-12-30',2,'Nguyễn Thị Hoa','Lưu đơn bán','don_ban',2,'BH-002, Anh Phúc, tổng 390.000 đ. Kho trừ 2 bả Matit trét Autowave. Thu 100.000 đ vào Tiền mặt, ghi nợ 290.000 đ đến 10/01/2027',NULL);
--
CREATE TABLE `phien` (
	`bam` text PRIMARY KEY NOT NULL,
	`nguoi_id` integer NOT NULL,
	`may` text DEFAULT '' NOT NULL,
	`tao_luc` integer NOT NULL,
	`dung_luc` integer NOT NULL,
	FOREIGN KEY (`nguoi_id`) REFERENCES `nguoi_dung`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `so_chung_tu` (
	`loai` text PRIMARY KEY NOT NULL,
	`tiep_theo` integer NOT NULL
);
--
INSERT INTO "so_chung_tu" ("loai","tiep_theo") VALUES ('TN',5);
--
INSERT INTO "so_chung_tu" ("loai","tiep_theo") VALUES ('BG',4);
--
INSERT INTO "so_chung_tu" ("loai","tiep_theo") VALUES ('XK',2);
--
INSERT INTO "so_chung_tu" ("loai","tiep_theo") VALUES ('BH',3);
--
INSERT INTO "so_chung_tu" ("loai","tiep_theo") VALUES ('PT',3);
--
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
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (1,'anh1.jpg','image/jpeg',10,'ma1','tiep_nhan',1,'truoc',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (2,'anh2.jpg','image/jpeg',10,'ma2','tiep_nhan',1,'sau',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (3,'anh3.jpg','image/jpeg',10,'ma3','tiep_nhan',1,'trai',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (4,'anh4.jpg','image/jpeg',10,'ma4','tiep_nhan',1,'phai',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (5,'anh5.jpg','image/jpeg',10,'ma5','bao_gia',1,'hong',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (6,'anh6.jpg','image/jpeg',10,'ma6','giao_xe',1,'ky_giao',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (7,'anh7.jpg','image/jpeg',10,'ma7','tiep_nhan',2,'truoc',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (8,'anh8.jpg','image/jpeg',10,'ma8','tiep_nhan',2,'sau',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (9,'anh9.jpg','image/jpeg',10,'ma9','tiep_nhan',2,'trai',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (10,'anh10.jpg','image/jpeg',10,'ma10','tiep_nhan',2,'phai',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (11,'anh11.jpg','image/jpeg',10,'ma11','tiep_nhan',3,'truoc',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (12,'anh12.jpg','image/jpeg',10,'ma12','tiep_nhan',3,'sau',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (13,'anh13.jpg','image/jpeg',10,'ma13','tiep_nhan',3,'trai',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (14,'anh14.jpg','image/jpeg',10,'ma14','tiep_nhan',3,'phai',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (15,'anh15.jpg','image/jpeg',10,'ma15','tiep_nhan',4,'truoc',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (16,'anh16.jpg','image/jpeg',10,'ma16','tiep_nhan',4,'sau',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (17,'anh17.jpg','image/jpeg',10,'ma17','tiep_nhan',4,'trai',1,0);
--
INSERT INTO "tep_dinh_kem" ("id","ten","kieu","kich_thuoc","bam","loai","doi_tuong_id","nhom","nguoi_id","luc") VALUES (18,'anh18.jpg','image/jpeg',10,'ma18','tiep_nhan',4,'phai',1,0);
--
CREATE TABLE `yeu_cau_da_lam` (
	`khoa` text PRIMARY KEY NOT NULL,
	`nguoi_id` integer NOT NULL,
	`duong` text NOT NULL,
	`ket_qua` text,
	`luc` integer NOT NULL
);
--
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
--
CREATE TABLE `ban_nhap` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`loai` text NOT NULL,
	`ten` text NOT NULL,
	`ngay` text NOT NULL,
	`du_lieu` text NOT NULL,
	`nguoi_id` integer NOT NULL,
	`nguoi` text NOT NULL,
	`luc` integer NOT NULL
);
--
CREATE TABLE `chu_xe` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`xe_id` integer NOT NULL,
	`khach_id` integer NOT NULL,
	`tu_ngay` text NOT NULL,
	`den_ngay` text,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action
);
--
INSERT INTO "chu_xe" ("id","xe_id","khach_id","tu_ngay","den_ngay") VALUES (1,1,1,'2026-12-30',NULL);
--
INSERT INTO "chu_xe" ("id","xe_id","khach_id","tu_ngay","den_ngay") VALUES (2,2,3,'2026-12-30',NULL);
--
INSERT INTO "chu_xe" ("id","xe_id","khach_id","tu_ngay","den_ngay") VALUES (3,3,4,'2026-12-30',NULL);
--
INSERT INTO "chu_xe" ("id","xe_id","khach_id","tu_ngay","den_ngay") VALUES (4,4,5,'2026-12-30',NULL);
--
CREATE TABLE `chuyen_quy` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`tu_quy_id` integer NOT NULL,
	`den_quy_id` integer NOT NULL,
	`so_tien` integer NOT NULL,
	`phi` integer DEFAULT 0 NOT NULL,
	`ly_do` text NOT NULL,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	FOREIGN KEY (`tu_quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`den_quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `cong_no` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ngay` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`ct_loai` text NOT NULL,
	`ct_id` integer NOT NULL,
	`ct_so` text NOT NULL,
	`dien_giai` text NOT NULL,
	`xe_id` integer,
	`bao_gia_id` integer,
	`dao_cua` integer,
	`khoan_id` integer NOT NULL,
	`so_tien` integer NOT NULL,
	`loai` text NOT NULL,
	FOREIGN KEY (`khoan_id`) REFERENCES `khoan_no`(`id`) ON UPDATE no action ON DELETE no action
);
--
INSERT INTO "cong_no" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","khoan_id","so_tien","loai") VALUES (1,'2026-12-30',1798618200000,2,'don_ban',1,'BH-001','Bán cho A. Dũng, xe 89C-112.99',1,1,NULL,1,500000,'ban');
--
INSERT INTO "cong_no" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","khoan_id","so_tien","loai") VALUES (2,'2026-12-30',1798618200000,2,'don_ban',1,'BH-001','Bán cho A. Dũng, xe 89C-112.99',1,1,NULL,2,4350000,'ban');
--
INSERT INTO "cong_no" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","khoan_id","so_tien","loai") VALUES (3,'2026-12-30',1798618200000,2,'don_ban',1,'BH-001','Thu tiền đơn BH-001',1,1,NULL,1,-500000,'thu');
--
INSERT INTO "cong_no" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","khoan_id","so_tien","loai") VALUES (4,'2026-12-30',1798621200000,2,'don_ban',2,'BH-002','Bán cho Anh Phúc',NULL,NULL,NULL,3,390000,'ban');
--
INSERT INTO "cong_no" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","khoan_id","so_tien","loai") VALUES (5,'2026-12-30',1798621200000,2,'don_ban',2,'BH-002','Bán cho Anh Phúc',NULL,NULL,NULL,3,-100000,'thu');
--
CREATE TABLE `cong_tho` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`nhom` text NOT NULL,
	`don_gia` integer NOT NULL,
	`bao_hanh_thang` integer DEFAULT 0 NOT NULL,
	`hoat_dong` integer DEFAULT true NOT NULL
);
--
CREATE TABLE `don_vi_quy_doi` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`dvt_mua` text NOT NULL,
	`he_so` integer NOT NULL,
	`gia_mua` integer NOT NULL,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `dong_xe` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL
);
--
INSERT INTO "dong_xe" ("id","ten") VALUES (1,'Toyota Vios');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (2,'Toyota Innova');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (3,'Toyota Fortuner');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (4,'Toyota Corolla Altis');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (5,'Toyota Camry');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (6,'Honda City');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (7,'Honda Civic');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (8,'Honda CR-V');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (9,'Mazda 3');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (10,'Mazda CX-5');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (11,'Hyundai Accent');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (12,'Hyundai Grand i10');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (13,'Hyundai Santa Fe');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (14,'Hyundai Tucson');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (15,'Kia Morning');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (16,'Kia Cerato');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (17,'Kia Seltos');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (18,'Ford Ranger');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (19,'Ford Everest');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (20,'Ford Transit');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (21,'Mitsubishi Xpander');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (22,'Mitsubishi Triton');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (23,'VinFast Fadil');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (24,'VinFast VF 5');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (25,'Chevrolet Spark');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (26,'Suzuki Swift');
--
INSERT INTO "dong_xe" ("id","ten") VALUES (27,'Isuzu D-Max');
--
CREATE TABLE `giu_hang` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bao_gia_id` integer NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`so_luong` integer NOT NULL,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--
INSERT INTO "giu_hang" ("id","bao_gia_id","mat_hang_id","so_luong") VALUES (3,3,2,1000);
--
CREATE TABLE `goi_mau` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`dong_xe` text,
	`nhac_km` integer,
	`hoat_dong` integer DEFAULT true NOT NULL
);
--
CREATE TABLE `goi_mau_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`goi_id` integer NOT NULL,
	`loai` text NOT NULL,
	`cong_tho_id` integer,
	`mat_hang_id` integer,
	`ten` text NOT NULL,
	`so_luong` integer NOT NULL,
	`don_gia` integer NOT NULL,
	FOREIGN KEY (`goi_id`) REFERENCES `goi_mau`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cong_tho_id`) REFERENCES `cong_tho`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `khach` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`dien_thoai` text,
	`loai` text NOT NULL,
	`cong_ty_bh_id` integer,
	`dia_chi` text,
	`ma_so_thue` text,
	`ghi_chu` text,
	`gop_vao_id` integer,
	`hoat_dong` integer DEFAULT true NOT NULL,
	`tao_luc` integer NOT NULL
, `giay_to` text);
--
INSERT INTO "khach" ("id","ten","dien_thoai","loai","cong_ty_bh_id","dia_chi","ma_so_thue","ghi_chu","gop_vao_id","hoat_dong","tao_luc","giay_to") VALUES (1,'A. Dũng','0900000112','le',NULL,NULL,NULL,NULL,NULL,1,0,NULL);
--
INSERT INTO "khach" ("id","ten","dien_thoai","loai","cong_ty_bh_id","dia_chi","ma_so_thue","ghi_chu","gop_vao_id","hoat_dong","tao_luc","giay_to") VALUES (2,'Bảo Việt Hưng Yên',NULL,'cong_ty_bh',NULL,NULL,NULL,NULL,NULL,1,0,NULL);
--
INSERT INTO "khach" ("id","ten","dien_thoai","loai","cong_ty_bh_id","dia_chi","ma_so_thue","ghi_chu","gop_vao_id","hoat_dong","tao_luc","giay_to") VALUES (3,'A. Hùng','0900000320','le',NULL,NULL,NULL,NULL,NULL,1,1798618800000,NULL);
--
INSERT INTO "khach" ("id","ten","dien_thoai","loai","cong_ty_bh_id","dia_chi","ma_so_thue","ghi_chu","gop_vao_id","hoat_dong","tao_luc","giay_to") VALUES (4,'A. Thắng','0900000345','le',NULL,NULL,NULL,NULL,NULL,1,1798621200000,NULL);
--
INSERT INTO "khach" ("id","ten","dien_thoai","loai","cong_ty_bh_id","dia_chi","ma_so_thue","ghi_chu","gop_vao_id","hoat_dong","tao_luc","giay_to") VALUES (5,'C. Lan','0900000455','le',NULL,NULL,NULL,NULL,NULL,1,1798621200000,NULL);
--
INSERT INTO "khach" ("id","ten","dien_thoai","loai","cong_ty_bh_id","dia_chi","ma_so_thue","ghi_chu","gop_vao_id","hoat_dong","tao_luc","giay_to") VALUES (6,'Anh Phúc','0900000108','le',NULL,NULL,NULL,NULL,NULL,1,0,NULL);
--
CREATE TABLE `khoan_no` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`khach_id` integer,
	`ncc_id` integer,
	`nhan_vien_id` integer,
	`goc_loai` text NOT NULL,
	`goc_id` integer NOT NULL,
	`goc_so` text NOT NULL,
	`ngay` text NOT NULL,
	`han_tra` text,
	`xe_id` integer,
	`dien_giai` text DEFAULT '' NOT NULL,
	`luc` integer NOT NULL,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ncc_id`) REFERENCES `nha_cung_cap`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action
);
--
INSERT INTO "khoan_no" ("id","so","khach_id","ncc_id","nhan_vien_id","goc_loai","goc_id","goc_so","ngay","han_tra","xe_id","dien_giai","luc") VALUES (1,'phai_thu',1,NULL,NULL,'don_ban',1,'BH-001','2026-12-30',NULL,1,'Đơn bán BH-001',1798618200000);
--
INSERT INTO "khoan_no" ("id","so","khach_id","ncc_id","nhan_vien_id","goc_loai","goc_id","goc_so","ngay","han_tra","xe_id","dien_giai","luc") VALUES (2,'phai_thu',2,NULL,NULL,'don_ban',1,'BH-001','2026-12-30','2027-01-15',1,'Đơn bán BH-001',1798618200000);
--
INSERT INTO "khoan_no" ("id","so","khach_id","ncc_id","nhan_vien_id","goc_loai","goc_id","goc_so","ngay","han_tra","xe_id","dien_giai","luc") VALUES (3,'phai_thu',6,NULL,NULL,'don_ban',2,'BH-002','2026-12-30','2027-01-10',NULL,'Đơn bán BH-002',1798621200000);
--
CREATE TABLE `mat_hang` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ma` text NOT NULL,
	`ten` text NOT NULL,
	`kho` text NOT NULL,
	`dvt` text NOT NULL,
	`gia_von` integer NOT NULL,
	`gia_von_dau` integer NOT NULL,
	`gia_ban` integer NOT NULL,
	`ton_toi_thieu` integer,
	`vi_tri` text,
	`hoat_dong` integer DEFAULT true NOT NULL,
	`tao_luc` integer NOT NULL
);
--
INSERT INTO "mat_hang" ("id","ma","ten","kho","dvt","gia_von","gia_von_dau","gia_ban","ton_toi_thieu","vi_tri","hoat_dong","tao_luc") VALUES (1,'PT-01','Cản trước Toyota Vios','phu_tung','Cái',1250000,1250000,1800000,NULL,NULL,1,0);
--
INSERT INTO "mat_hang" ("id","ma","ten","kho","dvt","gia_von","gia_von_dau","gia_ban","ton_toi_thieu","vi_tri","hoat_dong","tao_luc") VALUES (2,'PT-11','Đèn sương mù trái Vios','phu_tung','Cái',620000,620000,950000,NULL,NULL,1,0);
--
INSERT INTO "mat_hang" ("id","ma","ten","kho","dvt","gia_von","gia_von_dau","gia_ban","ton_toi_thieu","vi_tri","hoat_dong","tao_luc") VALUES (3,'SN-02','Bả Matit trét Autowave','son_go','Cái',150000,150000,195000,NULL,NULL,1,0);
--
INSERT INTO "mat_hang" ("id","ma","ten","kho","dvt","gia_von","gia_von_dau","gia_ban","ton_toi_thieu","vi_tri","hoat_dong","tao_luc") VALUES (4,'SN-04','Dầu bóng 2K','son_go','Lít',340000,340000,442000,NULL,NULL,1,0);
--
CREATE TABLE `nha_cung_cap` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`ma_so_thue` text,
	`dien_thoai` text NOT NULL,
	`email` text,
	`nhom_hang` text NOT NULL,
	`so_ngay_no` integer NOT NULL,
	`han_muc_no` integer,
	`ngan_hang` text,
	`so_tai_khoan` text,
	`hoat_dong` integer DEFAULT true NOT NULL,
	`tao_luc` integer NOT NULL
);
--
INSERT INTO "nha_cung_cap" ("id","ten","ma_so_thue","dien_thoai","email","nhom_hang","so_ngay_no","han_muc_no","ngan_hang","so_tai_khoan","hoat_dong","tao_luc") VALUES (1,'Phụ Tùng Hùng Phát',NULL,'0900000201',NULL,'[]',30,NULL,NULL,NULL,1,0);
--
INSERT INTO "nha_cung_cap" ("id","ten","ma_so_thue","dien_thoai","email","nhom_hang","so_ngay_no","han_muc_no","ngan_hang","so_tai_khoan","hoat_dong","tao_luc") VALUES (2,'NPP Sơn PPG Chính Hãng',NULL,'0900000201',NULL,'[]',30,NULL,NULL,NULL,1,0);
--
CREATE TABLE `nhom_thu_chi` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ma` text,
	`ten` text NOT NULL,
	`chieu` text NOT NULL,
	`muc_bao_cao` text NOT NULL,
	`vi_du` text,
	`hoat_dong` integer DEFAULT true NOT NULL
);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (1,'tra_ncc','Trả nhà cung cấp','chi','khong',NULL,1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (2,'luong','Lương và ứng lương','chi','khong',NULL,1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (3,'hoan_tien','Hoàn tiền cho khách','chi','khong',NULL,1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (4,'khach_tra','Khách trả tiền đơn','thu','khong',NULL,1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (5,'thu_no','Thu khoản nợ cũ','thu','khong',NULL,1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (6,'dat_coc','Khách đặt cọc','thu','khong',NULL,1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (7,'ncc_hoan','Nhà cung cấp trả lại tiền','thu','khong',NULL,1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (8,NULL,'Mặt bằng','chi','chi_phi','Tiền thuê nhà xưởng',1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (9,NULL,'Điện, nước','chi','chi_phi','Tiền điện xưởng, tiền nước',1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (10,NULL,'Ăn uống','chi','chi_phi','Tiền cơm thợ, nước uống',1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (11,NULL,'Vật tư tiêu hao','chi','chi_phi','Giấy ráp, băng dính, găng tay',1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (12,NULL,'Sửa máy, dụng cụ','chi','chi_phi','Sửa máy nén khí, mua đồ nghề',1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (13,NULL,'Internet, điện thoại','chi','chi_phi','Tiền mạng, thẻ điện thoại',1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (14,'phi_ngan_hang','Phí ngân hàng','chi','chi_phi','Phí chuyển khoản, phí duy trì tài khoản',1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (15,'chi_khac','Chi khác','chi','chi_phi',NULL,1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (16,NULL,'Bán phế liệu','thu','thu_khac','Bán sắt vụn, cản cũ, vỏ kim loại',1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (17,NULL,'Lãi ngân hàng','thu','thu_khac',NULL,1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (18,'thu_khac','Thu khác','thu','thu_khac',NULL,1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (19,NULL,'Vay','thu','khong','Vay ngân hàng, vay người quen',1);
--
INSERT INTO "nhom_thu_chi" ("id","ma","ten","chieu","muc_bao_cao","vi_du","hoat_dong") VALUES (20,NULL,'Góp vốn','thu','khong','Chủ gara bỏ thêm tiền',1);
--
CREATE TABLE `phieu_thu_chi` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`chieu` text NOT NULL,
	`ngay` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`quy_id` integer NOT NULL,
	`so_tien` integer NOT NULL,
	`nhom_id` integer NOT NULL,
	`doi_tuong` text,
	`dien_giai` text NOT NULL,
	`ma_giao_dich` text,
	`nguon_loai` text NOT NULL,
	`nguon_id` integer NOT NULL,
	`nguon_so` text NOT NULL,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text, `dinh_ky_id` integer REFERENCES khoan_dinh_ky(id), `ky` text,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nhom_id`) REFERENCES `nhom_thu_chi`(`id`) ON UPDATE no action ON DELETE no action
);
--
INSERT INTO "phieu_thu_chi" ("id","so","chieu","ngay","luc","nguoi_id","quy_id","so_tien","nhom_id","doi_tuong","dien_giai","ma_giao_dich","nguon_loai","nguon_id","nguon_so","trang_thai","huy_luc","huy_nguoi","huy_ly_do","dinh_ky_id","ky") VALUES (1,'PT-001','thu','2026-12-30',1798618200000,2,1,500000,4,'A. Dũng','A. Dũng trả tiền đơn BH-001',NULL,'don_ban',1,'BH-001','da_ghi',NULL,NULL,NULL,NULL,NULL);
--
INSERT INTO "phieu_thu_chi" ("id","so","chieu","ngay","luc","nguoi_id","quy_id","so_tien","nhom_id","doi_tuong","dien_giai","ma_giao_dich","nguon_loai","nguon_id","nguon_so","trang_thai","huy_luc","huy_nguoi","huy_ly_do","dinh_ky_id","ky") VALUES (2,'PT-002','thu','2026-12-30',1798621200000,2,1,100000,4,'Anh Phúc','Anh Phúc trả tiền đơn BH-002',NULL,'don_ban',2,'BH-002','da_ghi',NULL,NULL,NULL,NULL,NULL);
--
CREATE TABLE `quy` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`loai` text NOT NULL,
	`ngan_hang` text,
	`so_tai_khoan` text,
	`chu_tai_khoan` text,
	`hoat_dong` integer DEFAULT true NOT NULL
);
--
INSERT INTO "quy" ("id","ten","loai","ngan_hang","so_tai_khoan","chu_tai_khoan","hoat_dong") VALUES (1,'Tiền mặt','tien_mat',NULL,NULL,NULL,1);
--
INSERT INTO "quy" ("id","ten","loai","ngan_hang","so_tai_khoan","chu_tai_khoan","hoat_dong") VALUES (2,'Vietcombank','ngan_hang',NULL,NULL,NULL,1);
--
CREATE TABLE `so_ngay` (
	`ngay` text PRIMARY KEY NOT NULL,
	`trang_thai` text NOT NULL,
	`luc` integer NOT NULL
, `nguoi` text DEFAULT '' NOT NULL, `tien_dem` integer, `tien_so` integer, `nguoi_dem` text, `ly_do_lech` text, `so_lan_sua` integer DEFAULT 0 NOT NULL, `ban_chup` text, `chu_ky` text, `khoa_id` integer REFERENCES khoa_ky(id), `mo_luc` integer, `mo_nguoi` text, `mo_ly_do` text, `mo_chu_ky` text, `mo_khoa_id` integer REFERENCES khoa_ky(id));
--
CREATE TABLE `so_quy` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ngay` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`ct_loai` text NOT NULL,
	`ct_id` integer NOT NULL,
	`ct_so` text NOT NULL,
	`dien_giai` text NOT NULL,
	`xe_id` integer,
	`bao_gia_id` integer,
	`dao_cua` integer,
	`quy_id` integer NOT NULL,
	`so_tien` integer NOT NULL,
	`phieu_id` integer,
	`nhom_id` integer,
	`muc_bao_cao` text NOT NULL, `do_sua` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`phieu_id`) REFERENCES `phieu_thu_chi`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nhom_id`) REFERENCES `nhom_thu_chi`(`id`) ON UPDATE no action ON DELETE no action
);
--
INSERT INTO "so_quy" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","quy_id","so_tien","phieu_id","nhom_id","muc_bao_cao","do_sua") VALUES (1,'2026-12-01',1798596000000,1,'dau_ky',1001,'Số dư đầu','Số dư ban đầu',NULL,NULL,NULL,1,25811000,NULL,NULL,'khong',0);
--
INSERT INTO "so_quy" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","quy_id","so_tien","phieu_id","nhom_id","muc_bao_cao","do_sua") VALUES (2,'2026-12-01',1798596000000,1,'dau_ky',1001,'Số dư đầu','Số dư ban đầu',NULL,NULL,NULL,2,96200000,NULL,NULL,'khong',0);
--
INSERT INTO "so_quy" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","quy_id","so_tien","phieu_id","nhom_id","muc_bao_cao","do_sua") VALUES (3,'2026-12-30',1798618200000,2,'don_ban',1,'BH-001','A. Dũng trả tiền đơn BH-001',1,1,NULL,1,500000,1,4,'khong',0);
--
INSERT INTO "so_quy" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","quy_id","so_tien","phieu_id","nhom_id","muc_bao_cao","do_sua") VALUES (4,'2026-12-30',1798621200000,2,'don_ban',2,'BH-002','Anh Phúc trả tiền đơn BH-002',NULL,NULL,NULL,1,100000,2,4,'khong',0);
--
CREATE TABLE `ten_hang_ncc` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ncc_id` integer NOT NULL,
	`ten` text NOT NULL,
	`ten_tim` text NOT NULL,
	`mat_hang_id` integer NOT NULL, `dvt` text,
	FOREIGN KEY (`ncc_id`) REFERENCES `nha_cung_cap`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `the_kho` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ngay` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`ct_loai` text NOT NULL,
	`ct_id` integer NOT NULL,
	`ct_so` text NOT NULL,
	`dien_giai` text NOT NULL,
	`xe_id` integer,
	`bao_gia_id` integer,
	`dao_cua` integer,
	`mat_hang_id` integer NOT NULL,
	`kho` text NOT NULL,
	`so_luong` integer NOT NULL,
	`gia_von` integer NOT NULL,
	`gia_tri` integer NOT NULL,
	`loai` text NOT NULL,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--
INSERT INTO "the_kho" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","mat_hang_id","kho","so_luong","gia_von","gia_tri","loai") VALUES (1,'2026-12-01',1798596000000,1,'dau_ky',1002,'Tồn đầu','Tồn ban đầu',NULL,NULL,NULL,1,'phu_tung',3000,1250000,3750000,'dau_ky');
--
INSERT INTO "the_kho" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","mat_hang_id","kho","so_luong","gia_von","gia_tri","loai") VALUES (2,'2026-12-01',1798596000000,1,'dau_ky',1002,'Tồn đầu','Tồn ban đầu',NULL,NULL,NULL,2,'phu_tung',2000,620000,1240000,'dau_ky');
--
INSERT INTO "the_kho" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","mat_hang_id","kho","so_luong","gia_von","gia_tri","loai") VALUES (3,'2026-12-01',1798596000000,1,'dau_ky',1002,'Tồn đầu','Tồn ban đầu',NULL,NULL,NULL,3,'son_go',8000,150000,1200000,'dau_ky');
--
INSERT INTO "the_kho" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","mat_hang_id","kho","so_luong","gia_von","gia_tri","loai") VALUES (4,'2026-12-01',1798596000000,1,'dau_ky',1002,'Tồn đầu','Tồn ban đầu',NULL,NULL,NULL,4,'son_go',2000,340000,680000,'dau_ky');
--
INSERT INTO "the_kho" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","mat_hang_id","kho","so_luong","gia_von","gia_tri","loai") VALUES (5,'2026-12-30',1798596000000,2,'xuat_kho',1,'XK-001','Xuất cho Trần Văn Đạt, xe 89C-112.99',1,1,NULL,3,'son_go',-2000,150000,-300000,'xuat_xuong');
--
INSERT INTO "the_kho" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","mat_hang_id","kho","so_luong","gia_von","gia_tri","loai") VALUES (6,'2026-12-30',1798596000000,2,'xuat_kho',1,'XK-001','Xuất cho Trần Văn Đạt, xe 89C-112.99',1,1,NULL,4,'son_go',-500,340000,-170000,'xuat_xuong');
--
INSERT INTO "the_kho" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","mat_hang_id","kho","so_luong","gia_von","gia_tri","loai") VALUES (7,'2026-12-30',1798618200000,2,'don_ban',1,'BH-001','Bán cho A. Dũng, xe 89C-112.99',1,1,NULL,1,'phu_tung',-1000,1250000,-1250000,'ban');
--
INSERT INTO "the_kho" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","mat_hang_id","kho","so_luong","gia_von","gia_tri","loai") VALUES (8,'2026-12-30',1798618200000,2,'don_ban',1,'BH-001','Bán cho A. Dũng, xe 89C-112.99',1,1,NULL,2,'phu_tung',-1000,620000,-620000,'ban');
--
INSERT INTO "the_kho" ("id","ngay","luc","nguoi_id","ct_loai","ct_id","ct_so","dien_giai","xe_id","bao_gia_id","dao_cua","mat_hang_id","kho","so_luong","gia_von","gia_tri","loai") VALUES (9,'2026-12-30',1798621200000,2,'don_ban',2,'BH-002','Bán cho Anh Phúc',NULL,NULL,NULL,3,'son_go',-2000,150000,-300000,'ban');
--
CREATE TABLE `xe` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bien_so` text NOT NULL,
	`dong_xe` text NOT NULL,
	`nam_sx` integer,
	`so_khung` text,
	`khach_id` integer NOT NULL,
	`so_km` integer,
	`bao_duong_km` integer,
	`tao_luc` integer NOT NULL,
	FOREIGN KEY (`khach_id`) REFERENCES `khach`(`id`) ON UPDATE no action ON DELETE no action
);
--
INSERT INTO "xe" ("id","bien_so","dong_xe","nam_sx","so_khung","khach_id","so_km","bao_duong_km","tao_luc") VALUES (1,'89C-112.99','Toyota Vios',NULL,NULL,1,42855,NULL,1798596000000);
--
INSERT INTO "xe" ("id","bien_so","dong_xe","nam_sx","so_khung","khach_id","so_km","bao_duong_km","tao_luc") VALUES (2,'99A-318.20','Toyota Camry',NULL,NULL,3,70100,NULL,1798618800000);
--
INSERT INTO "xe" ("id","bien_so","dong_xe","nam_sx","so_khung","khach_id","so_km","bao_duong_km","tao_luc") VALUES (3,'89A-345.67','Toyota Vios',NULL,NULL,4,30000,NULL,1798621200000);
--
INSERT INTO "xe" ("id","bien_so","dong_xe","nam_sx","so_khung","khach_id","so_km","bao_duong_km","tao_luc") VALUES (4,'89A-204.55','Honda City',NULL,NULL,5,35400,NULL,1798621200000);
--
CREATE TABLE `chuyen_kho` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`tu_kho` text NOT NULL,
	`den_kho` text NOT NULL,
	`so_luong` integer NOT NULL,
	`nguoi_chuyen_id` integer NOT NULL,
	`ghi_chu` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nguoi_chuyen_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `gia_ban` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`gia` integer NOT NULL,
	`tu_ngay` text NOT NULL,
	`ly_do` text,
	`nguoi_id` integer NOT NULL,
	`luc` integer NOT NULL,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `kiem_ke` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`kho` text NOT NULL,
	`ngay` text NOT NULL,
	`nguoi_dem_id` integer NOT NULL,
	`an_so` integer NOT NULL,
	`trang_thai` text DEFAULT 'dang_dem' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`gui_luc` integer,
	`duyet_luc` integer,
	`nguoi_duyet` text,
	FOREIGN KEY (`nguoi_dem_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `kiem_ke_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`kiem_ke_id` integer NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`kho` text NOT NULL,
	`tren_so` integer,
	`dem_duoc` integer,
	`ly_do` text,
	`gia_von` integer,
	FOREIGN KEY (`kiem_ke_id`) REFERENCES `kiem_ke`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `muc_luong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nhan_vien_id` integer NOT NULL,
	`tu_thang` text NOT NULL,
	`so_tien` integer NOT NULL,
	FOREIGN KEY (`nhan_vien_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `nhan_hang` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`phieu_mua_id` integer NOT NULL,
	`ngay` text NOT NULL,
	`nguoi_nhan_id` integer,
	`nguoi_giao` text,
	`xu_ly_loi` text,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`phieu_mua_id`) REFERENCES `phieu_mua`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nguoi_nhan_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `nhan_hang_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nhan_hang_id` integer NOT NULL,
	`phieu_mua_dong_id` integer NOT NULL,
	`thuc_nhan` integer NOT NULL,
	`loi` integer DEFAULT 0 NOT NULL,
	`loi_gi` text,
	`vao_kho` integer NOT NULL,
	`hang_doi` integer DEFAULT 0 NOT NULL,
	`don_gia` integer NOT NULL,
	`thanh_tien` integer NOT NULL,
	FOREIGN KEY (`nhan_hang_id`) REFERENCES `nhan_hang`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`phieu_mua_dong_id`) REFERENCES `phieu_mua_dong`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `nhan_vien` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`dien_thoai` text,
	`vi_tri` text,
	`ngay_vao` text,
	`nhan_qua` text DEFAULT 'tien_mat' NOT NULL,
	`hoat_dong` integer DEFAULT true NOT NULL,
	`tao_luc` integer NOT NULL
, `ngay_nghi` text);
--
INSERT INTO "nhan_vien" ("id","ten","dien_thoai","vi_tri","ngay_vao","nhan_qua","hoat_dong","tao_luc","ngay_nghi") VALUES (1,'Nguyễn Thị Hoa',NULL,'Kế toán',NULL,'tien_mat',1,0,NULL);
--
INSERT INTO "nhan_vien" ("id","ten","dien_thoai","vi_tri","ngay_vao","nhan_qua","hoat_dong","tao_luc","ngay_nghi") VALUES (2,'Nguyễn Văn Cường',NULL,'Thợ gò',NULL,'tien_mat',1,0,NULL);
--
INSERT INTO "nhan_vien" ("id","ten","dien_thoai","vi_tri","ngay_vao","nhan_qua","hoat_dong","tao_luc","ngay_nghi") VALUES (3,'Trần Văn Đạt',NULL,'Thợ sơn',NULL,'tien_mat',1,0,NULL);
--
INSERT INTO "nhan_vien" ("id","ten","dien_thoai","vi_tri","ngay_vao","nhan_qua","hoat_dong","tao_luc","ngay_nghi") VALUES (4,'Đỗ Quang Minh',NULL,'Thợ điện',NULL,'tien_mat',1,0,NULL);
--
CREATE TABLE `phieu_mua` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ncc_id` integer NOT NULL,
	`ngay_dat` text NOT NULL,
	`hen_giao` text NOT NULL,
	`nguoi_dat_id` integer,
	`ky_hieu` text,
	`so_hoa_don` text,
	`ngay_hoa_don` text,
	`cach_tra` text NOT NULL,
	`quy_id` integer,
	`han_tra` text,
	`van_chuyen` integer DEFAULT 0 NOT NULL,
	`ghi_chu` text,
	`trang_thai` text DEFAULT 'cho_giao' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`ncc_id`) REFERENCES `nha_cung_cap`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nguoi_dat_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `phieu_mua_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`phieu_mua_id` integer NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`dvt` text NOT NULL,
	`he_so` integer NOT NULL,
	`so_luong` integer NOT NULL,
	`don_gia` integer NOT NULL,
	`giam` integer DEFAULT 0 NOT NULL,
	`so_luong_bo` integer DEFAULT 0 NOT NULL,
	`bao_gia_id` integer,
	FOREIGN KEY (`phieu_mua_id`) REFERENCES `phieu_mua`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `tra_ncc` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`phieu_mua_id` integer NOT NULL,
	`phieu_mua_dong_id` integer NOT NULL,
	`ngay` text NOT NULL,
	`so_luong` integer NOT NULL,
	`ly_do` text NOT NULL,
	`cach_xu_ly` text NOT NULL,
	`quy_id` integer,
	`so_tien` integer NOT NULL,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`phieu_mua_id`) REFERENCES `phieu_mua`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`phieu_mua_dong_id`) REFERENCES `phieu_mua_dong`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`quy_id`) REFERENCES `quy`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `tra_xuong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`xuat_kho_id` integer NOT NULL,
	`xuat_kho_dong_id` integer NOT NULL,
	`so_luong` integer NOT NULL,
	`tinh_trang` text NOT NULL,
	`nguoi_tra_id` integer NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	FOREIGN KEY (`xuat_kho_id`) REFERENCES `xuat_kho`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`xuat_kho_dong_id`) REFERENCES `xuat_kho_dong`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nguoi_tra_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action
);
--
CREATE TABLE `xuat_kho` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`so` text NOT NULL,
	`ngay` text NOT NULL,
	`nguoi_nhan_id` integer NOT NULL,
	`xe_id` integer,
	`bao_gia_id` integer,
	`ghi_chu` text,
	`trang_thai` text DEFAULT 'da_ghi' NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL,
	`huy_luc` integer,
	`huy_nguoi` text,
	`huy_ly_do` text,
	FOREIGN KEY (`nguoi_nhan_id`) REFERENCES `nhan_vien`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`xe_id`) REFERENCES `xe`(`id`) ON UPDATE no action ON DELETE no action
);
--
INSERT INTO "xuat_kho" ("id","so","ngay","nguoi_nhan_id","xe_id","bao_gia_id","ghi_chu","trang_thai","luc","nguoi_id","huy_luc","huy_nguoi","huy_ly_do") VALUES (1,'XK-001','2026-12-30',3,1,1,NULL,'da_ghi',1798596000000,2,NULL,NULL,NULL);
--
CREATE TABLE `xuat_kho_dong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`xuat_kho_id` integer NOT NULL,
	`mat_hang_id` integer NOT NULL,
	`so_luong` integer NOT NULL,
	`gia_von` integer NOT NULL,
	FOREIGN KEY (`xuat_kho_id`) REFERENCES `xuat_kho`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`mat_hang_id`) REFERENCES `mat_hang`(`id`) ON UPDATE no action ON DELETE no action
);
--
INSERT INTO "xuat_kho_dong" ("id","xuat_kho_id","mat_hang_id","so_luong","gia_von") VALUES (1,1,3,2000,150000);
--
INSERT INTO "xuat_kho_dong" ("id","xuat_kho_id","mat_hang_id","so_luong","gia_von") VALUES (2,1,4,500,340000);
--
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
--
INSERT INTO "bao_gia" ("id","so","ngay","tiep_nhan_id","xe_id","khach_id","loai_khach","so_km","hieu_luc","hen_xong","ghi_chu_noi_bo","nhac_km","trang_thai","ly_do_tu_choi","luc","nguoi_id","huy_luc","huy_nguoi","huy_ly_do") VALUES (1,'BG-001','2026-12-30',1,1,1,'bao_hiem',42850,'2027-01-15','2027-01-02T17:00',NULL,NULL,'da_duyet',NULL,1798596000000,2,NULL,NULL,NULL);
--
INSERT INTO "bao_gia" ("id","so","ngay","tiep_nhan_id","xe_id","khach_id","loai_khach","so_km","hieu_luc","hen_xong","ghi_chu_noi_bo","nhac_km","trang_thai","ly_do_tu_choi","luc","nguoi_id","huy_luc","huy_nguoi","huy_ly_do") VALUES (2,'BG-002','2026-12-30',3,3,4,'le',30000,'2027-01-15','2027-01-02T17:00',NULL,NULL,'cho_duyet',NULL,1798621200000,2,NULL,NULL,NULL);
--
INSERT INTO "bao_gia" ("id","so","ngay","tiep_nhan_id","xe_id","khach_id","loai_khach","so_km","hieu_luc","hen_xong","ghi_chu_noi_bo","nhac_km","trang_thai","ly_do_tu_choi","luc","nguoi_id","huy_luc","huy_nguoi","huy_ly_do") VALUES (3,'BG-003','2026-12-30',4,4,5,'le',35400,'2027-01-15','2027-01-02T17:00',NULL,NULL,'da_duyet',NULL,1798621200000,2,NULL,NULL,NULL);
--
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
--
INSERT INTO "bao_gia_ban" ("id","bao_gia_id","loai","ban","chiet_khau","trang_thai","ly_do","ghi_chu_khach","mo_ta","nguoi_phat_hien_id","hen_xong","gui_luc","tra_loi_luc","cach","nguoi_dong_y","luc","nguoi_id") VALUES (1,1,'chinh',1,0,'da_duyet',NULL,NULL,NULL,NULL,NULL,1798596000000,1798595400000,'dien_thoai','A. Dũng',1798596000000,2);
--
INSERT INTO "bao_gia_ban" ("id","bao_gia_id","loai","ban","chiet_khau","trang_thai","ly_do","ghi_chu_khach","mo_ta","nguoi_phat_hien_id","hen_xong","gui_luc","tra_loi_luc","cach","nguoi_dong_y","luc","nguoi_id") VALUES (2,2,'chinh',1,500,'cho_duyet',NULL,'Giá đã gồm công thay',NULL,NULL,NULL,1798621200000,NULL,NULL,NULL,1798621200000,2);
--
INSERT INTO "bao_gia_ban" ("id","bao_gia_id","loai","ban","chiet_khau","trang_thai","ly_do","ghi_chu_khach","mo_ta","nguoi_phat_hien_id","hen_xong","gui_luc","tra_loi_luc","cach","nguoi_dong_y","luc","nguoi_id") VALUES (3,3,'chinh',1,0,'da_duyet',NULL,NULL,NULL,NULL,NULL,1798621200000,1798620900000,'dien_thoai','C. Lan',1798621200000,2);
--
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
--
INSERT INTO "bao_gia_dong" ("id","ban_id","goc_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","ai_tra","tho_id","bao_hanh_thang","ghi_chu_tho","dong_y","ly_do_bo","cho_ban_lo") VALUES (1,1,NULL,'dich_vu',NULL,NULL,'Gò nắn tai xe trước','Lần',1000,900000,0,'bao_hiem',2,0,NULL,1,NULL,0);
--
INSERT INTO "bao_gia_dong" ("id","ban_id","goc_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","ai_tra","tho_id","bao_hanh_thang","ghi_chu_tho","dong_y","ly_do_bo","cho_ban_lo") VALUES (2,1,NULL,'dich_vu',NULL,NULL,'Sơn tai xe trước','Lần',1000,1200000,0,'bao_hiem',3,6,NULL,1,NULL,0);
--
INSERT INTO "bao_gia_dong" ("id","ban_id","goc_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","ai_tra","tho_id","bao_hanh_thang","ghi_chu_tho","dong_y","ly_do_bo","cho_ban_lo") VALUES (3,1,NULL,'hang_hoa',NULL,1,'Cản trước Toyota Vios','Cái',1000,1800000,0,'bao_hiem',NULL,0,NULL,1,NULL,0);
--
INSERT INTO "bao_gia_dong" ("id","ban_id","goc_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","ai_tra","tho_id","bao_hanh_thang","ghi_chu_tho","dong_y","ly_do_bo","cho_ban_lo") VALUES (4,1,NULL,'hang_hoa',NULL,2,'Đèn sương mù trái Vios','Cái',1000,950000,0,'bao_hiem',NULL,3,NULL,1,NULL,0);
--
INSERT INTO "bao_gia_dong" ("id","ban_id","goc_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","ai_tra","tho_id","bao_hanh_thang","ghi_chu_tho","dong_y","ly_do_bo","cho_ban_lo") VALUES (5,1,NULL,'dich_vu',NULL,NULL,'Kiểm tra, cân chỉnh đèn','Lần',1000,350000,0,'khach',NULL,0,NULL,0,'Khách không cần làm',0);
--
INSERT INTO "bao_gia_dong" ("id","ban_id","goc_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","ai_tra","tho_id","bao_hanh_thang","ghi_chu_tho","dong_y","ly_do_bo","cho_ban_lo") VALUES (6,2,NULL,'dich_vu',NULL,NULL,'Cân bằng động 4 bánh','Lần',1000,870000,1000,'khach',NULL,0,NULL,NULL,NULL,0);
--
INSERT INTO "bao_gia_dong" ("id","ban_id","goc_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","ai_tra","tho_id","bao_hanh_thang","ghi_chu_tho","dong_y","ly_do_bo","cho_ban_lo") VALUES (7,2,NULL,'hang_hoa',NULL,1,'Cản trước Toyota Vios','Cái',1000,1800000,500,'khach',NULL,0,NULL,NULL,NULL,0);
--
INSERT INTO "bao_gia_dong" ("id","ban_id","goc_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","ai_tra","tho_id","bao_hanh_thang","ghi_chu_tho","dong_y","ly_do_bo","cho_ban_lo") VALUES (8,2,NULL,'dich_vu',NULL,NULL,'Thay dầu, lọc dầu','Lần',1000,750000,0,'khach',NULL,0,NULL,NULL,NULL,0);
--
INSERT INTO "bao_gia_dong" ("id","ban_id","goc_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","ai_tra","tho_id","bao_hanh_thang","ghi_chu_tho","dong_y","ly_do_bo","cho_ban_lo") VALUES (9,3,NULL,'dich_vu',NULL,NULL,'Gò nắn cản sau','Lần',1000,600000,1000,'khach',2,0,NULL,1,NULL,0);
--
INSERT INTO "bao_gia_dong" ("id","ban_id","goc_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","ai_tra","tho_id","bao_hanh_thang","ghi_chu_tho","dong_y","ly_do_bo","cho_ban_lo") VALUES (10,3,NULL,'hang_hoa',NULL,2,'Đèn sương mù trái Vios','Cái',1000,950000,0,'khach',NULL,0,NULL,1,NULL,0);
--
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
--
INSERT INTO "bao_hanh" ("id","don_ban_id","don_ban_dong_id","xe_id","ten","tu_ngay","den_ngay") VALUES (1,1,2,1,'Sơn tai xe trước','2026-12-30','2027-06-30');
--
INSERT INTO "bao_hanh" ("id","don_ban_id","don_ban_dong_id","xe_id","ten","tu_ngay","den_ngay") VALUES (2,1,4,1,'Đèn sương mù trái Vios','2026-12-30','2027-03-30');
--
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
--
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
--
INSERT INTO "don_ban" ("id","so","ngay","bao_gia_id","khach_id","xe_id","loai_khach","cong_ty_bh_id","tien_hang","chiet_khau","tong","ghi_chu","thu_luc","trang_thai","luc","nguoi_id","huy_luc","huy_nguoi","huy_ly_do") VALUES (1,'BH-001','2026-12-30',1,1,1,'bao_hiem',2,4850000,0,4850000,NULL,1798618200000,'da_ghi',1798618200000,2,NULL,NULL,NULL);
--
INSERT INTO "don_ban" ("id","so","ngay","bao_gia_id","khach_id","xe_id","loai_khach","cong_ty_bh_id","tien_hang","chiet_khau","tong","ghi_chu","thu_luc","trang_thai","luc","nguoi_id","huy_luc","huy_nguoi","huy_ly_do") VALUES (2,'BH-002','2026-12-30',NULL,6,NULL,'le',NULL,390000,0,390000,NULL,1798621200000,'da_ghi',1798621200000,2,NULL,NULL,NULL);
--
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
--
INSERT INTO "don_ban_dong" ("id","don_ban_id","bao_gia_dong_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","chiet_khau","ai_tra","gia_von","tho_id","bao_hanh_thang") VALUES (1,1,1,'dich_vu',NULL,NULL,'Gò nắn tai xe trước','Lần',1000,900000,0,0,'bao_hiem',0,2,0);
--
INSERT INTO "don_ban_dong" ("id","don_ban_id","bao_gia_dong_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","chiet_khau","ai_tra","gia_von","tho_id","bao_hanh_thang") VALUES (2,1,2,'dich_vu',NULL,NULL,'Sơn tai xe trước','Lần',1000,1200000,0,0,'bao_hiem',0,3,6);
--
INSERT INTO "don_ban_dong" ("id","don_ban_id","bao_gia_dong_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","chiet_khau","ai_tra","gia_von","tho_id","bao_hanh_thang") VALUES (3,1,3,'hang_hoa',NULL,1,'Cản trước Toyota Vios','Cái',1000,1800000,0,0,'bao_hiem',1250000,NULL,0);
--
INSERT INTO "don_ban_dong" ("id","don_ban_id","bao_gia_dong_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","chiet_khau","ai_tra","gia_von","tho_id","bao_hanh_thang") VALUES (4,1,4,'hang_hoa',NULL,2,'Đèn sương mù trái Vios','Cái',1000,950000,0,0,'bao_hiem',620000,NULL,3);
--
INSERT INTO "don_ban_dong" ("id","don_ban_id","bao_gia_dong_id","loai","cong_tho_id","mat_hang_id","ten","dvt","so_luong","don_gia","giam","chiet_khau","ai_tra","gia_von","tho_id","bao_hanh_thang") VALUES (5,2,NULL,'hang_hoa',NULL,3,'Bả Matit trét Autowave','Cái',2000,195000,0,0,'khach',150000,NULL,0);
--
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
--
INSERT INTO "giao_xe" ("id","don_ban_id","nguoi_nhan","dien_thoai_nhan","so_km","giao_luc","phu_tung_cu","kiem_tra","luc","nguoi_id") VALUES (1,1,'A. Dũng',NULL,42855,1798618800000,'tra_khach','[]',1798618800000,2);
--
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
--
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
--
INSERT INTO "ho_so_bao_hiem" ("id","bao_gia_id","cong_ty_id","xe_id","so_ho_so","muc_tu_tra","giam_dinh","dien_thoai_giam_dinh","luc","nguoi_id") VALUES (1,1,2,1,'BV-HY-2612-045',500000,'Anh Nam','0900000333',1798596000000,2);
--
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
--
CREATE TABLE `lan_in` (
	`loai` text NOT NULL,
	`doi_tuong_id` integer NOT NULL,
	`so_lan` integer NOT NULL,
	`luc` integer NOT NULL
);
--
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
--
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
--
INSERT INTO "phan_cong" ("id","xe_id","bao_gia_id","bao_gia_dong_id","viec","ghi_chu","tho_id","hen_xong","trang_thai","xong_luc","luc","nguoi_id") VALUES (1,1,1,1,'Gò nắn tai xe trước',NULL,2,'2027-01-02T17:00','da_xong',1798618200000,1798596000000,2);
--
INSERT INTO "phan_cong" ("id","xe_id","bao_gia_id","bao_gia_dong_id","viec","ghi_chu","tho_id","hen_xong","trang_thai","xong_luc","luc","nguoi_id") VALUES (2,1,1,2,'Sơn tai xe trước',NULL,3,'2027-01-02T17:00','da_xong',1798618200000,1798596000000,2);
--
INSERT INTO "phan_cong" ("id","xe_id","bao_gia_id","bao_gia_dong_id","viec","ghi_chu","tho_id","hen_xong","trang_thai","xong_luc","luc","nguoi_id") VALUES (3,4,3,9,'Gò nắn cản sau',NULL,2,'2027-01-02T17:00','dang_lam',NULL,1798621200000,2);
--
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
--
INSERT INTO "tiep_nhan" ("id","so","ngay","xe_id","khach_id","so_km","muc_xang","hen_tra","yeu_cau","do_de_lai","kiem_tra","trang_thai","dong_luc","ly_do_tra","luc","nguoi_id") VALUES (1,'TN-001','2026-12-30',1,1,42850,'nua','2027-01-02T17:00','Gò, sơn tai xe trước bên lái','Kính râm trong hộc','[]','da_giao',1798618800000,NULL,1798596000000,2);
--
INSERT INTO "tiep_nhan" ("id","so","ngay","xe_id","khach_id","so_km","muc_xang","hen_tra","yeu_cau","do_de_lai","kiem_tra","trang_thai","dong_luc","ly_do_tra","luc","nguoi_id") VALUES (2,'TN-002','2026-12-30',2,3,70100,'nua','2027-01-02T17:00','Gò, sơn tai xe trước bên lái',NULL,'[]','da_tra',1798621200000,'Khách không sửa nữa',1798618800000,2);
--
INSERT INTO "tiep_nhan" ("id","so","ngay","xe_id","khach_id","so_km","muc_xang","hen_tra","yeu_cau","do_de_lai","kiem_tra","trang_thai","dong_luc","ly_do_tra","luc","nguoi_id") VALUES (3,'TN-003','2026-12-30',3,4,30000,'nua','2027-01-02T17:00','Gò, sơn tai xe trước bên lái',NULL,'[]','dang_o_xuong',NULL,NULL,1798621200000,2);
--
INSERT INTO "tiep_nhan" ("id","so","ngay","xe_id","khach_id","so_km","muc_xang","hen_tra","yeu_cau","do_de_lai","kiem_tra","trang_thai","dong_luc","ly_do_tra","luc","nguoi_id") VALUES (4,'TN-004','2026-12-30',4,5,35400,'nua','2027-01-02T17:00','Gò, sơn tai xe trước bên lái',NULL,'[]','dang_o_xuong',NULL,NULL,1798621200000,2);
--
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
--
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
--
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
--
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
--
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
--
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
--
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
--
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
--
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
--
CREATE TABLE `khoan_luong` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ten` text NOT NULL,
	`dau` text NOT NULL,
	`luc` integer NOT NULL,
	`nguoi_id` integer NOT NULL
);
--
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
--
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
--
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
--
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
--
CREATE TABLE `khoa_ky` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`cong_khai` text NOT NULL,
	`bi_mat` text,
	`nguoi_id` integer NOT NULL,
	`luc` integer NOT NULL,
	FOREIGN KEY (`nguoi_id`) REFERENCES `nguoi_dung`(`id`) ON UPDATE no action ON DELETE no action
);
--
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
--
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
--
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
--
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
--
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
--
CREATE UNIQUE INDEX `nguoi_dung_ten_dang_nhap_unique` ON `nguoi_dung` (`ten_dang_nhap`);
--
CREATE INDEX `nhat_ky_ngay` ON `nhat_ky` (`ngay`);
--
CREATE INDEX `nhat_ky_doi_tuong` ON `nhat_ky` (`loai`,`doi_tuong_id`);
--
CREATE INDEX `tep_doi_tuong` ON `tep_dinh_kem` (`loai`,`doi_tuong_id`);
--
CREATE TRIGGER nhat_ky_khong_sua BEFORE UPDATE ON nhat_ky BEGIN SELECT RAISE(ABORT, 'Nhật ký không sửa được'); END;
--
CREATE TRIGGER nhat_ky_khong_xoa BEFORE DELETE ON nhat_ky BEGIN SELECT RAISE(ABORT, 'Nhật ký không xóa được'); END;
--
CREATE INDEX `ban_nhap_loai` ON `ban_nhap` (`loai`);
--
CREATE UNIQUE INDEX `chuyen_quy_so_unique` ON `chuyen_quy` (`so`);
--
CREATE UNIQUE INDEX `cong_no_dao_cua_unique` ON `cong_no` (`dao_cua`);
--
CREATE INDEX `cong_no_khoan` ON `cong_no` (`khoan_id`);
--
CREATE INDEX `cong_no_ct` ON `cong_no` (`ct_loai`,`ct_id`);
--
CREATE INDEX `cong_no_ngay` ON `cong_no` (`ngay`);
--
CREATE UNIQUE INDEX `quy_doi_mot_dvt` ON `don_vi_quy_doi` (`mat_hang_id`,`dvt_mua`);
--
CREATE UNIQUE INDEX `dong_xe_ten_unique` ON `dong_xe` (`ten`);
--
CREATE UNIQUE INDEX `giu_hang_mot_mon` ON `giu_hang` (`bao_gia_id`,`mat_hang_id`);
--
CREATE INDEX `khach_dien_thoai` ON `khach` (`dien_thoai`);
--
CREATE INDEX `khoan_no_khach` ON `khoan_no` (`khach_id`);
--
CREATE INDEX `khoan_no_ncc` ON `khoan_no` (`ncc_id`);
--
CREATE INDEX `khoan_no_goc` ON `khoan_no` (`goc_loai`,`goc_id`);
--
CREATE UNIQUE INDEX `mat_hang_ma_unique` ON `mat_hang` (`ma`);
--
CREATE UNIQUE INDEX `nhom_thu_chi_ma_unique` ON `nhom_thu_chi` (`ma`);
--
CREATE UNIQUE INDEX `phieu_thu_chi_so_unique` ON `phieu_thu_chi` (`so`);
--
CREATE INDEX `phieu_ngay` ON `phieu_thu_chi` (`ngay`);
--
CREATE INDEX `phieu_nguon` ON `phieu_thu_chi` (`nguon_loai`,`nguon_id`);
--
CREATE INDEX `phieu_giao_dich` ON `phieu_thu_chi` (`ma_giao_dich`);
--
CREATE UNIQUE INDEX `quy_ten_unique` ON `quy` (`ten`);
--
CREATE UNIQUE INDEX `so_quy_dao_cua_unique` ON `so_quy` (`dao_cua`);
--
CREATE INDEX `so_quy_quy` ON `so_quy` (`quy_id`,`ngay`);
--
CREATE INDEX `so_quy_ct` ON `so_quy` (`ct_loai`,`ct_id`);
--
CREATE INDEX `so_quy_ngay` ON `so_quy` (`ngay`);
--
CREATE UNIQUE INDEX `ten_hang_mot_ncc` ON `ten_hang_ncc` (`ncc_id`,`ten_tim`);
--
CREATE UNIQUE INDEX `the_kho_dao_cua_unique` ON `the_kho` (`dao_cua`);
--
CREATE INDEX `the_kho_hang` ON `the_kho` (`mat_hang_id`,`kho`,`ngay`);
--
CREATE INDEX `the_kho_ct` ON `the_kho` (`ct_loai`,`ct_id`);
--
CREATE INDEX `the_kho_ngay` ON `the_kho` (`ngay`);
--
CREATE UNIQUE INDEX `xe_bien_so_unique` ON `xe` (`bien_so`);
--
CREATE INDEX `xe_khach` ON `xe` (`khach_id`);
--
CREATE TRIGGER so_quy_khong_sua BEFORE UPDATE ON so_quy BEGIN SELECT RAISE(ABORT, 'Sổ quỹ không sửa được'); END;
--
CREATE TRIGGER so_quy_khong_xoa BEFORE DELETE ON so_quy BEGIN SELECT RAISE(ABORT, 'Sổ quỹ không xóa được'); END;
--
CREATE TRIGGER so_quy_ngay_chot BEFORE INSERT ON so_quy WHEN EXISTS (SELECT 1 FROM so_ngay WHERE ngay = NEW.ngay AND trang_thai = 'da_chot') BEGIN SELECT RAISE(ABORT, 'Ngày này đã chốt sổ'); END;
--
CREATE TRIGGER the_kho_khong_sua BEFORE UPDATE ON the_kho BEGIN SELECT RAISE(ABORT, 'Thẻ kho không sửa được'); END;
--
CREATE TRIGGER the_kho_khong_xoa BEFORE DELETE ON the_kho BEGIN SELECT RAISE(ABORT, 'Thẻ kho không xóa được'); END;
--
CREATE TRIGGER the_kho_ngay_chot BEFORE INSERT ON the_kho WHEN EXISTS (SELECT 1 FROM so_ngay WHERE ngay = NEW.ngay AND trang_thai = 'da_chot') BEGIN SELECT RAISE(ABORT, 'Ngày này đã chốt sổ'); END;
--
CREATE TRIGGER cong_no_khong_sua BEFORE UPDATE ON cong_no BEGIN SELECT RAISE(ABORT, 'Sổ công nợ không sửa được'); END;
--
CREATE TRIGGER cong_no_khong_xoa BEFORE DELETE ON cong_no BEGIN SELECT RAISE(ABORT, 'Sổ công nợ không xóa được'); END;
--
CREATE TRIGGER cong_no_ngay_chot BEFORE INSERT ON cong_no WHEN EXISTS (SELECT 1 FROM so_ngay WHERE ngay = NEW.ngay AND trang_thai = 'da_chot') BEGIN SELECT RAISE(ABORT, 'Ngày này đã chốt sổ'); END;
--
CREATE UNIQUE INDEX `chuyen_kho_so_unique` ON `chuyen_kho` (`so`);
--
CREATE INDEX `gia_ban_hang` ON `gia_ban` (`mat_hang_id`,`tu_ngay`);
--
CREATE UNIQUE INDEX `kiem_ke_so_unique` ON `kiem_ke` (`so`);
--
CREATE UNIQUE INDEX `kiem_ke_dong_mot_mon` ON `kiem_ke_dong` (`kiem_ke_id`,`mat_hang_id`,`kho`);
--
CREATE UNIQUE INDEX `muc_luong_mot_thang` ON `muc_luong` (`nhan_vien_id`,`tu_thang`);
--
CREATE INDEX `nhan_hang_phieu` ON `nhan_hang` (`phieu_mua_id`);
--
CREATE INDEX `nhan_hang_dong_nhan` ON `nhan_hang_dong` (`nhan_hang_id`);
--
CREATE INDEX `nhan_hang_dong_mua` ON `nhan_hang_dong` (`phieu_mua_dong_id`);
--
CREATE UNIQUE INDEX `phieu_mua_so_unique` ON `phieu_mua` (`so`);
--
CREATE INDEX `phieu_mua_ncc` ON `phieu_mua` (`ncc_id`);
--
CREATE INDEX `phieu_mua_ngay` ON `phieu_mua` (`ngay_dat`);
--
CREATE UNIQUE INDEX `phieu_mua_hoa_don` ON `phieu_mua` (`ncc_id`,`ky_hieu`,`so_hoa_don`) WHERE trang_thai <> 'da_huy' AND so_hoa_don IS NOT NULL;
--
CREATE INDEX `phieu_mua_dong_phieu` ON `phieu_mua_dong` (`phieu_mua_id`);
--
CREATE UNIQUE INDEX `tra_ncc_so_unique` ON `tra_ncc` (`so`);
--
CREATE INDEX `tra_ncc_phieu` ON `tra_ncc` (`phieu_mua_id`);
--
CREATE UNIQUE INDEX `tra_xuong_so_unique` ON `tra_xuong` (`so`);
--
CREATE INDEX `tra_xuong_phieu` ON `tra_xuong` (`xuat_kho_id`);
--
CREATE UNIQUE INDEX `xuat_kho_so_unique` ON `xuat_kho` (`so`);
--
CREATE INDEX `xuat_kho_ngay` ON `xuat_kho` (`ngay`);
--
CREATE INDEX `xuat_kho_bao_gia` ON `xuat_kho` (`bao_gia_id`);
--
CREATE INDEX `xuat_kho_dong_phieu` ON `xuat_kho_dong` (`xuat_kho_id`);
--
CREATE UNIQUE INDEX `bao_gia_so_unique` ON `bao_gia` (`so`);
--
CREATE INDEX `bao_gia_ngay` ON `bao_gia` (`ngay`);
--
CREATE INDEX `bao_gia_xe` ON `bao_gia` (`xe_id`);
--
CREATE UNIQUE INDEX `bao_gia_ban_mot` ON `bao_gia_ban` (`bao_gia_id`,`loai`,`ban`);
--
CREATE INDEX `bao_gia_dong_ban` ON `bao_gia_dong` (`ban_id`);
--
CREATE INDEX `bao_gia_dong_hang` ON `bao_gia_dong` (`mat_hang_id`);
--
CREATE UNIQUE INDEX `bao_hanh_don_ban_dong_id_unique` ON `bao_hanh` (`don_ban_dong_id`);
--
CREATE INDEX `bao_hanh_xe` ON `bao_hanh` (`xe_id`);
--
CREATE UNIQUE INDEX `dat_coc_khoan_id_unique` ON `dat_coc` (`khoan_id`);
--
CREATE UNIQUE INDEX `don_ban_so_unique` ON `don_ban` (`so`);
--
CREATE UNIQUE INDEX `don_ban_mot_bao_gia` ON `don_ban` (`bao_gia_id`) WHERE trang_thai = 'da_ghi';
--
CREATE INDEX `don_ban_ngay` ON `don_ban` (`ngay`);
--
CREATE INDEX `don_ban_xe` ON `don_ban` (`xe_id`);
--
CREATE INDEX `don_ban_dong_don` ON `don_ban_dong` (`don_ban_id`);
--
CREATE INDEX `don_ban_dong_hang` ON `don_ban_dong` (`mat_hang_id`);
--
CREATE UNIQUE INDEX `giao_xe_don_ban_id_unique` ON `giao_xe` (`don_ban_id`);
--
CREATE UNIQUE INDEX `ho_so_bao_hiem_bao_gia_id_unique` ON `ho_so_bao_hiem` (`bao_gia_id`);
--
CREATE INDEX `ho_so_bao_hiem_so` ON `ho_so_bao_hiem` (`so_ho_so`);
--
CREATE UNIQUE INDEX `lan_in_mot` ON `lan_in` (`loai`,`doi_tuong_id`);
--
CREATE UNIQUE INDEX `nhan_bao_hanh_tiep_nhan_id_unique` ON `nhan_bao_hanh` (`tiep_nhan_id`);
--
CREATE UNIQUE INDEX `phan_cong_bao_gia_dong_id_unique` ON `phan_cong` (`bao_gia_dong_id`);
--
CREATE INDEX `phan_cong_bao_gia` ON `phan_cong` (`bao_gia_id`);
--
CREATE INDEX `phan_cong_xe` ON `phan_cong` (`xe_id`);
--
CREATE UNIQUE INDEX `tiep_nhan_so_unique` ON `tiep_nhan` (`so`);
--
CREATE UNIQUE INDEX `tiep_nhan_dang_mo` ON `tiep_nhan` (`xe_id`) WHERE trang_thai = 'dang_o_xuong';
--
CREATE INDEX `tiep_nhan_ngay` ON `tiep_nhan` (`ngay`);
--
CREATE UNIQUE INDEX `tra_hang_so_unique` ON `tra_hang` (`so`);
--
CREATE INDEX `tra_hang_don` ON `tra_hang` (`don_ban_id`);
--
CREATE INDEX `tra_hang_dong_phieu` ON `tra_hang_dong` (`tra_hang_id`);
--
CREATE INDEX `tra_hang_dong_don` ON `tra_hang_dong` (`don_ban_dong_id`);
--
CREATE INDEX `doi_han_khoan` ON `doi_han` (`khoan_id`);
--
CREATE INDEX `giam_no_khoan` ON `giam_no` (`khoan_id`);
--
CREATE UNIQUE INDEX `giay_to_mot` ON `giay_to_ho_so` (`ho_so_id`,`ten`);
--
CREATE INDEX `nhac_no_khach` ON `nhac_no` (`khach_id`);
--
CREATE INDEX `viec_nho_khach` ON `viec_nho` (`khach_id`);
--
CREATE INDEX `so_quy_phieu` ON `so_quy` (`phieu_id`);
--
CREATE UNIQUE INDEX `cham_cong_mot_ngay` ON `cham_cong` (`nhan_vien_id`,`ngay`);
--
CREATE INDEX `cham_cong_ngay` ON `cham_cong` (`ngay`);
--
CREATE INDEX `khoan_luong_nguoi_nv` ON `khoan_luong_nguoi` (`nhan_vien_id`);
--
CREATE INDEX `khoan_luong_nguoi_khoan` ON `khoan_luong_nguoi` (`khoan_id`);
--
CREATE UNIQUE INDEX `luong_sua_tay_mot_o` ON `luong_sua_tay` (`nhan_vien_id`,`thang`,`khoan_id`);
--
CREATE UNIQUE INDEX `tra_luong_mot_lan` ON `tra_luong` (`nhan_vien_id`,`thang`) WHERE trang_thai = 'da_tra';
--
CREATE UNIQUE INDEX `ung_luong_so_unique` ON `ung_luong` (`so`);
--
CREATE INDEX `ung_luong_nv` ON `ung_luong` (`nhan_vien_id`);
--
CREATE INDEX `ai_goi_ngay` ON `ai_goi` (`ngay`);
--
CREATE INDEX `ai_goi_hoa_don` ON `ai_goi` (`hoa_don_id`);
--
CREATE INDEX `hoa_don_vao_trang_thai` ON `hoa_don_vao` (`trang_thai`);
--
CREATE INDEX `hoa_don_vao_phieu` ON `hoa_don_vao` (`phieu_mua_id`);
--
CREATE UNIQUE INDEX `ma_chup_bam_unique` ON `ma_chup` (`bam`);
--
CREATE UNIQUE INDEX `ma_chup_phien_bam_unique` ON `ma_chup` (`phien_bam`);
--
CREATE INDEX `phieu_cu_ngay` ON `phieu_cu` (`ngay`);
