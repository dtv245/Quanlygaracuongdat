import { createCanvas, loadImage } from '@napi-rs/canvas';
import type { Browser, Page } from '@playwright/test';
import { HOA_DON_PPG } from '../aiGia.ts';
import { canhBien, canhHoaDon, canhTrong } from '../canhCamera.ts';
import { chup, expect, lamApi, MAT_KHAU, moDienThoai, nhanXe, taoTaiKhoan, test, vaiTro } from './nen.ts';
import { ghiCau, phimDiQua, theoDoi, voiCamera } from './mayAnhGia.ts';

const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).click();
const may = (dt: Page) => dt.getByRole('dialog', { name: /^Chụp / });
const cau = (dt: Page) => may(dt).getByRole('status');
const NHAC = 'Quá 10 giây chưa chụp được. Đổi sang Thủ công rồi bấm nút tròn.';
const DT = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', reducedMotion: 'reduce', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)' } as const;

test.beforeEach(async ({ page }) => {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  await lamApi(page, '/cai-dat/ai', { bat: true });
  await lamApi(page, '/ncc/luu', { ten: 'NPP Sơn PPG Chính Hãng', maSoThue: '0900000009', dienThoai: '0900000322', nhomHang: ['Sơn'], soNgayNo: 30 });
  await vaiTro(page, 'keToan');
});

/** Quét mã ở màn Hóa đơn, bấm Chụp hóa đơn trên điện thoại. */
async function moKhungHoaDon(page: Page, b: Browser) {
  await page.goto('/hoa-don');
  const kq = await moDienThoai(page, b, () => bam(page, 'Hiện mã QR'));
  await expect(kq.dt.getByText('Để hóa đơn lên mặt phẳng', { exact: false })).toBeVisible();
  const goi = theoDoi(kq.dt);
  const daHien = await ghiCau(kq.dt);
  await bam(kq.dt, 'Chụp hóa đơn');
  await expect(may(kq.dt)).toBeVisible();
  return { ...kq, goi, daHien };
}
/** Quét mã kiểm xe, vào phần Xe không có trong sổ rồi bấm Chụp biển số. */
async function moKhungBien(page: Page, b: Browser) {
  await nhanXe(page);
  await page.goto('/xe-trong-gara/kiem-xe');
  const kq = await moDienThoai(page, b, () => bam(page, 'Kiểm bằng điện thoại'));
  await bam(kq.dt, 'Xe không có trong sổ');
  const goi = theoDoi(kq.dt);
  const daHien = await ghiCau(kq.dt);
  await bam(kq.dt, 'Chụp biển số');
  return { ...kq, goi, daHien };
}
/** Chụp ảnh màn hình đúng lúc câu này đang hiện, chỉ khi cần ảnh cho pull request. */
const chupLuc = async (dt: Page, chu: string, ten: string) => { if (process.env.CHUP_ANH) { await cau(dt).getByText(chu).waitFor(); await chup(dt, ten); } };
const chi = (goi: string[], duong: string) => goi.filter((x) => x === `POST /api/chup/${duong}`).length;

test('hóa đơn, tự động: thấy đủ 4 góc thì tự chụp đúng một lần, xem lại, bấm dùng mới gửi', async ({ page, mayChu }) => {
  mayChu.ai.dan(() => ({ json: HOA_DON_PPG }));
  await voiCamera((hat) => canhHoaDon({ hat, nghieng: 3 }), async (b) => {
    const { dt, goi, daHien } = await moKhungHoaDon(page, b);
    await chupLuc(dt, 'Đủ 4 góc, giữ yên', 'giai-doan-10/chup-hoa-don-tu-dong');
    // Không ai bấm nút tròn, máy tự chụp rồi dừng lại cho xem.
    await expect(may(dt).getByAltText('Ảnh vừa chụp')).toBeVisible();
    expect((await daHien()).at(-1)).toBe('Đủ 4 góc, giữ yên');
    await chup(dt, 'giai-doan-10/chup-hoa-don-xem-lai');
    await dt.waitForTimeout(3000);
    await expect(may(dt).getByAltText('Ảnh vừa chụp')).toBeVisible();
    expect(goi).toEqual([]);
    expect(mayChu.ai.yeuCau).toHaveLength(0);

    await bam(dt, 'Dùng ảnh này');
    await expect(dt.getByText('3.115.800 đ')).toBeVisible();
    expect(chi(goi, 'tep')).toBe(1);
    expect(chi(goi, 'hoa-don')).toBe(1);
    expect(mayChu.ai.yeuCau).toHaveLength(1);
    await bam(dt, 'Gửi về máy tính');
    await expect(dt.getByText('Hóa đơn 0002841 đang chờ kế toán kiểm tra. Kho và quỹ chưa thay đổi.')).toBeVisible();
  });
});

