import type { Page } from '@playwright/test';
import { chon, chup, dienNgay, expect, lamApi, type MayChu, moDienThoai, taoTaiKhoan, test, vaiTro } from './nen.ts';

const hop = (page: Page) => page.getByRole('dialog');
const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true });
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();
const hang = (page: Page, chu: string) => page.getByRole('row').filter({ hasText: chu });
async function cacLoi(page: Page, cau: string[]) {
  await expect(page.locator('.khung-loi').last()).toContainText(`còn ${cau.length} chỗ cần sửa`);
  for (const c of cau) await expect(page.getByText(c, { exact: true }).first()).toBeVisible();
}
/** Ô số ở đầu màn: tên ô rồi tới số. */
const oSo = (page: Page, ten: string) => page.locator('.ant-card-small', { hasText: ten }).first();

const XE = {
  quan: { bienSo: '29D-560.18', dongXe: 'Hyundai Accent', tenKhach: 'A. Quân', dienThoai: '0900000518', soKm: 61_200, soKhung: 'RLUXXXXXXXXXXX518' },
  lan: { bienSo: '89A-204.55', dongXe: 'Honda City', tenKhach: 'C. Lan', dienThoai: '0900000455', soKm: 35_400 },
  tuan: { bienSo: '99A-402.71', dongXe: 'Ford Ranger', tenKhach: 'A. Tuấn', dienThoai: '0900000271', soKm: 88_150 },
  thao: { bienSo: '89A-118.36', dongXe: 'Mazda CX-5', tenKhach: 'C. Thảo', dienThoai: '0900000836', soKm: 47_900 },
  dung: { bienSo: '89C-112.99', dongXe: 'Toyota Vios', tenKhach: 'A. Dũng', dienThoai: '0900000112', soKm: 42_850 },
  hung: { bienSo: '99A-318.20', dongXe: 'Toyota Camry', tenKhach: 'A. Hùng', dienThoai: '0900000320', soKm: 70_100 },
  thang: { bienSo: '89A-345.67', dongXe: 'Toyota Vios', tenKhach: 'A. Thắng', dienThoai: '0900000567', soKm: 54_600 },
  kia: { bienSo: '30G-771.08', dongXe: 'Kia Seltos', tenKhach: 'Anh Phúc', dienThoai: '0900000108', soKm: 22_300 },
};
type Xe = (typeof XE)[keyof typeof XE];
const nhan = async (page: Page, x: Xe): Promise<number> => (await lamApi(page, '/tiep-nhan/nhan', x)).id;

/** Từ báo giá đến khi khách đồng ý. */
async function duyet(page: Page, x: Xe, tien: number, viec = 'Gò nắn, sơn cản trước') {
  const { homNay } = await xem(page, '/he-thong');
  const { id } = await lamApi(page, '/bao-gia/luu', { ...x, loaiKhach: 'le', dong: [{ loai: 'dich_vu', phuongAn: 'sua_chua', ten: viec, dvt: 'Lần', soLuong: 1000, donGia: tien }], chietKhau: 0, hieuLucNgay: 15, henXong: '2027-01-05T17:00', tepIds: [] });
  const ban = (await xem(page, `/bao-gia/chi-tiet?id=${id}`)).cacBan.at(-1);
  await lamApi(page, '/bao-gia/gui', { id, banId: ban.id });
  await lamApi(page, '/bao-gia/duyet', { id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: x.tenKhach, luc: `${homNay}T00:10`, henXong: '2027-01-05T17:00', tepIds: [] });
  return id as number;
}
async function lapDon(page: Page, x: Xe, tien: number) {
  const { homNay } = await xem(page, '/he-thong');
  return (await lamApi(page, '/don-ban/tu-bao-gia', { baoGiaId: await duyet(page, x, tien), ngay: homNay })).id as number;
}
async function thu(page: Page, donId: number, tra: number, hanTra = '2027-01-15') {
  const { quy } = await xem(page, '/danh-muc');
  const [k] = (await xem(page, `/don-ban/chi-tiet?id=${donId}`)).khoan;
  await lamApi(page, '/don-ban/thu', { donBanId: donId, dong: [...(tra ? [{ khoanId: k.id, cach: quy[0].id, soTien: tra }] : []), ...(k.con > tra ? [{ khoanId: k.id, cach: 'ghi_no', soTien: k.con - tra, hanTra }] : [])] });
}
const giao = (page: Page, donBanId: number, x: Xe, luc: string) => lamApi(page, '/don-ban/giao-xe', { donBanId, nguoiNhan: x.tenKhach, soKm: x.soKm + 5, luc, phuTungCu: 'khach_bo', kiemTra: [], tepIds: [] });
async function sang(page: Page, mayChu: MayChu, ngay: string, gio: string) {
  mayChu.datGio(ngay, gio);
  await vaiTro(page, 'keToan');
}

