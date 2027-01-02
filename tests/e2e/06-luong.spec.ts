import type { Page } from '@playwright/test';
import { chon, chup, dienNgay, expect, lamApi, MAT_KHAU, nhapTon, taoTaiKhoan, test, vaiTro } from './nen.ts';

const hop = (page: Page) => page.getByRole('dialog').last();
const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).last().click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true }).last();
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();
async function cacLoi(page: Page, cau: string[]) {
  await expect(page.locator('.khung-loi').last()).toContainText(`còn ${cau.length} chỗ cần sửa`);
  for (const c of cau) await expect(page.getByText(c, { exact: true }).first()).toBeVisible();
}
async function viSaoKhoa(page: Page, nut: string, cau: string) {
  const b = page.getByRole('button', { name: nut, exact: true }).last();
  await expect(b).toBeDisabled();
  await b.hover({ force: true });
  await expect(page.getByRole('tooltip', { name: cau })).toBeVisible();
}
async function duyetNgay(page: Page) {
  await page.getByLabel('Mật khẩu chủ gara').fill(MAT_KHAU.chu);
  await bam(page, 'Duyệt ngay');
}

/** Ngày không có thật thì chữ vẫn nằm trong ô để người dùng thấy chỗ sai. */
async function goNgaySai(page: Page, nhan: string, chu: string) {
  await o(page, nhan).fill(chu);
  await o(page, nhan).press('Tab');
  await expect(page.getByText('Không có ngày này', { exact: true })).toBeVisible();
  await expect(o(page, nhan)).toHaveValue(chu);
}

const NGUOI = [['Nguyễn Văn Cường', 'Thợ gò', 9_360_000], ['Trần Văn Đạt', 'Thợ sơn', 9_360_000], ['Lê Hữu Nam', 'Thợ máy', 8_840_000], ['Phạm Văn Hải', 'Thợ điện', 8_840_000], ['Đỗ Quang Minh', 'Thợ phụ', 6_240_000], ['Nguyễn Thị Hoa', 'Kế toán', 7_800_000]] as const;
const NGHI: Record<string, number[]> = { Cường: [24], Đạt: [11, 12], Hải: [31], Minh: [1, 2] };
const ngay = (d: number) => `2026-12-${String(d).padStart(2, '0')}`;
type Nen = { id: Record<string, number>; tienMat: number; vcb: number };