test('biển số, tự động: thấy biển thì tự chụp đúng một lần rồi điền vào ô, chưa thêm vào lần kiểm', async ({ page, mayChu }) => {
  mayChu.ai.dan(() => ({ json: { bienSo: '89C 11299' } }));
  await voiCamera((hat) => canhBien({ hat }), async (b) => {
    const { dt, goi, daHien } = await moKhungBien(page, b);
    await chupLuc(dt, 'Thấy biển số, giữ yên', 'giai-doan-10/chup-bien-so-tu-dong');
    await expect(dt.getByLabel('Biển số', { exact: true })).toHaveValue('89C-112.99');
    await expect(may(dt)).toBeHidden();
    expect((await daHien()).at(-1)).toBe('Thấy biển số, giữ yên');
    await expect(dt.getByAltText('Ảnh biển số vừa chụp')).toBeVisible();
    await dt.waitForTimeout(2000);
    expect(chi(goi, 'bien-so')).toBe(1);
    expect(mayChu.ai.yeuCau).toHaveLength(1);
    expect(chi(goi, 'kiem-xe')).toBe(0);
  });
});

test('quét cả bãi: camera mở liên tục, đi qua hai xe thì tự chụp từng xe, xe có trong sổ tự đánh dấu, xe chưa có là xe mới vào', async ({ page, mayChu }) => {
  let lan = 0;
  // Xe đầu nhìn thấy là xe trong sổ, xe sau là xe mới. Nếu máy chụp lại xe cũ thì ảnh thứ hai không có màu đỏ, trả null cho hỏng kiểm thử.
  mayChu.ai.dan(async (y) => ({ json: { bienSo: ++lan % 2 ? '89C 11299' : (await laXeDo(y.messages[1].images[0])) ? '30G 77108' : null } }));
  const phim = phimDiQua([(hat) => canhBien({ hat }), (hat) => canhBien({ hat, tren: '30G', duoi: '771.08', than: '#7a2020', y: 0.45 })], (hat) => canhTrong({ hat }));
  await voiCamera(phim, async (b) => {
    await nhanXe(page);
    await page.goto('/xe-trong-gara/kiem-xe');
    const { dt } = await moDienThoai(page, b, () => bam(page, 'Kiểm bằng điện thoại'));
    const goi = theoDoi(dt);
    await bam(dt, 'Quét biển số');
    await expect(may(dt).getByText('Có trong sổ, đã đánh dấu Có xe')).toBeVisible({ timeout: 20_000 });
    await chup(dt, 'kiem-xe-camera/quet-co-trong-so', false);
    await expect(may(dt).getByText('Chưa có trong sổ, là xe mới vào')).toBeVisible({ timeout: 20_000 });
    await chup(dt, 'kiem-xe-camera/quet-xe-moi', false);
    await may(dt).getByRole('button', { name: 'Xong', exact: true }).click();
    await expect(may(dt)).toBeHidden();
    await expect(dt.getByRole('heading', { name: 'Kiểm xe, 1 trên 1' })).toBeVisible();
    await expect(dt.getByText('Xe mới vào, chưa nhận (1)')).toBeVisible();
    // Quét chỉ đánh dấu trên điện thoại, chưa ghi gì vào sổ.
    expect(chi(goi, 'kiem-xe')).toBe(0);
    await chup(dt, 'kiem-xe-camera/sau-khi-quet', false);
  });
});

