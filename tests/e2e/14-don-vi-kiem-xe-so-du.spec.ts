import { CAU_SO_DU } from '@garapro/core';
import { chon, chup, expect, lamApi, moDienThoai, nhanXe, taoTaiKhoan, test, vaiTro, viecKhac } from './nen.ts';

const hop = (page: Parameters<typeof taoTaiKhoan>[0]) => page.getByRole('dialog').last();

async function chonTim(page: Parameters<typeof taoTaiKhoan>[0], nhan: string, muc: string) {
  const o = page.getByRole('combobox', { name: nhan, exact: true });
  await o.click();
  await o.fill(muc);
  const ds = page.locator('.ant-select-dropdown').filter({ has: page.locator(`[id="${await o.getAttribute('aria-controls')}"]`) });
  await expect(ds).not.toHaveClass(/ant-slide-/);
  await ds.locator('.ant-select-item-option').filter({ hasText: muc }).first().click();
}

test('cài đặt đơn vị tính: thêm, sửa, xóa và dùng ngay ở kho và báo giá', async ({ page }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  await page.goto('/cai-dat/don-vi');
  await expect(page.getByRole('cell', { name: 'Cái', exact: true })).toBeVisible();

  // Thêm đơn vị mới "Tuýp" (số tròn, dùng cho cả hai) và "Bình" (số tròn, phụ tùng).
  await page.getByRole('button', { name: 'Thêm đơn vị' }).click();
  await hop(page).getByLabel('Tên đơn vị').fill('Tuýp');
  await hop(page).getByRole('button', { name: 'Lưu đơn vị' }).click();
  await expect(page.getByRole('cell', { name: 'Tuýp', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Thêm đơn vị' }).click();
  await hop(page).getByLabel('Tên đơn vị').fill('Bình');
  await chon(page, 'Dùng cho', 'Phụ tùng, vật tư');
  await hop(page).getByRole('button', { name: 'Lưu đơn vị' }).click();
  await expect(page.getByRole('cell', { name: 'Bình', exact: true })).toBeVisible();
  await chup(page, 'bo-sung/cai-dat-don-vi');

  // Tạo mặt hàng trong kho dùng đơn vị mới "Bình".
  await page.goto('/kho');
  await viecKhac(page, 'Thêm mặt hàng');
  await chon(page, 'Kho', 'Kho Phụ Tùng');
  await hop(page).getByLabel('Tên hàng').fill('Bình xịt vệ sinh phanh');
  await chonTim(page, 'Đơn vị tính', 'Bình');
  await hop(page).getByLabel('Giá vốn').fill('80000');
  await hop(page).getByLabel('Giá bán').fill('120000');
  await hop(page).getByRole('button', { name: 'Lưu mặt hàng' }).click();
  await expect(page.getByText('Bình xịt vệ sinh phanh', { exact: true })).toBeVisible();

  // Ở Lập báo giá, đơn vị "Tuýp" (dùng cho cả hai) xuất hiện ngay trong danh sách ĐVT của dòng công.
  await page.goto('/bao-gia/lap');
  await page.getByRole('button', { name: 'Thêm công thợ', exact: true }).click();
  await chon(page, 'Phương án', 'Sửa chữa');
  await page.getByLabel('Tên việc', { exact: true }).fill('Bôi keo gioăng');
  await page.keyboard.press('Escape');
  await page.getByLabel('Đơn giá', { exact: true }).fill('150000');
  await page.getByRole('button', { name: 'Thêm vào báo giá', exact: true }).click();
  await chonTim(page, 'Dòng 1, đơn vị', 'Tuýp');
  await expect(page.getByRole('row', { name: /Bôi keo gioăng/ })).toContainText('Tuýp');

  // Quay lại Cài đặt: "Bình" đã dùng nên khóa nút Xóa và khóa tên khi Sửa; "Tuýp" chưa dùng nên sửa và xóa được.
  await page.goto('/cai-dat/don-vi');
  await expect(page.getByRole('button', { name: 'Xóa đơn vị Bình' })).toBeDisabled();
  await page.getByRole('button', { name: 'Sửa đơn vị Bình' }).click();
  await expect(hop(page).getByLabel('Tên đơn vị')).toBeDisabled();
  await hop(page).getByLabel('Cho nhập số lẻ').click();
  await hop(page).getByRole('button', { name: 'Lưu đơn vị' }).click();
  await expect(page.locator('tr', { hasText: 'Bình' })).toContainText('Cho nhập số lẻ');

  await page.getByRole('button', { name: 'Xóa đơn vị Tuýp' }).click();
  await hop(page).getByRole('button', { name: 'Xóa đơn vị' }).click();
  await expect(page.getByRole('cell', { name: 'Tuýp', exact: true })).toHaveCount(0);
});

test('kiểm xe gặp xe chưa có trong sổ thì cho thẳng vào tiếp nhận xe, trên cả máy tính và điện thoại', async ({ page, browser }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  await nhanXe(page);

  // 1. Trên máy tính: đang kiểm xe, gặp xe 89A-477.20 chưa có trong sổ -> đưa thẳng vào tiếp nhận xe.
  await page.goto('/xe-trong-gara/kiem-xe');
  await page.locator('tr', { hasText: '89C-112.99' }).locator('.ant-segmented-item', { hasText: 'Có xe' }).click();
  await page.getByLabel('Biển số xe lạ').fill('89a47720');
  await page.getByRole('button', { name: 'Thêm', exact: true }).click();
  await expect(page.getByText('89A-477.20')).toBeVisible();
  await chup(page, 'bo-sung/kiem-xe-tiep-nhan');
  await page.getByRole('button', { name: 'Tiếp nhận xe', exact: true }).click();
  await expect(page).toHaveURL(/\/tiep-nhan\/nhan\?bien=89A-477\.20&ve=kiem-xe/);
  await expect(page.getByRole('textbox', { name: 'Biển số', exact: true })).toHaveValue('89A-477.20');
  await page.getByLabel('Loại xe').fill('Kia Morning');
  await page.keyboard.press('Escape');
  await page.getByLabel('Tên chủ xe').fill('A. Bình');
  await page.getByLabel('Số điện thoại').fill('0900000720');
  await page.getByLabel('Số km').fill('12000');
  await page.getByRole('button', { name: 'Nhận xe', exact: true }).click();

  // Tự quay lại màn Kiểm xe, xe mới đã nằm trong sổ và tự đánh dấu Có xe, dấu cũ giữ nguyên.
  await expect(page).toHaveURL('/xe-trong-gara/kiem-xe');
  await expect(page.locator('tr', { hasText: '89A-477.20' })).toContainText('Khớp');
  await expect(page.locator('tr', { hasText: '89C-112.99' })).toContainText('Khớp');

  // 2. Trên điện thoại quét QR kiểm xe: gặp xe 30G-888.99 chưa có trong sổ -> tiếp nhận ngay trên điện thoại.
  const { dt, nc } = await moDienThoai(page, browser, () => page.getByRole('button', { name: 'Kiểm bằng điện thoại' }).click());
  await expect(dt.getByRole('heading', { name: 'Kiểm xe, 0 trên 2' })).toBeVisible();
  await dt.getByRole('button', { name: 'Xe không có trong sổ' }).click();
  await dt.getByRole('textbox', { name: 'Biển số', exact: true }).fill('30G88899');
  await expect(dt.getByText('Xe này chưa đến gara lần nào. Chưa có phiếu nhận xe.')).toBeVisible();
  await dt.getByRole('button', { name: 'Cho vào tiếp nhận xe' }).click();
  await expect(dt.getByRole('heading', { name: 'Tiếp nhận xe' })).toBeVisible();
  await dt.getByLabel(/Loại xe/).fill('Hyundai Accent');
  await dt.getByLabel(/Tên chủ xe/).fill('A. Nam');
  await dt.getByLabel(/Số điện thoại/).fill('0900000889');
  await dt.getByLabel(/Số km/).fill('25000');
  await chup(dt, 'bo-sung/kiem-xe-dt-tiep-nhan', false);
  await dt.getByRole('button', { name: 'Nhận xe vào xưởng' }).click();
  await expect(dt.getByText(/Đã tiếp nhận xe 30G-888\.99/)).toBeVisible();
  await expect(dt.getByRole('heading', { name: 'Kiểm xe, 1 trên 3' })).toBeVisible();
  await nc.close();

  await page.goto('/xe-trong-gara');
  await expect(page.getByText('30G-888.99')).toBeVisible();
  await expect(page.getByText('89A-477.20')).toBeVisible();
});

test('muốn sửa số dư quỹ phải nhập đúng mật khẩu 6 số', async ({ page }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  await lamApi(page, '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 10_000_000, tuNgay: '2026-12-01' });

  await page.goto('/quy-tien');
  await page.getByRole('button', { name: 'Sửa số dư Tiền mặt' }).click();
  await expect(hop(page).getByText('Chưa đặt mật khẩu 6 số')).toBeVisible();

  // Chủ gara đặt mật khẩu 6 số ngay tại hộp thoại.
  await hop(page).getByRole('button', { name: 'Đặt mật khẩu 6 số' }).click();
  await hop(page).getByLabel('Mật khẩu 6 số mới').fill('246810');
  await hop(page).getByLabel('Nhập lại mật khẩu 6 số').fill('246810');
  await hop(page).getByRole('button', { name: 'Lưu mật khẩu 6 số' }).click();
  await expect(page.getByText('Đã đặt mật khẩu 6 số sửa số dư')).toBeVisible();

  // Nhập sai mật khẩu 6 số thì bị chặn, số dư không đổi.
  await hop(page).getByLabel('Số dư mới').fill('12500000');
  await hop(page).getByLabel('Mật khẩu 6 số').fill('999999');
  await hop(page).getByLabel('Lý do sửa số dư').fill('Điều chỉnh khớp két tiền mặt');
  await hop(page).getByRole('button', { name: 'Xác nhận sửa số dư' }).click();
  await expect(hop(page).getByText(CAU_SO_DU.saiMatKhau)).toBeVisible();

  // Nhập đúng mật khẩu 6 số -> lưu thành công và hiện trong nhật ký dòng tiền.
  await hop(page).getByLabel('Mật khẩu 6 số').fill('246810');
  await chup(page, 'bo-sung/sua-so-du-pin');
  await hop(page).getByRole('button', { name: 'Xác nhận sửa số dư' }).click();
  await expect(page.getByText('Đã sửa số dư Tiền mặt')).toBeVisible();
  await expect(page.getByText('12.500.000 đ').first()).toBeVisible();
  await expect(page.locator('tr', { hasText: 'Điều chỉnh khớp két tiền mặt' })).toContainText('Sửa số dư');

  // Chủ gara đổi mật khẩu 6 số trong Cài đặt; kế toán chỉ xem tình trạng, không đổi được, nhưng sửa số dư được nếu có PIN mới.
  await page.goto('/cai-dat/quy-tac');
  await expect(page.getByText('Mật khẩu sửa số dư (6 số)')).toBeVisible();
  await page.getByRole('button', { name: 'Đổi mật khẩu 6 số' }).click();
  await hop(page).getByLabel('Mật khẩu 6 số cũ').fill('246810');
  await hop(page).getByLabel('Mật khẩu 6 số mới').fill('654321');
  await hop(page).getByLabel('Nhập lại mật khẩu 6 số').fill('654321');
  await hop(page).getByRole('button', { name: 'Lưu mật khẩu 6 số' }).click();
  await expect(page.getByText('Đã đổi mật khẩu 6 số sửa số dư')).toBeVisible();

  await vaiTro(page, 'keToan');
  await page.goto('/cai-dat/quy-tac');
  await expect(page.getByRole('button', { name: /mật khẩu 6 số/i })).toHaveCount(0);
  await page.goto('/quy-tien');
  await page.getByRole('button', { name: 'Sửa số dư Tiền mặt' }).click();
  await hop(page).getByLabel('Số dư mới').fill('11500000');
  await hop(page).getByLabel('Mật khẩu 6 số').fill('654321');
  await hop(page).getByLabel('Lý do sửa số dư').fill('Khớp tiền mặt cuối ca');
  await hop(page).getByRole('button', { name: 'Xác nhận sửa số dư' }).click();
  await expect(page.getByText('Đã sửa số dư Tiền mặt')).toBeVisible();
  await expect(page.getByText('11.500.000 đ').first()).toBeVisible();
});
