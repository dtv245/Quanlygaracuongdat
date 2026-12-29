import { CAU_AI, CAU_THIEU_KHOA, DIA_CHI_AI, MO_HINH_AI, MO_HINH_GEMINI, NGUON_AI } from '@garapro/core';
import type { Browser, Page } from '@playwright/test';
import { CHUA_TAI, HOA_DON_PPG, HOA_DON_PPG_SAI, LOI_KHOA_GEMINI, xmlHoaDon } from '../aiGia.ts';
import { anhMau, chon, chup, expect, lamApi, nhanXe, taoTaiKhoan, test, vaiTro } from './nen.ts';

const hop = (page: Page) => page.getByRole('dialog');
const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true });
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();

type Nen = { ppg: number; hungPhat: number; tienMat: number; hang: Record<string, number> };
let n: Nen;
async function nen(page: Page): Promise<Nen> {
  const id = async (duong: string, dl: object): Promise<number> => (await lamApi(page, duong, dl)).id;
  await lamApi(page, '/kho/ton-dau', {
    dong: [
      { ma: 'SN-01', ten: 'Sơn lót 2K Sikkens', kho: 'son_go', dvt: 'Cái', soLuong: 5000, giaVon: 280_000 }, { ma: 'SN-02', ten: 'Bả Matit trét Autowave', kho: 'son_go', dvt: 'Cái', soLuong: 6000, giaVon: 150_000 },
      { ma: 'SN-05', ten: 'Giấy ráp P400', kho: 'son_go', dvt: 'Tờ', soLuong: 50_000, giaVon: 1500 }, { ma: 'SN-06', ten: 'Dầu bóng 2K', kho: 'son_go', dvt: 'Lít', soLuong: 12_000, giaVon: 340_000 },
      { ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 1000, giaVon: 1_250_000 },
    ],
  });
  const tienMat = await id('/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 27_850_000, tuNgay: '2026-12-01' });
  const ppg = await id('/ncc/luu', { ten: 'NPP Sơn PPG Chính Hãng', maSoThue: '0900000009', dienThoai: '0900000322', nhomHang: ['Sơn'], soNgayNo: 30 });
  const hungPhat = await id('/ncc/luu', { ten: 'Phụ Tùng Hùng Phát', dienThoai: '0900000321', nhomHang: ['Phụ tùng'], soNgayNo: 30 });
  await lamApi(page, '/khach-xe/them', { ten: 'A. Dũng', dienThoai: '0900000112', loai: 'le', bienSo: '89C-112.99', dongXe: 'Toyota Vios', namSx: 2020 });
  const hang = Object.fromEntries((await xem(page, '/danh-muc')).matHang.map((m: { id: number; ma: string }) => [m.ma, m.id]));
  return { ppg, hungPhat, tienMat, hang };
}
test.beforeEach(async ({ page }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  n = await nen(page);
  await lamApi(page, '/cai-dat/ai', { bat: true });
  await vaiTro(page, 'keToan');
});

/** Vẽ tờ hóa đơn của bản vẽ rồi chụp thành ảnh, để màn hình trông như thật mà không cần ảnh hóa đơn của ai. */
async function anhHoaDon(browser: Browser, { thieuCuoi = false, so = '0002841' } = {}) {
  const p = await browser.newPage({ viewport: { width: 820, height: thieuCuoi ? 440 : 1060 } });
  const d = HOA_DON_PPG.dong.map((x) => `<tr><td>${x.ten}</td><td>${x.soLuong}</td><td>${x.donGia.toLocaleString('vi-VN')}</td><td>${x.thanhTien.toLocaleString('vi-VN')}</td></tr>`).join('');
  await p.setContent(`<body style="margin:0;background:#d9d4cb;padding:36px;font:19px serif"><div style="background:#fffdf7;padding:40px 44px;box-shadow:0 4px 18px #0004">
    <h1 style="text-align:center;margin:0">HÓA ĐƠN BÁN HÀNG</h1><p style="text-align:center;margin:6px">Ngày 31 tháng 12 năm 2026<br>Ký hiệu 1C26TPG, số ${so}</p>
    <p>Bên bán: NPP Sơn PPG Chính Hãng<br>Mã số thuế: 0900000009<br>Bên mua: Gara Cường Đạt<br>Địa chỉ: Thôn Thổ Hoàng, Xã Ân Thi, Hưng Yên</p>
    <table border="1" cellpadding="10" style="border-collapse:collapse;width:100%"><tr><th>Tên hàng</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr>${d}</table>
    <p style="text-align:right;font-size:22px"><b>Tổng thanh toán 3.115.800</b></p><p style="display:flex;justify-content:space-around;padding:12px 0 120px"><span>Người mua hàng</span><span>Người bán hàng</span></p></div></body>`);
  const buffer = await p.screenshot({ type: 'jpeg', quality: 80 });
  await p.close();
  return { name: `hoa-don-${so}.jpg`, mimeType: 'image/jpeg', buffer };
}

/** Bấm Hiện mã QR trên máy tính rồi mở đúng đường dẫn đó trên một điện thoại riêng, không đăng nhập. */
async function moDienThoai(page: Page, browser: Browser) {
  await page.goto('/hoa-don');
  // Máy chủ trả về địa chỉ mạng thật của máy đang chạy. Màn hình hiện địa chỉ mẫu, để ảnh chụp không lộ mạng của ai.
  let diaChi: string[] = [];
  await page.route('**/api/chup/tao-ma', async (r) => {
    const tra = await r.fetch();
    const nd = await tra.json();
    diaChi = nd.diaChi;
    await r.fulfill({ response: tra, json: { ...nd, chiMayNay: false, diaChi: [(diaChi.at(-1) as string).replace(/\/\/[^/]+/, '//192.168.1.10:8088')] } });
  });
  await bam(page, 'Hiện mã QR');
  await expect(hop(page).getByText('192.168.1.10:8088')).toBeVisible();
  const nc = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', reducedMotion: 'reduce', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)' });
  const dt = await nc.newPage();
  await dt.goto(diaChi.at(-1) as string);
  await expect(dt.getByRole('button', { name: 'Chụp hóa đơn', exact: true })).toBeVisible();
  return { dt, nc, duong: diaChi.at(-1) as string };
}