test.beforeEach(async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-20', '08:00');
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  await lamApi(page, '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 25_811_000, tuNgay: '2026-12-01' });
  await lamApi(page, '/nhan-vien/luu', { ten: 'Lê Hữu Nam', viTri: 'Thợ máy', luongThang: 9_000_000 });
  await vaiTro(page, 'keToan');
});

test('hôm qua còn 6 xe, hôm nay vào 2, ra 3 thì còn 5. Đã ra chưa trả tiền bằng ô Phải thu ở màn Công nợ', async ({ page, mayChu }) => {
  test.setTimeout(180_000);
  // Xe 30G-771.08 vào lần trước, giao ngày 24/12, còn nợ 4.200.000 đ.
  await nhan(page, XE.kia);
  const cu = await lapDon(page, XE.kia, 4_200_000);
  await sang(page, mayChu, '2026-12-22', '09:10');
  await nhan(page, XE.quan);
  await sang(page, mayChu, '2026-12-24', '17:00');
  await thu(page, cu, 0, '2026-12-28');
  mayChu.datGio('2026-12-24', '17:10');
  await giao(page, cu, XE.kia, '2026-12-24T17:10');
  await sang(page, mayChu, '2026-12-26', '08:30');
  const lan = await nhan(page, XE.lan);
  await sang(page, mayChu, '2026-12-27', '14:15');
  await nhan(page, XE.tuan);
  await sang(page, mayChu, '2026-12-29', '10:00');
  await nhan(page, XE.thao);
  await sang(page, mayChu, '2026-12-30', '08:05');
  await nhan(page, XE.dung);
  mayChu.datGio('2026-12-30', '14:00');
  await nhan(page, XE.hung);

  // ---------- Ngày 31/12: vào 2 xe
  await sang(page, mayChu, '2026-12-31', '08:10');
  await nhan(page, XE.thang);
  mayChu.datGio('2026-12-31', '08:40');
  // Xe còn nợ cũ quay lại thì hiện số nợ ngay lúc nhận xe.
  await page.goto('/tiep-nhan/nhan');
  await o(page, 'Biển số').fill(XE.kia.bienSo);
  await expect(page.getByRole('status').filter({ hasText: 'Xe này còn nợ' })).toContainText('4.200.000 đ');
  await chup(page, 'giai-doan-10/nhan-xe-no-cu');
  await o(page, 'Số km').fill('22310');
  await bam(page, 'Nhận xe');
  await expect(page.getByText('Đã nhận xe 30G-771.08')).toBeVisible();

  // ---------- Khách không sửa nữa
  const menu = page.getByRole('navigation', { name: 'Menu chính' });
  await menu.getByRole('menuitem', { name: 'Xe trong gara' }).click();
  await expect(page.getByRole('heading', { name: 'Xe trong gara' })).toBeVisible();
  await expect(oSo(page, 'Còn trong gara')).toContainText('8 xe');
  await expect(hang(page, '30G-771.08')).toContainText('Còn nợ cũ 4.200.000 đ');
  await expect(hang(page, '89A-118.36')).toContainText('Không có');
  mayChu.datGio('2026-12-31', '11:45');
  await hang(page, '99A-318.20').getByRole('button', { name: 'Cho xe ra' }).click();
  await expect(hop(page).getByRole('radio', { name: /Giao xe cho khách/ })).toBeDisabled();
  await expect(hop(page).getByText('Chưa có đơn bán. Bấm Khách không sửa nữa nếu khách lấy xe về.')).toBeVisible();
  await hop(page).getByRole('radio', { name: /^Khách không sửa nữa/ }).check();
  await chup(page, 'giai-doan-10/cho-xe-ra-khong-sua');
  await hop(page).getByRole('button', { name: 'Cho xe ra', exact: true }).click();
  await expect(page.getByText('Xe 99A-318.20 đã ra khỏi gara')).toBeVisible();
  await expect(hang(page, '99A-318.20')).toHaveCount(0);

  // ---------- Khách đã duyệt mà chưa có đơn: chưa cho ra hẳn được, chỉ cho ra tạm
  await duyet(page, XE.lan, 2_600_000);
  mayChu.datGio('2026-12-31', '14:00');
  await page.reload();
  await hang(page, '89A-204.55').getByRole('button', { name: 'Cho xe ra' }).click();
  await expect(hop(page).getByText('Xe 89A-204.55 chưa cho ra hẳn được')).toBeVisible();
  for (const c of ['Khách đã duyệt báo giá nhưng chưa lập đơn bán, nên chưa có số tiền phải thu.', '2.600.000 đ', 'Chưa lập', 'Lập đơn bán rồi thu tiền, hoặc ghi nợ có hạn trả. Sau đó mới giao xe.']) await expect(hop(page).getByText(c, { exact: true })).toBeVisible();
  await chup(page, 'giai-doan-10/chua-cho-ra');
  const chan = await page.request.post('/api/xe-trong-gara/khong-sua', { data: { dl: { tiepNhanId: lan } } });
  expect([chan.status(), (await chan.json()).thongBao]).toEqual([409, 'Lập đơn bán trước. Khách đổi ý thì hủy báo giá.']);
  await bam(page, 'Cho ra tạm');
  await dienNgay(page, 'Hẹn về', '31/12/2026, 13:00');
  await bam(page, 'Ghi xe ra tạm');
  await cacLoi(page, ['Nhập tên người lái', 'Giờ hẹn đã qua']);
  await chup(page, 'giai-doan-10/ra-tam-loi');
  await o(page, 'Người lái').fill('Lê Hữu');
  await page.locator('.ant-select-item-option', { hasText: 'Lê Hữu Nam' }).first().click();
  await dienNgay(page, 'Hẹn về', '31/12/2026, 17:00');
  await chup(page, 'giai-doan-10/ra-tam');
  await bam(page, 'Ghi xe ra tạm');
  await expect(page.getByText('Xe 89A-204.55 ra tạm', { exact: true })).toBeVisible();
  await expect(oSo(page, 'Còn trong gara')).toContainText('6 xe ngoài bãi, 1 xe ra tạm');

  // ---------- Giao hai xe, một xe trả đủ, một xe còn nợ
  mayChu.datGio('2026-12-31', '16:30');
  await thu(page, await lapDon(page, XE.thang, 1_539_000), 1_539_000);
  mayChu.datGio('2026-12-31', '16:35');
  await page.reload();
  await hang(page, '89A-345.67').getByRole('button', { name: 'Cho xe ra' }).click();
  await bam(page, 'Tiếp, ghi giao xe');
  await o(page, 'Người nhận xe').fill('A. Thắng');
  await o(page, 'Số km lúc giao').fill('54605');
  await chon(page, 'Phụ tùng cũ', 'Khách bỏ lại');
  await bam(page, 'Xác nhận đã giao xe');
  await expect(page.getByText('Đã giao xe 89A-345.67')).toBeVisible();
  mayChu.datGio('2026-12-31', '17:20');
  const bh = await lapDon(page, XE.dung, 4_850_000);
  await page.reload();
  await hang(page, '89C-112.99').getByRole('button', { name: 'Cho xe ra' }).click();
  await expect(hop(page).getByText('Thu tiền, hoặc ghi nợ có hạn trả rồi mới giao xe.')).toBeVisible();
  await bam(page, 'Thu tiền');
  await expect(page).toHaveURL(/\/ban-hang\/\d+\?thu=1/);
  await thu(page, bh, 500_000);
  mayChu.datGio('2026-12-31', '17:25');
  await page.goto('/xe-trong-gara');
  await hang(page, '89C-112.99').getByRole('button', { name: 'Cho xe ra' }).click();
  for (const c of ['4.850.000 đ', '500.000 đ', '4.350.000 đ', 'A. Dũng còn nợ, hạn 15/01/2027', 'Phần còn lại đã ghi nợ có hạn trả, nên xe được ra. Xe tự vào danh sách Đã ra, chưa trả tiền.']) await expect(hop(page).getByText(c, { exact: true })).toBeVisible();
  await chup(page, 'giai-doan-10/cho-xe-ra');
  await giao(page, bh, XE.dung, '2026-12-31T17:25');

  // ---------- Bốn danh sách
  await page.goto('/xe-trong-gara');
  await expect(oSo(page, 'Còn trong gara')).toContainText('5 xe');
  await expect(oSo(page, 'Còn trong gara')).toContainText('4 xe ngoài bãi, 1 xe ra tạm');
  await expect(oSo(page, 'Vào hôm nay')).toContainText('Lúc 08:10 và 08:40');
  await expect(oSo(page, 'Ra hôm nay')).toContainText('3 xe');
  await expect(oSo(page, 'Đã ra, chưa trả tiền')).toContainText('8.550.000 đ');
  await expect(hang(page, '89A-204.55')).toContainText('Đang ra tạm, hẹn về 17:00, đã trễ');
  await chup(page, 'giai-doan-10/xe-trong-gara');
  await page.getByRole('tab', { name: 'Xe vào, xe ra' }).click();
  for (const [ten, so] of [['Còn từ hôm qua', '6 xe'], ['Vào hôm nay', '2 xe'], ['Ra hôm nay', '3 xe'], ['Còn trong gara', '5 xe']]) await expect(page.locator('.phep-xe > *').filter({ hasText: ten })).toContainText(so as string);
  await expect(page.getByText('Xe ra, 3 xe và 1 lần ra tạm')).toBeVisible();
  await expect(hang(page, '17:25')).toContainText('4.350.000 đ');
  await expect(hang(page, '16:35').first()).toContainText('Đã trả đủ');
  await expect(hang(page, '14:00')).toContainText('Xe còn quay lại');
  await expect(hang(page, '11:45')).toContainText('Không phải thu');
  await expect(hang(page, 'TN-008')).toContainText('Đã ra lúc 16:35');
  await chup(page, 'giai-doan-10/xe-vao-ra');
  await bam(page, 'Hôm trước');
  await expect(page.locator('.phep-xe')).toContainText('Còn cuối ngày6 xe');
  await o(page, 'Tìm một xe').fill('30G771');
  await expect(page.getByText('Mọi lần vào')).toBeVisible();
  await expect(hang(page, '30G-771.08')).toHaveCount(3);

  await page.getByRole('tab', { name: 'Đã ra, chưa trả tiền (2)' }).click();
  await expect(page.getByRole('columnheader', { name: 'Ai còn nợ' })).toBeVisible();
  await expect(hang(page, '30G-771.08')).toContainText('Xe đang ở gara');
  await expect(hang(page, '30G-771.08')).toContainText('Quá hạn 3 ngày');
  await expect(page.getByText('Tổng này bằng ô Phải thu ở màn Công nợ')).toBeVisible();
  await chup(page, 'giai-doan-10/da-ra-chua-tra');
  await page.locator('.ant-segmented-item', { hasText: 'Quá hạn (1)' }).click();
  await expect(hang(page, '89C-112.99')).toHaveCount(0);
  await hang(page, '30G-771.08').getByRole('button', { name: 'Thu tiền' }).click();
  await expect(page).toHaveURL(/\/cong-no\/khach\/\d+/);
  await page.goto('/cong-no');
  await expect(page.locator('.ant-card-small', { hasText: 'Phải thu' }).first()).toContainText('8.550.000 đ');

  // ---------- Tổng quan nhắc xe ra tạm trễ hẹn và có ô Xe trong gara
  await page.goto('/');
  const the = page.locator('.ant-card', { hasText: 'Xe trong gara' }).filter({ has: page.locator('.o-bam') });
  await expect(the).toContainText('5 xe');
  await expect(page.getByText('Xe 89A-204.55 ra tạm, hẹn về 17:00, đã trễ')).toBeVisible();
  await chup(page, 'giai-doan-10/tong-quan');
  await the.getByRole('link', { name: /Đã ra, chưa trả tiền/ }).click();
  await expect(page.getByRole('tab', { name: 'Đã ra, chưa trả tiền (2)' })).toHaveAttribute('aria-selected', 'true');
  await page.goto('/in/xe-trong-gara?muc=trong');
  await expect(page.getByText('5 xe, trong đó 1 xe đang ra tạm')).toBeVisible();
  await page.goto('/in/xe-trong-gara?muc=vao-ra');
  await expect(page.getByText('Còn từ hôm trước 6 xe, vào 2 xe, ra 3 xe, còn 5 xe')).toBeVisible();
  await page.goto('/in/xe-trong-gara?muc=chua-tra');
  await expect(page.locator('.to-giay')).toContainText('8.550.000 đ');

  // ---------- Màn trên điện thoại
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [muc, ten] of [['', 'xe-trong-gara'], ['?muc=vao-ra', 'xe-vao-ra'], ['?muc=chua-tra', 'da-ra-chua-tra']]) {
    await page.goto(`/xe-trong-gara${muc}`);
    await expect(page.getByText('89A-204.55').or(page.getByText('30G-771.08')).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await chup(page, `giai-doan-10/dien-thoai-${ten}`);
  }
});

