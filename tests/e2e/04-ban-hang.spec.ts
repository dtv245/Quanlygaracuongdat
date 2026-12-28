import type { Locator, Page } from '@playwright/test';
import { anhMau, chon, chup, dienNgay, expect, lamApi, taiAnh, taoTaiKhoan, test, vaiTro } from './nen.ts';

const hop = (page: Page) => page.getByRole('dialog');
const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true });
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();
async function cacLoi(page: Page, cau: string[]) {
  await expect(page.locator('.khung-loi').last()).toContainText(`còn ${cau.length} chỗ cần sửa`);
  for (const c of cau) await expect(page.getByText(c, { exact: true }).first()).toBeVisible();
}
const ketQua = (page: Page | Locator, ten: string, so: string) => expect(page.locator('.ant-flex').filter({ hasText: new RegExp(`^${ten.replace(/[().]/g, '\\$&')}${so.replace(/[().]/g, '\\$&')}$`) }).first()).toBeVisible();
/** Gõ ngày giờ vào ô có cả ngày và giờ. */
async function dienGio(page: Page, nhan: string, luc: string) {
  const x = page.getByRole('textbox', { name: nhan, exact: true });
  await x.fill(luc);
  await x.press('Enter');
}

const ANH = { truoc: anhMau('truoc.png', [120, 140, 160]), sau: anhMau('sau.png', [90, 110, 140]), trai: anhMau('trai.png', [150, 150, 130]), phai: anhMau('phai.png', [130, 120, 110]), hong: anhMau('tai-xe-truoc.png', [200, 120, 90]), nhanTin: anhMau('tin-nhan.png', [210, 230, 250]) };
/** Thêm ảnh vào ô thứ i trong khung có tên cho trước. */
const themAnh = (page: Page, khung: string, i: number, tep: ReturnType<typeof anhMau>) => page.locator('.ant-card', { hasText: khung }).last().locator('input[type=file]').nth(i).setInputFiles(tep);

