import { writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { chon, chup, expect, lamApi, taoTaiKhoan, test, vaiTro } from './nen.ts';

const hop = (page: Page) => page.getByRole('dialog');
const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true });
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();

/** Tám phụ tùng và ba việc công của tờ mẫu docs/man-hinh/mau-bao-gia.png. */
const PHU_TUNG = [
  ['DM-01', 'Dầu máy', 'Lít', 4, 160_000, 'Total'], ['PT-21', 'Bi may ơ trước lái', 'Cái', 1, 750_000, 'Nhật Bản'], ['PT-22', 'Chụp bụi láp trong', 'Cái', 2, 170_000, 'Nhật Bản'], ['PT-23', 'Chụp bụi láp ngoài', 'Cái', 2, 170_000, 'Nhật Bản'],
  ['PT-24', 'Má phanh sau', 'Bộ', 1, 1_350_000, 'Toyota'], ['PT-25', 'Lốp', 'Quả', 4, 2_450_000, 'Michelin'], ['PT-26', 'Chắn bùn lòng dè trước lái', 'Cái', 1, 400_000, 'Nhật Bản'], ['PT-27', 'Chắn bùn gầm máy giữa', 'Cái', 1, 400_000, 'Nhật Bản'],
] as const;
const CONG = [['Sửa chữa', 'Láng đĩa phanh sau', 'Cái', '2', '150000'], ['Sửa chữa', 'Công thợ', 'Công', '1', '400000'], ['Sơn - Gò', 'Sơn quây xe (Khuyến mãi miễn phí)', 'Xe', '1', '8000000']] as const;

test.beforeEach(async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-20', '09:00');
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  await lamApi(page, '/cai-dat/gara', { ten: 'Gara ô tô Cường Đạt', diaChi: 'Dãn dân Thổ Hoàng, Xã Ân Thi, Tỉnh Hưng Yên', dienThoai: '0900000366', khoGiay: 'A5' });
  await lamApi(page, '/kho/ton-dau', { dong: PHU_TUNG.map(([ma, ten, dvt, , gia]) => ({ ma, ten, dvt, kho: 'phu_tung', soLuong: 10_000, giaVon: gia / 2 })) });
  const co = Object.fromEntries((await xem(page, '/danh-muc')).matHang.map((m: { id: number; ma: string }) => [m.ma, m.id]));
  for (const [ma, ten, dvt, , gia] of PHU_TUNG) await lamApi(page, '/mat-hang/luu', { id: co[ma], ma, ten, dvt, kho: 'phu_tung', giaVon: gia / 2, giaBan: gia, tonToiThieu: 0, viTri: null });
});

const dongApi = (i: number) => ({ loai: 'dich_vu', ten: `Việc số ${i + 1}`, phuongAn: 'sua_chua', dvt: 'Lần', soLuong: 1000, donGia: 100_000 });
const lapApi = (page: Page, soDong: number, them = {}) => lamApi(page, '/bao-gia/luu', {
  bienSo: '89A-205.19', tenKhach: 'A. Bình', dienThoai: '0900000190', dongXe: 'Toyota Corolla Altis 2.0', soKm: 228_400, loaiKhach: 'le', chietKhau: 0, hieuLucNgay: 15, henXong: '2026-12-21T17:00', tepIds: [],
  dong: Array.from({ length: soDong }, (_, i) => dongApi(i)), ...them,
});
/** Bản PDF máy tạo ra khi in, và số trang của nó. */
async function banPdf(page: Page) {
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const chu = pdf.toString('latin1');
  return { pdf, trang: chu.match(/\/Type\s*\/Page\b(?!s)/g)?.length, kho: chu.match(/\/MediaBox\s*\[([^\]]+)\]/)?.[1]?.trim().split(/\s+/).map((x) => Math.round(Number(x))) };
}

