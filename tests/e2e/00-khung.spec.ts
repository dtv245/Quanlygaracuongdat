import { chup, expect, taoTaiKhoan, test } from './nen.ts';

test.beforeEach(({ page }) => taoTaiKhoan(page));

const MENU = ['Tổng quan', 'Tiếp nhận xe', 'Xe trong gara', 'Báo giá', 'Bán hàng, xuất kho', 'Mua hàng', 'Hóa đơn mua vào', 'Kho', 'Quỹ tiền', 'Công nợ', 'Khách và xe', 'Nhà cung cấp', 'Nhân viên', 'Báo cáo', 'Cài đặt'];

test('trang chủ có đủ menu như bản vẽ', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Menu chính' });
  await expect(menu.getByRole('menuitem')).toHaveText(MENU);
  await menu.getByText('Nhân viên').click();
  for (const muc of ['Danh sách', 'Chấm công', 'Ứng lương', 'Bảng lương']) await expect(menu.getByText(muc, { exact: true })).toBeVisible();
  await expect(page.getByText('Phân công việc')).toHaveCount(0);
  for (const nut of ['Xuất Excel', 'Sao lưu', 'Khôi phục']) await expect(page.getByRole('button', { name: nut })).toBeVisible();
  await expect(page.getByPlaceholder('Hỏi trợ lý AI, hoặc tìm biển số, khách, mã phiếu')).toBeVisible();
  await expect(page.getByText('Thứ Năm, 31/12/2026')).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('font-family', /Inter/);
  await chup(page, 'giai-doan-0/trang-chu');
});

test('bấm menu thì mở đúng màn, tải lại trang vẫn ở màn đó', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('menuitem', { name: 'Công nợ' }).click();
  await expect(page.getByRole('heading', { name: 'Công nợ' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Công nợ' })).toBeVisible();
});

test('màn hình điện thoại thu menu lại, bấm nút thì mở', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: 'Menu chính' })).toBeHidden();
  await page.getByRole('button', { name: 'Mở menu' }).click();
  await page.getByRole('menuitem').getByText('Kho', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Kho', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await chup(page, 'giai-doan-0/dien-thoai');
});
