import type { Page } from '@playwright/test';
import { chon, chup, dienNgay, expect, lamApi, taoTaiKhoan, test, vaiTro } from './nen.ts';

const hop = (page: Page) => page.getByRole('dialog').last();
const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).last().click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true }).last();
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();
const PIN = '246810';

test.beforeEach(async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-30', '14:30');
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  await lamApi(page, '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 5_000_000, tuNgay: '2026-12-01' });
});

test('nhận xe không cần số km, số khung. Đổi giờ vào lúc nhận và sửa lại sau đều phải có mật khẩu 6 số', async ({ page }) => {
  await page.goto('/tiep-nhan/nhan');
  await o(page, 'Biển số').fill('99a40271');
  await o(page, 'Loại xe').fill('Ford Ranger');
  await page.keyboard.press('Escape');
  await o(page, 'Tên chủ xe').fill('A. Tuấn');
  await o(page, 'Số điện thoại').fill('0900000271');
  // Để nguyên giờ thì không hỏi mật khẩu.
  await expect(o(page, 'Vào lúc')).toHaveValue('30/12/2026, 14:30');
  await expect(page.getByLabel('Mật khẩu 6 số', { exact: true })).toHaveCount(0);

  // Chủ gara chưa đặt mật khẩu thì đặt ngay tại đây.
  await dienNgay(page, 'Vào lúc', '27/12/2026, 08:15');
  await expect(page.getByText('Chưa đặt mật khẩu 6 số')).toBeVisible();
  await bam(page, 'Đặt mật khẩu 6 số');
  await hop(page).getByLabel('Mật khẩu 6 số mới').fill(PIN);
  await hop(page).getByLabel('Nhập lại mật khẩu 6 số').fill(PIN);
  await bam(page, 'Lưu mật khẩu 6 số');
  await expect(page.getByText('Đã đặt mật khẩu 6 số')).toBeVisible();

  await bam(page, 'Nhận xe');
  await expect(page.locator('.khung-loi')).toContainText('còn 1 chỗ cần sửa');
  await o(page, 'Mật khẩu 6 số').fill('111111');
  await bam(page, 'Nhận xe');
  await expect(page.getByText('Mật khẩu 6 số chưa đúng')).toBeVisible();
  await o(page, 'Mật khẩu 6 số').fill(PIN);
  await chup(page, 'doi-ngay/nhan-xe-doi-gio');
  await bam(page, 'Nhận xe');
  await expect(page.getByText('Đã nhận xe 99A-402.71, phiếu TN-001')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'TN-001' })).toContainText('27/12, 08:15');

  // Kế toán sửa lại giờ vào của phiếu đã nhận.
  await vaiTro(page, 'keToan');
  await page.goto('/tiep-nhan');
  await bam(page, 'TN-001');
  await expect(hop(page)).toContainText('Chưa ghi');
  await bam(page, 'Sửa giờ vào');
  await dienNgay(page, 'Vào lúc', '31/12/2026, 08:00');
  await o(page, 'Mật khẩu 6 số').fill(PIN);
  await bam(page, 'Lưu giờ vào');
  await expect(page.getByText('Giờ này chưa tới').first()).toBeVisible();
  await dienNgay(page, 'Vào lúc', '26/12/2026, 16:40');
  await chup(page, 'doi-ngay/sua-gio-vao');
  await bam(page, 'Lưu giờ vào');
  await expect(page.getByText('Đã sửa giờ vào của TN-001')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'TN-001' })).toContainText('26/12, 16:40');
  await page.goto('/xe-trong-gara');
  await expect(page.getByRole('row').filter({ hasText: '99A-402.71' })).toContainText('Chưa ghi');
});