/** Tháng 12 ở trang 1, chấm công đến một ngày. Bảng công, khoản cộng, phiếu ứng đều đúng số mẫu. */
async function thang12(page: Page, denNgay: number, ung = true, thuong = true): Promise<Nen> {
  const id: Record<string, number> = {};
  const dt = ['0988111222', '0912333444', '0900000003', '0900000004', '0900000005', '0900000006'];
  for (const [i, [ten, viTri, luongThang]] of NGUOI.entries()) id[ten.split(' ').at(-1) as string] = (await lamApi(page, '/nhan-vien/luu', { ten, viTri, luongThang, dienThoai: dt[i], ngayVao: '2026-01-05', nhanQua: i === 4 ? 'tien_mat' : 'chuyen_khoan' })).id;
  const nh = async (ten: string, soDuDau: number, soTaiKhoan: string) => (await lamApi(page, '/quy/them', { loai: 'ngan_hang', ten, nganHang: ten, soTaiKhoan, chuTaiKhoan: 'GARA CUONG DAT', soDuDau, tuNgay: '2026-12-01' })).id;
  const tienMat = (await lamApi(page, '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 27_811_000, tuNgay: '2026-12-01' })).id;
  const vcb = await nh('Vietcombank', 96_200_000, '0011000001');
  await nh('Techcombank', 0, '0022000002');
  await nh('MB Bank', 50_000_000, '0033000003');
  for (let d = 1; d <= denNgay; d++) {
    if (d % 7 === 6) continue;
    await lamApi(page, '/cham-cong/luu', { ngay: ngay(d), dong: Object.entries(id).map(([ten, nhanVienId]) => ({ nhanVienId, loai: NGHI[ten]?.includes(d) ? 'nghi' : ten === 'Nam' && d === 18 ? 'nua_ngay' : 'ca_ngay' })) });
  }
  const khoan = (ten: string, theo: string, soTien: number, ai: string[], dungCho: string) => lamApi(page, '/bang-luong/khoan', { thang: '2026-12', ten, dau: 'cong', theo, soTien, nhanVienIds: ai.map((a) => id[a]), dungCho });
  await khoan('Ăn trưa', 'ngay', 30_000, Object.keys(id), 'moi_thang');
  await khoan('Xăng xe', 'thang', 300_000, ['Cường', 'Hải'], 'moi_thang');
  if (thuong) {
    const t = await khoan('Thưởng', 'thang', 300_000, ['Cường', 'Đạt', 'Nam', 'Hải', 'Hoa'], 'thang_nay');
    for (const [ten, giaTri] of [['Cường', 500_000], ['Hải', 200_000], ['Hoa', 200_000]] as const) await lamApi(page, '/bang-luong/sua-o', { nhanVienId: id[ten], thang: '2026-12', o: 'khoan', khoanId: t.id, giaTri });
  }
  if (ung) for (const [ten, d, soTien, quyId, ghiChu] of [['Minh', 10, 500_000, tienMat, 'Tiền thuê nhà'], ['Đạt', 15, 500_000, tienMat, null], ['Hải', 25, 1_500_000, vcb, 'Nộp học phí cho con'], ['Cường', 28, 1_000_000, tienMat, 'Việc gia đình']] as const) await lamApi(page, '/ung-luong/luu', { nhanVienId: id[ten], soTien, quyId, ngay: ngay(d), ghiChu });
  return { id, tienMat, vcb };
}
const hangLuong = (page: Page, ten: string) => page.getByRole('row').filter({ hasText: ten });
/** Mọi con số của một hàng, kể cả số nằm trong ô nhập. */
const soTrongHang = (page: Page, ten: string) => hangLuong(page, ten).locator('td').evaluateAll((ds) => ds.slice(1, -1).map((d) => d.querySelector('input')?.value ?? (d.textContent ?? '').trim()));

test.beforeEach(async ({ page }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'keToan');
});

test('thêm nhân viên, phụ cấp, cho nghỉ việc, khóa nút Xóa', async ({ page }) => {
  const n = await thang12(page, 31);
  await page.goto('/nhan-vien');
  await expect(hangLuong(page, 'Nguyễn Văn Cường')).toContainText(/Thợ gò.*0988\.111\.222.*9\.360\.000.*26.*1\.000\.000.*9\.940\.000/);
  await expect(hangLuong(page, 'Lê Hữu Nam')).toContainText(/26,5.*10\.105\.000/);
  await chup(page, 'giai-doan-6/nhan-vien');
  await page.getByLabel('Tìm nhân viên').fill('0912.333');
  await expect(page.getByRole('row')).toHaveCount(2);
  await page.getByLabel('Tìm nhân viên').fill('');

  await bam(page, 'Thêm nhân viên');
  await o(page, 'Số điện thoại').fill('0988.12');
  await goNgaySai(page, 'Ngày vào làm', '32/12/2026');
  await o(page, 'Lương tháng').fill('8840');
  await bam(page, 'Lưu nhân viên');
  await cacLoi(page, ['Nhập tên nhân viên', 'Thiếu số, cần đủ 10 số', 'Không có ngày này']);
  await expect(hop(page).getByText('Có phải 8.840.000\u00a0đ?')).toBeVisible();
  await chup(page, 'giai-doan-6/them-nhan-vien-sai');
  await o(page, 'Họ và tên').fill('Vũ Đình Long');
  await o(page, 'Số điện thoại').fill('0900000007');
  await dienNgay(page, 'Ngày vào làm', '04/01/2027');
  await o(page, 'Lương tháng').fill('8840000');
  await expect(hop(page).getByText('Đi làm đủ 26 công, chưa có phụ cấp')).toBeVisible();
  await bam(page, 'Thêm khoản');
  await o(page, 'Phụ cấp 1, tên').fill('Ăn trưa');
  await chon(page, 'Phụ cấp 1, tính theo', 'Theo ngày đi làm');
  await o(page, 'Phụ cấp 1, số tiền').fill('30000');
  await bam(page, 'Thêm khoản');
  await o(page, 'Phụ cấp 2, tên').fill('Xăng xe');
  await chon(page, 'Phụ cấp 2, tính theo', 'Cả tháng');
  await o(page, 'Phụ cấp 2, số tiền').fill('300000');
  await expect(hop(page).getByText('Đi làm đủ 26 công thì nhận')).toBeVisible();
  await expect(hop(page).getByText('9.920.000 đ')).toBeVisible();
  await chup(page, 'giai-doan-6/them-nhan-vien');
  await bam(page, 'Lưu nhân viên');
  await expect(page.getByText('Đã lưu Vũ Đình Long')).toBeVisible();
  await expect(hangLuong(page, 'Vũ Đình Long')).toContainText('8.840.000');

  await hangLuong(page, 'Phạm Văn Hải').getByRole('button', { name: 'Sửa', exact: true }).click();
  await viSaoKhoa(page, 'Xóa', 'Đã có ngày công. Bấm Cho nghỉ việc để ẩn đi.');
  await bam(page, 'Cho nghỉ việc');
  await expect(hop(page)).toContainText('Cho Phạm Văn Hải nghỉ việc?');
  await expect(hop(page)).toContainText('Hải không còn trong bảng chấm công. Còn 8.620.000 đ lương tháng 12 chưa trả. Hồ sơ và bảng công cũ vẫn được giữ.');
  await chup(page, 'giai-doan-6/cho-nghi-viec');
  await hop(page).getByRole('button', { name: 'Cho nghỉ việc', exact: true }).click();
  await expect(page.getByText('Đã cho Hải nghỉ việc')).toBeVisible();
  await expect(hangLuong(page, 'Phạm Văn Hải')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Đã nghỉ việc (1)' }).click();
  await expect(hangLuong(page, 'Phạm Văn Hải')).toContainText('Nghỉ từ 31/12/2026');
  // Người nghỉ việc vẫn còn trong bảng lương tháng 12 để trả nốt.
  expect((await xem(page, '/bang-luong?thang=2026-12')).dong.map((d: { id: number }) => d.id)).toContain(n.id.Hải);
});

test('chấm công: một câu, sửa một ô, cả xưởng, ngày chưa tới', async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-31', '17:15');
  const n = await thang12(page, 30, false, false);
  await page.goto('/cham-cong');
  const bang = page.getByRole('table', { name: 'Bảng công tháng 12/2026' });
  const hangCong = (ten: string) => bang.getByRole('row').filter({ hasText: ten });
  await expect(hangCong('Lê Hữu Nam').getByRole('cell').last()).toHaveText('25,5');
  await expect(bang.getByRole('columnheader').nth(1)).toHaveText('T31');
  await expect(bang.getByRole('columnheader').nth(6)).toHaveText('CN6');

  const cau = page.getByLabel('Chấm công bằng một câu');
  await cau.fill('Hôm nay Tuấn nghỉ, còn lại đi đủ');
  await expect(page.getByText('Chưa hiểu chữ "Tuấn"')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đúng, lưu lại' })).toHaveCount(0);
  await cau.fill('Hôm nay Hải nghỉ, còn lại đi đủ');
  await expect(page.getByText('Máy hiểu là: ngày 31/12, Phạm Văn Hải nghỉ, 5 người còn lại làm cả ngày.')).toBeVisible();
  await chup(page, 'giai-doan-6/cham-cong-mot-cau');
  await bam(page, 'Đúng, lưu lại');
  for (const [ten, so] of [['Cường', '26'], ['Đạt', '25'], ['Nam', '26,5'], ['Hải', '26'], ['Minh', '25'], ['Hoa', '27']]) await expect(hangCong(NGUOI.find(([t]) => t.endsWith(` ${ten}`))?.[0] as string).getByRole('cell').last()).toHaveText(so as string);
  await chup(page, 'giai-doan-6/cham-cong');

  // Sửa một ô, có ghi chú, rồi trả lại như cũ.
  await page.getByRole('button', { name: 'Lê Hữu Nam, 18/12: Nửa ngày' }).click();
  await expect(page.getByText('Lê Hữu Nam, thứ Sáu 18/12')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Nửa ngày' })).toBeChecked();
  await chup(page, 'giai-doan-6/sua-ngay-cong');
  await page.getByRole('radio', { name: 'Nghỉ' }).check();
  await page.getByLabel('Ghi chú', { exact: true }).fill('Việc nhà');
  await bam(page, 'Lưu');
  await expect(hangCong('Lê Hữu Nam').getByRole('cell').last()).toHaveText('26');
  await expect(page.getByRole('button', { name: 'Lê Hữu Nam, 18/12: Nghỉ' })).toHaveText('N');
  // Chủ nhật có đi làm thì bấm vào ô trống.
  await page.getByRole('button', { name: 'Nguyễn Thị Hoa, 27/12: chưa chấm' }).click();
  await bam(page, 'Lưu');
  await expect(page.getByText('Chọn cả ngày, nửa ngày hoặc nghỉ')).toBeVisible();
  await expect(page.getByText('Chủ nhật: cả ngày 1,5 công, nửa ngày 0,75 công', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Nửa ngày' }).check();
  await bam(page, 'Lưu');
  await expect(hangCong('Nguyễn Thị Hoa').getByRole('cell').last()).toHaveText('27,75');
  await page.getByRole('button', { name: 'Nguyễn Thị Hoa, 27/12: Nửa ngày, 0,75 công' }).click();
  await page.getByRole('radio', { name: 'Cả ngày' }).check();
  await chup(page, 'cham-cong-chu-nhat/sua-mot-o');
  await bam(page, 'Lưu');
  await expect(hangCong('Nguyễn Thị Hoa').getByRole('cell').last()).toHaveText('28,5');
  await expect(page.getByRole('button', { name: 'Nguyễn Thị Hoa, 27/12: Cả ngày, 1,5 công' })).toHaveText('1,5');

  // Chấm cả xưởng một chủ nhật: bấm vào đầu cột CN.
  await bang.getByRole('columnheader').nth(20).getByRole('button').click();
  await expect(hop(page)).toContainText('Chấm công cả xưởng, chủ nhật 20/12');
  await expect(hop(page)).toContainText('Chủ nhật tínhcả ngày 1,5 công, nửa ngày 0,75 công');
  await chon(page, '20/12, Lê Hữu Nam', 'Nửa ngày');
  await chon(page, '20/12, Nguyễn Văn Cường', 'Nghỉ');
  await chup(page, 'cham-cong-chu-nhat/ca-xuong');
  await bam(page, 'Lưu chấm công');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  for (const [ten, so] of [['Nguyễn Văn Cường', '26'], ['Lê Hữu Nam', '26,75'], ['Nguyễn Thị Hoa', '30']]) await expect(hangCong(ten as string).getByRole('cell').last()).toHaveText(so as string);
  await chup(page, 'cham-cong-chu-nhat/bang-cong');
  // Bảng lương: công nhân 1,5, ăn trưa vẫn một bữa một ngày.
  await page.goto('/bang-luong');
  await expect(hangLuong(page, 'Nguyễn Thị Hoa')).toContainText('9.000.000');
  await expect(hangLuong(page, 'Nguyễn Thị Hoa').getByLabel('Ăn trưa, Nguyễn Thị Hoa')).toHaveValue('870.000');
  await chup(page, 'cham-cong-chu-nhat/bang-luong');
  await page.goto('/cham-cong');

  // Câu chưa nhắc hết mọi người: bấm Sửa thì người còn thiếu phải chọn.
  await cau.fill('Hôm nay Cường, Đạt, Nam, Minh, Hoa đi đủ');
  await bam(page, 'Sửa');
  await bam(page, 'Lưu chấm công');
  await cacLoi(page, ['Chọn cả ngày, nửa ngày hoặc nghỉ']);
  await expect(page.locator('.khung-loi')).toContainText('Hải, chưa chọn');
  await chup(page, 'giai-doan-6/cham-ca-xuong-sai');
  await chon(page, 'Hôm nay, Phạm Văn Hải', 'Nghỉ');
  await o(page, 'Ghi chú, Phạm Văn Hải').fill('Việc nhà');
  await expect(hop(page)).toContainText('Đi làm5 người');
  await expect(hop(page)).toContainText('Nghỉ1 người');
  await chup(page, 'giai-doan-6/cham-ca-xuong');
  await bam(page, 'Lưu chấm công');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const hai = (await xem(page, '/cham-cong?thang=2026-12')).nguoi.find((x: { ten: string }) => x.ten === 'Phạm Văn Hải');
  expect(hai.o['2026-12-31']).toEqual({ loai: 'nghi', ghiChu: 'Việc nhà' });

  // Ngày chưa tới thì không bấm được.
  mayChu.datGio('2026-12-31', '17:20');
  await page.goto('/cham-cong?thang=2027-01');
  await expect(page.getByRole('button', { name: 'Nguyễn Văn Cường, 01/01: chưa chấm' })).toBeDisabled();
  expect(n.id.Hải).toBeTruthy();
});

test('ứng lương: báo sai từng ô, tạm tính, in phiếu, hủy phiếu', async ({ page, mayChu, context }) => {
  mayChu.datGio('2026-12-28', '14:30');
  await vaiTro(page, 'keToan');
  const n = await thang12(page, 28, false, false);
  for (const [ten, d, soTien, ghiChu] of [['Minh', 10, 500_000, 'Tiền thuê nhà'], ['Đạt', 15, 500_000, null], ['Hải', 25, 1_500_000, 'Nộp học phí cho con']] as const) await lamApi(page, '/ung-luong/luu', { nhanVienId: n.id[ten], soTien, quyId: ten === 'Hải' ? n.vcb : n.tienMat, ngay: ngay(d), ghiChu });
  await page.goto('/ung-luong');
  await expect(page.getByText('Tháng 12/2026. Cuối tháng tự trừ vào lương')).toBeVisible();
  await bam(page, 'Lập phiếu ứng');
  await o(page, 'Số tiền').fill('0');
  await chon(page, 'Trả từ quỹ', 'Techcombank');
  await goNgaySai(page, 'Ngày', '30/02/2026');
  await bam(page, 'Chi tiền, in phiếu');
  await cacLoi(page, ['Chọn nhân viên', 'Phải lớn hơn 0', 'Techcombank còn 0\u00a0đ', 'Không có ngày này']);
  await chup(page, 'giai-doan-6/ung-luong-sai');
  await chon(page, 'Nhân viên', 'Nguyễn Văn Cường');
  await o(page, 'Số tiền').fill('1000000');
  await chon(page, 'Trả từ quỹ', 'Tiền mặt');
  await dienNgay(page, 'Ngày', '28/12/2026');
  await o(page, 'Ghi chú').fill('Việc gia đình');
  await expect(hop(page)).toContainText('Lương tháng 12 tạm tính đến hôm nay9.270.000 đ');
  await expect(hop(page)).toContainText('Còn lại sau khi ứng8.270.000 đ');
  await expect(hop(page)).toContainText('Tự tạo phiếu chiPC-004');
  await expect(hop(page)).toContainText('Lương tháng 12 của Cường bớt1.000.000 đ');
  await chup(page, 'giai-doan-6/ung-luong');
  const [phieu] = await Promise.all([context.waitForEvent('page'), bam(page, 'Chi tiền, in phiếu')]);
  await expect(phieu.getByText('Nguyễn Văn Cường ứng lương, Việc gia đình')).toBeVisible();
  await expect(phieu.getByText('Bằng chữ: Một triệu đồng.')).toBeVisible();
  await chup(phieu, 'giai-doan-6/in-phieu-ung');
  await phieu.close();
  await expect(page.getByRole('row').filter({ hasText: 'Tổng đã ứng, 4 phiếu' })).toContainText('3.500.000 đ');
  await chup(page, 'giai-doan-6/ds-ung-luong');

  // Sai số tiền thì hủy và lập lại.
  await hangLuong(page, 'TU-004').getByRole('button', { name: 'Sửa', exact: true }).click();
  await expect(hop(page)).toContainText('Sai số tiền thì hủy và lập lại.');
  await bam(page, 'Hủy');
  await hangLuong(page, 'TU-004').getByRole('button', { name: 'Hủy phiếu' }).click();
  await expect(hop(page)).toContainText('1.000.000 đ về lại Tiền mặt. Lương tháng 12 của Cường không bị trừ nữa. Phiếu chi PC-004 cũng hủy theo.');
  await chon(page, 'Lý do', 'Ghi sai số tiền');
  await bam(page, 'Hủy phiếu ứng');
  await expect(page.getByText('Cần chủ gara duyệt')).toBeVisible();
  await duyetNgay(page);
  await expect(hangLuong(page, 'TU-004')).toContainText('Đã hủy');
  await expect(page.getByRole('row').filter({ hasText: 'Tổng đã ứng, 3 phiếu' })).toContainText('2.500.000 đ');
});

test('bảng lương tháng 12 đúng số mẫu, thêm khoản, trả lương, in phiếu, hủy trả', async ({ page, context }) => {
  const n = await thang12(page, 31);
  await page.goto('/bang-luong');
  await expect(page.getByText('Tháng 12/2026, tính theo 26 công. Bấm vào ô để sửa')).toBeVisible();
  const MAU = {
    'Nguyễn Văn Cường': ['26', '9.360.000', '9.360.000', '780.000', '300.000', '500.000', '-1.000.000', '9.940.000'],
    'Trần Văn Đạt': ['25', '9.360.000', '9.000.000', '750.000', '0', '300.000', '-500.000', '9.550.000'],
    'Lê Hữu Nam': ['26,5', '8.840.000', '9.010.000', '795.000', '0', '300.000', '0', '10.105.000'],
    'Phạm Văn Hải': ['26', '8.840.000', '8.840.000', '780.000', '300.000', '200.000', '-1.500.000', '8.620.000'],
    'Đỗ Quang Minh': ['25', '6.240.000', '6.000.000', '750.000', '0', '0', '-500.000', '6.250.000'],
    'Nguyễn Thị Hoa': ['27', '7.800.000', '8.100.000', '810.000', '0', '200.000', '0', '9.110.000'],
    'Tổng 6 người': ['155,5', '', '50.310.000', '4.665.000', '600.000', '1.500.000', '-3.500.000', '53.575.000'],
  };
  await expect(hangLuong(page, 'Tổng 6 người')).toBeVisible();
  for (const [ten, so] of Object.entries(MAU)) expect(await soTrongHang(page, ten), ten).toEqual(so);
  await chup(page, 'giai-doan-6/bang-luong');

  // Thêm khoản: sai rồi đúng, chỉ xem trước chứ chưa lưu.
  await bam(page, 'Thêm khoản');
  await o(page, 'Tên khoản').fill('Ăn trưa');
  await o(page, 'Số tiền').fill('abc');
  await bam(page, 'Thêm vào bảng lương');
  await cacLoi(page, ['Đã có khoản Ăn trưa', 'Chọn cả tháng hay theo ngày đi làm', 'Chỉ nhập số', 'Chọn ít nhất 1 người']);
  await chup(page, 'giai-doan-6/them-khoan-sai');
  await o(page, 'Tên khoản').fill('Điện thoại');
  await chon(page, 'Tính theo', 'Cả tháng');
  await o(page, 'Số tiền').fill('100000');
  await bam(page, 'Chọn tất cả');
  await chon(page, 'Dùng cho', 'Mọi tháng, từ tháng 12');
  await expect(hop(page)).toContainText('Tất cả 6 người');
  await expect(hop(page)).toContainText('Bảng lương thêm cột Điện thoại');
  await expect(hop(page)).toContainText('Tổng lương tháng 12 tăng600.000 đ');
  await chup(page, 'giai-doan-6/them-khoan');
  await bam(page, 'Thêm vào bảng lương');
  await expect(hangLuong(page, 'Tổng 6 người')).toContainText('54.175.000');
  await page.getByTitle('Sửa khoản Điện thoại').first().click();
  await bam(page, 'Xóa khoản');
  await expect(hangLuong(page, 'Tổng 6 người')).toContainText('53.575.000');

  // Sửa thẳng một ô. Để trống thì về số tự tính.
  const oCong = page.getByLabel('Ngày công, Trần Văn Đạt');
  await oCong.fill('26,2');
  await oCong.press('Enter');
  await expect(page.getByText('Nhập từ 0 đến 33,5 công, lẻ thì 0,25, 0,5 hoặc 0,75')).toBeVisible();
  await oCong.fill('26');
  await oCong.press('Enter');
  await expect(hangLuong(page, 'Trần Văn Đạt')).toContainText('9.940.000');
  await oCong.fill('');
  await oCong.press('Enter');
  await expect(hangLuong(page, 'Trần Văn Đạt')).toContainText('9.550.000');
  await expect(oCong).toHaveValue('25');

  // Trả ba người trước, còn ba người.
  await lamApi(page, '/bang-luong/tra', { thang: '2026-12', dong: [['Cường', 9_940_000], ['Đạt', 9_550_000], ['Nam', 10_105_000]].map(([ten, conNhan]) => ({ nhanVienId: n.id[ten as string], conNhan, quyId: n.vcb })) });
  await page.reload();
  await viSaoKhoa(page, 'Phiếu lương của Nguyễn Thị Hoa', 'Trả lương xong mới in phiếu.');
  await bam(page, 'Trả 3 người còn lại');
  await expect(hop(page)).not.toContainText('Nguyễn Văn Cường');
  await chon(page, 'Trả lương Hải từ quỹ', 'Techcombank');
  await bam(page, 'Trả lương 3 người');
  await cacLoi(page, ['Techcombank còn 0\u00a0đ. Chọn quỹ khác.', 'Chọn quỹ trả lương']);
  await expect(page.locator('.khung-loi')).toContainText('Hải, quỹ không đủ tiền');
  await expect(page.locator('.khung-loi')).toContainText('Hoa, chưa chọn quỹ');
  await chup(page, 'giai-doan-6/tra-luong-sai');
  await chon(page, 'Trả lương Hải từ quỹ', 'Vietcombank');
  await chon(page, 'Trả lương Hoa từ quỹ', 'MB Bank');
  await expect(hop(page)).toContainText('Tổng trả lần này23.980.000 đ');
  await expect(hop(page)).toContainText('Tự tạo3 phiếu chi');
  await chup(page, 'giai-doan-6/tra-luong');
  await bam(page, 'Trả lương 3 người');
  await expect(page.getByText('Đã trả lương 3 người, 23.980.000 đ')).toBeVisible();
  await expect(page.getByText('Đã trả', { exact: true })).toHaveCount(6);
  await expect(page.getByRole('button', { name: 'Trả lương', exact: true })).toBeDisabled();
  await chup(page, 'giai-doan-6/bang-luong-da-tra');
  const [quyMat] = (await xem(page, '/danh-muc')).quy;
  expect(quyMat.soDu).toBe(27_811_000 - 2_000_000 - 6_250_000);

  // Phiếu lương của Cường.
  const [phieu] = await Promise.all([context.waitForEvent('page'), hangLuong(page, 'Nguyễn Văn Cường').getByRole('button', { name: 'Phiếu lương' }).click()]);
  for (const c of ['Phiếu lương tháng 12/2026', 'Lương tháng 9.360.000, đi làm 26 trên 26 công', 'Ăn trưa: 26 ngày x 30.000', 'Xăng xe', 'Thưởng', 'Đã ứng ngày 28/12', '9.940.000 đ', 'Người nhận', 'Đại diện gara']) await expect(phieu.getByText(c, { exact: true }).first()).toBeVisible();
  await chup(phieu, 'giai-doan-6/phieu-luong');
  await phieu.goto('/in/bang-luong/2026-12');
  await expect(phieu.getByRole('row').filter({ hasText: 'Tổng 6 người' })).toContainText('53.575.000');
  await chup(phieu, 'giai-doan-6/in-bang-luong');
  await phieu.close();

  // Đã trả thì khóa ngày công. Hủy trả thì tiền về quỹ và mở lại.
  await page.goto('/cham-cong');
  await page.getByRole('button', { name: 'Nguyễn Văn Cường, 24/12: Nghỉ' }).click();
  await expect(hop(page)).toContainText('Cường đã nhận lương tháng 12');
  await expect(hop(page)).toContainText('Không sửa được ngày công và phụ cấp tháng 12 của Cường. Phần chênh lệch có thể thêm thành một khoản ở tháng 1.');
  await bam(page, 'Đóng');
  await page.goto('/ung-luong');
  await viSaoKhoa(page, 'Hủy phiếu', 'Đã trừ vào lương tháng này.');
  await page.goto('/bang-luong');
  await hangLuong(page, 'Nguyễn Văn Cường').getByRole('button', { name: 'Hủy trả' }).click();
  await expect(hop(page)).toContainText('9.940.000 đ về lại Vietcombank.');
  await chon(page, 'Lý do', 'Sai ngày công');
  await chup(page, 'giai-doan-6/huy-tra-luong');
  await bam(page, 'Hủy trả lương');
  await duyetNgay(page);
  await expect(page.getByLabel('Ngày công, Nguyễn Văn Cường')).toHaveValue('26');
  expect((await xem(page, '/danh-muc')).quy.find((q: { id: number }) => q.id === n.vcb).soDu).toBe(96_200_000 - 1_500_000 - 9_550_000 - 10_105_000 - 8_620_000);
});

test('tháng cũ đã trả lương: sửa ngày công thì mở form ghi vào tháng này', async ({ page, mayChu }) => {
  const n = await thang12(page, 31);
  await lamApi(page, '/bang-luong/tra', { thang: '2026-12', dong: [{ nhanVienId: n.id.Cường, conNhan: 9_940_000, quyId: n.vcb }] });
  mayChu.datGio('2027-01-04', '08:30');
  await vaiTro(page, 'keToan');
  await page.goto('/cham-cong?thang=2026-12');
  await page.getByRole('button', { name: 'Nguyễn Văn Cường, 24/12: Nghỉ' }).click();
  await chup(page, 'giai-doan-6/da-nhan-luong');
  await bam(page, 'Ghi vào tháng 1');
  await expect(page.getByText('Tháng 01/2027, tính theo 26 công. Bấm vào ô để sửa')).toBeVisible();
  await expect(hop(page)).toContainText('Nguyễn Văn Cường');
  await o(page, 'Tên khoản').fill('Bù ngày 24/12');
  await chon(page, 'Tính theo', 'Cả tháng');
  await o(page, 'Số tiền').fill('390000');
  await bam(page, 'Thêm vào bảng lương');
  await expect(hangLuong(page, 'Nguyễn Văn Cường')).toContainText('390.000');
  expect((await xem(page, '/bang-luong?thang=2026-12')).dong[0].conNhan).toBe(9_940_000);
});

test('người nghỉ phép: chặn khi xuất kho, form Thêm công thợ không còn hỏi thợ nào làm', async ({ page }) => {
  const n = await thang12(page, 31, false, false);
  await vaiTro(page, 'chu');
  await nhapTon(page, [{ ma: 'SN-02', ten: 'Bả Matit', kho: 'son_go', dvt: 'Hộp', soLuong: 5000, giaVon: 150_000 }]);
  await vaiTro(page, 'keToan');
  await page.goto('/kho');
  await bam(page, 'Xuất kho nội bộ');
  await chon(page, 'Người nhận', 'Phạm Văn Hải');
  await chon(page, 'Dùng cho xe', 'Dùng chung');
  await chon(page, 'Dòng 1, mặt hàng', 'Bả Matit');
  await o(page, 'Dòng 1, số lượng').fill('1');
  await bam(page, 'Xuất kho');
  await cacLoi(page, ['Hải đang nghỉ phép ngày 31/12']);
  await chup(page, 'giai-doan-6/xuat-kho-nghi-phep');
  await page.goto('/bao-gia/lap');
  await bam(page, 'Thêm công thợ');
  // Giai đoạn 10 bỏ phân công việc, nên form này không còn ô chọn thợ để mà nhắc.
  await expect(page.getByLabel('Tên việc', { exact: true })).toBeVisible();
  await expect(page.getByText('Thợ dự kiến')).toHaveCount(0);
  expect(n.tienMat).toBeTruthy();
});