/** Xe thứ hai trong phim màu đỏ. */
async function laXeDo(anh: string) {
  const a = await loadImage(Buffer.from(anh, 'base64'));
  const c = createCanvas(a.width, a.height).getContext('2d');
  c.drawImage(a, 0, 0);
  const [r, g] = c.getImageData(Math.round(a.width * 0.06), Math.round(a.height * 0.45), 1, 1).data;
  return (r as number) > (g as number) * 2;
}

for (const [ten, ve, dau] of [
  ['khung trống', (hat: number) => canhTrong({ hat }), 'Đưa đủ 4 góc tờ giấy vào khung'],
  ['hóa đơn mờ', (hat: number) => canhHoaDon({ hat, nhoe: 4 }), 'Ảnh còn mờ, giữ yên máy'],
  ['hóa đơn thiếu góc', (hat: number) => canhHoaDon({ hat, x: 0.68 }), 'Đưa đủ 4 góc tờ giấy vào khung'],
] as const) {
  test(`hóa đơn, tự động, ${ten}: không tự chụp, sau 10 giây có lời nhắc, không gửi gì cho AI`, async ({ page, mayChu }) => {
    await voiCamera(ve, async (b) => {
      const { dt, goi } = await moKhungHoaDon(page, b);
      const luc = Date.now();
      await expect(cau(dt)).toHaveText(dau);
      await expect(cau(dt)).toHaveText(NHAC, { timeout: 15_000 });
      expect(Date.now() - luc).toBeGreaterThan(8500);
      await dt.waitForTimeout(2000);
      await expect(may(dt).getByAltText('Ảnh vừa chụp')).toHaveCount(0);
      expect(goi).toEqual([]);
      expect(mayChu.ai.yeuCau).toHaveLength(0);
      if (ten !== 'hóa đơn mờ') return;
      await chup(dt, 'giai-doan-10/chup-nhac-thu-cong');
      // Đổi sang Thủ công thì hết nhắc, bấm nút tròn là chụp được dù máy không nhận ra tờ giấy.
      await may(dt).getByText('Thủ công', { exact: true }).click();
      await expect(cau(dt)).toHaveText('Bấm nút tròn để chụp');
      await bam(dt, 'Chụp');
      await expect(may(dt).getByAltText('Ảnh vừa chụp')).toBeVisible();
    });
  });
}

test('biển số, tự động, biển bị mờ: không tự chụp, sau 10 giây có lời nhắc, vẫn bấm tay được', async ({ page, mayChu }) => {
  mayChu.ai.dan(() => ({ json: { bienSo: '89C 11299' } }));
  await voiCamera((hat) => canhBien({ hat, nhoe: 6 }), async (b) => {
    const { dt, goi } = await moKhungBien(page, b);
    await expect(cau(dt)).toHaveText('Ảnh còn mờ, giữ yên máy');
    await expect(cau(dt)).toHaveText(NHAC, { timeout: 15_000 });
    expect(goi).toEqual([]);
    expect(mayChu.ai.yeuCau).toHaveLength(0);
    await bam(dt, 'Chụp');
    await expect(dt.getByLabel('Biển số', { exact: true })).toHaveValue('89C-112.99');
    expect(chi(goi, 'bien-so')).toBe(1);
  });
});

