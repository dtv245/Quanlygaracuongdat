-- Nhật ký không ai sửa hoặc xóa được.
CREATE TRIGGER nhat_ky_khong_sua BEFORE UPDATE ON nhat_ky BEGIN SELECT RAISE(ABORT, 'Nhật ký không sửa được'); END;
--> statement-breakpoint
CREATE TRIGGER nhat_ky_khong_xoa BEFORE DELETE ON nhat_ky BEGIN SELECT RAISE(ABORT, 'Nhật ký không xóa được'); END;
