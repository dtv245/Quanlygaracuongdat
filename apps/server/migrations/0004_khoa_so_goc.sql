-- Ba sổ gốc chỉ thêm dòng. Không sửa, không xóa, không ghi vào ngày đã chốt, dù mã chương trình có gọi nhầm.
CREATE TRIGGER so_quy_khong_sua BEFORE UPDATE ON so_quy BEGIN SELECT RAISE(ABORT, 'Sổ quỹ không sửa được'); END;
--> statement-breakpoint
CREATE TRIGGER so_quy_khong_xoa BEFORE DELETE ON so_quy BEGIN SELECT RAISE(ABORT, 'Sổ quỹ không xóa được'); END;
--> statement-breakpoint
CREATE TRIGGER so_quy_ngay_chot BEFORE INSERT ON so_quy WHEN EXISTS (SELECT 1 FROM so_ngay WHERE ngay = NEW.ngay AND trang_thai = 'da_chot') BEGIN SELECT RAISE(ABORT, 'Ngày này đã chốt sổ'); END;
--> statement-breakpoint
CREATE TRIGGER the_kho_khong_sua BEFORE UPDATE ON the_kho BEGIN SELECT RAISE(ABORT, 'Thẻ kho không sửa được'); END;
--> statement-breakpoint
CREATE TRIGGER the_kho_khong_xoa BEFORE DELETE ON the_kho BEGIN SELECT RAISE(ABORT, 'Thẻ kho không xóa được'); END;
--> statement-breakpoint
CREATE TRIGGER the_kho_ngay_chot BEFORE INSERT ON the_kho WHEN EXISTS (SELECT 1 FROM so_ngay WHERE ngay = NEW.ngay AND trang_thai = 'da_chot') BEGIN SELECT RAISE(ABORT, 'Ngày này đã chốt sổ'); END;
--> statement-breakpoint
CREATE TRIGGER cong_no_khong_sua BEFORE UPDATE ON cong_no BEGIN SELECT RAISE(ABORT, 'Sổ công nợ không sửa được'); END;
--> statement-breakpoint
CREATE TRIGGER cong_no_khong_xoa BEFORE DELETE ON cong_no BEGIN SELECT RAISE(ABORT, 'Sổ công nợ không xóa được'); END;
--> statement-breakpoint
CREATE TRIGGER cong_no_ngay_chot BEFORE INSERT ON cong_no WHEN EXISTS (SELECT 1 FROM so_ngay WHERE ngay = NEW.ngay AND trang_thai = 'da_chot') BEGIN SELECT RAISE(ABORT, 'Ngày này đã chốt sổ'); END;
--> statement-breakpoint
INSERT INTO nhom_thu_chi (ma, ten, chieu, muc_bao_cao, vi_du) VALUES
('tra_ncc', 'Trả nhà cung cấp', 'chi', 'khong', NULL),
('luong', 'Lương và ứng lương', 'chi', 'khong', NULL),
('hoan_tien', 'Hoàn tiền cho khách', 'chi', 'khong', NULL),
('khach_tra', 'Khách trả tiền đơn', 'thu', 'khong', NULL),
('thu_no', 'Thu khoản nợ cũ', 'thu', 'khong', NULL),
('dat_coc', 'Khách đặt cọc', 'thu', 'khong', NULL),
('ncc_hoan', 'Nhà cung cấp trả lại tiền', 'thu', 'khong', NULL),
(NULL, 'Mặt bằng', 'chi', 'chi_phi', 'Tiền thuê nhà xưởng'),
(NULL, 'Điện, nước', 'chi', 'chi_phi', 'Tiền điện xưởng, tiền nước'),
(NULL, 'Ăn uống', 'chi', 'chi_phi', 'Tiền cơm thợ, nước uống'),
(NULL, 'Vật tư tiêu hao', 'chi', 'chi_phi', 'Giấy ráp, băng dính, găng tay'),
(NULL, 'Sửa máy, dụng cụ', 'chi', 'chi_phi', 'Sửa máy nén khí, mua đồ nghề'),
(NULL, 'Internet, điện thoại', 'chi', 'chi_phi', 'Tiền mạng, thẻ điện thoại'),
('phi_ngan_hang', 'Phí ngân hàng', 'chi', 'chi_phi', 'Phí chuyển khoản, phí duy trì tài khoản'),
('chi_khac', 'Chi khác', 'chi', 'chi_phi', NULL),
(NULL, 'Bán phế liệu', 'thu', 'thu_khac', 'Bán sắt vụn, cản cũ, vỏ kim loại'),
(NULL, 'Lãi ngân hàng', 'thu', 'thu_khac', NULL),
('thu_khac', 'Thu khác', 'thu', 'thu_khac', NULL),
(NULL, 'Vay', 'thu', 'khong', 'Vay ngân hàng, vay người quen'),
(NULL, 'Góp vốn', 'thu', 'khong', 'Chủ gara bỏ thêm tiền');
--> statement-breakpoint
INSERT INTO dong_xe (ten) VALUES
('Toyota Vios'),
('Toyota Innova'),
('Toyota Fortuner'),
('Toyota Corolla Altis'),
('Toyota Camry'),
('Honda City'),
('Honda Civic'),
('Honda CR-V'),
('Mazda 3'),
('Mazda CX-5'),
('Hyundai Accent'),
('Hyundai Grand i10'),
('Hyundai Santa Fe'),
('Hyundai Tucson'),
('Kia Morning'),
('Kia Cerato'),
('Kia Seltos'),
('Ford Ranger'),
('Ford Everest'),
('Ford Transit'),
('Mitsubishi Xpander'),
('Mitsubishi Triton'),
('VinFast Fadil'),
('VinFast VF 5'),
('Chevrolet Spark'),
('Suzuki Swift'),
('Isuzu D-Max');