test('thủ công: thấy rõ hóa đơn cũng chỉ chụp khi bấm, máy nhớ cách chọn lần trước', async ({ page }) => {
  await voiCamera((hat) => canhHoaDon({ hat }), async (b) => {
    const { dt, goi } = await moKhungHoaDon(page, b);
    // Đổi ngay khi khung vừa mở. Lỡ máy đã kịp tự chụp thì bấm Chụp lại rồi đổi.
    const thuCong = may(dt).getByText('Thủ công', { exact: true });
    await thuCong.or(may(dt).getByRole('button', { name: 'Chụp lại' })).first().click();
    if (!(await may(dt).getByRole('radio', { name: 'Thủ công' }).isChecked())) await thuCong.click();
    await expect(cau(dt)).toHaveText('Bấm nút tròn để chụp');
    await chup(dt, 'giai-doan-10/chup-hoa-don-thu-cong');
    await dt.waitForTimeout(4000);
    await expect(may(dt).getByAltText('Ảnh vừa chụp')).toHaveCount(0);
    await bam(dt, 'Chụp');
    await expect(may(dt).getByAltText('Ảnh vừa chụp')).toBeVisible();
    await bam(dt, 'Chụp lại');
    await expect(cau(dt)).toHaveText('Bấm nút tròn để chụp');
    await bam(dt, 'Đóng');
    await expect(may(dt)).toBeHidden();
    expect(goi).toEqual([]);
    await dt.reload();
    await bam(dt, 'Chụp hóa đơn');
    await expect(may(dt).getByRole('radio', { name: 'Thủ công' })).toBeChecked();
  });
});

test('ảnh xe trên điện thoại: lần đầu để Thủ công, chụp hai tấm, bấm Xong thì ảnh vào form, bỏ được tấm thừa', async ({ page, mayChu }) => {
  void page;
  await voiCamera((hat) => canhBien({ hat, to: 0.4 }), async (b) => {
    const nc = await b.newContext({ ...DT, baseURL: mayChu.diaChi });
    const dt = await nc.newPage();
    await dt.request.post('/api/dang-nhap', { data: { tenDangNhap: 'hoakt', matKhau: MAT_KHAU.keToan } });
    await dt.goto('/bao-gia/lap');
    const nut = dt.getByRole('button', { name: 'Thêm ảnh' });
    await nut.click();
    await expect(may(dt).getByRole('radio', { name: 'Thủ công' })).toBeChecked();
    await expect(cau(dt)).toHaveText('Bấm nút tròn để chụp');
    await dt.waitForTimeout(2500);
    await expect(cau(dt)).toHaveText('Bấm nút tròn để chụp');
    await bam(dt, 'Chụp');
    await expect(cau(dt)).toHaveText('Đã chụp 1 ảnh');
    await bam(dt, 'Chụp');
    await expect(cau(dt)).toHaveText('Đã chụp 2 ảnh');
    await chup(dt, 'giai-doan-10/chup-anh-xe-thu-cong', false);
    await bam(dt, 'Xong');
    await expect(may(dt)).toBeHidden();
    const anh = dt.getByRole('button', { name: 'Bỏ anh-xe.jpg' });
    await expect(anh).toHaveCount(2);
    await anh.first().click();
    await expect(anh).toHaveCount(1);
    await nc.close();
  });
});

test('không cho phép camera: báo và mở máy ảnh của điện thoại, lần sau không hỏi lại', async ({ page, mayChu }) => {
  mayChu.ai.dan(() => ({ json: HOA_DON_PPG }));
  await voiCamera(null, async (b) => {
    const { dt } = await moKhungHoaDon(page, b);
    await expect(cau(dt)).toHaveText('Không mở được camera trong trang. Mở máy ảnh của điện thoại để chụp.');
    await chup(dt, 'giai-doan-10/chup-khong-mo-duoc-camera');
    let cho = dt.waitForEvent('filechooser');
    await bam(dt, 'Mở máy ảnh của điện thoại');
    await (await cho).setFiles({ name: 'hoa-don.jpg', mimeType: 'image/jpeg', buffer: canhHoaDon().toBuffer('image/jpeg', 90) });
    await expect(dt.getByText('3.115.800 đ')).toBeVisible();
    cho = dt.waitForEvent('filechooser');
    await bam(dt, 'Chụp lại');
    await cho;
    await expect(may(dt)).toBeHidden();
  });
});