test('báo giá 11 dòng như ảnh mẫu, dòng cuối miễn phí: tổng 14.720.000 đ, PDF vừa một trang A4', async ({ page }) => {
  test.setTimeout(120_000);
  await vaiTro(page, 'keToan');
  for (let i = 0; i < 3; i++) await lapApi(page, 1);
  await page.goto('/bao-gia/lap');
  await expect(page.getByRole('heading', { name: 'Lập báo giá BG-261220-04' })).toBeVisible();
  await o(page, 'Biển số').fill('89A-205.19');
  await expect(o(page, 'Chủ xe')).toHaveValue('A. Bình');
  await o(page, 'Số km').fill('228400');
  await bam(page, 'Thêm phụ tùng');
  for (const [ma] of PHU_TUNG) await page.getByRole('checkbox', { name: `Chọn ${ma}` }).check();
  await bam(page, 'Thêm 8 món vào báo giá');
  for (const [i, [, ten, , sl, , xuatXu]] of PHU_TUNG.entries()) {
    await expect(page.getByRole('row').filter({ has: o(page, `Dòng ${i + 1}, số lượng`) })).toContainText(ten);
    await o(page, `Dòng ${i + 1}, số lượng`).fill(String(sl));
    await o(page, `Dòng ${i + 1}, xuất xứ`).fill(xuatXu);
  }
  for (const [i, [phuongAn, ten, dvt, sl, gia]] of CONG.entries()) {
    await bam(page, 'Thêm công thợ');
    await chon(page, 'Phương án', phuongAn);
    await o(page, 'Tên việc').fill(ten);
    await page.keyboard.press('Escape');
    await o(page, 'Đơn giá').fill(gia);
    await bam(page, 'Thêm vào báo giá');
    await expect(hop(page)).toHaveCount(0);
    await chon(page, `Dòng ${i + 9}, đơn vị`, dvt);
    await o(page, `Dòng ${i + 9}, số lượng`).fill(sl);
  }
  await expect(page.getByText('22.720.000 đ').first()).toBeVisible();
  await o(page, 'Dòng 11, miễn phí').check();
  await expect(page.getByText('14.720.000 đ').first()).toBeVisible();
  await expect(o(page, 'Hiệu lực')).toHaveValue('15');
  await expect(page.getByText('Đến hết 04/01/2027')).toBeVisible();
  await chup(page, 'giai-doan-10/lap-bao-gia');
  await bam(page, 'Lưu và xem trước');
  await expect(page.getByRole('heading', { name: 'Báo giá BG-261220-04' })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Sơn quây xe' })).toContainText('Miễn phí');
  await bam(page, 'Lưu và gửi khách');
  await expect(page.getByRole('textbox', { name: 'Nội dung tin, sửa được' })).toHaveValue(/BG-261220-04.*14\.720\.000 đ.*Báo giá có hiệu lực 15 ngày/s);
  await bam(page, 'Đã gửi');
  await expect(page.getByRole('button', { name: 'Khách đồng ý', exact: true })).toBeVisible();
  await chup(page, 'giai-doan-10/bao-gia-chi-tiet');

  await page.goto('/in/bao-gia/4');
  const to = page.locator('.to-bao-gia');
  await expect(to.getByRole('heading', { name: 'BẢNG BÁO GIÁ SỬA CHỮA Ô TÔ' })).toBeVisible();
  for (const chu of ['BG-261220-04', '20/12/2026', '15 ngày', 'A. Bình', '89A-205.19', 'Toyota Corolla Altis 2.0', '228.400 km', '1. THÔNG TIN KHÁCH HÀNG VÀ PHƯƠNG TIỆN', '2. CHI TIẾT HẠNG MỤC BÁO GIÁ (Đơn vị tính: VNĐ)', '3. ĐIỀU KHOẢN THỰC HIỆN & BẢO HÀNH', 'XÁC NHẬN CỦA KHÁCH HÀNG', 'ĐẠI DIỆN GARA / NGƯỜI LẬP BÁO GIÁ']) await expect(to.getByText(chu, { exact: true })).toBeVisible();
  await expect(to.getByText('Bằng chữ: Mười bốn triệu bảy trăm hai mươi nghìn đồng chẵn.')).toBeVisible();
  await expect(to.getByRole('row').filter({ hasText: 'TỔNG CỘNG THANH TOÁN' })).toContainText('14.720.000');
  await expect(to.getByRole('row', { name: '1 Dầu máy Thay thế Total Lít 4 160.000 640.000' })).toBeVisible();
  await expect(to.getByRole('row', { name: '11 Sơn quây xe (Khuyến mãi miễn phí) Sơn - Gò Xe 1 8.000.000 Miễn phí' })).toBeVisible();
  for (const khong of ['VAT', 'Giá vốn', 'Bảo hiểm trả']) await expect(to.getByText(khong)).toHaveCount(0);
  // Đủ 20 dòng như tờ mẫu: 11 dòng có chữ và 9 dòng trống.
  await expect(to.locator('.dong-trong')).toHaveCount(9);
  const { pdf, trang, kho } = await banPdf(page);
  expect(trang).toBe(1);
  expect(kho).toEqual([0, 0, 595, 842]);
  if (process.env['CHUP_ANH']) writeFileSync('docs/anh/giai-doan-10/bao-gia-mau.pdf', pdf);
});

test('báo giá dài sang trang 2 vẫn đủ dòng, ghi chú dài thì bớt dòng trống để vẫn vừa một trang', async ({ page }) => {
  await lapApi(page, 34);
  await lapApi(page, 11, { ghiChuKhach: 'Phụ tùng cũ trả lại khách khi giao xe. '.repeat(5).trim(), diaChi: 'Thôn 3, Xã Ân Thi, Tỉnh Hưng Yên', tinhTrang: 'Xước ba đờ sốc sau, kêu gầm khi vào cua, điều hòa kém lạnh' });
  await page.goto('/in/bao-gia/1');
  const to = page.locator('.to-bao-gia');
  await expect(to.getByRole('row').filter({ hasText: 'Việc số 34' })).toBeVisible();
  await expect(to.locator('.dong-trong')).toHaveCount(0);
  expect((await banPdf(page)).trang).toBe(2);
  await page.goto('/in/bao-gia/2');
  await expect(to.getByText('• Ghi chú: Phụ tùng cũ')).toBeVisible();
  await expect(to.getByText('Xước ba đờ sốc sau, kêu gầm khi vào cua, điều hòa kém lạnh')).toBeVisible();
  const trong = await to.locator('.dong-trong').count();
  expect(trong).toBeGreaterThan(0);
  expect(trong).toBeLessThan(9);
  expect((await banPdf(page)).trang).toBe(1);
});

test('dòng giới thiệu và điều khoản sửa được ở Thông tin gara, để trống thì không in', async ({ page }) => {
  await lapApi(page, 1);
  await page.goto('/cai-dat/gara');
  await expect(o(page, 'Dòng giới thiệu')).toHaveValue('Chuyên: Bảo dưỡng định kỳ – Sửa chữa Máy, Gầm, Điện – Đồng Sơn Ô tô');
  await expect(o(page, 'Điều khoản in trên báo giá')).toHaveValue(/Chi phí phát sinh.*Bảo hành phụ tùng.*Bảo hành sơn/s);
  await chup(page, 'giai-doan-10/thong-tin-gara');
  await o(page, 'Dòng giới thiệu').fill('Nhận xe cả ngày lễ');
  await o(page, 'Điều khoản in trên báo giá').fill('');
  await bam(page, 'Lưu thông tin');
  await expect(page.getByText('Đã lưu').first()).toBeVisible();
  await page.goto('/in/bao-gia/1');
  await expect(page.getByText('Nhận xe cả ngày lễ')).toBeVisible();
  await expect(page.getByText('3. ĐIỀU KHOẢN THỰC HIỆN & BẢO HÀNH')).toHaveCount(0);
});
