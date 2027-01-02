import type { Page } from '@playwright/test';
import { chon, chup, expect, lamApi, nhapTon, taoTaiKhoan, test, vaiTro } from './nen.ts';

const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).last().click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true }).last();
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();
/** Một dòng tên và số tiền ở cột bên phải, trùng chữ thì lấy dòng cuối. */
const dong = (page: Page, ten: string, tien: string) => expect(page.locator('.ant-flex').filter({ has: page.getByText(ten, { exact: true }) }).filter({ hasText: tien }).last()).toBeVisible();

const TON = [
  { ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 3000, giaVon: 1_250_000 },
  { ma: 'PT-11', ten: 'Đèn sương mù trái Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 4000, giaVon: 620_000 },
];
let hang: Record<string, number>;
test.beforeEach(async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-30', '14:30');
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  await lamApi(page, '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 5_000_000, tuNgay: '2026-12-01' });
  await nhapTon(page, TON);
  hang = Object.fromEntries((await xem(page, '/danh-muc')).matHang.map((m: { ma: string; id: number }) => [m.ma, m.id]));
  await vaiTro(page, 'keToan');
});

/** Form báo giá ở trang 8 bản vẽ: 3.650.000 đ, giảm 5% còn 3.467.500 đ. */
const lapNhap = (page: Page) => lamApi(page, '/bao-gia/luu', {
  bienSo: '89C-112.99', tenKhach: 'A. Dũng', dienThoai: '0900000112', dongXe: 'Toyota Vios', soKm: 42_850, loaiKhach: 'le', chietKhau: 500, hieuLucNgay: 15, henXong: '2027-01-02T17:00', tepIds: [],
  dong: [
    { loai: 'dich_vu', phuongAn: 'son_go', ten: 'Gò nắn tai xe trước', dvt: 'Lần', soLuong: 1000, donGia: 900_000 },
    { loai: 'hang_hoa', phuongAn: 'thay_the', matHangId: hang['PT-01'], dvt: 'Cái', soLuong: 1000, donGia: 1_800_000 }, { loai: 'hang_hoa', phuongAn: 'thay_the', matHangId: hang['PT-11'], dvt: 'Cái', soLuong: 1000, donGia: 950_000 },
  ],
});
async function duyet(page: Page, id: number) {
  await lamApi(page, '/bao-gia/gui', { id });
  const ban = (await xem(page, `/bao-gia/chi-tiet?id=${id}`)).cacBan.at(-1);
  await lamApi(page, '/bao-gia/duyet', { id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: '2026-12-30T14:00', henXong: '2027-01-02T17:00', tepIds: [] });
}

test('lập báo giá: giảm 5% rồi bấm làm tròn, hoặc gõ số tiền giảm. Bản in và đơn bán đúng số đã giảm', async ({ page }) => {
  const { id } = await lapNhap(page);
  await page.goto(`/bao-gia/${id}/sua`);
  await dong(page, 'Tổng báo giá', '3.467.500 đ');
  for (const so of ['3.467.000', '3.460.000', '3.400.000']) await expect(page.getByRole('button', { name: so, exact: true })).toBeVisible();
  await bam(page, '3.460.000');
  await expect(o(page, 'Giảm tiền')).toHaveValue('7.500');
  await dong(page, 'Tổng báo giá', '3.460.000 đ');
  // Bấm tiếp số tròn hơn thì cộng thêm vào phần đã giảm.
  await bam(page, '3.400.000');
  await expect(o(page, 'Giảm tiền')).toHaveValue('67.500');
  await expect(page.getByText('Làm tròn còn')).toHaveCount(0);

  await o(page, 'Giảm tiền').fill('3500000');
  await bam(page, 'Lưu và xem trước');
  await expect(page.getByText('Lớn hơn tổng báo giá 3.467.500 đ')).toBeVisible();
  await o(page, 'Giảm tiền').fill('7500');
  await chup(page, 'giam-tien/lap-bao-gia');
  await bam(page, 'Lưu và xem trước');
  await expect(page.getByRole('heading', { name: /^Báo giá BG-/ })).toBeVisible();
  await dong(page, 'Giảm tiền', '-7.500 đ');
  await dong(page, 'Tổng báo giá', '3.460.000 đ');
  await page.goto(`/in/bao-gia/${id}`);
  await expect(page.getByRole('row', { name: 'Giảm tiền -7.500' })).toBeVisible();
  await expect(page.getByText('Bằng chữ: Ba triệu bốn trăm sáu mươi nghìn đồng chẵn.')).toBeVisible();
  await chup(page, 'giam-tien/in-bao-gia');

  // Đã gửi rồi thì sửa thành bản mới, số giảm cũ điền sẵn.
  await lamApi(page, '/bao-gia/gui', { id });
  await page.goto(`/bao-gia/${id}/ban-moi`);
  await expect(o(page, 'Giảm tiền')).toHaveValue('7.500');
  await bam(page, '3.400.000');
  await chon(page, 'Lý do sửa', 'Khách xin bớt giá');
  await dong(page, 'Tổng bản 2', '3.400.000 đ');
  await chup(page, 'giam-tien/sua-bao-gia');
  await bam(page, 'Lưu bản 2 và gửi lại');
  await expect(page.getByText('Đã lưu bản 2, tổng 3.400.000 đ')).toBeVisible();
});

test('tạo đơn bán từ báo giá: khách duyệt 3.467.500 đ, bớt thêm cho tròn 3.460.000 đ rồi thu đúng số đó', async ({ page }) => {
  const { id } = await lapNhap(page);
  await duyet(page, id);
  await page.goto(`/ban-hang/tu-bao-gia/${id}`);
  await o(page, 'Bớt thêm').fill('3467501');
  await bam(page, 'Lưu đơn và thu tiền');
  await expect(page.getByText('Lớn hơn tổng đơn 3.467.500 đ')).toBeVisible();
  await o(page, 'Bớt thêm').fill('');
  await bam(page, '3.460.000');
  await dong(page, 'Tổng đơn', '3.460.000 đ');
  await chup(page, 'giam-tien/tao-don-ban');
  await bam(page, 'Lưu đơn và thu tiền');
  await expect(page.getByText('Đã lưu đơn BH-001, 3.460.000 đ')).toBeVisible();
  expect((await xem(page, '/don-ban/chi-tiet?id=1')).khoan[0].con).toBe(3_460_000);
  await page.goto('/ban-hang/1');
  await expect(page.getByRole('row', { name: 'Giảm giá -182.500' })).toBeVisible();
  await expect(page.getByRole('row', { name: 'Giảm tiền -7.500' })).toBeVisible();
  await chup(page, 'giam-tien/don-ban');
});

test('bán lẻ: làm tròn bớt tiền lẻ cho khách rồi thu đủ', async ({ page }) => {
  await page.goto('/ban-hang/ban-le');
  await page.getByRole('checkbox', { name: 'Khách vãng lai' }).check();
  await bam(page, 'Thêm phụ tùng');
  await page.getByRole('checkbox', { name: 'Chọn PT-11' }).check();
  await bam(page, 'Thêm 1 món vào đơn');
  await o(page, 'Dòng 1, đơn giá').fill('953000');
  await bam(page, '950.000');
  await expect(o(page, 'Giảm tiền')).toHaveValue('3.000');
  await bam(page, 'Thu đủ 950.000 đ');
  await chup(page, 'giam-tien/ban-le');
  await bam(page, 'Lưu đơn và xuất kho');
  await expect(page.getByRole('heading', { name: 'Đơn bán BH-001' })).toBeVisible();
  expect((await xem(page, '/danh-muc')).quy[0].soDu).toBe(5_950_000);
});
