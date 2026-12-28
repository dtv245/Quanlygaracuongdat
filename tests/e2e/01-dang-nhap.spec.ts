import { chup, expect, MAT_KHAU, taoTaiKhoan, test, vaiTro } from './nen.ts';

test('mở lần đầu: tạo chủ gara, tạo kế toán, nhập thông tin gara rồi vào phần mềm', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Bắt đầu dùng GaraPro' })).toBeVisible();
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(page.getByRole('alert')).toContainText('Chưa lưu được, còn 4 chỗ cần sửa');
  const dien = async (ten: string, dangNhap: string, gmail: string, mk: string) => {
    await page.getByLabel('Người dùng').fill(ten);
    await page.getByLabel('Tên đăng nhập').fill(dangNhap);
    await page.getByLabel('Gmail').fill(gmail);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(mk);
    await page.getByLabel('Nhập lại mật khẩu').fill(mk);
    await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  };
  await dien('Chủ gara', 'chugara', 'chu@example.com', MAT_KHAU.chu);
  await expect(page.getByText('Tài khoản kế toán')).toBeVisible();
  await chup(page, 'giai-doan-1/lan-dau');
  await dien('Nguyễn Thị Hoa', 'hoakt', 'hoa@example.com', MAT_KHAU.keToan);
  await page.getByLabel('Tên gara').fill('Gara Cường Đạt');
  await page.getByLabel('Điện thoại').fill('0900000888');
  await page.getByLabel('Địa chỉ').fill('Hưng Yên');
  await page.getByLabel('Mã số thuế').fill('12345');
  await page.getByRole('button', { name: 'Lưu thông tin' }).click();
  await expect(page.getByText('Ghi rõ thôn, xã để khách tìm được')).toBeVisible();
  await expect(page.getByText('Mới có 5 số. Cần 10, 12 hoặc 13 số.')).toBeVisible();
  await chup(page, 'giai-doan-1/thong-tin-gara-loi');
  await page.getByLabel('Địa chỉ').fill('Thôn Thổ Hoàng, Xã Ân Thi, Hưng Yên');
  await page.getByLabel('Mã số thuế').fill('0900000123');
  await page.getByLabel('Khổ giấy in').click();
  await page.getByTitle('A5').click();
  await page.getByRole('button', { name: 'Lưu thông tin' }).click();
  await expect(page.getByRole('heading', { name: 'Tổng quan' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Tài khoản Chủ gara' })).toBeVisible();
});

test('đăng nhập sai thì báo số lần còn lại, đúng thì vào Tổng quan, đăng xuất thì ra', async ({ page, context }) => {
  await taoTaiKhoan(page);
  await context.clearCookies();
  await page.goto('/');
  await page.getByLabel('Tên đăng nhập').fill('hoakt');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('sai-mat-khau');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByText('Sai tên hoặc mật khẩu. Còn 4 lần thử.')).toBeVisible();
  await chup(page, 'giai-doan-1/dang-nhap-sai');
  await page.getByLabel('Mật khẩu', { exact: true }).fill(MAT_KHAU.keToan);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('heading', { name: 'Tổng quan' })).toBeVisible();
  await page.getByRole('button', { name: 'Tài khoản Nguyễn Thị Hoa, kế toán' }).click();
  await page.getByText('Đăng xuất', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
});

test('quên mật khẩu: nhận mã trong hộp thư giả rồi đặt mật khẩu mới', async ({ page, context, mayChu }) => {
  await taoTaiKhoan(page);
  await context.clearCookies();
  await page.goto('/');
  await page.getByLabel('Tên đăng nhập').fill('hoakt');
  await page.getByRole('button', { name: 'Quên mật khẩu' }).click();
  await page.getByRole('button', { name: 'Gửi mã' }).click();
  await expect(page.getByText('Đã gửi mã về hoa•••@example.com')).toBeVisible();
  await chup(page, 'giai-doan-1/quen-mat-khau');
  const ma = /\b\d{6}\b/.exec(mayChu.thuCuoi().noiDung)?.[0] as string;
  await page.getByLabel('Mã trong thư').fill('123');
  await page.getByLabel('Mật khẩu mới').fill('mat-khau-moi');
  await page.getByLabel('Nhập lại mật khẩu').fill('mat-khau-moi');
  await expect(page.getByText('Mã có 6 số')).toBeVisible();
  await page.getByLabel('Mã trong thư').fill(ma);
  await page.getByRole('button', { name: 'Đổi mật khẩu' }).click();
  await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
  await page.getByLabel('Tên đăng nhập').fill('hoakt');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('mat-khau-moi');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('heading', { name: 'Tổng quan' })).toBeVisible();
});

test('chủ gara sửa quy tắc, nhật ký ghi trước và sau, kế toán chỉ xem', async ({ page }) => {
  await taoTaiKhoan(page);
  await page.goto('/cai-dat');
  await page.getByLabel('Nhắc nợ trước hạn').fill('5');
  await page.getByRole('button', { name: 'Lưu cài đặt' }).click();
  await expect(page.getByText('Đã lưu cài đặt')).toBeVisible();
  await chup(page, 'giai-doan-1/cai-dat');
  await page.getByRole('tab', { name: 'Nhật ký thay đổi' }).click();
  await expect(page.getByText('nhắc nợ trước hạn: 3 thành 5')).toBeVisible();
  await chup(page, 'giai-doan-1/nhat-ky');
  await page.getByRole('tab', { name: 'Người dùng và quyền' }).click();
  await expect(page.getByText('hoa•••@example.com')).toBeVisible();
  await chup(page, 'giai-doan-1/nguoi-dung');
  await vaiTro(page, 'keToan');
  await page.goto('/cai-dat');
  await expect(page.getByLabel('Nhắc nợ trước hạn')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Lưu cài đặt' })).toHaveCount(0);
});

test('đổi mật khẩu báo đúng câu ở từng ô', async ({ page }) => {
  await taoTaiKhoan(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Tài khoản Chủ gara' }).click();
  await page.getByText('Đổi mật khẩu').click();
  const hop = page.getByRole('dialog');
  await hop.getByLabel('Mật khẩu hiện tại').fill('sai-roi');
  await hop.getByLabel('Mật khẩu mới', { exact: true }).fill('1234');
  await hop.getByLabel('Nhập lại mật khẩu mới').fill('12345');
  await hop.getByRole('button', { name: 'Đổi mật khẩu' }).click();
  await expect(hop.getByText('Cần ít nhất 8 ký tự')).toBeVisible();
  await expect(hop.getByText('Chưa giống ô bên cạnh')).toBeVisible();
  await chup(page, 'giai-doan-1/doi-mat-khau-loi');
  await hop.getByLabel('Mật khẩu mới', { exact: true }).fill('mat-khau-moi');
  await hop.getByLabel('Nhập lại mật khẩu mới').fill('mat-khau-moi');
  await hop.getByRole('button', { name: 'Đổi mật khẩu' }).click();
  await expect(hop.getByText('Mật khẩu hiện tại không đúng')).toBeVisible();
  await hop.getByLabel('Mật khẩu hiện tại').fill(MAT_KHAU.chu);
  await hop.getByRole('button', { name: 'Đổi mật khẩu' }).click();
  await expect(page.getByText('Đã đổi mật khẩu')).toBeVisible();
});
