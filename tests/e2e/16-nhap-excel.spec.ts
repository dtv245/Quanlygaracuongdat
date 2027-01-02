import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import Excel from 'exceljs';
import { chup, chon, dienNgay, expect, lamApi, nhapTon, PIN, taoTaiKhoan, test, vaiTro } from './nen.ts';

const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).last().click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true }).last();
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();
const hang = async (page: Page, ma: string) => (await xem(page, '/danh-muc')).matHang.find((m: { ma: string }) => m.ma === ma);
async function file(ten: string, dong: unknown[][]) {
  const so = new Excel.Workbook();
  so.addWorksheet('Kho').addRows(dong);
  return { name: ten, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(await so.xlsx.writeBuffer()) };
}
const TON = [
  { ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 3000, giaVon: 1_250_000 },
  { ma: 'PT-05', ten: 'Lọc dầu Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 6000, giaVon: 85_000 },
  { ma: 'SN-02', ten: 'Bả Matit trét Autowave', kho: 'son_go', dvt: 'Hộp', soLuong: 8000, giaVon: 150_000 },
];

test.beforeEach(async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-30', '14:30');
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  await lamApi(page, '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 5_000_000, tuNgay: '2026-12-01' });
});

test('gara mới dùng phần mềm: chọn file Excel tồn kho, sửa dòng thiếu, nhập mật khẩu 6 số rồi ghi vào kho ở ngày cũ', async ({ page }) => {
  await page.goto('/kho');
  await bam(page, 'Nhập từ Excel');
  await expect(page.getByRole('heading', { name: 'Nhập tồn kho ban đầu' })).toBeVisible();
  await o(page, 'Chọn file Excel').setInputFiles({ name: 'ton.csv', mimeType: 'text/csv', buffer: Buffer.from('ma;ten') });
  await expect(page.getByText('Chỉ nhận file Excel có đuôi .xlsx')).toBeVisible();

  await o(page, 'Chọn file Excel').setInputFiles(await file('ton-kho-gara.xlsx', [
    ['TỒN KHO GARA CƯỜNG ĐẠT'], ['Tên hàng', 'Mã hàng', 'ĐVT', 'Số lượng', 'Giá nhập', 'Kho'],
    ['Cản trước Toyota Vios', 'pt-01', 'cái', 3, 1_250_000, 'Phụ tùng'], ['Dầu bóng 2K', 'SN-04', 'Lít', 2.5, '340.000', 'Sơn gò'], ['Lọc dầu Toyota Vios', 'PT-05', 'Cái', 6, null, 'Phụ tùng'],
  ]));
  await expect(page.getByText('Đọc được 3 dòng từ ton-kho-gara.xlsx')).toBeVisible();
  await expect(o(page, 'Dòng 1, mã hàng')).toHaveValue('PT-01');
  await expect(o(page, 'Dòng 2, số lượng')).toHaveValue('2,5');
  expect((await xem(page, '/danh-muc')).matHang).toEqual([]);

  // Chủ gara chưa có mật khẩu 6 số thì đặt ngay tại đây.
  await expect(page.getByText('Đặt mật khẩu 6 số trước rồi mới nhập thẳng vào kho được.')).toBeVisible();
  await bam(page, 'Đặt mật khẩu 6 số');
  await o(page, 'Mật khẩu 6 số mới').fill(PIN);
  await o(page, 'Nhập lại mật khẩu 6 số').fill(PIN);
  await bam(page, 'Lưu mật khẩu 6 số');
  await expect(page.getByText('Đã đặt mật khẩu 6 số')).toBeVisible();
  await bam(page, 'Ghi tồn ban đầu');
  await expect(page.locator('.khung-loi')).toContainText('còn 2 chỗ cần sửa');
  await o(page, 'Dòng 3, giá vốn').fill('85000');
  await o(page, 'Mật khẩu 6 số').fill(PIN);
  await dienNgay(page, 'Tính tồn từ ngày', '20/12/2026');
  await chup(page, 'nhap-excel/nhap-ton-tu-excel');
  await bam(page, 'Ghi tồn ban đầu');
  await expect(page.getByText('3 mặt hàng, 5.110.000 đ. Quỹ và công nợ không đổi.')).toBeVisible();
  expect(await hang(page, 'SN-04')).toMatchObject({ ton: 2500, giaVon: 340_000, kho: 'son_go' });
  await chup(page, 'nhap-excel/kho-sau-khi-nhap');
});

test('kiểm kê: tải file đếm, điền số trên Excel rồi nhập lại, món lạ thì kể ra, duyệt xong kho đổi theo', async ({ page }) => {
  await nhapTon(page, TON);
  await lamApi(page, '/nhan-vien/luu', { ten: 'Nguyễn Văn Cường', viTri: 'Thợ gò', luongThang: 9_500_000 });
  await page.goto('/kho/kiem-ke');
  await bam(page, 'Tạo đợt kiểm kê');
  await chon(page, 'Kho cần đếm', 'Cả hai kho');
  await chon(page, 'Người đếm', 'Nguyễn Văn Cường');
  await bam(page, 'Bắt đầu đếm');
  await expect(page.getByRole('heading', { name: 'Kiểm kê kho KK-001' })).toBeVisible();

  const cho = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Tải file đếm Excel' }).click();
  const tai = await cho;
  expect(tai.suggestedFilename()).toBe('Phieu dem KK-001.xlsx');
  const so = new Excel.Workbook();
  await so.xlsx.load(readFileSync(await tai.path()) as never);
  const t = so.worksheets[0]!;
  expect(t.rowCount).toBe(4);
  const dien = { 'PT-01': [2, 'Vỡ khi lắp'], 'PT-05': [6, ''], 'SN-02': [7.5, ''] } as Record<string, [number, string]>;
  t.eachRow((d, i) => { const x = dien[String(d.getCell(1).value)]; if (i > 1 && x) { d.getCell(5).value = x[0]; d.getCell(6).value = x[1]; } });
  t.addRow(['PT-77', 'Món lạ', 'Phụ tùng', 'Cái', 1]);
  await o(page, 'Nhập số đếm từ Excel').setInputFiles({ name: 'dem.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from(await so.xlsx.writeBuffer()) });
  await expect(page.getByText('Đã điền số đếm của 2 món từ dem.xlsx')).toBeVisible();
  await expect(page.getByText(/2 dòng chưa điền được: SN-02: .*số tròn; PT-77 không có trong đợt này/)).toBeVisible();
  await expect(o(page, 'PT-01, số đếm')).toHaveValue('2');
  await expect(o(page, 'PT-01, lý do lệch')).toHaveValue('Vỡ khi lắp');
  await expect(page.getByText('Còn 1 món chưa đếm')).toBeVisible();
  await chup(page, 'nhap-excel/kiem-ke-tu-excel');

  // Số đã điền được lưu lại, tải lại trang vẫn còn.
  await page.reload();
  await expect(o(page, 'PT-01, số đếm')).toHaveValue('2');
  await o(page, 'SN-02, số đếm').fill('8');
  await bam(page, 'Duyệt và chỉnh kho');
  await bam(page, 'Chỉnh kho');
  await expect(page.getByText('Đã chỉnh kho theo KK-001')).toBeVisible();
  expect((await hang(page, 'PT-01')).ton).toBe(2000);
});

test('bán cho khách vãng lai không cần tên, số điện thoại, biển số, kho trừ hàng', async ({ page }) => {
  await nhapTon(page, TON);
  await vaiTro(page, 'keToan');
  await page.goto('/ban-hang/ban-le');
  await page.getByRole('checkbox', { name: 'Khách vãng lai' }).check();
  await expect(page.getByLabel('Biển số', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Ghi nợ', { exact: true })).toHaveCount(0);
  await bam(page, 'Thêm phụ tùng');
  await page.getByRole('checkbox', { name: 'Chọn PT-05' }).check();
  await bam(page, 'Thêm 1 món vào đơn');
  const gia = (await hang(page, 'PT-05')).giaBan as number;
  await bam(page, 'Lưu đơn và xuất kho');
  await expect(page.getByText(/^Khách vãng lai trả đủ ngay/).first()).toBeVisible();
  await page.getByRole('button', { name: /^Thu đủ/ }).click();
  await chup(page, 'nhap-excel/ban-khach-vang-lai');
  await bam(page, 'Lưu đơn và xuất kho');
  await expect(page.getByRole('heading', { name: 'Đơn bán BH-001' })).toBeVisible();
  await expect(page.getByText('Khách vãng lai', { exact: true }).first()).toBeVisible();
  expect((await hang(page, 'PT-05')).ton).toBe(5000);
  expect((await xem(page, '/danh-muc')).quy[0].soDu).toBe(5_000_000 + gia);
});