test('khách từ chối báo giá: bấm Cho xe ra ngay ở báo giá, xe rời danh sách Trong gara, kho và quỹ không đổi', async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-20', '09:00');
  await vaiTro(page, 'chu');
  await lamApi(page, '/kho/ton-dau', { dong: [{ ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 2000, giaVon: 1_250_000 }] });
  await vaiTro(page, 'keToan');
  const soSach = async () => {
    const { matHang, quy } = await xem(page, '/danh-muc');
    return { kho: matHang.map((h: { ma: string; ton: number; giu: number; giaTri: number }) => [h.ma, h.ton, h.giu, h.giaTri]), quy: quy.map((q: { ten: string; soDu: number }) => [q.ten, q.soDu]), phaiThu: (await xem(page, '/xe-trong-gara/so')).chuaTra.tien, phieu: (await xem(page, '/kho/phieu-xuat')).length };
  };
  const CAU = 'Kho và quỹ không đổi. Xe còn ở gara thì mở Xe trong gara, bấm Cho xe ra.';
  const nutRa = page.getByRole('button', { name: 'Cho xe ra', exact: true });
  await nhan(page, XE.dung);
  await nhan(page, XE.lan);
  const can = (await xem(page, '/danh-muc')).matHang[0].id;
  const { id } = await lamApi(page, '/bao-gia/luu', { ...XE.dung, loaiKhach: 'le', dong: [{ loai: 'dich_vu', phuongAn: 'son_go', ten: 'Sơn cản trước', dvt: 'Lần', soLuong: 1000, donGia: 1_200_000, baoHanhThang: 12 }, { loai: 'hang_hoa', phuongAn: 'thay_the', matHangId: can, dvt: 'Cái', soLuong: 1000, donGia: 1_800_000, baoHanhThang: 6 }], chietKhau: 0, hieuLucNgay: 15, henXong: '2027-01-05T17:00', tepIds: [] });
  await lamApi(page, '/bao-gia/gui', { id });
  const truoc = await soSach();
  expect(truoc.kho).toEqual([['PT-01', 2000, 0, 2_500_000]]);

  await page.goto(`/bao-gia/${id}`);
  await expect(nutRa).toHaveCount(0);
  await bam(page, 'Khách từ chối');
  await expect(hop(page).getByText(CAU, { exact: true })).toBeVisible();
  await chon(page, 'Vì sao khách từ chối', 'Giá cao');
  await chup(page, 'khop-ban-ve/khach-tu-choi');
  await bam(page, 'Ghi khách từ chối');
  await expect(page.getByText('Khách từ chối. Lý do: Giá cao')).toBeVisible();
  await expect(hop(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Sửa thành bản mới' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sao chép thành phiếu mới' })).toBeVisible();
  await chup(page, 'khop-ban-ve/bao-gia-tu-choi');

  // Đúng hộp Cho xe ra đang có ở màn Xe trong gara.
  await nutRa.click();
  await expect(hop(page).getByText('Cho xe 89C-112.99 ra khỏi gara')).toBeVisible();
  await expect(hop(page).getByRole('radio', { name: /Giao xe cho khách/ })).toBeDisabled();
  await hop(page).getByRole('radio', { name: /^Khách không sửa nữa/ }).check();
  await chup(page, 'khop-ban-ve/bao-gia-cho-xe-ra');
  await hop(page).getByRole('button', { name: 'Cho xe ra', exact: true }).click();
  await expect(page.getByText('Xe 89C-112.99 đã ra khỏi gara')).toBeVisible();
  await expect(hop(page)).toHaveCount(0);
  await expect(nutRa).toHaveCount(0);
  await expect(page.getByText('Khách từ chối. Lý do: Giá cao')).toBeVisible();
  await page.goto('/xe-trong-gara');
  await expect(hang(page, '89A-204.55')).toBeVisible();
  await expect(hang(page, '89C-112.99')).toHaveCount(0);
  await expect(oSo(page, 'Còn trong gara')).toContainText('1 xe');
  expect(await soSach()).toEqual(truoc);

  // ---------- Từ chối phần phát sinh: không có câu kia, báo giá vẫn đã duyệt, xe vẫn trong gara
  const bg = await duyet(page, XE.lan, 2_600_000);
  const thoId = (await xem(page, '/danh-muc')).nhanVien[0].id;
  await lamApi(page, '/bao-gia/phat-sinh', { id: bg, dong: [{ loai: 'dich_vu', phuongAn: 'sua_chua', ten: 'Thay giá đỡ cản trước', dvt: 'Lần', soLuong: 1000, donGia: 450_000 }], nguoiPhatHienId: thoId, henXong: '2027-01-05T17:00', moTa: 'Tháo cản ra thấy giá đỡ bên trong đã gãy', tepIds: [] });
  const ps = (await xem(page, `/bao-gia/chi-tiet?id=${bg}`)).cacBan.at(-1).id;
  await lamApi(page, '/bao-gia/gui', { id: bg, banId: ps });
  await page.goto(`/bao-gia/${bg}`);
  await bam(page, 'Khách từ chối');
  await expect(hop(page).getByText('Khách từ chối phần phát sinh')).toBeVisible();
  await expect(hop(page).getByText(CAU)).toHaveCount(0);
  await chon(page, 'Vì sao khách từ chối', 'Khách chưa muốn sửa');
  await bam(page, 'Ghi khách từ chối');
  await expect(page.getByText('Phát sinh lần 1, khách từ chối')).toBeVisible();
  await expect(nutRa).toHaveCount(0);
  expect((await xem(page, `/bao-gia/chi-tiet?id=${bg}`)).trangThai).toBe('da_duyet');
  await page.goto('/xe-trong-gara');
  await expect(hang(page, '89A-204.55')).toBeVisible();
});