const HANG = [
  { ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 1000, giaVon: 1_250_000, giaBan: 1_800_000 },
  { ma: 'PT-05', ten: 'Lọc dầu Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 6000, giaVon: 85_000, giaBan: 150_000 },
  { ma: 'PT-11', ten: 'Đèn sương mù trái Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 0, giaVon: 620_000, giaBan: 950_000 },
  { ma: 'SN-02', ten: 'Bả Matit trét Autowave', kho: 'son_go', dvt: 'Hộp', soLuong: 8000, giaVon: 150_000, giaBan: 195_000 },
  { ma: 'SN-04', ten: 'Dầu bóng 2K', kho: 'son_go', dvt: 'Lít', soLuong: 2000, giaVon: 340_000, giaBan: 400_000 },
];
type Nen = { hungPhat: number; baoViet: number; tienMat: number; vcb: number; dat: number; hang: Record<string, number> };
/** Một ngày bình thường của gara: kho có hàng, hai quỹ, thợ, danh mục công và xe của A. Dũng. */
async function nenBan(page: Page): Promise<Nen> {
  const id = async (duong: string, dl: object): Promise<number> => (await lamApi(page, duong, dl)).id;
  await lamApi(page, '/kho/ton-dau', { dong: HANG.filter((h) => h.soLuong).map(({ giaBan: _g, ...h }) => h) });
  const co = Object.fromEntries((await xem(page, '/danh-muc')).matHang.map((m: { id: number; ma: string }) => [m.ma, m.id]));
  const hang: Record<string, number> = {};
  for (const { soLuong: _s, giaVon, ...m } of HANG) hang[m.ma] = await id('/mat-hang/luu', { ...m, giaVon, tonToiThieu: 0, viTri: null, id: co[m.ma] ?? null });
  const tienMat = await id('/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 25_811_000, tuNgay: '2026-12-01' });
  const vcb = await id('/quy/them', { loai: 'ngan_hang', ten: 'Vietcombank', nganHang: 'Vietcombank', soTaiKhoan: '0011000001', chuTaiKhoan: 'GARA CUONG DAT', soDuDau: 96_200_000, tuNgay: '2026-12-01' });
  const hungPhat = await id('/ncc/luu', { ten: 'Phụ Tùng Hùng Phát', dienThoai: '0900000321', nhomHang: ['Phụ tùng'], soNgayNo: 30 });
  await id('/nhan-vien/luu', { ten: 'Nguyễn Văn Cường', viTri: 'Thợ gò', luongThang: 9_500_000 });
  const dat = await id('/nhan-vien/luu', { ten: 'Trần Văn Đạt', viTri: 'Thợ sơn', luongThang: 9_500_000 });
  await id('/nhan-vien/luu', { ten: 'Đỗ Quang Minh', viTri: 'Thợ điện', luongThang: 9_000_000 });
  await lamApi(page, '/khach-xe/them', { ten: 'A. Dũng', dienThoai: '0900000112', loai: 'le', bienSo: '89C-112.99', dongXe: 'Toyota Vios', namSx: 2020 });
  const baoViet = await id('/khach/luu-bao-hiem', { ten: 'Bảo Việt Hưng Yên', dienThoai: '0900000500' });
  for (const [ten, nhom, donGia, baoHanhThang] of [['Gò nắn tai xe trước', 'go', 900_000, 0], ['Sơn tai xe trước', 'son', 1_200_000, 6], ['Thay dầu, lọc dầu', 'may', 750_000, 0], ['Cân bằng động 4 bánh', 'may', 870_000, 0]] as const) await lamApi(page, '/cong-tho/luu', { ten, nhom, donGia, baoHanhThang });
  return { hungPhat, baoViet, tienMat, vcb, dat, hang };
}

let n: Nen;
test.beforeEach(async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-30', '14:30');
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  n = await nenBan(page);
  await vaiTro(page, 'keToan');
});

/** Thêm một việc qua popup Thêm công thợ. */
async function themCong(page: Page, nhom: string, ten: string, gia?: string, tho?: string) {
  await bam(page, 'Thêm công thợ');
  await chon(page, 'Nhóm việc', nhom);
  await o(page, 'Tên việc').fill(ten);
  await page.keyboard.press('Escape');
  if (gia) await o(page, 'Đơn giá').fill(gia);
  if (tho) await chon(page, 'Thợ dự kiến', tho);
}

test('trọn xe 89C-112.99: nhận xe, báo giá, khách duyệt, mua đèn, làm xong, thu 500.000 đ, giao xe, lãi 2.510.000 đ', async ({ page, mayChu, context }) => {
  test.setTimeout(180_000);
  // ---------- Nhận xe
  await page.goto('/tiep-nhan');
  await expect(page.getByText('Không có xe nào ở xưởng')).toBeVisible();
  await bam(page, 'Nhận xe');
  await expect(page.getByRole('heading', { name: 'Tiếp nhận xe' })).toBeVisible();
  await dienGio(page, 'Hẹn trả xe', '30/12/2026, 09:00');
  await bam(page, 'Nhận xe, in biên nhận');
  await cacLoi(page, ['Thiếu số. Ví dụ đúng: 89C-112.99', 'Nhập tên chủ xe', 'Nhập số điện thoại', 'Nhập số km trên đồng hồ', 'Chọn mức xăng khi nhận', 'Giờ hẹn đã qua', 'Ghi khách muốn sửa gì', 'Cần ít nhất 4 ảnh: trước, sau, trái, phải']);
  await chup(page, 'giai-doan-4/tiep-nhan-loi');
  await o(page, 'Biển số').fill('89c11299');
  await expect(page.getByText('Toyota Vios 2020. Đã có hồ sơ, vào lần thứ 1')).toBeVisible();
  await expect(o(page, 'Chủ xe')).toHaveValue('A. Dũng');
  await expect(o(page, 'Điện thoại')).toHaveValue('0900.000.112');
  await o(page, 'Số km').fill('42850');
  await chon(page, 'Mức xăng', 'Nửa bình');
  await dienGio(page, 'Hẹn trả xe', '31/12/2026, 17:00');
  await o(page, 'Yêu cầu của khách').fill('Gò, sơn tai xe trước bên lái. Thay cản trước và đèn sương mù trái');
  await o(page, 'Đồ khách để lại').fill('Dây sạc điện thoại');
  // Chụp liền bốn góc, mạng chậm nên bốn ảnh tải xong gần cùng lúc: không ảnh nào được mất.
  await page.route('**/api/tep', async (r) => { await new Promise((xong) => setTimeout(xong, 800)); await r.continue(); });
  for (const [k, t] of [ANH.truoc, ANH.sau, ANH.trai, ANH.phai].entries()) await themAnh(page, 'Ảnh xe lúc nhận', k, t);
  await expect(page.getByText('Ảnh xe lúc nhận, 4 trên 4')).toBeVisible();
  await page.unroute('**/api/tep');
  await themAnh(page, 'Ảnh chỗ hỏng', 0, ANH.hong);
  await page.getByRole('checkbox', { name: 'Vết xước, móp có sẵn đã ghi' }).check();
  await expect(page.getByAltText('tai-xe-truoc.png')).toBeVisible();
  await chup(page, 'giai-doan-4/tiep-nhan');
  const bienNhan = context.waitForEvent('page');
  await bam(page, 'Nhận xe, in biên nhận');
  const inBn = await bienNhan;
  await expect(inBn.getByRole('heading', { name: 'Biên nhận xe' })).toBeVisible();
  await expect(inBn.getByText('42.850 km')).toBeVisible();
  await chup(inBn, 'giai-doan-4/in-bien-nhan');
  await inBn.close();
  await expect(page.getByText('Đã nhận xe 89C-112.99, phiếu TN-001')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'TN-001' })).toContainText('A. Dũng');
  await chup(page, 'giai-doan-4/tiep-nhan-ds');

  // ---------- Lập báo giá BG-001
  await page.getByRole('row').filter({ hasText: 'TN-001' }).getByRole('button', { name: 'Lập báo giá' }).click();
  await expect(page.getByRole('heading', { name: 'Lập báo giá BG-001' })).toBeVisible();
  await expect(page.getByText('Lấy khách, xe và yêu cầu từ phiếu tiếp nhận TN-001')).toBeVisible();
  await expect(o(page, 'Số km')).toHaveValue('42.850');
  await chon(page, 'Loại khách', 'Bảo hiểm');
  await chon(page, 'Công ty bảo hiểm', 'Bảo Việt Hưng Yên');
  await themCong(page, 'Gò', 'Gò nắn tai xe trước', undefined, 'Nguyễn Văn Cường');
  await expect(hop(page).getByText('Có trong danh mục')).toBeVisible();
  await expect(o(page, 'Đơn giá')).toHaveValue('900.000');
  await chup(page, 'giai-doan-4/them-cong-tho');
  await bam(page, 'Thêm vào báo giá');
  await themCong(page, 'Sơn', 'Sơn tai xe trước', undefined, 'Trần Văn Đạt');
  await bam(page, 'Thêm vào báo giá');
  await bam(page, 'Thêm phụ tùng');
  await page.getByRole('checkbox', { name: 'Chọn PT-01' }).check();
  await page.getByRole('checkbox', { name: 'Chọn PT-11' }).check();
  await expect(hop(page).getByText('Hết hàng, sẽ nhắc tạo phiếu mua')).toBeVisible();
  await chup(page, 'giai-doan-4/chon-phu-tung');
  await bam(page, 'Thêm 2 món vào báo giá');
  await themCong(page, 'Khác', 'Kiểm tra, cân chỉnh đèn', '350000', 'Đỗ Quang Minh');
  await bam(page, 'Thêm vào báo giá');
  await o(page, 'Dòng 3, số lượng').fill('1,5');
  await o(page, 'Dòng 4, đơn giá').fill('500000');
  await dienNgay(page, 'Có hiệu lực đến', '29/12/2026');
  await bam(page, 'Lưu và xem trước');
  await expect(page.getByText('Khách bảo hiểm phải có số hồ sơ')).toBeVisible();
  await expect(page.getByText('Tính theo cái, nhập số tròn')).toBeVisible();
  await expect(page.getByText('Thấp hơn giá vốn 620.000 đ')).toBeVisible();
  await expect(page.getByText('Phải sau ngày lập 30/12/2026')).toBeVisible();
  await expect(page.getByText('Chọn ai trả')).toHaveCount(5);
  await chup(page, 'giai-doan-4/bao-gia-loi');
  await o(page, 'Số hồ sơ bồi thường').fill('BV-HY-2612-045');
  await o(page, 'Dòng 3, số lượng').fill('1');
  await o(page, 'Dòng 4, đơn giá').fill('950000');
  await dienNgay(page, 'Có hiệu lực đến', '15/01/2027');
  for (const i of [1, 2, 3, 4]) await chon(page, `Dòng ${i}, ai trả`, 'Bảo hiểm');
  await chon(page, 'Dòng 5, ai trả', 'Khách');
  await o(page, 'Ghi chú nội bộ').fill('Giám định viên hẹn 15:00');
  await bam(page, 'Sửa cách chia');
  await o(page, 'Mức khách tự trả theo hợp đồng').fill('500000');
  await o(page, 'Giám định viên').fill('Anh Nam');
  await o(page, 'Điện thoại giám định viên').fill('0900000333');
  await ketQua(hop(page), 'Bảo hiểm trả', '4.350.000 đ');
  await chup(page, 'giai-doan-4/chia-tien-bao-hiem');
  await bam(page, 'Lưu cách chia');
  await ketQua(page, 'Tổng báo giá', '5.200.000 đ');
  await ketQua(page, 'Khách trả', '850.000 đ');
  await expect(page.getByText('Kho còn 1, đủ')).toBeVisible();
  await expect(page.getByText('Hết hàng. Vẫn báo giá được, cần mua thêm.')).toBeVisible();
  await chup(page, 'giai-doan-4/lap-bao-gia');
  await bam(page, 'Lưu và xem trước');
  await expect(page.getByRole('heading', { name: 'Báo giá BG-001' })).toBeVisible();

  // ---------- Gửi khách, khách đồng ý 4 trên 5 việc
  await bam(page, 'Lưu và gửi khách');
  await expect(page.getByText('Bản gửi khách không có giá vốn, tồn kho và ghi chú nội bộ.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Nội dung tin, sửa được' })).toHaveValue(/BG-001.*5\.200\.000 đ/s);
  await chup(page, 'giai-doan-4/gui-bao-gia');
  await bam(page, 'Đã gửi');
  await expect(page.getByRole('button', { name: 'Khách đồng ý', exact: true })).toBeEnabled();
  await chup(page, 'giai-doan-4/bao-gia-chi-tiet');
  await bam(page, 'Khách đồng ý');
  await page.getByRole('checkbox', { name: 'Khách làm Kiểm tra, cân chỉnh đèn' }).uncheck();
  await bam(page, 'Xác nhận và giao thợ');
  await expect(hop(page).getByText('Chọn cách khách xác nhận')).toBeVisible();
  await chup(page, 'giai-doan-4/khach-dong-y-loi');
  await chon(page, 'Lý do bỏ hạng mục 5', 'Khách');
  await chon(page, 'Khách xác nhận bằng', 'Zalo');
  await o(page, 'Người xác nhận').fill('A. Dũng');
  await hop(page).locator('input[type=file]').setInputFiles(ANH.nhanTin);
  await expect(hop(page).getByText('Khách đồng ý 4 trên 5 hạng mục')).toBeVisible();
  await expect(hop(page).getByText('4.850.000 đ')).toBeVisible();
  await expect(hop(page).getByText('Hết hàng, cần mua')).toBeVisible();
  await chup(page, 'giai-doan-4/khach-dong-y');
  await bam(page, 'Xác nhận và giao thợ');
  await expect(page.getByText('Khách đã đồng ý BG-001')).toBeVisible();
  await expect(page.getByText('Còn thiếu 1 cái Đèn sương mù trái Vios')).toBeVisible();
  await chup(page, 'giai-doan-4/bao-gia-cho-hang');

  // ---------- Mua đèn đang thiếu, nhận hàng rồi xuất vật tư sơn
  await bam(page, 'Tạo phiếu mua');
  await expect(o(page, 'Dòng 1, số lượng')).toHaveValue('1');
  await expect(page.getByText('BG-001, 89C-112.99').first()).toBeVisible();
  await o(page, 'Dòng 1, số lượng').fill('2');
  await o(page, 'Dòng 1, đơn giá').fill('620000');
  await chon(page, 'Nhà cung cấp', 'Phụ Tùng Hùng Phát');
  await bam(page, 'Thêm dòng');
  await chon(page, 'Dòng 2, mã hàng', 'PT-01');
  await o(page, 'Dòng 2, số lượng').fill('2');
  await o(page, 'Dòng 2, đơn giá').fill('1250000');
  await ketQua(page, 'Tổng phiếu mua', '3.740.000 đ');
  await chup(page, 'giai-doan-4/phieu-mua-cho-xe');
  await bam(page, 'Lưu phiếu mua');
  await expect(page.getByRole('heading', { name: 'Phiếu mua MH-001' })).toBeVisible();
  await expect(page.getByText('Mua cho BG-001, 89C-112.99')).toBeVisible();
  const dongMua = (await xem(page, '/mua-hang/chi-tiet?id=1')).dong;
  await lamApi(page, '/mua-hang/nhan', { phieuMuaId: 1, ngay: '2026-12-30', nguoiNhanId: n.dat, tra: { kieu: 'ghi_no', hanTra: '2027-01-29' }, dong: dongMua.map((d: { id: number; soLuong: number; donGia: number }) => ({ dongId: d.id, thucNhan: d.soLuong, loi: 0, donGia: d.donGia })) });
  const bg = await xem(page, '/bao-gia/chi-tiet?id=1');
  expect(bg.trangThai).toBe('da_duyet');
  await lamApi(page, '/kho/xuat', { nguoiNhanId: n.dat, dungCho: `xe:${bg.xeId}`, ngay: '2026-12-30', dong: [{ matHangId: n.hang['SN-02'], soLuong: 2000 }, { matHangId: n.hang['SN-04'], soLuong: 500 }] });

  // ---------- Thợ làm xong, lên đơn BH-001
  await page.goto('/phan-cong?xe=89C-112.99');
  await expect(page.getByText('Để biết ai đang làm xe nào. Không dùng để tính lương')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Gò nắn tai xe trước' })).toContainText('Nguyễn Văn Cường');
  await chon(page, 'Trạng thái Gò nắn tai xe trước', 'Đã xong');
  await expect(page.getByRole('tab', { name: 'Đã xong (1)' })).toBeVisible();
  await chup(page, 'giai-doan-4/phan-cong');
  await page.goto('/ban-hang/tu-bao-gia/1');
  await bam(page, 'Lưu đơn và thu tiền');
  await cacLoi(page, ['Việc phải xong mới đưa vào đơn. Đổi trạng thái ở màn Phân công việc.']);
  await chup(page, 'giai-doan-4/tao-don-loi');
  mayChu.datGio('2026-12-31', '17:10');
  await vaiTro(page, 'keToan');
  await page.goto('/phan-cong?xe=89C-112.99');
  await chon(page, 'Trạng thái Sơn tai xe trước', 'Đã xong');
  await expect(page.getByRole('tab', { name: 'Đã xong (2)' })).toBeVisible();
  await page.goto('/ban-hang');
  await expect(page.getByText('1 xe đã làm xong, chưa tạo đơn bán')).toBeVisible();
  await page.getByRole('link', { name: 'Tạo đơn bán' }).click();
  await expect(page.getByRole('heading', { name: 'Tạo đơn bán BH-001' })).toBeVisible();
  await expect(page.getByText('Lãi trước tiền công thợ: 2.980.000 đ')).toBeVisible();
  await ketQua(page, 'Tổng đơn', '4.850.000 đ');
  await chup(page, 'giai-doan-4/tao-don');
  await bam(page, 'Lưu đơn và thu tiền');
  await expect(page.getByText('Đã lưu đơn BH-001, 4.850.000 đ')).toBeVisible();

  // ---------- Thu tiền: khách 500.000 đ, bảo hiểm ghi nợ. Bấm hai lần chỉ có một phiếu thu
  await expect(hop(page)).toContainText('Thu tiền đơn BH-001');
  await expect(o(page, 'Dòng 2, số tiền')).toHaveValue('4.350.000');
  await o(page, 'Dòng 1, khách đưa').fill('400000');
  await dienNgay(page, 'Dòng 2, hạn trả', '30/12/2026');
  await bam(page, 'Xác nhận và in phiếu thu');
  await cacLoi(page, ['Khách đưa 400.000 đ, còn thiếu 100.000 đ', 'Hạn trả 30/12/2026 đang trước ngày bán']);
  await chup(page, 'giai-doan-4/thu-tien-loi');
  await o(page, 'Dòng 1, khách đưa').fill('500000');
  await dienNgay(page, 'Dòng 2, hạn trả', '15/01/2027');
  await ketQua(hop(page), 'Thu ngay, vào quỹ tiền mặt', '500.000 đ');
  await ketQua(hop(page), 'Ghi vào công nợ', '4.350.000 đ');
  await ketQua(hop(page), 'Chênh lệch', '0 đ');
  await chup(page, 'giai-doan-4/thu-tien');
  const inPhieu = context.waitForEvent('page');
  await page.getByRole('button', { name: 'Xác nhận và in phiếu thu', exact: true }).dblclick();
  const pt = await inPhieu;
  await expect(pt.getByRole('heading', { name: 'Phiếu thu' })).toBeVisible();
  await expect(pt.getByText('Bằng chữ: Năm trăm nghìn đồng.')).toBeVisible();
  await chup(pt, 'giai-doan-4/in-phieu-thu');
  await pt.close();
  await expect(page.getByText('Đã thu tiền đơn BH-001')).toBeVisible();
  const don = await xem(page, '/don-ban/chi-tiet?id=1');
  expect(don.phieu.map((p: { so: string; soTien: number }) => [p.so, p.soTien])).toEqual([['PT-001', 500_000]]);
  expect((await xem(page, '/danh-muc')).quy.find((q: { id: number }) => q.id === n.tienMat).soDu).toBe(26_311_000);

  // ---------- Giao xe
  await bam(page, 'Giao xe');
  await o(page, 'Người nhận xe').fill('B. Thủy');
  await page.keyboard.press('Escape');
  await o(page, 'Số km lúc giao').fill('42800');
  await bam(page, 'Xác nhận đã giao xe');
  await cacLoi(page, ['Khác chủ xe thì phải có điện thoại người nhận', 'Nhỏ hơn lúc nhận 42.850 km', 'Chọn đã trả hay khách bỏ lại', 'Cần chữ ký hoặc ảnh lúc giao']);
  await chup(page, 'giai-doan-4/giao-xe-loi');
  await o(page, 'Người nhận xe').fill('A. Dũng');
  await page.keyboard.press('Escape');
  await expect(hop(page).getByText('Đúng chủ xe')).toBeVisible();
  await o(page, 'Số km lúc giao').fill('42853');
  await chon(page, 'Phụ tùng cũ', 'Đã trả khách');
  await hop(page).locator('input[type=file]').setInputFiles(ANH.nhanTin);
  await hop(page).getByRole('checkbox', { name: 'Trả giấy tờ và chìa khóa' }).check();
  await expect(hop(page).getByText('Bảo hành sơn tai xe trước đến 30/06/2027')).toBeVisible();
  await chup(page, 'giai-doan-4/giao-xe');
  const inGiao = context.waitForEvent('page');
  await bam(page, 'Xác nhận đã giao xe');
  const gx = await inGiao;
  await expect(gx.getByRole('heading', { name: 'Phiếu giao xe' })).toBeVisible();
  await chup(gx, 'giai-doan-4/in-giao-xe');
  await gx.close();
  await expect(page.getByText('Đã giao xe 89C-112.99')).toBeVisible();
  await expect(page.getByText('A. Dũng nhận lúc')).toBeVisible();

  // ---------- Lãi của xe: 4.850.000 - 1.870.000 - 470.000
  await ketQua(page, 'Khách và bảo hiểm trả', '4.850.000 đ');
  await ketQua(page, 'Phụ tùng đã lắp', '-1.870.000 đ');
  await ketQua(page, 'Vật tư đã dùng', '-470.000 đ');
  await ketQua(page, 'Còn lại', '2.510.000 đ');
  await chup(page, 'giai-doan-4/don-ban-chi-tiet');
  await page.goto('/ban-hang');
  await expect(page.getByRole('row').filter({ hasText: 'BH-001' })).toContainText('4.350.000 đ');
  await expect(page.getByRole('row').filter({ hasText: 'BH-001' })).toContainText('Đã giao');
  await chup(page, 'giai-doan-4/ban-hang');
  await page.goto('/tiep-nhan');
  await expect(page.getByText('Không có xe nào ở xưởng')).toBeVisible();
  await page.goto('/khach-xe/xe/1');
  await expect(page.getByRole('row').filter({ hasText: 'BH-001' })).toContainText('sơn tai xe trước');
  await page.getByRole('tab', { name: 'Bảo hành (1)' }).click();
  await expect(page.getByText('30/06/2027')).toBeVisible();
  await chup(page, 'giai-doan-4/ho-so-xe');

  // ---------- Bản đưa khách không có giá vốn, tồn kho, ghi chú nội bộ
  for (const duong of ['/in/bao-gia/1', '/in/phieu/1', '/in/giao-xe/1', '/in/bien-nhan/1']) {
    await page.goto(duong);
    await expect(page.locator('.to-giay')).toBeVisible();
    const chu = (await page.locator('.to-giay').innerText()).toLowerCase();
    for (const cam of ['giá vốn', 'tồn', 'kho còn', 'giám định viên hẹn', '1.250.000', '620.000', '1.870.000', '2.510.000']) expect(chu, `${duong} không được có ${cam}`).not.toContain(cam);
  }
  await page.goto('/in/bao-gia/1');
  await expect(page.getByText('Bảo hiểm trả')).toBeVisible();
  await chup(page, 'giai-doan-4/in-bao-gia');
});

