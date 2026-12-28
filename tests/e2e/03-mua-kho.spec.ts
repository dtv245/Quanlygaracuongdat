import type { Page } from '@playwright/test';
import { chon, chup, dienNgay, expect, lamApi, nhanXe, taoTaiKhoan, test, vaiTro, viecKhac } from './nen.ts';

const hop = (page: Page) => page.getByRole('dialog');
const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true });
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();
/** Khung đỏ phải nói đủ số chỗ sai, từng câu phải nằm trong form. */
async function cacLoi(page: Page, cau: string[]) {
  await expect(page.locator('.khung-loi')).toContainText(`còn ${cau.length} chỗ cần sửa`);
  for (const c of cau) await expect(page.getByText(c, { exact: true }).first()).toBeVisible();
}
/** Dòng kết quả ở cuối form: bên trái là tên, bên phải là số. */
const ketQua = (page: Page, ten: string, so: string) => expect(page.locator('.ant-flex').filter({ hasText: new RegExp(`^${ten.replace(/[().]/g, '\\$&')}${so.replace(/[().]/g, '\\$&')}$`) }).first()).toBeVisible();

const HANG = [
  { ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 3000, giaVon: 1_200_000, giaBan: 1_800_000, tonToiThieu: 2000, viTri: 'Kệ A2' },
  { ma: 'PT-02', ten: 'Bugi Denso Iridium', kho: 'phu_tung', dvt: 'Cái', soLuong: 10_000, giaVon: 150_000, giaBan: 250_000, tonToiThieu: 12_000, viTri: 'Kệ A1' },
  { ma: 'PT-05', ten: 'Lọc dầu Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 6000, giaVon: 85_000, giaBan: 150_000, tonToiThieu: 5000, viTri: null },
  { ma: 'SN-02', ten: 'Bả Matit trét Autowave', kho: 'son_go', dvt: 'Cái', soLuong: 8000, giaVon: 150_000, giaBan: 180_000, tonToiThieu: 3000, viTri: null },
  { ma: 'SN-04', ten: 'Dầu bóng 2K', kho: 'son_go', dvt: 'Lít', soLuong: 2000, giaVon: 340_000, giaBan: 400_000, tonToiThieu: 4000, viTri: null },
];

type Nen = { hungPhat: number; ppg: number; vcb: number; tienMat: number; nam: number; hang: Record<string, number> };
/** Kho, hai nhà cung cấp, hai quỹ và ba nhân viên, đủ để làm việc như một ngày bình thường. */
async function nenKho(page: Page): Promise<Nen> {
  await lamApi(page, '/kho/ton-dau', { dong: HANG.map(({ ma, ten, kho, dvt, soLuong, giaVon }) => ({ ma, ten, kho, dvt, soLuong, giaVon })) });
  const hang = Object.fromEntries((await xem(page, '/danh-muc')).matHang.map((m: { id: number; ma: string }) => [m.ma, m.id]));
  for (const { soLuong: _s, ...m } of HANG) await lamApi(page, '/mat-hang/luu', { ...m, id: hang[m.ma] });
  const id = async (duong: string, dl: object): Promise<number> => (await lamApi(page, duong, dl)).id;
  const tienMat = await id('/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 27_850_000, tuNgay: '2026-12-01' });
  const vcb = await id('/quy/them', { loai: 'ngan_hang', ten: 'Vietcombank', nganHang: 'Vietcombank', soTaiKhoan: '0011000001', chuTaiKhoan: 'GARA CUONG DAT', soDuDau: 96_200_000, tuNgay: '2026-12-01' });
  const hungPhat = await id('/ncc/luu', { ten: 'Phụ Tùng Hùng Phát', dienThoai: '0900000321', nhomHang: ['Phụ tùng'], soNgayNo: 30 });
  const ppg = await id('/ncc/luu', { ten: 'NPP Sơn PPG', dienThoai: '0900000322', nhomHang: ['Sơn'], soNgayNo: 30 });
  await lamApi(page, '/nhan-vien/luu', { ten: 'Nguyễn Thị Hoa', viTri: 'Kế toán', luongThang: 9_000_000 });
  await lamApi(page, '/nhan-vien/luu', { ten: 'Trần Văn Đạt', viTri: 'Thợ sơn', luongThang: 9_500_000 });
  const nam = await id('/nhan-vien/luu', { ten: 'Lê Hữu Nam', viTri: 'Thợ máy', luongThang: 10_000_000 });
  await lamApi(page, '/khach-xe/them', { ten: 'A. Dũng', dienThoai: '0900000112', loai: 'le', bienSo: '89C-112.99', dongXe: 'Toyota Vios', namSx: 2020 });
  return { hungPhat, ppg, vcb, tienMat, nam, hang };
}

let n: Nen;
test.beforeEach(async ({ page }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  n = await nenKho(page);
  await vaiTro(page, 'keToan');
});

test('tạo phiếu mua còn lỗi, tạo hàng mới ngay trên phiếu, nhận thiếu, đổi hàng lỗi, đủ 3.740.000 đ', async ({ page }) => {
  await page.goto('/mua-hang');
  await expect(page.getByText('Tháng 12 chưa có phiếu mua nào')).toBeVisible();
  await bam(page, 'Tạo phiếu mua');
  await expect(page.getByRole('heading', { name: 'Tạo phiếu mua MH-001' })).toBeVisible();
  await dienNgay(page, 'Ngày đặt', '30/12/2026');
  await dienNgay(page, 'Hẹn giao', '29/12/2026');
  await o(page, 'Ký hiệu hóa đơn').fill('1c26thp');
  await o(page, 'Số hóa đơn').fill('0000512');
  await dienNgay(page, 'Ngày hóa đơn', '05/01/2027');
  await chon(page, 'Dòng 1, mã hàng', 'PT-01');
  await o(page, 'Dòng 1, số lượng').fill('0');
  await bam(page, 'Thêm dòng');
  await chon(page, 'Dòng 2, mã hàng', 'SN-04');
  await o(page, 'Dòng 2, đơn giá').fill('');
  await bam(page, 'Lưu phiếu mua');
  await cacLoi(page, ['Chọn nhà cung cấp, hoặc thêm mới', 'Phải từ ngày đặt 30/12/2026 trở đi', 'Ngày này chưa tới', 'Phải từ 1 trở lên', 'Nhập giá, lần trước 340.000 đ', 'Ghi nợ phải có hạn trả']);
  await expect(page.getByText('Tổng chưa đúng vì dòng 1 và dòng 2 đang sai.')).toBeVisible();
  await chup(page, 'giai-doan-3/phieu-mua-loi');

  await chon(page, 'Nhà cung cấp', 'Phụ Tùng Hùng Phát');
  await dienNgay(page, 'Hẹn giao', '30/12/2026');
  await dienNgay(page, 'Ngày hóa đơn', '30/12/2026');
  await dienNgay(page, 'Hạn trả', '30/01/2027');
  await o(page, 'Dòng 1, số lượng').fill('2');
  await o(page, 'Dòng 1, đơn giá').fill('1250000');
  await expect(page.getByText('Lần trước 1.200.000 đ')).toBeVisible();
  // Mã chưa có trong kho thì tạo ngay trên phiếu, không mất nội dung đang nhập.
  await page.getByRole('button', { name: 'Xóa dòng 2' }).click();
  await bam(page, 'Thêm dòng');
  const ma = page.getByRole('combobox', { name: 'Dòng 2, mã hàng' });
  await ma.click();
  await ma.fill('PT-11');
  await expect(page.getByText('Chưa có mã này. Tạo mới?')).toBeVisible();
  await bam(page, 'Tạo hàng mới');
  await expect(hop(page).getByLabel('Mã hàng')).toHaveValue('PT-11');
  await hop(page).getByLabel('Tên hàng').fill('Đèn sương mù trái Vios');
  await chon(page, 'Kho', 'Kho Phụ Tùng');
  await chon(page, 'Đơn vị tính', 'Cái');
  await hop(page).getByLabel('Giá vốn').fill('620000');
  await hop(page).getByLabel('Giá bán').fill('950000');
  await bam(page, 'Lưu mặt hàng');
  await expect(hop(page)).toHaveCount(0);
  await o(page, 'Dòng 2, số lượng').fill('2');
  await expect(page.getByText('Mua lần đầu')).toBeVisible();
  await o(page, 'Ghi chú').fill('Giao trong ngày để kịp lắp xe 89C-112.99.');
  await ketQua(page, 'Tổng phiếu mua', '3.740.000 đ');
  await ketQua(page, 'Nợ Phụ Tùng Hùng Phát sau khi nhận', '3.740.000 đ');
  await expect(page.getByText('Chưa nhập lần nào')).toBeVisible();
  await chup(page, 'giai-doan-3/phieu-mua-dung');
  await bam(page, 'Lưu phiếu mua');
  await expect(page.getByText('Đã lưu phiếu mua MH-001')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Phiếu mua MH-001' })).toBeVisible();
  const truoc = await xem(page, '/danh-muc');
  expect(truoc.matHang.find((m: { ma: string }) => m.ma === 'PT-01').ton).toBe(3000);

  await bam(page, 'Nhận hàng');
  await dienNgay(page, 'Ngày nhận', '29/12/2026');
  // Người đăng nhập trùng tên nhân viên thì chọn sẵn, nên xóa đi để thử.
  await o(page, 'PT-01, thực nhận').fill('3');
  await o(page, 'PT-11, hàng lỗi').fill('1');
  await bam(page, 'Xác nhận nhập kho');
  await cacLoi(page, ['Trước ngày đặt 30/12/2026', 'Chỉ đặt 2 cái. Trả lại 1, hoặc sửa phiếu mua.', 'Ghi lỗi để đổi hàng với nhà cung cấp']);
  await expect(page.getByText('Sửa số thực nhận PT-01 để ra số tiền phải trả')).toBeVisible();
  await ketQua(page, 'Hàng lỗi chưa tính tiền', '-620.000 đ');
  await chup(page, 'giai-doan-3/nhan-hang-loi');
  await dienNgay(page, 'Ngày nhận', '30/12/2026');
  await o(page, 'PT-01, thực nhận').fill('2');
  await o(page, 'PT-11, lỗi gì').fill('Nứt chân đèn');
  await o(page, 'Người giao').fill('Xe Hùng Phát');
  await expect(page.getByText('Cản trước Toyota Vios tăng 50.000 đ, từ 1.200.000 lên 1.250.000 đ. Nên xem lại giá bán đang là 1.800.000 đ.')).toBeVisible();
  await ketQua(page, 'Tổng tiền phiếu nhập', '3.120.000 đ');
  await chup(page, 'giai-doan-3/nhan-hang');
  await bam(page, 'Xác nhận nhập kho');
  await expect(page.getByText('Đã nhập kho MH-001')).toBeVisible();
  await expect(page.getByText('Còn chờ giao 1 đèn sương mù trái Vios.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hủy phiếu' })).toBeDisabled();
  await chup(page, 'giai-doan-3/phieu-nhan-mot-phan');

  // Nhà cung cấp giao cái đổi: phiếu đủ, nợ đúng 3.740.000 đ, quỹ không đổi.
  await bam(page, 'Nhận tiếp');
  await bam(page, 'Xác nhận nhập kho');
  await expect(page.getByText('Đã nhập kho', { exact: true })).toBeVisible();
  await ketQua(page, 'Còn nợ', '3.740.000 đ');
  const sau = await xem(page, '/danh-muc');
  expect(sau.matHang.filter((m: { ma: string }) => ['PT-01', 'PT-11'].includes(m.ma)).map((m: { ton: number }) => m.ton)).toEqual([5000, 2000]);
  expect(sau.quy.map((q: { soDu: number }) => q.soDu)).toEqual([27_850_000, 96_200_000]);
  await chup(page, 'giai-doan-3/phieu-mua-chi-tiet');

  // Nhập trùng số hóa đơn thì bị chặn ngay khi gõ.
  await page.goto('/mua-hang/tao');
  await chon(page, 'Nhà cung cấp', 'Phụ Tùng Hùng Phát');
  await o(page, 'Ký hiệu hóa đơn').fill('1C26THP');
  await o(page, 'Số hóa đơn').fill('0000512');
  await chon(page, 'Dòng 1, mã hàng', 'PT-01');
  await expect(page.getByText('Hóa đơn 0000512 đã nhập ở phiếu MH-001')).toBeVisible();
  await bam(page, 'Lưu phiếu mua');
  await cacLoi(page, ['Hóa đơn 0000512 đã nhập ở phiếu MH-001']);
  await chup(page, 'giai-doan-3/trung-hoa-don');
  // Rời trang khi chưa lưu thì hỏi lại, lưu nháp rồi mở lại vẫn còn.
  await page.getByRole('menuitem', { name: 'Kho', exact: true }).click();
  await expect(hop(page)).toContainText('Phiếu mua đang nhập có 1 dòng hàng chưa lưu.');
  await chup(page, 'giai-doan-3/roi-trang');
  await bam(page, 'Lưu nháp rồi rời');
  await expect(page.getByRole('heading', { name: 'Kho', exact: true })).toBeVisible();
  await page.goto('/mua-hang');
  await expect(page.getByText('Phiếu mua Phụ Tùng Hùng Phát, 1 món, 1.250.000 đ')).toBeVisible();
  await expect(page.getByText('3.740.000 đ').first()).toBeVisible();
  await chup(page, 'giai-doan-3/danh-sach-mua');
  await bam(page, 'Sửa');
  await expect(o(page, 'Số hóa đơn')).toHaveValue('0000512');
});

/** Phiếu mua đã nhập kho qua API, để thử trả tiền và trả hàng. */
async function daNhap(page: Page, tc: { nccId: number; soHoaDon: string; ma: string; soLuong: number; donGia: number; hanTra: string }) {
  const p = await lamApi(page, '/mua-hang/luu', {
    nccId: tc.nccId, ngayDat: '2026-12-26', henGiao: '2026-12-26', soHoaDon: tc.soHoaDon, ngayHoaDon: '2026-12-26', cachTra: 'ghi_no', hanTra: tc.hanTra, vanChuyen: 0,
    dong: [{ matHangId: n.hang[tc.ma], dvt: tc.ma === 'SN-04' ? 'Lít' : 'Cái', soLuong: tc.soLuong, donGia: tc.donGia, giam: 0 }],
  });
  const c = await xem(page, `/mua-hang/chi-tiet?id=${p.id}`);
  await lamApi(page, '/mua-hang/nhan', { phieuMuaId: p.id, ngay: '2026-12-26', nguoiNhanId: n.nam, xuLyLoi: 'doi', dong: c.dong.map((d: { id: number; choGiao: number; donGia: number }) => ({ dongId: d.id, thucNhan: d.choGiao, loi: 0, loiGi: null, donGia: d.donGia })), tra: { kieu: 'ghi_no', hanTra: tc.hanTra } });
  return p as { id: number; so: string };
}

test('trả tiền phiếu mua bằng nhiều cách, trả nhà cung cấp 5.000.000 đ chia hai phiếu, trả hàng, hủy phiếu', async ({ page }) => {
  const p1 = await daNhap(page, { nccId: n.hungPhat, soHoaDon: '0000498', ma: 'PT-01', soLuong: 2000, donGia: 1_200_000, hanTra: '2027-01-02' });
  const p2 = await daNhap(page, { nccId: n.hungPhat, soHoaDon: '0000512', ma: 'PT-02', soLuong: 22_000, donGia: 170_000, hanTra: '2027-01-30' });
  const p3 = await daNhap(page, { nccId: n.ppg, soHoaDon: '0002790', ma: 'SN-04', soLuong: 16_000, donGia: 350_000, hanTra: '2027-01-25' });

  await page.goto(`/mua-hang/${p3.id}`);
  await bam(page, 'Trả tiền');
  await expect(hop(page)).toContainText('Phiếu MH-003, NPP Sơn PPG, tổng 5.600.000 đ, còn nợ 5.600.000 đ. Một phiếu trả được bằng nhiều cách');
  await chon(page, 'Dòng 1, cách trả', 'Vietcombank');
  await o(page, 'Dòng 1, số tiền').fill('3000000');
  await bam(page, 'Xác nhận trả tiền');
  await cacLoi(page, ['Nhập mã giao dịch chuyển khoản', 'Còn thiếu 2.600.000 đ']);
  await chup(page, 'giai-doan-3/tra-phieu-loi');
  await o(page, 'Dòng 1, mã giao dịch').fill('ft26365441');
  await bam(page, 'Thêm cách trả');
  await expect(o(page, 'Dòng 2, số tiền')).toHaveValue('2.600.000');
  await ketQua(page, 'Vietcombank giảm', '3.000.000 đ');
  await ketQua(page, 'Ghi vào nợ phải trả', '2.600.000 đ');
  await expect(page.getByText('Chưa dùng lần nào')).toBeVisible();
  await chup(page, 'giai-doan-3/tra-phieu-dung');
  await bam(page, 'Xác nhận trả tiền');
  await expect(page.getByText('Đã trả 3.000.000 đ')).toBeVisible();
  await ketQua(page, 'Còn nợ', '2.600.000 đ');

  await page.goto(`/nha-cung-cap/${n.hungPhat}`);
  await expect(page.getByText('6.140.000 đ').first()).toBeVisible();
  await bam(page, 'Trả tiền');
  await o(page, 'Số tiền trả').fill('7000000');
  await chon(page, 'Trả từ', 'Vietcombank');
  await bam(page, 'Xác nhận trả tiền');
  await cacLoi(page, ['Nhiều hơn số đang nợ 6.140.000 đ', 'Nhập mã giao dịch chuyển khoản']);
  await o(page, 'Số tiền trả').fill('5000000');
  await o(page, 'Mã giao dịch').fill('FT26365441');
  await expect(page.getByText('Mã này đã ghi ở phiếu PC-001')).toBeVisible();
  await chup(page, 'giai-doan-3/tra-ncc-trung-ma');
  await o(page, 'Mã giao dịch').fill('FT26365442');
  await expect(o(page, 'MH-001, trả lần này')).toHaveValue('2.400.000');
  await expect(o(page, 'MH-002, trả lần này')).toHaveValue('2.600.000');
  await expect(page.getByText('Trả hết phiếu này')).toBeVisible();
  await ketQua(page, 'Còn nợ sau lần trả này', '1.140.000 đ');
  await expect(page.getByText('Chưa dùng lần nào')).toBeVisible();
  await chup(page, 'giai-doan-3/tra-ncc-dung');
  await bam(page, 'Xác nhận trả tiền');
  await expect(page.getByText('Đã trả 5.000.000 đ cho Phụ Tùng Hùng Phát')).toBeVisible();
  await expect(page.getByText('1.140.000 đ').first()).toBeVisible();
  await chup(page, 'giai-doan-3/ho-so-ncc');
  await page.getByRole('tab', { name: 'Bảng giá' }).click();
  await expect(page.getByRole('row').filter({ hasText: 'PT-02' })).toContainText('170.000 đ');
  await page.goto(`/in/doi-chieu/${n.hungPhat}?tu=2026-12-01&den=2026-12-31`);
  await expect(page.getByText('Bằng chữ: Một triệu một trăm bốn mươi nghìn đồng.')).toBeVisible();
  await chup(page, 'giai-doan-3/in-doi-chieu');

  await page.goto(`/mua-hang/${p2.id}`);
  await bam(page, 'Trả hàng');
  await o(page, 'Số lượng trả').fill('1');
  await bam(page, 'Xác nhận trả hàng');
  await cacLoi(page, ['Chọn hàng cần trả', 'Chọn lý do trả', 'Chọn đổi hàng, trừ nợ hoặc nhận lại tiền']);
  await chon(page, 'Mặt hàng', 'PT-02');
  await o(page, 'Số lượng trả').fill('30');
  await expect(page.getByText('Phiếu này chỉ nhập 22 cái')).toBeVisible();
  await chup(page, 'giai-doan-3/tra-hang-loi');
  await o(page, 'Số lượng trả').fill('1');
  await chon(page, 'Lý do', 'Hàng lỗi');
  await chon(page, 'Cách xử lý', 'Trừ vào nợ');
  await expect(hop(page).getByText('từ 32 còn 31 cái')).toBeVisible();
  await expect(hop(page).getByText('từ 1.140.000 đ còn 970.000 đ')).toBeVisible();
  await chup(page, 'giai-doan-3/tra-hang-dung');
  await bam(page, 'Xác nhận trả hàng');
  await expect(page.getByText('Đã trả hàng, phiếu', { exact: false })).toBeVisible();
  await ketQua(page, 'Còn nợ', '970.000 đ');

  // Phiếu đã trả tiền: hủy phải chọn nơi nhận lại tiền, kế toán hủy phải chờ chủ gara duyệt.
  await page.goto(`/mua-hang/${p1.id}`);
  await expect(page.getByRole('button', { name: 'Trả tiền' })).toBeDisabled();
  await bam(page, 'Hủy phiếu');
  await hop(page).getByRole('button', { name: 'Hủy phiếu mua' }).click();
  await cacLoi(page, ['Chọn lý do hủy', 'Chọn quỹ nhận lại tiền, hoặc giữ làm tiền trả trước']);
  await chup(page, 'giai-doan-3/huy-phieu-loi');
  await chon(page, 'Lý do hủy', 'Nhập nhầm');
  await chon(page, 'Tiền đã trả', 'Giữ làm tiền trả trước');
  await expect(hop(page).getByText('Hàng còn nguyên trong kho')).toBeVisible();
  await ketQua(page, 'Tiền trả trước tăng', '2.400.000 đ');
  await ketQua(page, 'Số phiếu MH-001', 'Giữ lại, ghi Đã hủy');
  await chup(page, 'giai-doan-3/huy-phieu-dung');
  await hop(page).getByRole('button', { name: 'Hủy phiếu mua' }).click();
  await expect(page.getByRole('dialog', { name: 'Cần chủ gara duyệt' })).toBeVisible();
});

test('nhập nhanh bằng bàn phím: đọc cả đoạn, sửa mã sai, Ctrl S, mua sơn 2.600.000 đ trả ngay thì quỹ giảm, lãi không đổi', async ({ page }) => {
  await page.goto('/hoa-don');
  await bam(page, 'Mở bảng nhập');
  await o(page, 'Đoạn cần chia').fill('10 lọc dầu vios 85k, 4 kính lạ 150k, 2 lít dầu bóng 34k');
  await bam(page, 'Điền vào bảng');
  await expect(o(page, 'Dòng 1, mã hàng')).toHaveValue('PT-05');
  await o(page, 'Dòng 2, mã hàng').fill('PT-2');
  await o(page, 'Dòng 2, số lượng').fill('0');
  await bam(page, 'Lưu và nhập kho');
  await cacLoi(page, ['Chọn nhà cung cấp, hoặc thêm mới', 'Không có mã PT-2. Có phải PT-02, Bugi Denso Iridium?', 'Phải từ 1 trở lên']);
  await expect(page.getByText('Lần trước 340.000. Thiếu số 0?')).toBeVisible();
  await chup(page, 'giai-doan-3/nhap-nhanh-loi');

  // Làm lại bằng bàn phím: 8 lít dầu bóng 325.000 đ, đúng 2.600.000 đ.
  await page.getByRole('button', { name: 'Xóa dòng 3' }).click();
  await page.getByRole('button', { name: 'Xóa dòng 2' }).click();
  await o(page, 'Dòng 1, mã hàng').fill('sn-04');
  await o(page, 'Dòng 1, mã hàng').press('Enter');
  await expect(o(page, 'Dòng 1, số lượng')).toBeFocused();
  await o(page, 'Dòng 1, số lượng').fill('8');
  await o(page, 'Dòng 1, số lượng').press('Enter');
  await o(page, 'Dòng 1, đơn giá').fill('325000');
  await o(page, 'Dòng 1, đơn giá').press('Enter');
  await expect(o(page, 'Dòng 2, mã hàng')).toBeFocused();
  await page.keyboard.press('Control+d');
  await expect(o(page, 'Dòng 2, mã hàng')).toHaveValue('SN-04');
  await expect(page.getByText('SN-04 đã có ở dòng 2, gộp lại')).toBeVisible();
  await page.getByRole('button', { name: 'Xóa dòng 2' }).click();
  await chon(page, 'Nhà cung cấp', 'NPP Sơn PPG');
  await ketQua(page, 'Tạm tính', '2.600.000 đ');
  await expect(page.getByText('Đã tự lưu nháp lúc', { exact: false })).toBeVisible({ timeout: 20_000 });
  await chup(page, 'giai-doan-3/nhap-nhanh-dung');
  await o(page, 'Dòng 1, số lượng').focus();
  await page.keyboard.press('Control+s');
  await expect(page.getByText('Đã lưu MH-001 và nhập kho')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Phiếu mua MH-001' })).toBeVisible();
  const dm = await xem(page, '/danh-muc');
  expect(dm.quy.find((q: { id: number }) => q.id === n.tienMat).soDu).toBe(25_250_000);
  expect(dm.matHang.find((m: { ma: string }) => m.ma === 'SN-04').ton).toBe(10_000);
  expect(await xem(page, '/nhap?loai=nhap_nhanh')).toEqual([]);
  await page.goto('/hoa-don');
  await chup(page, 'giai-doan-3/hoa-don');
});

test('kho nội bộ: xuất nhiều món cho xe 89C-112.99 tính 470.000 đ, trả lại 0,2 lít, chuyển kho, đổi giá bán, thẻ kho', async ({ page }) => {
  // Từ giai đoạn 4, chỉ xuất vật tư cho xe đang ở xưởng nên phải nhận xe trước.
  await nhanXe(page, '2027-01-02T17:00');
  await page.goto('/kho');
  await bam(page, 'Xuất kho nội bộ');
  await chon(page, 'Dòng 1, mặt hàng', 'SN-02');
  await o(page, 'Dòng 1, số lượng').fill('10');
  await bam(page, 'Thêm món');
  await chon(page, 'Dòng 2, mặt hàng', 'SN-04');
  await o(page, 'Dòng 2, số lượng').fill('0');
  await bam(page, 'Xuất kho');
  await cacLoi(page, ['Chọn người nhận', 'Chọn xe, hoặc chọn Dùng chung', 'Kho còn 8, thiếu 2', 'Nhập số lớn hơn 0, hoặc xóa dòng']);
  await chup(page, 'giai-doan-3/xuat-kho-loi');
  await chon(page, 'Người nhận', 'Trần Văn Đạt');
  await chon(page, 'Dùng cho xe', '89C-112.99');
  await o(page, 'Dòng 1, số lượng').fill('2');
  await o(page, 'Dòng 2, số lượng').fill('0,5');
  await expect(page.getByText('Sau khi xuất còn 6')).toBeVisible();
  await expect(page.getByText('Sau khi xuất còn 1,5')).toBeVisible();
  await ketQua(page, 'Giá vốn tính vào xe 89C-112.99', '470.000 đ');
  await chup(page, 'giai-doan-3/xuat-kho-dung');
  await bam(page, 'Xuất kho');
  await expect(page.getByText('Đã xuất kho XK-001')).toBeVisible();

  await viecKhac(page, 'Xem phiếu xuất kho');
  await bam(page, 'Trả lại kho');
  await chon(page, 'Mặt hàng', 'SN-04');
  await expect(page.getByText('Đã xuất 0,5 lít')).toBeVisible();
  await o(page, 'Số lượng trả lại').fill('1');
  await bam(page, 'Nhập lại kho');
  await cacLoi(page, ['Phiếu chỉ xuất 0,5 lít', 'Chọn còn dùng được hay đã hỏng']);
  await o(page, 'Số lượng trả lại').fill('0,2');
  await chon(page, 'Tình trạng', 'Còn dùng được');
  await expect(hop(page).getByText('từ 1,5 lên 1,7 lít')).toBeVisible();
  await ketQua(page, 'Giá vốn của xe 89C-112.99 giảm', '68.000 đ');
  await chup(page, 'giai-doan-3/tra-lai-kho');
  await bam(page, 'Nhập lại kho');
  await expect(page.getByRole('row').filter({ hasText: 'XK-001' })).toContainText('402.000 đ');
  await chup(page, 'giai-doan-3/phieu-xuat');
  await page.goto('/in/phieu-xuat/1');
  await expect(page.getByRole('heading', { name: 'Phiếu xuất kho' })).toBeVisible();
  await expect(page.getByText('340.000')).toHaveCount(0);
  await chup(page, 'giai-doan-3/in-phieu-xuat');

  await page.goto('/kho');
  await viecKhac(page, 'Chuyển kho');
  await chon(page, 'Từ kho', 'Kho Sơn Gò');
  await chon(page, 'Đến kho', 'Kho Sơn Gò');
  await chon(page, 'Mặt hàng', 'SN-02');
  await o(page, 'Số lượng').fill('9');
  await bam(page, 'Chuyển kho');
  await cacLoi(page, ['Phải khác kho chuyển đi', 'Kho Sơn Gò còn 6 cái, thiếu 3', 'Chọn người chuyển']);
  await chup(page, 'giai-doan-3/chuyen-kho-loi');
  await chon(page, 'Đến kho', 'Kho Phụ Tùng');
  await o(page, 'Số lượng').fill('1');
  await chon(page, 'Người chuyển', 'Lê Hữu Nam');
  await expect(hop(page).getByText('từ 6 còn 5 cái')).toBeVisible();
  await expect(hop(page).getByText('từ 0 lên 1 cái')).toBeVisible();
  await chup(page, 'giai-doan-3/chuyen-kho-dung');
  await bam(page, 'Chuyển kho');
  await expect(page.getByText('Đã chuyển kho CK-001')).toBeVisible();

  await viecKhac(page, 'Sửa giá bán');
  await chon(page, 'Mặt hàng', 'PT-01');
  await o(page, 'Giá bán mới').fill('190000');
  await expect(page.getByText('Thấp hơn giá vốn 1.200.000 đ. Thiếu số 0?')).toBeVisible();
  await dienNgay(page, 'Áp dụng từ', '30/12/2026');
  await bam(page, 'Lưu giá mới');
  await cacLoi(page, ['Chọn từ hôm nay trở đi']);
  await chup(page, 'giai-doan-3/gia-ban-loi');
  await o(page, 'Giá bán mới').fill('1900000');
  await dienNgay(page, 'Áp dụng từ', '01/01/2027');
  await expect(hop(page).getByText('từ 600.000 lên 700.000 đ')).toBeVisible();
  await chup(page, 'giai-doan-3/gia-ban-dung');
  await bam(page, 'Lưu giá mới');
  await expect(page.getByText('Đã lưu giá mới của PT-01')).toBeVisible();

  await page.getByRole('row').filter({ hasText: 'SN-04' }).getByRole('button', { name: 'Thẻ kho' }).click();
  await expect(hop(page)).toContainText('Thẻ kho, Dầu bóng 2K (SN-04)');
  await expect(hop(page).getByRole('row').filter({ hasText: 'Xuất cho Trần Văn Đạt' })).toContainText('-0,5');
  await chup(page, 'giai-doan-3/the-kho');
  await expect(hop(page).getByRole('link', { name: 'XK-001' }).first()).toBeVisible();
});

test('kiểm kê: còn lỗi rồi đủ, gửi chủ gara duyệt, chỉnh kho và ghi hao hụt 490.000 đ', async ({ page }) => {
  await page.goto('/kho/kiem-ke');
  await bam(page, 'Tạo đợt kiểm kê');
  await bam(page, 'Bắt đầu đếm');
  await cacLoi(page, ['Chọn kho', 'Chọn người đếm']);
  await chon(page, 'Kho cần đếm', 'Cả hai kho');
  await chon(page, 'Người đếm', 'Lê Hữu Nam');
  await chup(page, 'giai-doan-3/tao-kiem-ke');
  await bam(page, 'Bắt đầu đếm');
  await expect(page.getByRole('heading', { name: 'Kiểm kê kho KK-001' })).toBeVisible();
  // Đang ẩn số trên sổ, người đếm không chép theo sổ được.
  await expect(page.getByText('Ẩn', { exact: true })).toHaveCount(5);
  await o(page, 'PT-01, số đếm').fill('3');
  await o(page, 'PT-02, số đếm').fill('9');
  await o(page, 'PT-05, số đếm').fill('60');
  await o(page, 'SN-02, số đếm').fill('-6');
  await o(page, 'SN-02, số đếm').blur();
  await expect(page.getByText('Gấp 10 lần số trên sổ. Gõ thừa số 0?')).toBeVisible();
  await o(page, 'PT-05, lý do lệch').fill('Kiểm tra lại');
  await bam(page, 'Gửi chủ gara duyệt');
  await cacLoi(page, ['Lệch thì phải ghi lý do', 'Không nhập số âm', 'Chưa đếm. Hết hàng thì nhập 0.']);
  await chup(page, 'giai-doan-3/kiem-ke-loi');
  await o(page, 'PT-02, lý do lệch').fill('Lắp thử cho khách, chưa ghi');
  await o(page, 'PT-05, số đếm').fill('6');
  await o(page, 'PT-05, lý do lệch').fill('');
  await o(page, 'SN-02, số đếm').fill('8');
  await o(page, 'SN-04, số đếm').fill('1');
  await o(page, 'SN-04, lý do lệch').fill('Hao hụt khi pha');
  await o(page, 'SN-04, lý do lệch').blur();
  await expect(page.getByText('Đã đếm 5 trên 5 mặt hàng')).toBeVisible();
  await expect(page.getByText('-490.000 đ')).toBeVisible();
  await bam(page, 'Gửi chủ gara duyệt');
  await expect(page.getByText('Đã gửi KK-001 cho chủ gara duyệt')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Duyệt và chỉnh kho' })).toBeDisabled();
  expect((await xem(page, '/danh-muc')).matHang.find((m: { ma: string }) => m.ma === 'PT-02').ton).toBe(10_000);

  await vaiTro(page, 'chu');
  await page.reload();
  await bam(page, 'Duyệt và chỉnh kho');
  await expect(hop(page)).toContainText('Chỉnh kho theo phiếu kiểm kê KK-001?');
  await expect(hop(page)).toContainText('Bugi Denso Iridium giảm 1 cái, dầu bóng 2K giảm 1 lít. Ghi 490.000 đ vào chi phí hao hụt.');
  await chup(page, 'giai-doan-3/duyet-kiem-ke');
  await bam(page, 'Chỉnh kho');
  await expect(page.getByText('Đã chỉnh kho theo KK-001')).toBeVisible();
  await chup(page, 'giai-doan-3/kiem-ke-xong');
  const dm = await xem(page, '/danh-muc');
  expect(dm.matHang.filter((m: { ma: string }) => ['PT-02', 'SN-04'].includes(m.ma)).map((m: { ton: number }) => m.ton)).toEqual([9000, 1000]);
  await page.goto('/in/phieu-dem/1');
  await expect(page.getByRole('heading', { name: 'Phiếu đếm kho' })).toBeVisible();
});

test('chọn hàng cần mua, quét mã vạch, in phiếu nhập, thêm nhân viên', async ({ page }) => {
  await page.goto('/mua-hang/tao');
  await chon(page, 'Nhà cung cấp', 'NPP Sơn PPG');
  await bam(page, 'Chọn hàng cần mua');
  await expect(hop(page).getByRole('row').filter({ hasText: 'PT-02' })).toBeVisible();
  await expect(hop(page).getByRole('row').filter({ hasText: 'SN-04' })).toBeVisible();
  await expect(hop(page).getByText('Đã chọn 2 món, tạm tính 980.000 đ')).toBeVisible();
  await chup(page, 'giai-doan-3/hang-can-mua');
  await bam(page, 'Đưa 2 món vào phiếu');
  await bam(page, 'Quét mã vạch');
  await o(page, 'Đưa máy quét vào mã hàng, hoặc gõ mã rồi nhấn Enter. Quét lại một mã thì cộng thêm 1.').fill('pt-02');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Đã thêm PT-02, Bugi Denso Iridium')).toBeVisible();
  await page.keyboard.type('PT-2');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Không có mã PT-2. Có phải PT-02, Bugi Denso Iridium?')).toBeVisible();
  await bam(page, 'Xong');
  await expect(o(page, 'Dòng 1, số lượng')).toHaveValue('3');
  await ketQua(page, 'Tổng phiếu mua', '1.130.000 đ');
  await bam(page, 'Lưu phiếu mua');
  await bam(page, 'Nhận hàng');
  await bam(page, 'Xác nhận nhập kho');
  await expect(page.getByText('Đã nhập kho', { exact: true })).toBeVisible();
  await page.goto('/in/phieu-nhap/1');
  await expect(page.getByText('Bằng chữ: Một triệu một trăm ba mươi nghìn đồng.')).toBeVisible();
  await chup(page, 'giai-doan-3/in-phieu-nhap');

  await page.goto('/nhan-vien');
  await bam(page, 'Thêm nhân viên');
  await bam(page, 'Lưu nhân viên');
  await cacLoi(page, ['Nhập tên nhân viên', 'Nhập lương tháng']);
  await o(page, 'Họ và tên').fill('Nguyễn Văn Cường');
  await o(page, 'Vị trí').fill('Thợ gò');
  await o(page, 'Lương tháng').fill('11000000');
  await ketQua(page, 'Đi làm đủ 26 công, chưa có phụ cấp', '11.000.000 đ');
  await chup(page, 'giai-doan-3/them-nhan-vien');
  await bam(page, 'Lưu nhân viên');
  await expect(page.getByRole('row').filter({ hasText: 'Nguyễn Văn Cường' })).toContainText('11.000.000 đ');
});

test('đang gõ ngày mà máy chủ vừa kiểm tra xong thì ngày vừa gõ vẫn còn', async ({ page }) => {
  await page.goto('/mua-hang/tao');
  await chon(page, 'Nhà cung cấp', 'Phụ Tùng Hùng Phát');
  await chon(page, 'Dòng 1, mã hàng', 'PT-01');
  await dienNgay(page, 'Hạn trả', '30/01/2027');
  const kiemTra = () => page.waitForResponse((r) => r.request().headers()['x-kiem-tra'] === '1');
  const xong = kiemTra();
  await o(page, 'Số hóa đơn').fill('0000512');
  await page.getByRole('textbox', { name: 'Ngày đặt', exact: true }).fill('29/12/2026');
  await xong;
  await expect(page.getByRole('textbox', { name: 'Ngày đặt', exact: true })).toHaveValue('29/12/2026');
  // Chờ form vẽ lại theo câu trả lời vừa nhận rồi mới bấm Enter.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.getByRole('textbox', { name: 'Ngày đặt', exact: true }).press('Enter');
  await page.getByRole('heading', { name: 'Tạo phiếu mua MH-001' }).click();
  await expect(page.getByRole('textbox', { name: 'Ngày đặt', exact: true })).toHaveValue('29/12/2026');
});
