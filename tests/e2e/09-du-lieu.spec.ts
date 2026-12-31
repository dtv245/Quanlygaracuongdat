import { createHash } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { anhMau, chon, chup, expect, lamApi, MAT_KHAU, type MayChu, taiAnh, taoTaiKhoan, test, vaiTro } from './nen.ts';

const hop = (page: Page) => page.getByRole('dialog').last();
const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).last().click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true }).last();
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();
const tienMat = async (page: Page) => (await xem(page, '/danh-muc')).quy.find((q: { ten: string }) => q.ten === 'Tiền mặt').soDu as number;
async function cacLoi(page: Page, cau: string[]) {
  await expect(page.locator('.khung-loi').last()).toContainText(`còn ${cau.length} chỗ cần sửa`);
  for (const c of cau) await expect(page.getByText(c, { exact: true }).last()).toBeVisible();
}
const chi = async (page: Page, ngay: string, soTien: number, lyDo: string, quyId: number, nhom = 'Ăn uống') => {
  const nhomId = (await xem(page, '/danh-muc')).nhom.find((n: { ten: string }) => n.ten === nhom).id;
  return lamApi(page, '/thu-chi/chi', { loai: 'chi_phi', soTien, quyId, ngay, nhomId, nguoiNhan: null, xeId: null, lyDo, maGiaoDich: null, dong: null, dinhKy: null, tepIds: [await taiAnh(page)] });
};