type DongNhanh = { loai: 'dich_vu' | 'hang_hoa'; ten?: string; matHangId?: number | undefined; dvt?: string; soLuong?: number; donGia: number; baoHanhThang?: number };
/** Làm nhanh qua API: báo giá của xe 89C-112.99 đã được khách duyệt qua điện thoại. */
async function bgDuyet(page: Page, dong: DongNhanh[]): Promise<number> {
  const g = await lamApi(page, '/bao-gia/luu', {
    bienSo: '89C-112.99', tenKhach: 'A. Dũng', dienThoai: '0900000112', dongXe: 'Toyota Vios', soKm: 42_850, loaiKhach: 'le', chietKhau: 0, hieuLuc: '2027-01-15', henXong: '2027-01-02T17:00', tepIds: [],
    dong: dong.map((d) => ({ dvt: d.loai === 'dich_vu' ? 'Lần' : 'Cái', soLuong: 1000, ...d })),
  });
  await lamApi(page, '/bao-gia/gui', { id: g.id });
  const ban = (await xem(page, `/bao-gia/chi-tiet?id=${g.id}`)).cacBan[0];
  await lamApi(page, '/bao-gia/duyet', { id: g.id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: '2026-12-30T14:00', henXong: '2027-01-02T17:00', tepIds: [] });
  return g.id;
}
/** Từ báo giá đã duyệt đến đơn đã thu đủ tiền mặt. */
async function donDaThu(page: Page, dong: DongNhanh[]): Promise<number> {
  const id = await bgDuyet(page, dong);
  for (const v of (await xem(page, `/bao-gia/chi-tiet?id=${id}`)).viec) await lamApi(page, '/phan-cong/luu', { id: v.id, thoId: n.dat, henXong: v.henXong, trangThai: 'da_xong' });
  const don = await lamApi(page, '/don-ban/tu-bao-gia', { baoGiaId: id, ngay: '2026-12-30' });
  const k = (await xem(page, `/don-ban/chi-tiet?id=${don.id}`)).khoan[0];
  await lamApi(page, '/don-ban/thu', { donBanId: don.id, dong: [{ khoanId: k.id, cach: n.tienMat, soTien: k.con }] });
  return don.id;
}
const soDu = async (page: Page, id: number) => (await xem(page, '/danh-muc')).quy.find((q: { id: number }) => q.id === id).soDu;
const ton = async (page: Page, ma: string) => (await xem(page, '/danh-muc')).matHang.find((m: { ma: string }) => m.ma === ma).ton;

