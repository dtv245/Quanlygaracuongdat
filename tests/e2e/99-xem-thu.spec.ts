import { anhMau, expect, lamApi, nhanXe, taoTaiKhoan, test, vaiTro } from './nen.ts';
test('xem thử', async ({ page, mayChu }, testInfo) => {
  test.setTimeout(120_000);
  const loi: string[] = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) loi.push(m.text()); });
  page.on('pageerror', (e) => loi.push(String(e)));
  await taoTaiKhoan(page); await vaiTro(page, 'chu');
  const quy = (await lamApi(page, '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 27_850_000, tuNgay: '2026-12-01' })).id;
  await lamApi(page, '/kho/ton-dau', { dong: [{ ma: 'SN-01', ten: 'Sơn lót 2K Sikkens', kho: 'son_go', dvt: 'Cái', soLuong: 5000, giaVon: 280_000 }, { ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 1000, giaVon: 1_250_000 }] });
  await nhanXe(page);
  const kh = (await (await page.request.get('/api/khach')).json())[0].id;
  await lamApi(page, '/cong-no/no-dau', { ben: 'khach', khachId: kh, ngay: '2026-12-04', soTien: 1_800_000, hanTra: '2026-12-19', ghiChu: 'Thay cản trước' });
  await lamApi(page, '/cai-dat/ai', { bat: true });
  mayChu.ai.dan(async (yc) => {
    const tin = yc.messages.slice(1); const chu: string = tin.at(-1).content;
    if (tin.at(-1).role === 'user') {
      if (chu.includes('còn nợ tiền')) return { ham: [{ ten: 'khach_con_no', dl: {} }] };
      if (chu.includes('sắp hết')) return { ham: [{ ten: 'ton_kho', dl: {} }] };
      if (chu.includes('Doanh thu')) return { ham: [{ ten: 'bao_cao_thang', dl: { thang: '2026-12' } }, { ten: 'so_quy', dl: {} }] };
      if (chu.includes('Ghi chi')) return { ham: [{ ten: 'dien_phieu', dl: { chieu: 'chi', loaiChi: 'chi_phi', soTien: 450_000, quyId: quy, nhomId: null, nguoiNhan: null, lyDo: 'Mua giấy ráp', ngay: null } }] };
      if (chu.includes('chậm')) await new Promise((x) => setTimeout(x, 6000));
    }
    return { chu: 'Có **1 khách** còn nợ:\n\n- A. Dũng nợ **1.800.000 đ**, quá hạn từ 19/12/2026\n- Nên gọi nhắc trong tuần này' };
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tro-ly');
  await expect(page.getByText('Xin chào! Tôi là GaraPro AI.')).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: testInfo.outputPath('1-chao.png') });
  const o = page.getByLabel('Hỏi trợ lý', { exact: true });
  await page.getByRole('button', { name: /Kiểm tra công nợ/ }).click();
  await expect(page.getByText('Nên gọi nhắc')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('2-no.png') });
  await page.getByRole('button', { name: 'Chọn xe' }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: testInfo.outputPath('3-chon.png') });
  await page.locator('.tl-chon button').first().click();
  await o.fill('Doanh thu tháng này'); await o.press('Enter');
  await expect(page.getByText('Nên gọi nhắc')).toHaveCount(2);
  await o.fill('Ghi chi 450 nghìn mua giấy ráp'); await o.press('Enter');
  await expect(page.getByText('Nên gọi nhắc')).toHaveCount(3);
  await page.waitForTimeout(400);
  await page.screenshot({ path: testInfo.outputPath('4-phieu.png') });
  await page.getByLabel('Ảnh hoặc PDF gửi kèm').setInputFiles([anhMau('vet-mop.png', [120, 140, 160])]);
  await o.fill('Câu này trả lời chậm'); await page.waitForTimeout(500);
  await page.screenshot({ path: testInfo.outputPath('5-tep.png') });
  await o.press('Enter'); await page.waitForTimeout(3200);
  await page.screenshot({ path: testInfo.outputPath('6-cho.png') });
  await expect(page.getByText('Nên gọi nhắc')).toHaveCount(4, { timeout: 15000 });
  for (const w of [320, 375, 430, 768, 1024, 1366, 1920]) {
    await page.setViewportSize({ width: w, height: w < 700 ? 780 : 900 });
    await page.waitForTimeout(500);
    const tran = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, document.documentElement.scrollHeight, document.documentElement.clientHeight, [...document.querySelectorAll('.tl-khung, .tl-cuon, .tl-dau, .tl-ds')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className + ' ' + e.scrollWidth + '>' + e.clientWidth)]);
    console.log(w, JSON.stringify(tran));
    await page.screenshot({ path: testInfo.outputPath(`w${w}.png`) });
  }
  await page.setViewportSize({ width: 375, height: 780 });
  await page.getByRole('button', { name: 'Mở lịch sử trò chuyện' }).click(); await page.waitForTimeout(500);
  await page.screenshot({ path: testInfo.outputPath('7-ls.png') });
  await page.getByRole('button', { name: 'Cuộc trò chuyện mới' }).click(); await page.waitForTimeout(500);
  await page.screenshot({ path: testInfo.outputPath('8-moi.png') });
  await page.getByRole('button', { name: 'Mở khung đang hỏi về' }).click(); await page.waitForTimeout(500);
  await page.screenshot({ path: testInfo.outputPath('9-nc.png') });
  console.log('LOI', JSON.stringify(loi, null, 1));
});