test('kiểm xe trên máy tính: đánh dấu, xe lạ, chỗ lệch xử lý xong, màn Chốt sổ hiện kết quả', async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-20', '09:00');
  for (const x of [XE.quan, XE.tuan, XE.thao]) await nhan(page, x);
  const lan = await nhan(page, XE.lan);
  await lamApi(page, '/xe-trong-gara/ra-tam', { tiepNhanId: lan, nguoiLai: 'Lê Hữu Nam', henVe: '2026-12-20T17:00' });
  mayChu.datGio('2026-12-20', '17:40');
  await page.goto('/');
  const nhac = page.locator('.ant-card', { hasText: 'Nhắc việc hôm nay' }).last();
  await expect(nhac).toContainText('Hôm nay chưa kiểm xe');
  await nhac.getByRole('button', { name: 'Kiểm xe' }).click();
  await expect(page.getByRole('heading', { name: 'Kiểm xe cuối ngày' })).toBeVisible();
  const danh = (bien: string, muc: string) => hang(page, bien).locator('.ant-segmented-item', { hasText: muc }).click();
  await danh('99A-402.71', 'Có xe');
  await danh('29D-560.18', 'Không thấy');
  await expect(hang(page, '89A-204.55')).toContainText('Ra tạm lúc 09:00, hẹn về 17:00, đã trễ');
  await o(page, 'Biển số xe lạ').fill('89A');
  await bam(page, 'Thêm');
  await expect(page.getByText('Thiếu số. Ví dụ đúng: 89C-112.99')).toBeVisible();
  // Gõ biển của xe đang có trong sổ thì tự đánh dấu Có xe.
  await o(page, 'Biển số xe lạ').fill('89a11836');
  await bam(page, 'Thêm');
  await expect(page.getByText('Xe 89A-118.36 có trong sổ, đã đánh dấu Có xe.')).toBeVisible();
  await o(page, 'Biển số xe lạ').fill('89a47720');
  await bam(page, 'Thêm');
  // Đóng trang mở lại, các dấu vẫn còn.
  await page.reload();
  await expect(oSo(page, 'Đã thấy ngoài bãi')).toContainText('2 xe');
  await expect(oSo(page, 'Không thấy')).toContainText('1 xe');
  await expect(oSo(page, 'Ngoài bãi, chưa có trong sổ')).toContainText('1 xe');
  await chup(page, 'giai-doan-10/kiem-xe');
  await bam(page, 'Xong, xem chỗ lệch');
  // Xe đã bấm Không thấy thì chọn sẵn là đã ra. Bỏ chọn để xử lý sau như một chỗ lệch.
  const oRa = hop(page).getByRole('checkbox', { name: 'Xe 29D-560.18 đã ra' });
  await expect(oRa).toBeChecked();
  await chup(page, 'kiem-xe-camera/may-tinh-xe-da-ra');
  await oRa.uncheck();
  await bam(page, 'Lưu lần kiểm');
  await expect(page.getByText('Lần kiểm 20/12, 17:40, còn 3 việc cần xử lý')).toBeVisible();
  const veKiem = page.url();
  await page.goto('/chot-so');
  await expect(page.getByText('Kiểm xe còn lệch 2 xe, vẫn chốt được', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: '2 xe khớp', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Chốt sổ', exact: true })).toBeEnabled();
  await chup(page, 'giai-doan-10/chot-so');
  await page.goto(veKiem);
  await expect(page.locator('.cho-lech').filter({ hasText: '29D-560.18' })).toContainText('Xe vào từ 20/12, có thể đã lấy xe mà quên ghi.');
  await expect(page.locator('.cho-lech').filter({ hasText: '89A-204.55' })).toContainText('Ra lúc 09:00, hẹn về 17:00. Người lái Lê Hữu Nam.');
  await chup(page, 'giai-doan-10/cho-lech');

  await page.locator('.cho-lech').filter({ hasText: '89A-204.55' }).getByRole('button', { name: 'Xe đã về' }).click();
  await expect(page.locator('.cho-lech')).toHaveCount(2);
  await page.locator('.cho-lech').filter({ hasText: '29D-560.18' }).getByRole('button', { name: 'Khách đã lấy xe' }).click();
  await hop(page).getByRole('radio', { name: /^Khách không sửa nữa/ }).check();
  await hop(page).getByRole('button', { name: 'Cho xe ra', exact: true }).click();
  await expect(page.locator('.cho-lech')).toHaveCount(1);
  await page.locator('.cho-lech').getByRole('button', { name: 'Nhận xe' }).click();
  await expect(o(page, 'Biển số')).toHaveValue('89A-477.20');
  await o(page, 'Loại xe').fill('Kia Morning');
  await page.keyboard.press('Escape');
  await o(page, 'Tên chủ xe').fill('A. Bình');
  await o(page, 'Số điện thoại').fill('0900000720');
  await o(page, 'Số km').fill('12000');
  await bam(page, 'Nhận xe');
  await expect(page.getByText('Đã nhận xe 89A-477.20')).toBeVisible();
  await page.goto('/xe-trong-gara?muc=kiem');
  await expect(page.getByText('Lần kiểm 20/12, 17:40, đã xử lý xong')).toBeVisible();
  await expect(page.getByText('Đã xử lý: 29D-560.18 khách đã lấy xe, 89A-477.20 đã nhận xe.')).toBeVisible();
  await page.goto('/chot-so');
  await expect(page.getByText('Kiểm xe, chỗ lệch đã xử lý xong')).toBeVisible();
  await page.goto('/in/kiem-xe/1');
  await expect(page.locator('.to-giay')).toContainText('89A-477.20');
});

test('kiểm xe trên điện thoại: quét mã, bấm Có xe, chụp biển xe lạ, lưu, máy tính thấy ngay', async ({ page, browser, mayChu }) => {
  mayChu.datGio('2026-12-20', '09:00');
  for (const x of [XE.tuan, XE.quan, XE.kia, XE.thao]) await nhan(page, x);
  const lan = await nhan(page, XE.lan);
  await lamApi(page, '/xe-trong-gara/ra-tam', { tiepNhanId: lan, nguoiLai: 'Lê Hữu Nam', henVe: '2026-12-20T17:00' });
  mayChu.datGio('2026-12-20', '17:41');
  await page.goto('/xe-trong-gara/kiem-xe');
  const { dt, nc } = await moDienThoai(page, browser, () => bam(page, 'Kiểm bằng điện thoại'));
  await chup(page, 'giai-doan-10/ma-qr-kiem-xe');
  await expect(dt.getByRole('heading', { name: 'Kiểm xe, 0 trên 4' })).toBeVisible();
  await bam(dt, 'Có xe 30G-771.08');
  await bam(dt, 'Có xe 89A-118.36');
  await expect(dt.getByRole('heading', { name: 'Kiểm xe, 2 trên 4' })).toBeVisible();
  await expect(dt.getByText('89A-204.55 đang ra tạm, không cần tìm.')).toBeVisible();
  await expect(dt.locator('main')).toContainText(/99A-402\.71.*29D-560\.18.*30G-771\.08.*89A-118\.36/s);
  await chup(dt, 'giai-doan-10/kiem-xe-dt-1');
  await bam(dt, 'Có xe 99A-402.71');

  await bam(dt, 'Xe không có trong sổ');
  mayChu.ai.dan(() => ({ json: { bienSo: '89A 47720' } }));
  await dt.getByLabel('Ảnh biển số').setInputFiles(await anhBien(page, '89A-477.20'));
  await expect(o(dt, 'Biển số')).toHaveValue('89A-477.20');
  await expect(dt.getByText('Xe này chưa đến gara lần nào. Chưa có phiếu nhận xe.')).toBeVisible();
  await chup(dt, 'giai-doan-10/kiem-xe-dt-2');
  await bam(dt, 'Thêm vào lần kiểm');
  await bam(dt, 'Xong, còn 1 xe chưa thấy');
  await expect(dt.getByRole('heading', { name: 'Có 2 chỗ lệch' })).toBeVisible();
  await expect(dt.getByRole('checkbox', { name: 'Xe 29D-560.18 đã ra' })).toBeChecked();
  await chup(dt, 'giai-doan-10/kiem-xe-dt-3');
  // Mất Wi-Fi lúc lưu thì dấu vẫn còn, có mạng lại bấm Lưu tiếp.
  await nc.setOffline(true);
  await bam(dt, 'Lưu lần kiểm');
  await expect(dt.getByText('Các dấu đã đánh vẫn giữ trên điện thoại.', { exact: false })).toBeVisible();
  await nc.setOffline(false);
  await bam(dt, 'Lưu lần kiểm');
  await expect(dt.getByText('3 xe khớp, 1 xe đã ra, 1 xe ra tạm, 1 chỗ lệch chờ xử lý trên máy tính.')).toBeVisible();
  await chup(dt, 'giai-doan-10/kiem-xe-dt-4');
  await bam(dt, 'Xong');
  await nc.close();
  await page.goto('/xe-trong-gara?muc=kiem');
  await expect(page.locator('.cho-lech')).toHaveCount(2);
  // Xe đã ra không còn trong gara. Lỡ ghi nhầm thì mở lại phiếu.
  await expect(oSo(page, 'Còn trong gara')).toContainText('4 xe');
  await chup(page, 'kiem-xe-camera/mo-lai-phieu');
  await bam(page, 'Mở lại phiếu xe 29D-560.18');
  await expect(oSo(page, 'Còn trong gara')).toContainText('5 xe');
});

test('quét biển số bằng máy ảnh của điện thoại: biển gần giống thì hỏi lại, chưa chọn xong thì chưa cho lưu, xe ghi nhầm là đã ra thì mở lại phiếu', async ({ page, browser, mayChu }) => {
  mayChu.datGio('2026-12-20', '09:00');
  for (const x of [XE.tuan, XE.quan]) await nhan(page, x);
  mayChu.datGio('2026-12-20', '17:41');
  await page.goto('/xe-trong-gara/kiem-xe');
  const { dt, nc } = await moDienThoai(page, browser, () => bam(page, 'Kiểm bằng điện thoại'));
  const quet = async (bienSo: string | null) => { mayChu.ai.dan(() => ({ json: { bienSo } })); await dt.getByLabel('Quét biển số').and(dt.locator('input')).setInputFiles(await anhBien(page, bienSo ?? '...')); };
  await quet('99A-402.77');
  await expect(dt.getByText('Đọc được 99A-402.77. Trong sổ có 99A-402.71', { exact: false })).toBeVisible();
  await expect(dt.getByRole('button', { name: 'Xong, còn 2 xe chưa thấy' })).toBeDisabled();
  await chup(dt, 'kiem-xe-camera/bien-gan-giong', false);
  await bam(dt, 'Là xe 99A-402.71');
  await expect(dt.getByRole('heading', { name: 'Kiểm xe, 1 trên 2' })).toBeVisible();
  await quet(null);
  await bam(dt, 'Bỏ ảnh này');
  await quet('89A-477.20');
  await expect(dt.getByText('Xe mới vào, chưa nhận (1)')).toBeVisible();
  await bam(dt, 'Xong, còn 1 xe chưa thấy');
  await expect(dt.getByText('Bấm Lưu thì 1 xe được ghi là đã ra lúc này.', { exact: false })).toBeVisible();
  await chup(dt, 'kiem-xe-camera/xem-lai-truoc-khi-luu', false);
  await bam(dt, 'Lưu lần kiểm');
  await expect(dt.getByText('1 xe khớp, 1 xe đã ra, 1 chỗ lệch chờ xử lý trên máy tính.')).toBeVisible();

  // Kiểm lại, thấy xe vừa ghi là đã ra: mở lại phiếu cũ chứ không nhận xe mới.
  await bam(dt, 'Xong');
  await bam(dt, 'Kiểm lại');
  await quet('29D-560.18');
  await bam(dt, 'Lần trước ghi nhầm, mở lại phiếu');
  await expect(dt.getByText('của xe 29D-560.18. Đã đánh dấu Có xe.', { exact: false })).toBeVisible();
  await expect(dt.getByRole('heading', { name: 'Kiểm xe, 1 trên 2' })).toBeVisible();
  await nc.close();
});

/** Ảnh biển số vẽ bằng trình duyệt, để không phải để ảnh xe thật trong kho mã. */
async function anhBien(page: Page, bien: string) {
  const p = await page.context().newPage();
  await p.setViewportSize({ width: 640, height: 360 });
  await p.setContent(`<body style="margin:0;height:360px;background:#5b6470;display:grid;place-items:center"><div style="background:#fff;border:5px solid #222;border-radius:10px;padding:14px 34px;font:700 64px sans-serif">${bien}</div></body>`);
  const buffer = await p.screenshot({ type: 'jpeg', quality: 85 });
  await p.close();
  return { name: 'bien.jpg', mimeType: 'image/jpeg', buffer };
}