test('BG-001: 870.000 và 750.000, chiết khấu 5% còn đúng 1.539.000 đ. Lưu nháp, bản 2, khách từ chối, sao chép', async ({ page }) => {
  await page.goto('/bao-gia');
  await expect(page.getByText('Chưa có báo giá nào')).toBeVisible();
  await bam(page, 'Lập báo giá');
  await o(page, 'Biển số').fill('89A-345.67');
  await expect(page.getByText('Xe mới, phần mềm sẽ lập hồ sơ')).toBeVisible();
  await o(page, 'Chủ xe').fill('A. Thắng');
  await o(page, 'Điện thoại').fill('0900000345');
  await o(page, 'Dòng xe').fill('Toyota Vios');
  await page.keyboard.press('Escape');
  await o(page, 'Số km').fill('30000');
  await themCong(page, 'Máy', 'Cân bằng động 4 bánh');
  await bam(page, 'Thêm vào báo giá');
  await themCong(page, 'Máy', 'Thay dầu, lọc dầu');
  await bam(page, 'Thêm vào báo giá');
  await o(page, 'Chiết khấu').fill('5');
  await ketQua(page, 'Tổng báo giá', '1.539.000 đ');
  await expect(page.getByText('-81.000 đ')).toBeVisible();
  await bam(page, 'Lưu nháp');
  await expect(page.getByText('Đã lưu nháp')).toBeVisible();
  await page.getByRole('link', { name: /Báo giá 89A-345\.67, 2 hạng mục, 1\.539\.000 đ/ }).click();
  await expect(o(page, 'Dòng 1, đơn giá')).toHaveValue('870.000');
  await bam(page, 'Lưu và xem trước');
  await expect(page.getByRole('heading', { name: 'Báo giá BG-001' })).toBeVisible();
  await ketQua(page, 'Tổng báo giá', '1.539.000 đ');
  expect(await xem(page, '/nhap?loai=bao_gia')).toEqual([]);
  await page.goto('/in/bao-gia/1');
  await expect(page.getByText('Bản nháp, chưa gửi khách')).toBeVisible();
  await expect(page.getByText('Bằng chữ: Một triệu năm trăm ba mươi chín nghìn đồng.')).toBeVisible();
  await chup(page, 'giai-doan-4/in-bao-gia-nhap');

  await page.goto('/bao-gia/1');
  await bam(page, 'Lưu và gửi khách');
  await bam(page, 'Đã gửi');
  await bam(page, 'Sửa thành bản mới');
  await expect(page.getByText('Bản 1 vẫn được giữ để đối chiếu. Khách phải đồng ý lại với bản 2.')).toBeVisible();
  await o(page, 'Dòng 2, đơn giá').fill('');
  await bam(page, 'Lưu bản 2 và gửi lại');
  await cacLoi(page, ['Chưa có giá. Lần trước 750.000 đ.', 'Chọn lý do. Lý do này lưu vào nhật ký.']);
  await chup(page, 'giai-doan-4/ban-moi-loi');
  await o(page, 'Dòng 2, đơn giá').fill('700000');
  await chon(page, 'Lý do sửa', 'Khách xin bớt giá');
  await expect(page.getByText('Giảm 50.000')).toBeVisible();
  await chup(page, 'giai-doan-4/ban-moi');
  await bam(page, 'Lưu bản 2 và gửi lại');
  await expect(page.getByText('Đã lưu bản 2, tổng 1.491.500 đ')).toBeVisible();
  await bam(page, 'Đã gửi');
  await expect(page.getByText('Các bản đã gửi')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Bản 1' })).toContainText('1.539.000 đ');
  await bam(page, 'Khách từ chối');
  await bam(page, 'Ghi khách từ chối');
  await cacLoi(page, ['Chọn vì sao khách từ chối']);
  await chon(page, 'Vì sao khách từ chối', 'Giá cao');
  await chup(page, 'giai-doan-4/khach-tu-choi');
  await bam(page, 'Ghi khách từ chối');
  await expect(page.getByText('Khách từ chối. Lý do: Giá cao')).toBeVisible();
  await bam(page, 'Sao chép thành phiếu mới');
  await expect(page.getByRole('heading', { name: 'Lập báo giá BG-002' })).toBeVisible();
  await expect(o(page, 'Dòng 2, đơn giá')).toHaveValue('700.000');
  await page.getByRole('menuitem', { name: 'Báo giá', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'BG-001' })).toContainText('Khách từ chối');
  await chup(page, 'giai-doan-4/bao-gia');
});