test('chưa cài chứng chỉ thì ở lại cổng thường và chụp bằng máy ảnh của điện thoại, cài rồi thì tự sang HTTPS và mở được camera', async ({ page, mayChu }) => {
  const { cong } = await (await page.request.get('/api/chup/https')).json();
  const maMoi = async () => {
    const { diaChi } = await (await page.request.post('/api/chup/tao-ma', { data: { viec: 'hoa_don' } })).json();
    // Vào bằng tên máy trong mạng như điện thoại thật. Vào bằng 127.0.0.1 thì trình duyệt luôn cho dùng camera nên không thử được gì.
    return (diaChi.at(-1) as string).replace('127.0.0.1', 'garapro.local');
  };
  await voiCamera((hat) => canhHoaDon({ hat }), async (b) => {
    const chua = await (await b.newContext(DT)).newPage();
    await chua.goto(await maMoi());
    await expect(chua.getByText('Để hóa đơn lên mặt phẳng', { exact: false })).toBeVisible();
    expect(new URL(chua.url()).protocol).toBe('http:');
    expect(await chua.evaluate(() => window.isSecureContext)).toBe(false);
    await chup(chua, 'giai-doan-10/chup-chua-cai-chung-chi');
    const cho = chua.waitForEvent('filechooser');
    await bam(chua, 'Chụp hóa đơn');
    expect(await (await cho).element().getAttribute('capture')).toBe('environment');
    await expect(may(chua)).toHaveCount(0);

    await chua.getByRole('link', { name: 'cài một lần cho điện thoại' }).click();
    await expect(chua.getByRole('heading', { name: 'Cài một lần để chụp tự động' })).toBeVisible();
    await expect(chua.getByText('Cài đặt chung, Giới thiệu, Cài đặt tin cậy chứng nhận', { exact: false })).toBeVisible();
    await expect(chua.getByRole('link', { name: 'Tải chứng chỉ của gara' })).toHaveAttribute('href', '/chung-chi/garapro.crt');
    await chup(chua, 'giai-doan-10/cai-chung-chi');

    // Bỏ qua lỗi chứng chỉ là cách Chromium giả làm máy đã tin chứng chỉ của gara.
    const roi = await (await b.newContext({ ...DT, ignoreHTTPSErrors: true })).newPage();
    await roi.goto(await maMoi());
    await expect(roi.getByText('Để hóa đơn lên mặt phẳng', { exact: false })).toBeVisible();
    expect(new URL(roi.url()).origin).toBe(`https://garapro.local:${cong}`);
    await bam(roi, 'Chụp hóa đơn');
    await expect(may(roi).getByAltText('Ảnh vừa chụp')).toBeVisible();
  }, ['--host-resolver-rules=MAP garapro.local 127.0.0.1']);
  void mayChu;
});

test('máy tính không có camera: Chụp biển số cho chọn ảnh có sẵn. Hộp mã QR chỉ cách cài cho điện thoại', async ({ page, mayChu }) => {
  mayChu.ai.dan(() => ({ json: { bienSo: '89C 11299' } }));
  await page.goto('/tiep-nhan/nhan');
  const cho = page.waitForEvent('filechooser');
  await bam(page, 'Chụp biển số');
  await (await cho).setFiles({ name: 'bien.jpg', mimeType: 'image/jpeg', buffer: canhBien().toBuffer('image/jpeg', 90) });
  await expect(page.getByLabel('Biển số', { exact: true })).toHaveValue('89C-112.99');
  await expect(page.getByAltText('Ảnh biển số vừa chụp')).toBeVisible();

  await page.goto('/hoa-don');
  await page.route('**/api/chup/tao-ma', async (r) => { const tra = await r.fetch(); const nd = await tra.json(); await r.fulfill({ response: tra, json: { ...nd, chiMayNay: false, diaChi: ['http://192.168.1.10:8088/chup/ma-mau'] } }); });
  await bam(page, 'Hiện mã QR');
  await page.getByText('cài một lần cho điện thoại', { exact: true }).click();
  await expect(page.getByRole('dialog').getByText('Mở Cài đặt, tìm "chứng chỉ CA", chọn file vừa tải.')).toBeVisible();
  await chup(page, 'giai-doan-10/ma-qr-cai-chung-chi');
});
