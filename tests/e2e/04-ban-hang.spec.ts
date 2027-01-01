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
  await lamApi(page, '/khach-xe/them', { ten: 'A. Dũng', dienThoai: '0900000112', bienSo: '89C-112.99', dongXe: 'Toyota Vios', soKm: 41_200 });
  const baoViet = await id('/khach/luu-bao-hiem', { ten: 'Bảo Việt Hưng Yên', dienThoai: '0900000500' });
  for (const [ten, nhom, donGia, baoHanhThang] of [['Gò nắn tai xe trước', 'go', 900_000, 0], ['Sơn tai xe trước', 'son', 1_200_000, 0], ['Thay dầu, lọc dầu', 'may', 750_000, 0], ['Cân bằng động 4 bánh', 'may', 870_000, 0]] as const) await lamApi(page, '/cong-tho/luu', { ten, nhom, donGia, baoHanhThang });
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
async function themCong(page: Page, phuongAn: string, ten: string, gia?: string) {
  await bam(page, 'Thêm công thợ');
  await chon(page, 'Phương án', phuongAn);
  await o(page, 'Tên việc').fill(ten);
  await page.keyboard.press('Escape');
  if (gia) await o(page, 'Đơn giá').fill(gia);
}

test('trọn xe 89C-112.99: nhận xe, báo giá, khách duyệt, mua đèn, làm xong, thu 500.000 đ, giao xe, lãi 2.510.000 đ', async ({ page, mayChu, context }) => {
  test.setTimeout(180_000);
  // ---------- Nhận xe
  await page.goto('/tiep-nhan');
  await expect(page.getByText('Không có xe nào ở xưởng')).toBeVisible();
  await bam(page, 'Nhận xe');
  await expect(page.getByRole('heading', { name: 'Tiếp nhận xe' })).toBeVisible();
  await bam(page, 'Nhận xe');
  await cacLoi(page, ['Thiếu số. Ví dụ đúng: 89C-112.99', 'Chọn loại xe', 'Nhập tên chủ xe', 'Số điện thoại cần đủ 10 số', 'Nhập số km']);
  await chup(page, 'giai-doan-10/nhan-xe-loi');
  // Xe cũ chỉ cần gõ biển số và số km, các ô khác tự điền.
  await o(page, 'Biển số').fill('89c11299');
  await expect(page.getByText('Đã có hồ sơ, vào lần thứ 1')).toBeVisible();
  await expect(o(page, 'Loại xe')).toHaveValue('Toyota Vios');
  await expect(o(page, 'Tên chủ xe')).toHaveValue('A. Dũng');
  await expect(o(page, 'Số điện thoại')).toHaveValue('0900.000.112');
  await o(page, 'Số km').fill('42850');
  await expect(page.getByText('Lần trước 41.200 km')).toBeVisible();
  for (const cu of ['Mức xăng', 'Hẹn trả xe', 'Yêu cầu của khách', 'Đồ khách để lại', 'Năm sản xuất', 'Loại khách']) await expect(page.getByText(cu)).toHaveCount(0);
  await chup(page, 'giai-doan-10/nhan-xe');
  await bam(page, 'Nhận xe');
  await expect(page.getByText('Đã nhận xe 89C-112.99, phiếu TN-001')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'TN-001' })).toContainText('A. Dũng');
  await chup(page, 'giai-doan-10/tiep-nhan');

  // ---------- Lập báo giá BG-261230-01
  await page.getByRole('row').filter({ hasText: 'TN-001' }).getByRole('button', { name: 'Lập báo giá' }).click();
  await expect(page.getByRole('heading', { name: 'Lập báo giá BG-261230-01' })).toBeVisible();
  await expect(page.getByText('Lấy khách và xe từ phiếu tiếp nhận TN-001')).toBeVisible();
  await expect(o(page, 'Số km')).toHaveValue('42.850');
  await chon(page, 'Loại khách', 'Bảo hiểm');
  await chon(page, 'Công ty bảo hiểm', 'Bảo Việt Hưng Yên');
  await themCong(page, 'Sơn - Gò', 'Gò nắn tai xe trước');
  await expect(hop(page).getByText('Có trong danh mục')).toBeVisible();
  await expect(o(page, 'Đơn giá')).toHaveValue('900.000');
  await chup(page, 'giai-doan-4/them-cong-tho');
  await bam(page, 'Thêm vào báo giá');
  await themCong(page, 'Sơn - Gò', 'Sơn tai xe trước');
  await expect(o(page, 'Bảo hành')).toHaveValue('12');
  await chup(page, 'khop-ban-ve/them-cong-tho-bao-hanh');
  await bam(page, 'Thêm vào báo giá');
  await bam(page, 'Thêm phụ tùng');
  await page.getByRole('checkbox', { name: 'Chọn PT-01' }).check();
  await page.getByRole('checkbox', { name: 'Chọn PT-11' }).check();
  await expect(hop(page).getByText('Hết hàng, sẽ nhắc tạo phiếu mua')).toBeVisible();
  await chup(page, 'giai-doan-4/chon-phu-tung');
  await bam(page, 'Thêm 2 món vào báo giá');
  await themCong(page, 'Sửa chữa', 'Kiểm tra, cân chỉnh đèn', '350000');
  await bam(page, 'Thêm vào báo giá');
  for (const [i, thang] of [[1, '0'], [2, '12'], [3, '6'], [4, '6'], [5, '0']] as const) await expect(o(page, `Dòng ${i}, bảo hành`)).toHaveValue(thang);
  await o(page, 'Dòng 3, bảo hành').fill('37');
  await o(page, 'Dòng 3, số lượng').fill('1,5');
  await o(page, 'Dòng 4, đơn giá').fill('500000');
  await o(page, 'Hiệu lực').fill('0');
  await bam(page, 'Lưu và xem trước');
  await expect(page.getByText('Khách bảo hiểm phải có số hồ sơ')).toBeVisible();
  await expect(page.getByText('Tính theo cái, nhập số tròn')).toBeVisible();
  await expect(page.getByText('Nhập từ 0 đến 36 tháng')).toBeVisible();
  await expect(page.getByText('Thấp hơn giá vốn 620.000 đ')).toBeVisible();
  await expect(page.getByText('Từ 1 ngày trở lên')).toBeVisible();
  await expect(page.getByText('Chọn ai trả')).toHaveCount(5);
  await chup(page, 'giai-doan-4/bao-gia-loi');
  await o(page, 'Số hồ sơ bồi thường').fill('BV-HY-2612-045');
  await o(page, 'Dòng 3, số lượng').fill('1');
  // Cản này gara không bảo hành, sửa 6 thành 0.
  await o(page, 'Dòng 3, bảo hành').fill('0');
  await o(page, 'Dòng 4, đơn giá').fill('950000');
  await o(page, 'Hiệu lực').fill('15');
  await expect(page.getByText('Đến hết 14/01/2027')).toBeVisible();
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
  // Thêm liền bốn ảnh, mạng chậm nên bốn ảnh tải xong gần cùng lúc: không ảnh nào được mất.
  await page.route('**/api/tep', async (r) => { await new Promise((xong) => setTimeout(xong, 800)); await r.continue(); });
  for (const t of [ANH.truoc, ANH.sau, ANH.trai, ANH.phai]) await themAnh(page, 'Ảnh tình trạng xe, không bắt buộc', 0, t);
  for (const ten of ['truoc.png', 'sau.png', 'trai.png', 'phai.png']) await expect(page.getByAltText(ten)).toBeVisible();
  await page.unroute('**/api/tep');
  await chup(page, 'giai-doan-4/lap-bao-gia');
  // Khách bảo hiểm có đủ 11 cột mà bảng vẫn vừa màn hình, không phải kéo ngang mới thấy nút Xóa dòng.
  expect(await page.locator('.bang-nhap').evaluate((b) => b.scrollWidth - b.parentElement!.clientWidth)).toBe(0);
  await chup(page, 'khop-ban-ve/lap-bao-gia-bao-hanh');
  await bam(page, 'Lưu và xem trước');
  await expect(page.getByRole('heading', { name: 'Báo giá BG-261230-01' })).toBeVisible();

  // ---------- Gửi khách, khách đồng ý 4 trên 5 việc
  await bam(page, 'Lưu và gửi khách');
  await expect(page.getByText('Bản gửi khách không có giá vốn, tồn kho và ghi chú nội bộ.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Nội dung tin, sửa được' })).toHaveValue(/BG-261230-01.*5\.200\.000 đ/s);
  await chup(page, 'giai-doan-4/gui-bao-gia');
  await bam(page, 'Đã gửi');
  await expect(page.getByRole('button', { name: 'Khách đồng ý', exact: true })).toBeEnabled();
  await chup(page, 'giai-doan-4/bao-gia-chi-tiet');
  await bam(page, 'Khách đồng ý');
  await page.getByRole('checkbox', { name: 'Khách làm Kiểm tra, cân chỉnh đèn' }).uncheck();
  await bam(page, 'Xác nhận khách đồng ý');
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
  await bam(page, 'Xác nhận khách đồng ý');
  await expect(page.getByText('Khách đã đồng ý BG-261230-01')).toBeVisible();
  await expect(page.getByText('Còn thiếu 1 cái Đèn sương mù trái Vios')).toBeVisible();
  await chup(page, 'giai-doan-4/bao-gia-cho-hang');

  // ---------- Mua đèn đang thiếu, nhận hàng rồi xuất vật tư sơn
  await bam(page, 'Tạo phiếu mua');
  await expect(o(page, 'Dòng 1, số lượng')).toHaveValue('1');
  await expect(page.getByText('BG-261230-01, 89C-112.99').first()).toBeVisible();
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
  await expect(page.getByText('Mua cho BG-261230-01, 89C-112.99')).toBeVisible();
  const dongMua = (await xem(page, '/mua-hang/chi-tiet?id=1')).dong;
  await lamApi(page, '/mua-hang/nhan', { phieuMuaId: 1, ngay: '2026-12-30', nguoiNhanId: n.dat, tra: { kieu: 'ghi_no', hanTra: '2027-01-29' }, dong: dongMua.map((d: { id: number; soLuong: number; donGia: number }) => ({ dongId: d.id, thucNhan: d.soLuong, loi: 0, donGia: d.donGia })) });
  const bg = await xem(page, '/bao-gia/chi-tiet?id=1');
  expect(bg.trangThai).toBe('da_duyet');
  await lamApi(page, '/kho/xuat', { nguoiNhanId: n.dat, dungCho: `xe:${bg.xeId}`, ngay: '2026-12-30', dong: [{ matHangId: n.hang['SN-02'], soLuong: 2000 }, { matHangId: n.hang['SN-04'], soLuong: 500 }] });

  // ---------- Khách đã đồng ý, đủ hàng là lên được đơn BH-001
  mayChu.datGio('2026-12-31', '17:10');
  await vaiTro(page, 'keToan');
  await page.goto('/ban-hang');
  await expect(page.getByText('1 báo giá khách đã duyệt, chưa tạo đơn bán')).toBeVisible();
  await page.getByRole('link', { name: 'Tạo đơn bán' }).click();
  await expect(page.getByRole('heading', { name: 'Tạo đơn bán BH-001' })).toBeVisible();
  // Đã xuất 470.000 đ bả và dầu bóng cho xe này: 4.850.000 - 1.870.000 - 470.000.
  await expect(page.getByText('Lãi trước tiền công thợ: 2.510.000 đ, sau khi trừ giá vốn phụ tùng và vật tư sơn.')).toBeVisible();
  await ketQua(page, 'Tổng đơn', '4.850.000 đ');
  await chup(page, 'giai-doan-4/tao-don');
  await chup(page, 'khop-ban-ve/tao-don-lai-truoc-cong');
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
  await cacLoi(page, ['Khác chủ xe thì phải có điện thoại người nhận', 'Nhỏ hơn lúc nhận 42.850 km', 'Chọn đã trả hay khách bỏ lại']);
  await chup(page, 'giai-doan-4/giao-xe-loi');
  await o(page, 'Người nhận xe').fill('A. Dũng');
  await page.keyboard.press('Escape');
  await expect(hop(page).getByText('Đúng chủ xe')).toBeVisible();
  await o(page, 'Số km lúc giao').fill('42853');
  await chon(page, 'Phụ tùng cũ', 'Đã trả khách');
  await hop(page).locator('input[type=file]').setInputFiles(ANH.nhanTin);
  await hop(page).getByRole('checkbox', { name: 'Trả giấy tờ và chìa khóa' }).check();
  await expect(hop(page).getByText('Bảo hành sơn tai xe trước đến 31/12/2027')).toBeVisible();
  await expect(hop(page).getByText('Bảo hành đèn sương mù trái Vios đến 30/06/2027')).toBeVisible();
  await expect(hop(page).getByText('Bảo hành cản trước')).toHaveCount(0);
  await chup(page, 'giai-doan-4/giao-xe');
  await chup(page, 'khop-ban-ve/giao-xe-bao-hanh');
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
  await expect(page.getByText('Sơn tai xe trước 12 tháng, đến 31/12/2027')).toBeVisible();
  await expect(page.getByText('Đèn sương mù trái Vios 6 tháng, đến 30/06/2027')).toBeVisible();
  await chup(page, 'giai-doan-4/don-ban-chi-tiet');
  await chup(page, 'khop-ban-ve/don-ban-bao-hanh');
  await page.goto('/ban-hang');
  await expect(page.getByRole('row').filter({ hasText: 'BH-001' })).toContainText('4.350.000 đ');
  await expect(page.getByRole('row').filter({ hasText: 'BH-001' })).toContainText('Đã giao');
  await chup(page, 'giai-doan-4/ban-hang');
  await page.goto('/tiep-nhan');
  await expect(page.getByText('Không có xe nào ở xưởng')).toBeVisible();
  await page.goto('/khach-xe/xe/1');
  await expect(page.getByRole('row').filter({ hasText: 'BH-001' })).toContainText('sơn tai xe trước');
  await page.getByRole('tab', { name: 'Bảo hành (2)' }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Sơn tai xe trước' }).last()).toContainText('31/12/2027');
  await expect(page.getByRole('row').filter({ hasText: 'Đèn sương mù trái Vios' }).last()).toContainText('30/06/2027');
  await chup(page, 'giai-doan-4/ho-so-xe');

  // ---------- Bản đưa khách không có giá vốn, tồn kho, ghi chú nội bộ
  for (const duong of ['/in/bao-gia/1', '/in/phieu/1', '/in/giao-xe/1']) {
    await page.goto(duong);
    const giay = page.locator('.to-giay, .to-bao-gia');
    await expect(giay).toBeVisible();
    const chu = (await giay.innerText()).toLowerCase();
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
    bienSo: '89C-112.99', tenKhach: 'A. Dũng', dienThoai: '0900000112', dongXe: 'Toyota Vios', soKm: 42_850, loaiKhach: 'le', chietKhau: 0, hieuLucNgay: 15, henXong: '2027-01-02T17:00', tepIds: [],
    dong: dong.map((d) => ({ dvt: d.loai === 'dich_vu' ? 'Lần' : 'Cái', phuongAn: d.loai === 'dich_vu' ? 'sua_chua' : 'thay_the', soLuong: 1000, ...d })),
  });
  await lamApi(page, '/bao-gia/gui', { id: g.id });
  const ban = (await xem(page, `/bao-gia/chi-tiet?id=${g.id}`)).cacBan[0];
  await lamApi(page, '/bao-gia/duyet', { id: g.id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: '2026-12-30T14:00', henXong: '2027-01-02T17:00', tepIds: [] });
  return g.id;
}
/** Từ báo giá đã duyệt đến đơn đã thu đủ tiền mặt. */
async function donDaThu(page: Page, dong: DongNhanh[]): Promise<number> {
  const id = await bgDuyet(page, dong);
  const don = await lamApi(page, '/don-ban/tu-bao-gia', { baoGiaId: id, ngay: '2026-12-30' });
  const k = (await xem(page, `/don-ban/chi-tiet?id=${don.id}`)).khoan[0];
  await lamApi(page, '/don-ban/thu', { donBanId: don.id, dong: [{ khoanId: k.id, cach: n.tienMat, soTien: k.con }] });
  return don.id;
}
const soDu = async (page: Page, id: number) => (await xem(page, '/danh-muc')).quy.find((q: { id: number }) => q.id === id).soDu;
const ton = async (page: Page, ma: string) => (await xem(page, '/danh-muc')).matHang.find((m: { ma: string }) => m.ma === ma).ton;