test('chụp bằng điện thoại, sửa chỗ AI đọc nhầm, tạo mã mới, lưu một lần: kho và công nợ khớp hóa đơn 3.115.800 đ', async ({ page, browser, mayChu }) => {
  await lamApi(page, '/cong-no/no-dau', { ben: 'ncc', nccId: n.ppg, ngay: '2026-12-26', soTien: 5_600_000, hanTra: '2027-01-25', ghiChu: 'Sơn màu, dầu bóng 2K' });
  mayChu.ai.dan(() => ({ json: { ...HOA_DON_PPG, tongThanhToan: { giaTri: null, chac: false }, thieu: ['tong_thanh_toan'] } }));
  const { dt, nc, duong } = await moDienThoai(page, browser);
  await expect(hop(page).getByText('Đã nối: điện thoại của Hoa')).toBeVisible();
  await chup(page, 'giai-doan-8/ma-qr');
  await chup(dt, 'giai-doan-8/dien-thoai-1-chup');

  await dt.getByLabel('Chụp hóa đơn', { exact: true }).last().setInputFiles(await anhHoaDon(browser, { thieuCuoi: true }));
  await expect(dt.getByText('Không thấy dòng tổng thanh toán. Lùi điện thoại ra để thấy đủ 4 góc.')).toBeVisible();
  await chup(dt, 'giai-doan-8/dien-thoai-2-thieu');
  mayChu.ai.dan(() => ({ json: HOA_DON_PPG_SAI, dung: { vao: 5200, ra: 900 } }));
  const chonAnh = dt.waitForEvent('filechooser');
  await dt.getByRole('button', { name: 'Chụp lại', exact: true }).click();
  await (await chonAnh).setFiles(await anhHoaDon(browser));
  await expect(dt.getByText('2 ô cần kiểm tra')).toBeVisible();
  await expect(dt.getByText('3.115.800 đ')).toBeVisible();
  await chup(dt, 'giai-doan-8/dien-thoai-3-da-doc');
  await dt.getByRole('button', { name: 'Gửi về máy tính' }).click();
  await expect(dt.getByText('Hóa đơn 0002841 đang chờ kế toán kiểm tra. Kho và quỹ chưa thay đổi.')).toBeVisible();
  await chup(dt, 'giai-doan-8/dien-thoai-4-da-gui');
  // Mã đã dùng thì điện thoại khác không vào được.
  const khac = await (await browser.newContext()).newPage();
  await khac.goto(duong);
  await expect(khac.getByText('Mã này đã dùng rồi. Bấm Hiện mã QR trên máy tính để lấy mã mới.')).toBeVisible();
  await khac.context().close();
  await nc.close();

  // Ảnh tự hiện trên máy tính, không phải tải lại trang.
  await hop(page).getByRole('button', { name: 'Đóng', exact: true }).last().click();
  const dongCho = page.getByRole('row').filter({ hasText: '0002841' });
  await expect(dongCho).toContainText('Cần sửa');
  await expect(dongCho).toContainText('Ảnh điện thoại');
  await dongCho.getByRole('button', { name: 'Sửa' }).click();
  await expect(page.getByRole('heading', { name: 'Kiểm tra hóa đơn 0002841' })).toBeVisible();
  const khung = page.locator('.khung-loi');
  await expect(khung).toContainText('Chưa lưu được, còn 4 chỗ cần sửa');
  for (const c of ['Mã số thuế thiếu 1 số', 'Dòng 2 sai số lượng', 'Dòng 3 chưa có mã hàng', 'Tổng tiền lệch 324.000 đ']) await expect(khung).toContainText(c);
  for (const c of ['Mới có 9 số. Mã số thuế công ty có 10 số, chi nhánh có 13 số.', 'Chưa có trong kho. Ghép mã hoặc tạo mới', 'Hóa đơn ghi 3.115.800 đ, đang thiếu 324.000 đ.']) await expect(page.getByText(c, { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Bả Matit' }).getByText('Hóa đơn ghi 1.296.000').filter({ visible: true })).toHaveCount(1);
  await chup(page, 'giai-doan-8/kiem-tra-loi');
  // Còn sai thì bấm lưu không có gì được ghi.
  await bam(page, 'Lưu và nhập kho');
  expect((await xem(page, '/mua-hang?thang=2026-12')).ds.filter((p: { soHoaDon: string }) => p.soHoaDon === '0002841')).toEqual([]);

  await bam(page, 'Ghép mã hoặc tạo mới');
  await expect(hop(page).getByText('Hàng gần giống')).toBeVisible();
  await expect(hop(page).getByText(/Có SN-05, Giấy ráp P400/)).toBeVisible();
  await chon(page, 'Kho', 'Kho Sơn Gò');
  await expect(hop(page).getByLabel('Mã hàng', { exact: true })).toHaveValue('SN-07');
  await hop(page).getByLabel('Tồn tối thiểu', { exact: true }).fill('2');
  await expect(hop(page).getByText('Chưa ai dùng')).toBeVisible();
  await expect(hop(page).getByText('Lần sau NPP Sơn PPG Chính Hãng ghi tên này thì tự ghép với SN-07')).toBeVisible();
  await chup(page, 'giai-doan-8/hang-moi');
  await bam(page, 'Tạo mã và dùng cho dòng này');
  await expect(hop(page)).toHaveCount(0);
  await o(page, 'Mã số thuế').fill('0900000009');
  await expect(page.getByText('Khớp với hồ sơ nhà cung cấp')).toBeVisible();
  await o(page, 'Dòng 2, số lượng').fill('8');
  await expect(page.getByText('Các số đã khớp với hóa đơn, có thể lưu')).toBeVisible();
  await chup(page, 'giai-doan-8/kiem-tra-dung');
  await bam(page, 'Lưu và nhập kho');
  const xong = page.getByRole('dialog', { name: /Đã lưu phiếu mua MH-/ });
  for (const c of ['SN-01 từ 5 lên 10', 'SN-02 từ 6 lên 14', 'SN-07 từ 0 lên 3', 'NPP Sơn PPG Chính Hãng từ 5.600.000 lên 8.715.800 đ', 'Không đổi, vì phiếu này ghi nợ']) await expect(xong.getByText(c)).toBeVisible();
  await chup(page, 'giai-doan-8/da-luu');
  await xong.getByRole('button', { name: 'Nhập hóa đơn tiếp theo' }).click();
  await expect(page.getByText('Không còn hóa đơn nào chờ xử lý')).toBeVisible();
  await page.goto('/cai-dat/nhat-ky');
  await expect(page.getByText('Mã số thuế: 090000009 thành 0900000009. Bả Matit trét Autowave: 6 thành 8 cái')).toBeVisible();
});

test('điện thoại mất Wi-Fi thì giữ ảnh, có mạng lại thì tự gửi', async ({ page, browser, mayChu }) => {
  mayChu.ai.dan(() => ({ json: HOA_DON_PPG }));
  const { dt, nc } = await moDienThoai(page, browser);
  await nc.setOffline(true);
  await dt.getByLabel('Chụp hóa đơn', { exact: true }).last().setInputFiles(await anhHoaDon(browser));
  await expect(dt.getByText('Mất Wi-Fi, ảnh đang giữ trên điện thoại')).toBeVisible();
  await chup(dt, 'giai-doan-8/dien-thoai-mat-mang');
  expect(await xem(page, '/hoa-don/cho')).toEqual([]);
  await nc.setOffline(false);
  await expect(dt.getByText('AI đọc rõ mọi ô. Kế toán vẫn xem lại trước khi lưu.')).toBeVisible({ timeout: 20_000 });
  expect(await xem(page, '/hoa-don/cho')).toHaveLength(1);
  await nc.close();
});

test('tắt AI: đọc XML, nhập tay theo ảnh, hóa đơn trùng thì so sánh rồi bỏ, tìm lại trong kho lưu', async ({ page, browser, mayChu }) => {
  await vaiTro(page, 'chu');
  await lamApi(page, '/cai-dat/ai', { bat: false });
  await vaiTro(page, 'keToan');
  await page.goto('/hoa-don');
  await expect(page.getByText('AI đang tắt')).toBeVisible();
  const xml = xmlHoaDon({ ten: 'Phụ Tùng Hùng Phát', mst: '0900000201', kyHieu: 'C26THP', so: '512', ngay: '2026-12-30', dong: [{ ten: 'Cản trước Toyota Vios', dvt: 'Cái', sl: 2, gia: 1_250_000 }], tong: 2_500_000 });
  await o(page, 'Chọn file XML hóa đơn').setInputFiles({ name: '0000512.xml', mimeType: 'text/xml', buffer: Buffer.from(xml) });
  await expect(page.getByRole('row').filter({ hasText: 'File XML' })).toContainText('Chờ xác nhận');
  // File sai loại thì nói rõ tên file, file đúng vẫn vào.
  await o(page, 'Chọn ảnh hoặc PDF hóa đơn').setInputFiles([{ name: 'bao-gia.docx', mimeType: 'application/msword', buffer: Buffer.from('PK') }, await anhHoaDon(browser)]);
  await expect(page.getByText('bao-gia.docx: không nhận file Word. Dùng ảnh hoặc PDF.')).toBeVisible();
  await page.getByRole('button', { name: 'Đóng', exact: true }).last().click();
  await expect(page.getByRole('row').filter({ hasText: 'Chờ đọc' })).toContainText('AI đang tắt');
  await chup(page, 'giai-doan-8/hoa-don-cho');

  await page.getByRole('button', { name: 'Xem và lưu' }).click();
  await expect(page.getByText('Các số đã khớp với hóa đơn, có thể lưu')).toBeVisible();
  await chup(page, 'giai-doan-8/kiem-tra-xml');
  await bam(page, 'Lưu và nhập kho');
  await expect(page.getByText('PT-01 từ 1 lên 3')).toBeVisible();
  await page.getByRole('button', { name: 'Nhập hóa đơn tiếp theo' }).click();

  // Nhập tay vừa nhìn ảnh vừa gõ. Tổng gõ khác tờ giấy thì không cho lưu.
  await bam(page, 'Nhập tay');
  await expect(page.getByRole('img', { name: /Ảnh hóa đơn/ })).toBeVisible();
  await chon(page, 'Nhà cung cấp', 'NPP Sơn PPG');
  await o(page, 'Ký hiệu hóa đơn').fill('1c26tpg');
  await o(page, 'Số hóa đơn').fill('0002841');
  await o(page, 'Ngày hóa đơn').fill('31/12/2026');
  await o(page, 'Ngày hóa đơn').press('Enter');
  await o(page, 'Tổng tiền ghi trên hóa đơn').fill('1512000');
  await chon(page, 'Dòng 1, mã hàng', 'SN-01');
  await o(page, 'Dòng 1, số lượng').fill('5');
  await o(page, 'Dòng 1, đơn giá').fill('302000');
  await bam(page, 'Lưu và nhập kho');
  await expect(page.locator('.khung-loi')).toContainText('Tổng tiền lệch 2.000 đ');
  await o(page, 'Dòng 1, đơn giá').fill('302400');
  await bam(page, 'Lưu và nhập kho');
  await expect(page.getByText('SN-01 từ 5 lên 10')).toBeVisible();
  await page.getByRole('button', { name: 'Nhập hóa đơn tiếp theo' }).click();

  // Gửi lại đúng tờ XML cũ.
  await o(page, 'Chọn file XML hóa đơn').setInputFiles({ name: 'gui-lai.xml', mimeType: 'text/xml', buffer: Buffer.from(`${xml}\n`) });
  await page.getByRole('row').filter({ hasText: 'Nghi trùng' }).getByRole('button', { name: 'So sánh' }).click();
  await expect(hop(page).getByText('Hóa đơn 512 đã được nhập ngày 31/12')).toBeVisible();
  await expect(hop(page).getByText('Lưu thêm lần nữa sẽ cộng kho và công nợ hai lần', { exact: false })).toBeVisible();
  await chup(page, 'giai-doan-8/hoa-don-trung');
  await bam(page, 'Bỏ ảnh mới');
  await expect(page.getByText('Không còn hóa đơn nào chờ xử lý')).toBeVisible();
  expect((await xem(page, '/mua-hang?thang=2026-12')).ds).toHaveLength(2);
  expect(mayChu.ai.yeuCau).toEqual([]);

  await bam(page, 'Mở kho lưu hóa đơn');
  await expect(page.getByRole('row').filter({ hasText: '0002841' })).toContainText('Ảnh');
  await page.getByRole('row').filter({ hasText: '0002841' }).getByRole('button').click();
  await o(page, 'Chọn ảnh rõ hơn').setInputFiles(await anhHoaDon(browser, { so: '0002841 ' }));
  await expect(page.getByRole('button', { name: 'Xem 1 ảnh cũ đã thay' })).toBeVisible();
  await expect(page.getByText('Còn nợ 1.512.000 đ')).toBeVisible();
  await chup(page, 'giai-doan-8/kho-luu');
  await o(page, 'Tìm hóa đơn').fill('can truoc');
  await o(page, 'Tìm hóa đơn').press('Enter');
  await expect(page.getByText('Hóa đơn 512, MH-001')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: '0002841' })).toHaveCount(0);
});

test('trợ lý trả lời từ sổ, điền sẵn phiếu chi, bấm Ghi vào sổ mới ghi. Ô đầu trang tìm được xe và phiếu', async ({ page, mayChu }) => {
  const nhom = (await xem(page, '/danh-muc')).nhom.find((x: { ten: string }) => x.ten === 'Vật tư tiêu hao').id;
  mayChu.ai.dan((yc) => {
    // Tin đầu là lời dặn của phần mềm, không phải câu hỏi.
    const tin = yc.messages.slice(1);
    const chu: string = tin.at(-1).content;
    if (chu.includes('Hôm nay')) return { ham: [{ ten: 'so_quy', dl: {} }] };
    if (chu.includes('450 nghìn')) return { ham: [{ ten: 'dien_phieu', dl: { chieu: 'chi', loaiChi: 'chi_phi', soTien: 450_000, quyId: n.tienMat, nhomId: nhom, nguoiNhan: null, lyDo: 'Mua giấy ráp', ngay: null } }] };
    return { chu: JSON.stringify(tin).includes('dien_phieu') ? 'Tôi đã điền sẵn phiếu chi, bạn xem lại rồi bấm Ghi vào sổ.' : 'Trong két và ngân hàng có 27.850.000 đ:\n- Tiền mặt 27.850.000 đ' };
  });
  await page.goto('/');
  const tim = o(page, 'Tìm kiếm');
  await tim.fill('89c112');
  await page.locator('.ant-select-item-option').filter({ hasText: '89C-112.99' }).click();
  await expect(page.getByRole('heading', { name: /89C-112.99/ })).toBeVisible();

  await tim.fill('Hôm nay quỹ còn bao nhiêu?');
  await page.locator('.ant-select-item-option').filter({ hasText: 'Hỏi trợ lý AI' }).click();
  await expect(hop(page).getByText('- Tiền mặt 27.850.000 đ')).toBeVisible();
  await expect(hop(page).getByRole('button', { name: 'màn Quỹ tiền' })).toBeVisible();
  await o(page, 'Hỏi trợ lý').fill('Ghi chi 450 nghìn tiền mặt mua giấy ráp');
  await o(page, 'Hỏi trợ lý').press('Enter');
  await expect(hop(page).getByText('450.000 đ')).toBeVisible();
  const so = async () => (await xem(page, '/danh-muc')).quy[0].soDu;
  expect(await so()).toBe(27_850_000);
  await chup(page, 'giai-doan-8/tro-ly');
  await hop(page).getByRole('button', { name: 'Ghi vào sổ' }).click();
  await expect(hop(page).getByText('Đã ghi phiếu PC-001')).toBeVisible();
  expect(await so()).toBe(27_400_000);
  // Từ báo cáo hỏi thêm thì trợ lý mở ra với câu hỏi sẵn.
  await page.goto('/bao-cao?thang=2026-12');
  await bam(page, 'Hỏi thêm về báo cáo');
  await expect(hop(page).getByText('Vì sao lãi tháng 12 thay đổi so với tháng 11?')).toBeVisible();
  await chup(page, 'giai-doan-8/hoi-bao-cao');
});

test('viết một câu thì AI điền phiếu chi, số tiền lạ thì tô cam. AI hỏng thì vẫn nhập tay được', async ({ page, mayChu }) => {
  const nhom = (await xem(page, '/danh-muc')).nhom.find((x: { ten: string }) => x.ten === 'Ăn uống').id;
  const dl = { chieu: 'chi', loaiChi: 'chi_phi', soTien: 350_000, quyId: n.tienMat, nhomId: nhom, nguoiNhan: null, lyDo: 'Tiền cơm thợ', ngay: '2026-12-31' };
  mayChu.ai.dan(() => ({ json: { ...dl, soTien: 3_500_000 } }));
  await page.goto('/quy-tien/phieu-chi');
  await o(page, 'Viết một câu, AI điền phiếu').fill('chiều nay trả tiền cơm thợ 350k tiền mặt');
  await bam(page, 'Điền phiếu');
  await expect(o(page, 'Số tiền')).toHaveValue('3.500.000');
  await expect(page.getByText('Khác với số bạn viết trong câu, xem lại')).toBeVisible();
  mayChu.ai.dan(() => ({ json: dl }));
  await bam(page, 'Điền phiếu');
  await expect(o(page, 'Số tiền')).toHaveValue('350.000');
  await expect(o(page, 'Lý do')).toHaveValue('Tiền cơm thợ');
  await expect(page.getByText('AI điền', { exact: true })).toHaveCount(4);
  await chup(page, 'giai-doan-8/phieu-chi-ai');
  mayChu.ai.dan(() => ({ loi: 500 }));
  await bam(page, 'Điền phiếu');
  await expect(page.getByText('AI đang bận. Thử lại sau ít phút, hoặc nhập tay.')).toBeVisible({ timeout: 20_000 });
  await o(page, 'Lý do').fill('Tiền cơm thợ ngày 31/12');
  await bam(page, 'Lưu phiếu chi');
  await expect(page.getByText('Đã lưu phiếu chi PC-001, 350.000 đ')).toBeVisible();
});

test('AI gợi ý hạng mục báo giá từ ảnh, giá lấy từ danh mục. Soạn tin nhắc nợ, xem AI đã làm gì', async ({ page, mayChu }) => {
  const id = async (duong: string, dl: object): Promise<number> => (await lamApi(page, duong, dl)).id;
  const go = await id('/cong-tho/luu', { ten: 'Gò nắn phục hồi cản trước và tai xe', nhom: 'go', donGia: 870_000, baoHanhThang: 6 });
  await nhanXe(page, '2027-01-02T17:00');
  mayChu.ai.dan(() => ({ json: { hangMuc: [{ loai: 'cong', id: go, soLuong: 1, viSao: 'Cản trước móp' }, { loai: 'hang', id: n.hang['PT-01'], soLuong: 1, viSao: 'Cản nứt' }], canThem: ['kiểm tra đèn sương mù trái'], luuY: 'Ảnh cản trước có thể kèm gãy giá đỡ cản. Nên cho thợ xem lại trước khi chốt giá.' }, dung: { vao: 3000, ra: 200 } }));
  await page.goto('/bao-gia/lap?bien=89C-112.99');
  await o(page, 'AI gợi ý hạng mục từ ảnh hoặc mô tả').fill('va nhẹ phía trước, móp cản và tai xe bên lái');
  await bam(page, 'Gợi ý');
  await expect(page.getByText('Đã thêm 2 hạng mục theo giá các báo giá trước.', { exact: false })).toBeVisible();
  await expect(o(page, 'Dòng 1, đơn giá')).toHaveValue('870.000');
  await chup(page, 'giai-doan-8/goi-y-bao-gia');

  // Nhắc nợ: đổi giọng thì có tin mẫu ngay, nhờ AI viết lại thì số tiền phải còn đúng.
  const khachId = (await xem(page, '/khach'))[0].id;
  await lamApi(page, '/cong-no/no-dau', { ben: 'khach', khachId, ngay: '2026-12-04', soTien: 1_800_000, hanTra: '2026-12-19', ghiChu: 'Thay cản trước' });
  const so = (await xem(page, '/cong-no'))[0].gocSo;
  await page.goto(`/cong-no/khach/${khachId}?mo=nhac`);
  await hop(page).getByText('Dứt khoát').click();
  await expect(o(page, 'Nội dung tin')).toHaveValue(/Đề nghị anh chị trả trong 3 ngày tới/);
  mayChu.ai.dan(() => ({ json: { tin: `Gara Cường Đạt nhắc anh Dũng khoản 1.800.000 đ của ${so}, quá hạn từ 19/12. Anh chuyển giúp gara trong tuần này.` } }));
  await bam(page, 'Viết lại ngắn hơn');
  await expect(o(page, 'Nội dung tin')).toHaveValue(/quá hạn từ 19\/12/);
  await chup(page, 'giai-doan-8/nhac-no-ai');
  mayChu.ai.dan(() => ({ json: { tin: 'Anh trả gara 18.000.000 đ nhé.' } }));
  await bam(page, 'Nhờ AI viết lại');
  await expect(page.getByText('AI viết lại thiếu hoặc sai số tiền, nên phần mềm giữ nguyên tin đang có.')).toBeVisible();
  await expect(o(page, 'Nội dung tin')).toHaveValue(/1\.800\.000 đ/);

  await vaiTro(page, 'chu');
  await page.goto('/cai-dat/ai');
  await expect(o(page, 'Mô hình AI')).toHaveValue(MO_HINH_AI);
  await o(page, 'Mô hình AI').fill(CHUA_TAI);
  await bam(page, 'Thử kết nối');
  await expect(page.getByText(CAU_AI.thieuMoHinh)).toBeVisible();
  await o(page, 'Mô hình AI').fill(MO_HINH_AI);
  await bam(page, 'Thử kết nối');
  await expect(page.getByText('AI đã sẵn sàng')).toBeVisible();
  // Một lần gợi ý báo giá và ba lần soạn tin.
  await expect(page.getByText('Gợi ý báo giá 1, Soạn tin nhắc nợ 3')).toBeVisible();
  await chup(page, 'giai-doan-8/cai-dat-ai');
  await page.getByRole('switch', { name: 'Dùng AI' }).click();
  await bam(page, 'Lưu');
  await expect(page.getByText('Đã lưu cài đặt trợ lý AI')).toBeVisible();
  await page.goto('/quy-tien/phieu-chi');
  await expect(o(page, 'Số tiền')).toBeVisible();
  await expect(o(page, 'Viết một câu, AI điền phiếu')).toHaveCount(0);
});

test('chụp biển số để nhận xe: xe quen tự điền chủ xe, xe lạ nhắc so lại, đọc hỏng thì gõ tay', async ({ page, mayChu }) => {
  const doc = (bienSo: string | null) => mayChu.ai.dan(() => ({ json: { bienSo } }));
  const chupBien = () => page.getByLabel('Ảnh biển số', { exact: true }).setInputFiles(anhMau('bien.png', [90, 110, 160]));
  await page.goto('/tiep-nhan/nhan');
  await expect(page.getByRole('button', { name: 'Chụp biển số' })).toBeVisible();

  doc('89C 11299');
  await chupBien();
  await expect(o(page, 'Biển số')).toHaveValue('89C-112.99');
  await expect(page.getByText('Toyota Vios 2020. Đã có hồ sơ, vào lần thứ 1')).toBeVisible();
  await expect(o(page, 'Chủ xe')).toHaveValue('A. Dũng');
  await chup(page, 'doc-bien-so/xe-quen');

  // Đọc nhầm 9 thành 6: không lặng lẽ lập hồ sơ mới. Sửa lại cho đúng thì hết nhắc.
  doc('89C-112.69');
  await chupBien();
  await expect(page.getByText('Gần giống 89C-112.99 của A. Dũng. So lại với biển trên xe.')).toBeVisible();
  await expect(o(page, 'Chủ xe')).toHaveValue('');
  await chup(page, 'doc-bien-so/gan-giong');
  await o(page, 'Biển số').fill('89C-112.99');
  await expect(page.getByText('Gần giống 89C-112.99', { exact: false })).toHaveCount(0);
  await expect(o(page, 'Chủ xe')).toHaveValue('A. Dũng');

  doc('30G-771.08');
  await chupBien();
  await expect(page.getByText(CAU_AI.soLaiBien)).toBeVisible();
  await expect(o(page, 'Biển số')).toHaveValue('30G-771.08');

  // Không đọc được thì báo, biển đang có trong ô giữ nguyên.
  doc(null);
  await chupBien();
  await expect(page.getByText(CAU_AI.khongBien)).toBeVisible();
  await expect(o(page, 'Biển số')).toHaveValue('30G-771.08');

  // AI đang đọc mà người dùng tự gõ thì giữ cái họ gõ.
  doc('51F-178.12');
  let tha = () => {};
  const cho = new Promise<void>((x) => { tha = x; });
  await page.route('**/api/ai/doc-bien-so', async (r) => { await cho; await r.continue(); });
  await chupBien();
  await expect(page.getByRole('button', { name: 'Đang đọc biển số' })).toBeVisible();
  await o(page, 'Biển số').fill('29LD-1234');
  tha();
  await expect(page.getByRole('button', { name: 'Chụp biển số' })).toBeVisible();
  await expect(o(page, 'Biển số')).toHaveValue('29LD-1234');
  expect(await xem(page, '/tiep-nhan')).toEqual([]);

  // Tắt AI thì không có nút, vẫn gõ tay được.
  await vaiTro(page, 'chu');
  await lamApi(page, '/cai-dat/ai', { bat: false });
  await vaiTro(page, 'keToan');
  await page.goto('/tiep-nhan/nhan');
  await expect(o(page, 'Biển số')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Chụp biển số' })).toHaveCount(0);
});

test('chủ gara chọn Gemini: cảnh báo dữ liệu gửi ra ngoài, thử khóa, lưu, rồi chọn lại Ollama', async ({ page, mayChu }) => {
  const KHOA = 'AQ.khoa-gia-de-thu-0123456789-WXYZ';
  await vaiTro(page, 'chu');
  await page.goto('/cai-dat/ai');
  await expect(o(page, 'Địa chỉ Ollama')).toBeVisible();
  await expect(o(page, 'Khóa API Gemini')).toHaveCount(0);
  // Ô đang gõ dở mà bị ẩn đi thì không được chặn nút Lưu.
  await o(page, 'Địa chỉ Ollama').fill('http://192.168.1.5:11434');
  await chon(page, 'Nơi chạy AI', NGUON_AI.gemini);
  await expect(page.getByText('sẽ được gửi tới Google', { exact: false })).toBeVisible();
  await expect(o(page, 'Địa chỉ Ollama')).toHaveCount(0);
  await expect(o(page, 'Mô hình Gemini')).toHaveValue(MO_HINH_GEMINI);
  await expect(page.getByRole('button', { name: 'Thử kết nối' })).toBeDisabled();
  await bam(page, 'Lưu');
  await expect(page.getByText(CAU_THIEU_KHOA).first()).toBeVisible();

  await o(page, 'Khóa API Gemini').fill(KHOA);
  mayChu.ai.dan(() => ({ loiGemini: LOI_KHOA_GEMINI }));
  await bam(page, 'Thử kết nối');
  await expect(page.getByText(CAU_AI.saiKhoa)).toBeVisible();
  mayChu.ai.dan(() => ({ json: { duoc: true } }));
  await bam(page, 'Thử kết nối');
  await expect(page.getByText('AI đã sẵn sàng')).toBeVisible();
  await bam(page, 'Lưu');
  await expect(page.getByText('Đã lưu cài đặt trợ lý AI')).toBeVisible();
  await expect(page.getByText('Đã lưu khóa có đuôi WXYZ. Để trống là giữ nguyên.')).toBeVisible();
  await expect(o(page, 'Khóa API Gemini')).toHaveValue('');
  expect(await page.content()).not.toContain('khoa-gia-de-thu');

  // Hỏi trợ lý thì đi qua Gemini, và khung trợ lý nói rõ điều đó.
  mayChu.ai.dan((_, lan) => (lan % 2 ? { ham: [{ ten: 'so_quy', dl: {} }] } : { chu: 'Trong két có 27.850.000 đ.' }));
  await o(page, 'Tìm kiếm').fill('trong két còn bao nhiêu');
  await page.locator('.ant-select-item-option').filter({ hasText: 'Hỏi trợ lý AI' }).click();
  await expect(page.getByText('được gửi tới Google Gemini', { exact: false })).toBeVisible();
  await expect(page.getByText('Trong két có 27.850.000 đ.')).toBeVisible();
  await chup(page, 'gemini/tro-ly');
  expect(mayChu.ai.yeuCau).toEqual([]);
  await page.goto('/cai-dat/ai');
  await expect(page.getByText(/^1 lần qua Gemini, [\d.]+ token$/)).toBeVisible();
  await chup(page, 'gemini/cai-dat');

  // Kế toán xem được nơi chạy, không sửa được.
  await vaiTro(page, 'keToan');
  await page.goto('/cai-dat/ai');
  await expect(o(page, 'Khóa API Gemini')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Thử kết nối' })).toHaveCount(0);

  await vaiTro(page, 'chu');
  await page.goto('/cai-dat/ai');
  await chon(page, 'Nơi chạy AI', NGUON_AI.ollama);
  await expect(o(page, 'Địa chỉ Ollama')).toHaveValue(DIA_CHI_AI);
  await bam(page, 'Lưu');
  await expect(page.getByText('Đã lưu cài đặt trợ lý AI')).toBeVisible();
  expect(await xem(page, '/cai-dat/ai?thang=2026-12')).toMatchObject({ nguon: 'ollama', cuoiKhoa: 'WXYZ' });
});

test('dự báo hàng sắp hết và tạo phiếu nhập từ dự báo, không cần AI', async ({ page }) => {
  await nhanXe(page, '2027-01-02T17:00');
  const xe = (await xem(page, '/danh-muc')).xe[0].id;
  const tho = (await lamApi(page, '/nhan-vien/luu', { ten: 'Trần Văn Đạt', viTri: 'Thợ sơn', luongThang: 9_500_000 })).id;
  await lamApi(page, '/kho/xuat', { ngay: '2026-12-31', dungCho: `xe:${xe}`, nguoiNhanId: tho, ghiChu: '', dong: [{ matHangId: n.hang['SN-06'], soLuong: 10_000 }] });
  await page.goto('/kho');
  await expect(page.getByText('Còn 2 lít, 30 ngày qua dùng 10 lít')).toBeVisible();
  await expect(page.getByText('Đủ khoảng 6 ngày')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'SN-06' })).toContainText('Nhập 8 lít');
  await chup(page, 'giai-doan-8/kho-du-bao');
  await page.getByRole('button', { name: /Tạo phiếu nhập cho/ }).click();
  await expect(o(page, 'Dòng 1, số lượng')).toHaveValue('8');
  await page.goto(`/kho?the=${n.hang['SN-06']}`);
  await expect(page.getByText('30 ngày qua dùng 10 lít. Giữ 5 lít là đủ dùng 14 ngày, nên mua thêm 8 lít.')).toBeVisible();
  await chup(page, 'giai-doan-8/the-kho-de-xuat');
});