test('nhận cọc 500.000 đ, báo phát sinh, khách từ chối phần thêm, hoàn cọc phải có chủ gara duyệt', async ({ page, context }) => {
  await bgDuyet(page, [{ loai: 'dich_vu', ten: 'Gò nắn tai xe trước', donGia: 900_000 }, { loai: 'hang_hoa', matHangId: n.hang['PT-01'], donGia: 1_800_000 }]);
  await page.goto('/bao-gia/1');
  await bam(page, 'Nhận cọc');
  await o(page, 'Số tiền cọc').fill('5000000');
  await chon(page, 'Vào quỹ', 'Vietcombank');
  await bam(page, 'Nhận cọc và in phiếu thu');
  await cacLoi(page, ['Lớn hơn giá trị báo giá 2.700.000 đ', 'Nhập mã giao dịch sau khi thấy tiền về tài khoản', 'Chọn trước để tránh cãi nhau']);
  await chup(page, 'giai-doan-4/nhan-coc-loi');
  await o(page, 'Số tiền cọc').fill('500000');
  await chon(page, 'Vào quỹ', 'Tiền mặt');
  await chon(page, 'Khi khách bỏ không làm', 'Trả lại sau khi trừ phụ tùng đã đặt');
  await ketQua(hop(page), 'Còn phải thu khi xong xe', '2.200.000 đ');
  await chup(page, 'giai-doan-4/nhan-coc');
  const inPt = context.waitForEvent('page');
  await bam(page, 'Nhận cọc và in phiếu thu');
  await expect((await inPt).getByText('Bằng chữ: Năm trăm nghìn đồng.')).toBeVisible();
  await expect(page.getByText('Đã nhận cọc 500.000 đ')).toBeVisible();
  expect(await soDu(page, n.tienMat)).toBe(26_311_000);

  await bam(page, 'Báo phát sinh');
  await bam(page, 'Gửi khách duyệt phát sinh');
  await cacLoi(page, ['Thêm ít nhất 1 việc hoặc hàng', 'Chọn người phát hiện', 'Ghi rõ vì sao phát sinh, ít nhất 10 chữ cái', 'Cần ít nhất 1 ảnh để khách tin và đồng ý']);
  await chup(page, 'giai-doan-4/phat-sinh-loi');
  await themCong(page, 'Khác', 'Thay giá đỡ cản trước', '450000');
  await bam(page, 'Thêm vào báo giá');
  await chon(page, 'Người phát hiện', 'Nguyễn Văn Cường');
  await o(page, 'Mô tả cho khách').fill('Tháo cản ra thấy giá đỡ bên trong đã gãy');
  await themAnh(page, 'Vì sao phát sinh', 0, ANH.hong);
  await ketQua(page, 'Tổng mới', '3.150.000 đ');
  await expect(page.getByText('In câu "Khách đã được báo về thay giá đỡ cản trước" vào phiếu giao xe.')).toBeVisible();
  await chup(page, 'giai-doan-4/phat-sinh');
  await bam(page, 'Gửi khách duyệt phát sinh');
  await expect(page.getByRole('textbox', { name: 'Nội dung tin, sửa được' })).toHaveValue(/450\.000 đ/);
  await bam(page, 'Đã gửi');
  await expect(page.getByText('Phát sinh lần 1, chờ khách trả lời')).toBeVisible();
  await chup(page, 'giai-doan-4/bao-gia-phat-sinh');
  await page.goto('/ban-hang/tu-bao-gia/1');
  await expect(page.getByText('Khách chưa trả lời phần phát sinh. Ghi nhận khách đồng ý hoặc từ chối trước.')).toBeVisible();
  await page.goto('/bao-gia/1');
  await bam(page, 'Khách từ chối');
  await chon(page, 'Vì sao khách từ chối', 'Khách chưa muốn sửa');
  await bam(page, 'Ghi khách từ chối');
  await expect(page.getByText('Phát sinh lần 1, khách từ chối')).toBeVisible();
  await ketQua(page, 'Tổng báo giá', '2.700.000 đ');

  await bam(page, 'Hoàn cọc');
  await o(page, 'Khấu trừ').fill('600000');
  await bam(page, 'Hoàn tiền và in phiếu chi');
  await expect(page.getByText('Lớn hơn số đã nhận 500.000 đ')).toBeVisible();
  await chup(page, 'giai-doan-4/hoan-coc-loi');
  await o(page, 'Khấu trừ').fill('100000');
  await chon(page, 'Trả từ quỹ', 'Tiền mặt');
  await o(page, 'Lý do').fill('Khách để lần sau làm, trừ công tháo cản');
  await ketQua(hop(page), 'Tiền mặt giảm', '400.000 đ');
  await chup(page, 'giai-doan-4/hoan-coc');
  await bam(page, 'Hoàn tiền và in phiếu chi');
  await o(page, 'Mật khẩu chủ gara').fill('mat-khau-chu');
  await chup(page, 'giai-doan-4/chu-gara-duyet');
  await bam(page, 'Duyệt ngay');
  await expect(page.getByText('Đã hoàn 400.000 đ')).toBeVisible();
  expect(await soDu(page, n.tienMat)).toBe(25_911_000);
});