test('thu tiền đơn bán ở ngày cũ, rồi đổi ngày thu của phiếu đã ghi', async ({ page, mayChu }) => {
  await lamApi(page, '/cai-dat/mat-khau-so-du', { matKhauMoi: PIN, nhapLai: PIN });
  await vaiTro(page, 'keToan');
  const g = await lamApi(page, '/bao-gia/luu', { bienSo: '89C-112.99', dongXe: 'Toyota Vios', tenKhach: 'A. Dũng', dienThoai: '0900000112', soKm: null, loaiKhach: 'le', dong: [{ loai: 'dich_vu', phuongAn: 'son_go', ten: 'Sơn tai xe trước', dvt: 'Lần', soLuong: 1000, donGia: 1_200_000 }], chietKhau: 0, hieuLucNgay: 15, henXong: '2027-01-05T17:00', tepIds: [] });
  await lamApi(page, '/bao-gia/gui', { id: g.id });
  const ban = (await xem(page, `/bao-gia/chi-tiet?id=${g.id}`)).cacBan.at(-1);
  await lamApi(page, '/bao-gia/duyet', { id: g.id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: '2026-12-30T10:00', henXong: '2027-01-05T17:00', tepIds: [] });
  const don = await lamApi(page, '/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay: '2026-12-28' });

  mayChu.datGio('2027-01-02', '09:00');
  await vaiTro(page, 'keToan');
  await page.goto(`/ban-hang/${don.id}?thu=1`);
  await expect(o(page, 'Ngày thu')).toHaveValue('02/01/2027');
  await expect(page.getByLabel('Mật khẩu 6 số', { exact: true })).toHaveCount(0);
  await dienNgay(page, 'Ngày thu', '27/12/2026');
  await expect(hop(page).getByText('Trước ngày bán của đơn BH-001 (28/12)')).toBeVisible();
  await dienNgay(page, 'Ngày thu', '30/12/2026');
  await o(page, 'Mật khẩu 6 số').fill(PIN);
  await o(page, 'Dòng 1, khách đưa').fill('1200000');
  await chup(page, 'doi-ngay/thu-tien-ngay-cu');
  await bam(page, 'Xác nhận và in phiếu thu');
  await expect(page.getByText('Đã thu tiền đơn BH-001')).toBeVisible();
  const phieu = page.getByRole('row').filter({ hasText: 'PT-001' });
  await expect(phieu).toContainText('30/12');
  expect((await xem(page, '/quy/dong-tien?thang=2026-12')).dong.find((d: { phieu: string }) => d.phieu === 'PT-001')).toMatchObject({ ngay: '2026-12-30', soTien: 1_200_000 });

  await phieu.getByRole('link', { name: 'PT-001' }).click();
  await bam(page, 'Đổi ngày thu');
  await dienNgay(page, 'Ngày thu', '29/12/2026');
  await bam(page, 'Lưu ngày thu');
  await expect(hop(page).getByText('Nhập mật khẩu đúng 6 chữ số')).toBeVisible();
  await o(page, 'Mật khẩu 6 số').fill(PIN);
  await chup(page, 'doi-ngay/doi-ngay-thu');
  await bam(page, 'Lưu ngày thu');
  await expect(page.getByText('Đã đổi ngày thu PT-001')).toBeVisible();
  await expect(hop(page).getByText('29/12/2026', { exact: true })).toBeVisible();
  await expect(hop(page).getByText(/đổi ngày thu\. PT-001: từ 30\/12\/2026 thành 29\/12\/2026/)).toBeVisible();
  await chup(page, 'doi-ngay/phieu-thu-da-doi');
  expect((await xem(page, '/danh-muc')).quy[0].soDu).toBe(6_200_000);

  // Giao xe ở đúng ngày khách đã trả tiền được.
  await page.goto(`/ban-hang/${don.id}`);
  await expect(page.getByRole('row').filter({ hasText: 'PT-001' })).toContainText('29/12');
  await bam(page, 'Giao xe');
  await o(page, 'Người nhận xe').fill('A. Dũng');
  await page.keyboard.press('Escape');
  await o(page, 'Số km lúc giao').fill('42853');
  await dienNgay(page, 'Thời điểm giao', '29/12/2026, 16:00');
  await chon(page, 'Phụ tùng cũ', 'Đã trả khách');
  await bam(page, 'Xác nhận đã giao xe');
  await expect(page.getByText('Đã giao xe 89C-112.99')).toBeVisible();
});

test('lập phiếu thu, thu nợ: chọn ngày cũ thì hiện ô mật khẩu 6 số', async ({ page }) => {
  await lamApi(page, '/cai-dat/mat-khau-so-du', { matKhauMoi: PIN, nhapLai: PIN });
  await page.goto('/quy-tien/thu-chi?thu=khac');
  await expect(page.getByLabel('Mật khẩu 6 số', { exact: true })).toHaveCount(0);
  await dienNgay(page, 'Ngày thu', '29/12/2026');
  await expect(o(page, 'Mật khẩu 6 số')).toBeVisible();
  await chup(page, 'doi-ngay/lap-phieu-thu');
  await dienNgay(page, 'Ngày thu', '30/12/2026');
  await expect(page.getByLabel('Mật khẩu 6 số', { exact: true })).toHaveCount(0);

  const { khachId } = await lamApi(page, '/khach-xe/them', { ten: 'A. Dũng', dienThoai: '0900000112', bienSo: '89C-112.99', dongXe: 'Toyota Vios', soKm: null, soKhung: null });
  await lamApi(page, '/don-ban/ban-le', { khachId, loaiKhach: 'le', ngay: '2026-12-28', dong: [{ loai: 'dich_vu', ten: 'Sơn cửa xe', dvt: 'Lần', soLuong: 1000, donGia: 900_000 }], thuNgay: 0, quyId: null, maGiaoDich: null, ghiNo: 900_000, hanTra: '2027-01-15' });
  await page.goto(`/cong-no/khach/${khachId}?mo=thu`);
  await o(page, 'Số tiền nhận').fill('900000');
  await chon(page, 'Nhận vào quỹ', 'Tiền mặt');
  await dienNgay(page, 'Ngày nhận', '29/12/2026');
  await o(page, 'Mật khẩu 6 số').fill(PIN);
  await bam(page, 'Xác nhận thu tiền');
  await expect(page.getByText('Đã thu 900.000 đ của A. Dũng')).toBeVisible();
  expect((await xem(page, '/quy/dong-tien?thang=2026-12')).dong.find((d: { phieu: string }) => d.phieu === 'PT-001')).toMatchObject({ ngay: '2026-12-29' });
});