test('sao lưu, nhập thêm, khôi phục: dữ liệu về đúng lúc sao lưu, có bản trước khi khôi phục', async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-30', '17:50');
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  const quyId = (await lamApi(page, '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 25_811_000, tuNgay: '2026-12-01' })).id;
  const usb = join(mayChu.thuMuc, 'usb');

  // Cài đặt nơi lưu, rồi sao lưu ngay.
  await page.goto('/cai-dat/sao-luu');
  await expect(page.getByText('Chưa có bản nào. Phần mềm tự sao lưu lúc 18:00 mỗi ngày.')).toBeVisible();
  await o(page, 'Nơi lưu thứ hai').fill('usb');
  await bam(page, 'Lưu nơi sao lưu');
  await expect(page.getByText('Ghi đủ đường dẫn, ví dụ E:\\GaraPro').last()).toBeVisible();
  await o(page, 'Nơi lưu thứ hai').fill(usb);
  await bam(page, 'Lưu nơi sao lưu');
  await expect(page.getByText('Đã lưu nơi sao lưu')).toBeVisible();
  mayChu.datGio('2026-12-30', '18:00');
  await page.getByRole('button', { name: 'Sao lưu', exact: true }).click();
  await hop(page).getByRole('button', { name: 'Sao lưu ngay', exact: true }).click();
  await expect(page.getByText(/GaraPro_CuongDat_Backup_2026-12-30_1800\.json ở .*usb/)).toBeVisible();
  await expect(hop(page).getByText('Bản gần nhất 30/12/2026, 18:00')).toHaveCount(2);
  await chup(page, 'giai-doan-9/sao-luu');
  await bam(page, 'Đóng');
  await chup(page, 'giai-doan-9/cai-dat-sao-luu');

  // Hôm sau nhập thêm hai phiếu, rồi mới biết phải quay về hôm trước.
  mayChu.datGio('2026-12-31', '17:15');
  await chi(page, '2026-12-31', 200_000, 'Tiền cơm thợ', quyId);
  await chi(page, '2026-12-31', 350_000, 'Mua nước uống', quyId);
  expect(await tienMat(page)).toBe(25_261_000);

  // Kế toán không khôi phục được.
  await vaiTro(page, 'keToan');
  await page.goto('/');
  await page.getByRole('button', { name: 'Khôi phục', exact: true }).click();
  await expect(hop(page)).toContainText('Bạn đang dùng tài khoản kế toán. Đăng nhập tài khoản chủ gara để khôi phục từ bản sao lưu.');
  await chup(page, 'giai-doan-9/khoi-phuc-ke-toan');
  await bam(page, 'Đổi tài khoản');
  await o(page, 'Tên đăng nhập').fill('chugara');
  await o(page, 'Mật khẩu').fill(MAT_KHAU.chu);
  await bam(page, 'Đăng nhập');

  // Trang 10 form 9, nhập sai.
  await page.getByRole('button', { name: 'Khôi phục', exact: true }).click();
  await page.getByLabel('Chọn file sao lưu').setInputFiles({ name: 'baocao.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('PK') });
  await o(page, 'Gõ KHOI PHUC để xác nhận').fill('khoi');
  await bam(page, 'Khôi phục dữ liệu');
  await cacLoi(page, ['Không phải file sao lưu. Chọn file có đuôi .json', 'Gõ đúng chữ KHOI PHUC']);
  await chup(page, 'giai-doan-9/khoi-phuc-loi');
  await chon(page, 'File sao lưu', '30/12/2026, 18:00, nơi thứ hai');
  await expect(page.getByText('Đọc được, đủ 8 phần dữ liệu')).toBeVisible();
  await expect(hop(page)).toContainText('Gồm 2 phiếu thu chi.');
  await o(page, 'Gõ KHOI PHUC để xác nhận').fill('KHOI PHUC');
  expect(await tienMat(page)).toBe(25_261_000);

  // Khôi phục không hỏi mật khẩu.
  await expect(hop(page).getByLabel(/mật khẩu/i)).toHaveCount(0);
  await chup(page, 'giai-doan-9/khoi-phuc');
  await bam(page, 'Khôi phục dữ liệu');
  await expect(page.getByText('Đã khôi phục dữ liệu')).toBeVisible();
  await chup(page, 'giai-doan-9/khoi-phuc-xong');
  await bam(page, 'Đăng nhập lại');
  await o(page, 'Tên đăng nhập').fill('chugara');
  await o(page, 'Mật khẩu').fill(MAT_KHAU.chu);
  await bam(page, 'Đăng nhập');
  await expect(page.getByRole('button', { name: 'Khôi phục', exact: true })).toBeVisible();
  expect(await tienMat(page)).toBe(25_811_000);

  // Khôi phục nhầm thì vẫn lấy lại được, vì có bản lưu ngay trước đó.
  await page.getByRole('button', { name: 'Khôi phục', exact: true }).click();
  await chon(page, 'File sao lưu', 'nơi thứ nhất, trước lần khôi phục');
  await o(page, 'Gõ KHOI PHUC để xác nhận').fill('KHOI PHUC');
  await expect(page.getByText('Đọc được, đủ 8 phần dữ liệu')).toBeVisible();
  await bam(page, 'Khôi phục dữ liệu');
  await expect(page.getByText('Đã khôi phục dữ liệu')).toBeVisible();
  await vaiTro(page, 'chu');
  expect(await tienMat(page)).toBe(25_261_000);
});

test('bản sao lưu cũ của máy khác: báo ngay khi chọn file và chỉ cách làm, không hỏi mật khẩu', async ({ page }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  const nd = await (await page.request.get('/api/sao-luu/tai-ve')).json();
  // Đổi thành dạng file trước 1.4.0, ruột là dữ liệu khóa bằng khóa của một máy khác.
  const la = Buffer.alloc(8192, 7);
  const { khoaDuLieu: _, ...dau } = { ...nd.dau, dang: 1, phienBan: '1.3.0', bam: createHash('sha256').update(la).digest('hex'), muoi: 'AAAA', khoaBoc: 'AAAA' };
  await page.goto('/');
  await page.getByRole('button', { name: 'Khôi phục', exact: true }).click();
  await page.getByLabel('Chọn file sao lưu').setInputFiles({ name: 'ban-cu.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ dau, duLieu: la.toString('base64') })) });
  await expect(hop(page).getByText('Bản sao lưu này do phần mềm cũ tạo trên máy khác nên không mở được ở đây. Cập nhật phần mềm trên máy đó, bấm Sao lưu ngay, rồi chọn bản mới.').last()).toBeVisible();
  await expect(hop(page).getByLabel(/mật khẩu/i)).toHaveCount(0);
  await chup(page, 'bo-sung/khoi-phuc-ban-cu-may-khac');
});

test('khôi phục trên một máy khác chỉ bằng file tải về, không cần mật khẩu', async ({ page, mayChu, mayKhac, browser }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  const quyId = (await lamApi(page, '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 25_811_000, tuNgay: '2026-12-01' })).id;
  await lamApi(page, '/kho/ton-dau', { dong: [{ ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 3000, giaVon: 1_250_000 }] });
  const anh = anhMau('hoa-don.png', [30, 90, 160]);
  const nhomId = (await xem(page, '/danh-muc')).nhom.find((n: { ten: string }) => n.ten === 'Ăn uống').id;
  const tepId = await taiAnh(page, anh);
  await lamApi(page, '/thu-chi/chi', { loai: 'chi_phi', soTien: 200_000, quyId, ngay: '2026-12-31', nhomId, nguoiNhan: null, xeId: null, lyDo: 'Tiền cơm thợ', maGiaoDich: null, dong: null, dinhKy: null, tepIds: [tepId] });
  await page.goto('/bao-cao');
  const khung = page.locator('.ant-card').filter({ hasText: 'Sao lưu dữ liệu' });
  await expect(khung).toContainText('Chưa sao lưu lần nào.');
  const [tai] = await Promise.all([page.waitForEvent('download'), khung.getByRole('link', { name: 'Tải bản sao lưu' }).click()]);
  expect(tai.suggestedFilename()).toBe('GaraPro_CuongDat_Backup_2026-12-31_1715.json');
  const tep = join(mayKhac.thuMuc, tai.suggestedFilename());
  await tai.saveAs(tep);

  // Máy kia chưa có tài khoản nào.
  const khac = await browser.newPage({ baseURL: mayKhac.diaChi });
  await khac.goto('/');
  await bam(khac, 'Khôi phục dữ liệu');
  await khac.getByLabel('Chọn file sao lưu').setInputFiles(tep);
  await expect(khac.getByText('Đọc được, đủ 8 phần dữ liệu')).toBeVisible();
  await expect(hop(khac).getByLabel(/mật khẩu/i)).toHaveCount(0);
  await o(khac, 'Gõ KHOI PHUC để xác nhận').fill('KHOI PHUC');
  await chup(khac, 'giai-doan-9/khoi-phuc-may-khac');
  await hop(khac).getByRole('button', { name: 'Khôi phục dữ liệu', exact: true }).click();
  await expect(khac.getByText('Đã khôi phục dữ liệu')).toBeVisible();
  await bam(khac, 'Đăng nhập lại');
  await vaiTro(khac, 'keToan');
  expect(await tienMat(khac)).toBe(25_611_000);
  expect((await xem(khac, '/danh-muc')).matHang.map((m: { ma: string; ton: number }) => [m.ma, m.ton])).toEqual([['PT-01', 3000]]);
  expect((await xem(khac, '/thu-chi')).length ?? 1).toBeTruthy();
  expect(await (await khac.request.get(`/api/tep/${tepId}`)).body()).toEqual(anh.buffer);
  expect(readFileSync(join(mayKhac.thuMuc, 'khoa.bin')).length).toBeGreaterThan(20);
  expect(mayChu.thuMuc).not.toBe(mayKhac.thuMuc);
  await khac.close();
});

test('nơi sao lưu bị hỏng thì hiện thông báo đỏ và có việc trong chuông', async ({ page, mayChu }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  const usb = join(mayChu.thuMuc, 'usb');
  await lamApi(page, '/sao-luu/noi', { noi1: null, noi2: join(usb, 'GaraPro') });
  await page.request.post('/api/sao-luu/ngay', { data: {} });
  rmSync(usb, { recursive: true });
  writeFileSync(usb, '');
  await page.request.post('/api/sao-luu/ngay', { data: {} });
  await page.goto('/');
  await expect(page.locator('.ant-notification-notice')).toContainText('Bản gần nhất là 31/12.');
  await chup(page, 'giai-doan-9/sao-luu-loi');
  await bam(page, 'Chọn nơi lưu khác');
  await expect(page.getByText('Không ghi được vào thư mục này. Bản gần nhất ở đây là 31/12.')).toBeVisible();
});

// ---------- Bản HTML cũ
/** Mở đúng file HTML cũ trong trình duyệt và bấm các nút của nó, để file đưa vào phần mềm mới là file thật do nó ghi ra. */
async function moBanCu(page: Page, mayChu: MayChu) {
  const cu = await page.context().newPage();
  // Thư viện ngoài chỉ lo màu sắc và xuất Excel. Chặn lại để kiểm thử không cần mạng.
  await cu.route(/^https?:/, (r) => r.abort());
  cu.on('dialog', (d) => void d.accept());
  const ngay = async (n: string) => { await cu.clock.setFixedTime(new Date(`${n}T17:00:00+07:00`)); mayChu.datGio(n, '17:00'); };
  await ngay('2026-12-31');
  await cu.goto(new URL('../../docs/ban-cu/garapro.html', import.meta.url).href);
  const gui = (id: string) => cu.locator(`form:has(#${id}) button[type=submit]`).click();
  return {
    trang: cu, ngay,
    saoLuu: async () => {
      const [t] = await Promise.all([cu.waitForEvent('download'), cu.locator('button[onclick="backupJSON()"]').first().click()]);
      const tep = join(mayChu.thuMuc, t.suggestedFilename());
      await t.saveAs(tep);
      return tep;
    },
    quy: async (loai: 'Thu' | 'Chi', kenh: string, tien: number, lyDo: string) => {
      await cu.locator('#sqKenh').selectOption(kenh);
      await cu.locator('#sqLoai').selectOption(loai);
      await cu.locator('#sqLyDo').fill(lyDo);
      await cu.locator('#sqSoTien').fill(String(tien));
      await gui('sqLyDo');
    },
    ban: async (khach: string, h: { ma: string } | { dv: string }, sl: number, gia: number, tt: string) => {
      await cu.locator('#bhKhach').fill(khach);
      await cu.locator('#bhLoaiGiaoDich').selectOption('ma' in h ? 'Hàng hóa' : 'Dịch vụ');
      if ('ma' in h) await cu.locator('#bhSelectHangKho').selectOption(h.ma);
      else await cu.locator('#bhTenDichVu').fill(h.dv);
      await cu.locator('#bhSoLuong').fill(String(sl));
      await cu.locator('#bhDonGia').fill(String(gia));
      await cu.locator('#bhThanhToan').selectOption(tt);
      await gui('bhKhach');
    },
    mua: async (ncc: string, dong: { kho: string; ma: string; ten: string; dvt: string; sl: number; dongia: number }[], tt: string) => {
      await cu.locator('#mhNhaCC').fill(ncc);
      await cu.locator('#mhThanhToan').selectOption(tt);
      await cu.evaluate(`tempMuaHangRows = ${JSON.stringify(dong)}; submitMuaHang()`);
    },
    traNo: (loai: 'Khach' | 'NCC', so: string, kenh: string) => cu.evaluate(`payCongNo${loai}(${JSON.stringify(so)}, ${JSON.stringify(kenh)})`),
    xuat: async (ma: string, sl: number) => {
      await cu.locator('#pkLoai').selectOption('Xuất');
      await cu.locator('#pkMa').fill(ma);
      await cu.locator('#pkTen').fill(ma);
      await cu.locator('#pkSl').fill(String(sl));
      await cu.locator('#pkDonGia').fill('0');
      await gui('pkMa');
    },
  };
}
const nhapFile = (page: Page, tep: string) => page.getByLabel('Chọn file sao lưu của bản HTML').setInputFiles(tep);

test('chuyển dữ liệu từ bản HTML: có dòng lỗi thì sửa tại chỗ, số khớp, phiếu cũ tra được', async ({ page, mayChu }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  const cu = await moBanCu(page, mayChu);
  // Hai dòng lỗi của bản vẽ: mã SN-02 bị trùng, và một đơn bán món không có trong kho.
  await cu.trang.evaluate(`db.kho.push({ ...db.kho.find((k) => k.ma === 'SN-02'), ton: 3, nhap: 3, xuat: 0 }); db.banhang.push({ ...db.banhang[0], id: 'BH-12', maHangKho: 'PT-09', loai: 'Hàng hóa', ten: 'Gương chiếu hậu', khach: 'C. Lan', doituong: 'Khách lẻ', sl: 1, dongia: 500000, tong: 500000, tt: 'Tiền mặt' }); saveDB()`);
  const tep = await cu.saoLuu();
  await page.goto('/cai-dat/du-lieu-cu');
  await nhapFile(page, tep);
  const khung = page.locator('.ant-card').filter({ hasText: 'Chuyển dữ liệu từ bản HTML cũ' });
  await expect(khung).toContainText('Dòng 5: mã SN-02 bị trùng. Chọn dòng giữ lại.');
  await expect(khung).toContainText('Bản cũ đang ghi tạm ứng: Nguyễn Văn Cường 1.000.000 đ, Trần Văn Đạt 500.000 đ.');
  await bam(page, 'Chuyển dữ liệu');
  await expect(page.locator('.khung-loi')).toContainText('còn 2 chỗ cần sửa');
  await chup(page, 'giai-doan-9/chuyen-html-loi');
  const dong = (ten: string) => khung.getByRole('row').filter({ hasText: ten });
  await dong('Kho').getByRole('button').first().click();
  await expect(khung).not.toContainText('SN-02 bị trùng');
  await dong('Bán hàng').getByRole('button').first().click();
  await expect(khung).toContainText('Sẵn sàng chuyển, file cũ vẫn giữ nguyên');
  await chup(page, 'giai-doan-9/chuyen-html');
  await bam(page, 'Chuyển dữ liệu');
  await expect(page.getByText('Đã chuyển dữ liệu, số khớp bản cũ')).toBeVisible();
  expect(await tienMat(page)).toBe(19_550_000);
  await page.getByLabel('Tìm phiếu cũ').fill('hung phat');
  await expect(page.getByRole('cell', { name: 'MH-102', exact: true })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'MH-101', exact: true })).toHaveCount(0);
  await page.locator('.ant-notification-notice-close').click();
  await chup(page, 'giai-doan-9/phieu-cu');

  // Bấm lần hai với cùng file thì hỏi trước.
  await nhapFile(page, tep);
  await dong('Kho').getByRole('button').first().click();
  await dong('Bán hàng').getByRole('button').first().click();
  await expect(khung).toContainText('Chuyển lại thì thay số cũ, không cộng thêm.');
  await bam(page, 'Chuyển dữ liệu');
  await expect(hop(page)).toContainText('Đã có dữ liệu. Thay thế?');
  await chup(page, 'giai-doan-9/chuyen-html-lan-hai');
  await bam(page, 'Thay thế');
  await expect(page.getByText('Đã chuyển dữ liệu, số khớp bản cũ')).toBeVisible();
  expect(await tienMat(page)).toBe(19_550_000);
});

test('bảy ngày chạy song song với bản HTML: tối nào cũng khớp, quên một phiếu thì chỉ đúng chỗ', async ({ page, mayChu }) => {
  test.setTimeout(180_000);
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  const cu = await moBanCu(page, mayChu);
  await page.goto('/cai-dat/du-lieu-cu');
  await nhapFile(page, await cu.saoLuu());
  await bam(page, 'Chuyển dữ liệu');
  await expect(page.getByText('Đã chuyển dữ liệu, số khớp bản cũ')).toBeVisible();

  const dm = await xem(page, '/danh-muc');
  const id = (ds: { id: number; ten?: string; ma?: string }[], x: string) => ds.find((d) => d.ten === x || d.ma === x)?.id as number;
  const q = { tm: id(dm.quy, 'Tiền mặt'), vcb: id(dm.quy, 'Vietcombank'), mb: id(dm.quy, 'MB Bank') };
  const h = (ma: string) => id(dm.matHang, ma);
  const khachMoi = async (ten: string, bienSo: string, dienThoai: string) => {
    await lamApi(page, '/khach-xe/them', { ten, dienThoai, bienSo, dongXe: 'Toyota Vios', soKm: 41_200 });
    return id((await xem(page, '/danh-muc')).khach, ten);
  };
  const ban = (khachId: number, ngay: string, dong: object, tong: number, quyId: number | null, maGiaoDich: string | null = null) => lamApi(page, '/don-ban/ban-le', { khachId, loaiKhach: 'le', ngay, dong: [dong], thuNgay: quyId ? tong : 0, quyId, maGiaoDich, ghiNo: quyId ? 0 : tong, hanTra: quyId ? null : '2027-02-10' });
  const no = async (goc: string) => (await xem(page, '/cong-no')).find((k: { gocSo: string }) => k.gocSo === goc);

  const ngay: Record<string, (n: string) => Promise<void>> = {
    '2027-01-01': async (n) => {
      await cu.quy('Chi', 'Tiền mặt', 350_000, 'Tiền cơm thợ');
      await chi(page, n, 350_000, 'Tiền cơm thợ', q.tm);
      await cu.ban('30A-112.20 (C. Thảo)', { dv: 'Sơn cửa xe' }, 1, 1_200_000, 'Tiền mặt');
      await ban(await khachMoi('C. Thảo', '30A-112.20', '0900000220'), n, { loai: 'dich_vu', ten: 'Sơn cửa xe', dvt: 'Lần', soLuong: 1000, donGia: 1_200_000 }, 1_200_000, q.tm);
    },
    '2027-01-02': async (n) => {
      const gia = (dm.matHang.find((m: { ma: string }) => m.ma === 'PT-02') as { giaBan: number }).giaBan;
      await cu.ban('88A-456.12 (A. Thắng)', { ma: 'PT-02' }, 2, gia, 'MB Bank');
      await ban(await khachMoi('A. Thắng', '88A-456.12', '0900000456'), n, { loai: 'hang_hoa', matHangId: h('PT-02'), dvt: dm.matHang.find((m: { ma: string }) => m.ma === 'PT-02').dvt, soLuong: 2000, donGia: gia }, 2 * gia, q.mb, 'FT27002001');
    },
    '2027-01-03': async (n) => {
      await cu.mua('NPP Sơn PPG Chính Hãng', [{ kho: 'Kho Sơn Gò', ma: 'SN-02', ten: 'Bả Matit trét Autowave', dvt: 'Cái', sl: 5, dongia: 150_000 }, { kho: 'Kho Sơn Gò', ma: 'SN-04', ten: 'Dầu bóng 2K', dvt: 'Lít', sl: 4, dongia: 340_000 }], 'Ghi nợ');
      const ncc = id((await xem(page, '/danh-muc')).ncc, 'NPP Sơn PPG Chính Hãng');
      const dau = (await lamApi(page, '/mat-hang/luu', { ma: 'SN-04', ten: 'Dầu bóng 2K', kho: 'son_go', dvt: 'Lít', giaVon: 340_000, giaBan: 442_000 })).id;
      await lamApi(page, '/mua-hang/nhap-nhanh', { nccId: ncc, ngayDat: n, cachTra: 'ghi_no', hanTra: '2027-02-02', maGiaoDich: null, dong: [{ matHangId: h('SN-02'), dvt: 'Cái', soLuong: 5000, donGia: 150_000, giam: 0 }, { matHangId: dau, dvt: 'Lít', soLuong: 4000, donGia: 340_000, giam: 0 }], tepIds: [await taiAnh(page)] });
    },
    // Hôm nay kế toán quên ghi một phiếu bên phần mềm mới.
    '2027-01-04': async () => cu.quy('Chi', 'Tiền mặt', 450_000, 'Mua giấy ráp P240'),
    '2027-01-05': async (n) => {
      await cu.traNo('Khach', 'BH-02', 'Vietcombank');
      const k = await no('BH-02 cũ');
      await lamApi(page, '/cong-no/thu', { khachId: k.khachId, soTien: 1_800_000, quyId: q.vcb, ngay: n, maGiaoDich: 'FT27005001', noiDung: 'BAO VIET HY TT', chia: [{ khoanId: k.id, soTien: 1_800_000 }], xuLyThua: null, tepIds: [] });
    },
    '2027-01-06': async (n) => {
      await cu.traNo('NCC', 'MH-102', 'Vietcombank');
      const k = await no('MH-102 cũ');
      await lamApi(page, '/ncc/tra-tien', { nccId: k.nccId, soTien: 2_400_000, quyId: q.vcb, ngay: n, maGiaoDich: 'FT27006001', chia: [{ khoanId: k.id, soTien: 2_400_000 }], tepIds: [await taiAnh(page)] });
      await cu.xuat('SN-01', 1);
      const tho = (await xem(page, '/nhan-vien')).find((x: { ten: string }) => x.ten === 'Trần Văn Đạt').id;
      await lamApi(page, '/kho/xuat', { nguoiNhanId: tho, dungCho: 'chung', ngay: n, dong: [{ matHangId: h('SN-01'), soLuong: 1000 }] });
    },
    '2027-01-07': async (n) => {
      await cu.ban('99A-318.20 (A. Hùng)', { dv: 'Đánh bóng toàn xe' }, 1, 2_650_000, 'Ghi nợ');
      await ban(await khachMoi('A. Hùng', '99A-318.20', '0900000318'), n, { loai: 'dich_vu', ten: 'Đánh bóng toàn xe', dvt: 'Lần', soLuong: 1000, donGia: 2_650_000 }, 2_650_000, null);
    },
  };
  const khung = page.locator('.ant-card').filter({ hasText: 'So với bản HTML khi chạy song song' });
  const so = async (n: string) => {
    await page.goto('/cai-dat/du-lieu-cu');
    await page.getByLabel('Chọn file để so sánh').setInputFiles(await cu.saoLuu());
    await expect(khung).toContainText(`GaraPro_CuongDat_Backup_${n}.json`);
  };
  for (const [n, lam] of Object.entries(ngay)) {
    await cu.ngay(n);
    await lam(n);
    await so(n);
    if (n === '2027-01-04') {
      await expect(khung.getByText('Khớp', { exact: true })).toHaveCount(3);
      await expect(khung.getByRole('row').filter({ hasText: 'Tiền mặt' })).toHaveText('Quỹ tiềnTiền mặt19.950.000 đ20.400.000 đ450.000 đ');
      await chup(page, 'giai-doan-9/so-sanh-lech');
      await chi(page, n, 450_000, 'Mua giấy ráp P240', q.tm, 'Vật tư tiêu hao');
      await so(n);
    }
    await expect(khung.getByText('Khớp', { exact: true }), `ngày ${n}`).toHaveCount(4);
  }
  await chup(page, 'giai-doan-9/so-sanh-khop');
});