test('BG-261230-01: 870.000 và 750.000, giảm giá 5% còn đúng 1.539.000 đ. Lưu nháp, bản 2, khách từ chối, sao chép', async ({ page }) => {
  await page.goto('/bao-gia');
  await expect(page.getByText('Chưa có báo giá nào')).toBeVisible();
  await bam(page, 'Lập báo giá');
  await o(page, 'Biển số').fill('89A-345.67');
  await expect(page.getByText('Xe mới, phần mềm sẽ lập hồ sơ')).toBeVisible();
  await o(page, 'Chủ xe').fill('A. Thắng');
  await o(page, 'Điện thoại').fill('0900000345');
  await o(page, 'Loại xe').fill('Toyota Vios');
  await page.keyboard.press('Escape');
  await o(page, 'Số km').fill('30000');
  await themCong(page, 'Sửa chữa', 'Cân bằng động 4 bánh');
  await bam(page, 'Thêm vào báo giá');
  await themCong(page, 'Sửa chữa', 'Thay dầu, lọc dầu');
  await bam(page, 'Thêm vào báo giá');
  await o(page, 'Giảm giá').fill('5');
  await ketQua(page, 'Tổng báo giá', '1.539.000 đ');
  await expect(page.getByText('-81.000 đ')).toBeVisible();
  await bam(page, 'Lưu nháp');
  await expect(page.getByText('Đã lưu nháp')).toBeVisible();
  await page.getByRole('link', { name: /Báo giá 89A-345\.67, 2 hạng mục, 1\.539\.000 đ/ }).click();
  await expect(o(page, 'Dòng 1, đơn giá')).toHaveValue('870.000');
  await bam(page, 'Lưu và xem trước');
  await expect(page.getByRole('heading', { name: 'Báo giá BG-261230-01' })).toBeVisible();
  await ketQua(page, 'Tổng báo giá', '1.539.000 đ');
  expect(await xem(page, '/nhap?loai=bao_gia')).toEqual([]);
  await page.goto('/in/bao-gia/1');
  await expect(page.getByLabel('Bản nháp')).toBeVisible();
  await expect(page.getByText('Bằng chữ: Một triệu năm trăm ba mươi chín nghìn đồng chẵn.')).toBeVisible();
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
  await expect(hop(page).getByText('Kho và quỹ không đổi. Xe còn ở gara thì mở Xe trong gara, bấm Cho xe ra.')).toBeVisible();
  await bam(page, 'Ghi khách từ chối');
  await cacLoi(page, ['Chọn vì sao khách từ chối']);
  await chon(page, 'Vì sao khách từ chối', 'Giá cao');
  await chup(page, 'giai-doan-4/khach-tu-choi');
  await bam(page, 'Ghi khách từ chối');
  await expect(page.getByText('Khách từ chối. Lý do: Giá cao')).toBeVisible();
  // Khách chỉ hỏi giá, xe không ở gara thì không có nút Cho xe ra.
  await expect(page.getByRole('button', { name: 'Cho xe ra' })).toHaveCount(0);
  await bam(page, 'Sao chép thành phiếu mới');
  await expect(page.getByRole('heading', { name: 'Lập báo giá BG-261230-02' })).toBeVisible();
  await expect(o(page, 'Dòng 2, đơn giá')).toHaveValue('700.000');
  await page.getByRole('menuitem', { name: 'Báo giá', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'BG-261230-01' })).toContainText('Khách từ chối');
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
  await cacLoi(page, ['Thêm ít nhất 1 việc hoặc hàng', 'Chọn người phát hiện', 'Ghi rõ vì sao phát sinh, ít nhất 10 chữ cái']);
  await chup(page, 'giai-doan-4/phat-sinh-loi');
  await themCong(page, 'Sửa chữa', 'Thay giá đỡ cản trước', '450000');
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

test('bảo hành phụ tùng: bán lẻ điền sẵn 6 tháng và sửa được, phiếu cũ giữ nguyên số tháng đã lưu', async ({ page }) => {
  await page.goto('/ban-hang/ban-le');
  await chon(page, 'Khách hàng', 'A. Dũng');
  await bam(page, 'Thêm phụ tùng');
  await page.getByRole('combobox', { name: 'Lọc theo xe' }).click();
  await page.getByTitle('Mọi loại xe').click();
  for (const ma of ['PT-01', 'PT-05', 'SN-02']) await page.getByRole('checkbox', { name: `Chọn ${ma}` }).check();
  await bam(page, 'Thêm 3 món vào đơn');
  // Bả là vật tư sơn, không phải phụ tùng.
  for (const [i, thang] of [[1, '6'], [2, '6'], [3, '0']] as const) await expect(o(page, `Dòng ${i}, bảo hành`)).toHaveValue(thang);
  // Việc gõ tay bắt đầu bằng chữ Sơn cũng điền 12. Sửa rồi gõ tiếp tên thì giữ số đã sửa.
  await bam(page, 'Thêm công thợ');
  await chon(page, 'Phương án', 'Sơn - Gò');
  await o(page, 'Tên việc').fill('Sơn ốp gương');
  await expect(o(page, 'Bảo hành')).toHaveValue('12');
  await o(page, 'Bảo hành').fill('9');
  await o(page, 'Tên việc').fill('Sơn ốp gương bên trái');
  await page.keyboard.press('Escape');
  await expect(o(page, 'Bảo hành')).toHaveValue('9');
  await o(page, 'Đơn giá').fill('300000');
  await bam(page, 'Thêm vào đơn');
  await expect(o(page, 'Dòng 4, bảo hành')).toHaveValue('9');
  await o(page, 'Dòng 2, bảo hành').fill('40');
  await bam(page, 'Thu đủ 2.445.000 đ');
  await bam(page, 'Lưu đơn và xuất kho');
  await cacLoi(page, ['Nhập từ 0 đến 36 tháng']);
  await expect(page.getByText('Tổng chưa đúng')).toHaveCount(0);
  await o(page, 'Dòng 2, bảo hành').fill('3');
  await chup(page, 'khop-ban-ve/ban-le-bao-hanh');
  await bam(page, 'Lưu đơn và xuất kho');
  await expect(page.getByRole('heading', { name: 'Đơn bán BH-001' })).toBeVisible();
  expect((await xem(page, '/don-ban/chi-tiet?id=1')).dong.map((d: { baoHanhThang: number }) => d.baoHanhThang)).toEqual([6, 3, 0, 9]);
  await expect(page.getByText(/^Cản trước Toyota Vios 6 tháng, đến \d\d\/\d\d\/2027$/)).toBeVisible();

  // Phiếu lập từ trước, phụ tùng lưu 0 tháng, việc sơn lưu 3 tháng: mở ra sửa vẫn đúng số đó.
  await lamApi(page, '/bao-gia/luu', { bienSo: '89C-112.99', tenKhach: 'A. Dũng', dienThoai: '0900000112', dongXe: 'Toyota Vios', soKm: 42_850, loaiKhach: 'le', chietKhau: 0, hieuLucNgay: 15, henXong: '2027-01-02T17:00', tepIds: [], dong: [{ loai: 'hang_hoa', matHangId: n.hang['PT-05'], phuongAn: 'thay_the', dvt: 'Cái', soLuong: 1000, donGia: 150_000 }, { loai: 'dich_vu', ten: 'Sơn tai xe trước', phuongAn: 'son_go', dvt: 'Lần', soLuong: 1000, donGia: 1_200_000, baoHanhThang: 3 }] });
  await page.goto('/bao-gia/1/sua');
  await expect(o(page, 'Dòng 1, bảo hành')).toHaveValue('0');
  await expect(o(page, 'Dòng 2, bảo hành')).toHaveValue('3');
  await bam(page, 'Lưu và xem trước');
  await expect(page.getByRole('heading', { name: 'Báo giá BG-261230-01' })).toBeVisible();
  expect((await xem(page, '/bao-gia/chi-tiet?id=1')).cacBan[0].dong.map((d: { baoHanhThang: number }) => d.baoHanhThang)).toEqual([0, 3]);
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

test('nhận xe bảo hành nối với đơn cũ, gara chịu tiền thì giao xe được khi không có đơn bán', async ({ page }) => {
  const donBanId = await donDaThu(page, [{ loai: 'dich_vu', ten: 'Sơn tai xe trước', donGia: 1_200_000, baoHanhThang: 6 }]);
  await lamApi(page, '/don-ban/giao-xe', { donBanId, nguoiNhan: 'A. Dũng', soKm: 42_853, luc: '2026-12-30T14:30', phuTungCu: 'khach_bo', kiemTra: [], tepIds: [await taiAnh(page, ANH.nhanTin)] });
  await page.goto('/tiep-nhan');
  await bam(page, 'Nhận xe bảo hành');
  await bam(page, 'Nhận bảo hành');
  await cacLoi(page, ['Chọn xe', 'Chọn đơn gốc', 'Chọn việc hoặc món bị lỗi', 'Ghi rõ hơn, ít nhất 5 chữ cái', 'Chọn gara, nhà cung cấp hoặc khách']);
  await chup(page, 'giai-doan-4/bao-hanh-loi');
  await chon(page, 'Biển số', '89C-112.99');
  await chon(page, 'Đơn gốc', 'BH-001');
  await expect(hop(page).getByText('Sơn tai xe trước').last()).toBeVisible();
  await o(page, 'Lỗi thế nào').fill('Sơn phồng ở mép dưới');
  await hop(page).locator('input[type=file]').setInputFiles(ANH.hong);
  await chon(page, 'Ai chịu chi phí', 'Gara');
  await ketQua(hop(page), 'Khách phải trả', '0 đ');
  await chup(page, 'giai-doan-4/bao-hanh');
  await bam(page, 'Nhận bảo hành');
  await expect(page.getByText('Đã nhận bảo hành, phiếu TN-001')).toBeVisible();
  const dong = page.getByRole('row').filter({ hasText: 'TN-001' });
  await expect(dong).toContainText('Bảo hành');
  await dong.getByRole('button', { name: 'Cho xe ra' }).click();
  await expect(hop(page).getByRole('radio', { name: /Giao xe cho khách/ })).toBeChecked();
  await expect(hop(page).getByText('Xe làm bảo hành, khách không phải trả tiền nên không cần đơn bán.')).toBeVisible();
  await bam(page, 'Tiếp, ghi giao xe');
  await bam(page, 'Xác nhận đã giao xe');
  await cacLoi(page, ['Nhập tên người nhận', 'Nhập số km trên đồng hồ']);
  await o(page, 'Người nhận xe').fill('A. Dũng');
  await o(page, 'Số km lúc giao').fill('42860');
  await chup(page, 'giai-doan-10/giao-xe-bao-hanh');
  await bam(page, 'Xác nhận đã giao xe');
  await expect(page.getByText('Đã giao xe 89C-112.99')).toBeVisible();
  await expect(page.getByText('Không có xe nào ở xưởng')).toBeVisible();
});