test('bán lẻ 2 hộp bả 390.000 đ. Hủy đơn thì kho, quỹ, công nợ trở lại như trước', async ({ page }) => {
  await page.goto('/ban-hang');
  await expect(page.getByText('Chưa có đơn bán nào')).toBeVisible();
  await bam(page, 'Tạo đơn bán lẻ');
  await expect(page.getByRole('heading', { name: 'Tạo đơn bán BH-001' })).toBeVisible();
  await chon(page, 'Khách hàng', 'A. Dũng');
  await expect(page.getByText('Không có nợ cũ')).toBeVisible();
  await bam(page, 'Thêm phụ tùng');
  await page.getByRole('combobox', { name: 'Lọc theo xe' }).click();
  await page.getByTitle('Mọi loại xe').click();
  await o(page, 'Số lượng SN-02').fill('20');
  await bam(page, 'Thêm 1 món vào đơn');
  await o(page, 'Thu ngay').fill('300000');
  await o(page, 'Ghi nợ').fill('90000');
  await bam(page, 'Lưu đơn và xuất kho');
  await cacLoi(page, ['Kho còn 8, thiếu 12', 'Tổng đơn 3.900.000, mới có 390.000. Còn thiếu 3.510.000 đ.', 'Có ghi nợ thì phải có hạn trả']);
  await chup(page, 'giai-doan-4/ban-le-loi');
  await o(page, 'Dòng 1, số lượng').fill('2');
  await dienNgay(page, 'Hạn trả', '15/01/2027');
  await expect(page.getByText('Khớp với tổng đơn 390.000 đ')).toBeVisible();
  await chup(page, 'giai-doan-4/ban-le');
  await bam(page, 'Lưu đơn và xuất kho');
  await expect(page.getByText('Đã lưu đơn BH-001, 390.000 đ')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Đơn bán BH-001' })).toBeVisible();
  await expect(page.getByText('Kho trừ 2 bả Matit trét Autowave', { exact: true })).toBeVisible();
  expect([await ton(page, 'SN-02'), await soDu(page, n.tienMat)]).toEqual([6000, 26_111_000]);
  expect((await xem(page, '/khach/no?id=1')).tongNo).toBe(90_000);
  await chup(page, 'giai-doan-4/don-ban-le');

  await bam(page, 'Hủy đơn');
  await expect(hop(page)).toContainText('Quỹ tiền mặt trừ 300.000 đ.');
  await chon(page, 'Lý do', 'Ghi nhầm hàng, giá');
  await chup(page, 'giai-doan-4/huy-don');
  await hop(page).getByRole('button', { name: 'Hủy đơn', exact: true }).click();
  await bam(page, 'Gửi chờ duyệt');
  await expect(page.getByText('Đã gửi chủ gara duyệt').first()).toBeVisible();
  expect(await ton(page, 'SN-02')).toBe(6000);
  await vaiTro(page, 'chu');
  await page.goto('/');
  await bam(page, 'Duyệt');
  await expect(page.getByText('Đã duyệt', { exact: true })).toBeVisible();
  expect([await ton(page, 'SN-02'), await soDu(page, n.tienMat)]).toEqual([8000, 25_811_000]);
  expect((await xem(page, '/khach/no?id=1')).tongNo).toBe(0);
  await page.goto('/ban-hang/1');
  await expect(page.getByText(/Đã hủy lúc 30\/12, 14:30, .*Lý do: Ghi nhầm hàng, giá/)).toBeVisible();
  await page.goto('/in/phieu/1');
  await expect(page.locator('.chu-cheo')).toHaveText('Đã hủy');
  await chup(page, 'giai-doan-4/in-phieu-huy');
  await page.goto('/ban-hang');
  await page.getByRole('tab', { name: 'Đã hủy (1)' }).click();
  await expect(page.getByRole('row').filter({ hasText: 'BH-001' })).toContainText('Đã hủy');
});

test('khách trả đèn lỗi đổi cái mới, trả lọc dầu hoàn tiền phải duyệt, món lỗi trả nhà cung cấp', async ({ page }) => {
  await lamApi(page, '/mua-hang/luu', { nccId: n.hungPhat, ngayDat: '2026-12-30', henGiao: '2026-12-30', cachTra: 'ghi_no', hanTra: '2027-01-29', dong: [{ matHangId: n.hang['PT-11'], dvt: 'Cái', soLuong: 2000, donGia: 620_000 }] });
  const mua = (await xem(page, '/mua-hang/chi-tiet?id=1')).dong[0];
  await lamApi(page, '/mua-hang/nhan', { phieuMuaId: 1, ngay: '2026-12-30', nguoiNhanId: n.dat, tra: { kieu: 'ghi_no', hanTra: '2027-01-29' }, dong: [{ dongId: mua.id, thucNhan: 2000, donGia: 620_000 }] });
  await donDaThu(page, [{ loai: 'hang_hoa', matHangId: n.hang['PT-11'], donGia: 950_000, baoHanhThang: 3 }, { loai: 'hang_hoa', matHangId: n.hang['PT-05'], soLuong: 2000, donGia: 150_000 }]);
  const quyTruoc = await soDu(page, n.tienMat);
  await page.goto('/ban-hang/1/tra-hang');
  await o(page, 'Dòng 1, số lượng trả').fill('2');
  await bam(page, 'Xác nhận trả hàng');
  await cacLoi(page, ['Đơn chỉ bán 1 cái', 'Chọn để biết có nhập lại kho không', 'Chọn lý do trả', 'Chọn cách xử lý']);
  await chup(page, 'giai-doan-4/tra-hang-loi');
  await o(page, 'Dòng 1, số lượng trả').fill('1');
  await chon(page, 'Dòng 1, tình trạng hàng', 'Lỗi, trả nhà cung cấp');
  await chon(page, 'Lý do', 'Hàng lỗi, trong hạn bảo hành');
  await chon(page, 'Cách xử lý', 'Đổi cái mới');
  await chon(page, 'Hàng lỗi gửi trả', 'Phụ Tùng Hùng Phát');
  await expect(page.getByText('Công nợ và quỹ không đổi vì đổi hàng')).toBeVisible();
  await expect(page.getByText('Hết đèn sương mù trái Vios trong kho, nên tạo phiếu mua')).toBeVisible();
  await chup(page, 'giai-doan-4/tra-hang');
  await bam(page, 'Xác nhận trả hàng');
  await expect(page.getByText('Đã ghi phiếu trả hàng TH-001')).toBeVisible();
  expect([await ton(page, 'PT-11'), await soDu(page, n.tienMat)]).toEqual([0, quyTruoc]);

  await bam(page, 'Trả hàng');
  await o(page, 'Dòng 2, số lượng trả').fill('1');
  await chon(page, 'Dòng 2, tình trạng hàng', 'Còn dùng được');
  await chon(page, 'Lý do', 'Khách không cần nữa');
  await chon(page, 'Cách xử lý', 'Hoàn tiền');
  await chon(page, 'Trả từ quỹ', 'Tiền mặt');
  await expect(page.getByText('Quỹ tiền mặt trừ 150.000 đ')).toBeVisible();
  await bam(page, 'Xác nhận trả hàng');
  await o(page, 'Mật khẩu chủ gara').fill('mat-khau-chu');
  await bam(page, 'Duyệt ngay');
  await expect(page.getByText('Đã ghi phiếu trả hàng TH-002')).toBeVisible();
  expect([await ton(page, 'PT-05'), await soDu(page, n.tienMat)]).toEqual([5000, quyTruoc - 150_000]);
  await chup(page, 'giai-doan-4/don-co-tra-hang');

  await page.goto('/ban-hang');
  await page.getByRole('tab', { name: 'Hàng lỗi chờ trả (1)' }).click();
  await chup(page, 'giai-doan-4/hang-loi');
  await bam(page, 'Trả nhà cung cấp');
  await chon(page, 'Nhà cung cấp xử lý', 'Trừ vào nợ');
  await bam(page, 'Xác nhận');
  await cacLoi(page, ['Chọn phiếu mua còn nợ']);
  await chon(page, 'Trừ vào phiếu mua', 'MH-001, còn nợ 1.240.000 đ');
  await chup(page, 'giai-doan-4/xu-ly-hang-loi');
  await bam(page, 'Xác nhận');
  await expect(page.getByRole('tab', { name: 'Hàng lỗi chờ trả (0)' })).toBeVisible();
  expect((await xem(page, `/ncc/chi-tiet?id=${n.hungPhat}`)).dangNo).toBe(620_000);
});

test('nhận xe bảo hành nối với đơn cũ, trả xe khi khách không sửa nữa', async ({ page }) => {
  const donBanId = await donDaThu(page, [{ loai: 'dich_vu', ten: 'Sơn tai xe trước', donGia: 1_200_000, baoHanhThang: 6 }]);
  await lamApi(page, '/don-ban/giao-xe', { donBanId, nguoiNhan: 'A. Dũng', soKm: 42_853, luc: '2026-12-30T14:30', phuTungCu: 'khach_bo', kiemTra: [], tepIds: [await taiAnh(page, ANH.nhanTin)] });
  await page.goto('/tiep-nhan');
  await bam(page, 'Nhận xe bảo hành');
  await bam(page, 'Nhận bảo hành');
  await cacLoi(page, ['Chọn xe', 'Chọn đơn gốc', 'Chọn việc hoặc món bị lỗi', 'Ghi rõ hơn, ít nhất 5 chữ cái', 'Cần ít nhất 1 ảnh', 'Chọn gara, nhà cung cấp hoặc khách']);
  await chup(page, 'giai-doan-4/bao-hanh-loi');
  await chon(page, 'Biển số', '89C-112.99');
  await chon(page, 'Đơn gốc', 'BH-001');
  await expect(hop(page).getByText('Sơn tai xe trước').last()).toBeVisible();
  await o(page, 'Lỗi thế nào').fill('Sơn phồng ở mép dưới');
  await hop(page).locator('input[type=file]').setInputFiles(ANH.hong);
  await chon(page, 'Ai chịu chi phí', 'Gara');
  await chon(page, 'Thợ làm lại', 'Trần Văn Đạt');
  await ketQua(hop(page), 'Khách phải trả', '0 đ');
  await chup(page, 'giai-doan-4/bao-hanh');
  await bam(page, 'Nhận bảo hành');
  await expect(page.getByText('Đã nhận bảo hành, phiếu TN-001')).toBeVisible();
  const dong = page.getByRole('row').filter({ hasText: 'TN-001' });
  await expect(dong).toContainText('Bảo hành');
  await dong.getByRole('button', { name: 'Trả xe' }).click();
  await hop(page).getByRole('button', { name: 'Trả xe', exact: true }).click();
  await cacLoi(page, ['Chọn lý do trả xe']);
  await chon(page, 'Lý do trả xe', 'Đã làm xong bảo hành');
  await chup(page, 'giai-doan-4/tra-xe');
  await hop(page).getByRole('button', { name: 'Trả xe', exact: true }).click();
  await expect(page.getByText('Đã trả xe 89C-112.99')).toBeVisible();
  await expect(page.getByText('Không có xe nào ở xưởng')).toBeVisible();
});
