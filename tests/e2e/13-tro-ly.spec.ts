import { CAU_TRO_LY } from '@garapro/core';
import { anhMau, chup, expect, lamApi, nhanXe, taoTaiKhoan, test, vaiTro } from './nen.ts';

async function chuanBiDuLieu(page: Parameters<typeof taoTaiKhoan>[0]) {
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  const quy = (await lamApi(page, '/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 27_850_000, tuNgay: '2026-12-01' })).id as number;
  await lamApi(page, '/kho/ton-dau', {
    dong: [
      { ma: 'SN-01', ten: 'Sơn lót 2K Sikkens', kho: 'son_go', dvt: 'Lít', soLuong: 5000, giaVon: 280_000 },
      { ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 1000, giaVon: 1_250_000 },
    ],
  });
  await lamApi(page, '/cong-tho/luu', { ten: 'Sơn cản trước', nhom: 'son', donGia: 850_000, baoHanhThang: 12 });
  await nhanXe(page);
  const kh = (await (await page.request.get('/api/khach')).json())[0].id as number;
  await lamApi(page, '/cong-no/no-dau', { ben: 'khach', khachId: kh, ngay: '2026-12-04', soTien: 1_800_000, hanTra: '2026-12-19', ghiChu: 'Thay cản trước' });
  await lamApi(page, '/cai-dat/ai', { bat: true });
  return { quy };
}

test('trợ lý AI đầy đủ: việc nhanh, lịch sử, ngữ cảnh, tệp, chế độ, xem trước phiếu chi, báo giá và 7 cỡ màn hình', async ({ page, mayChu }) => {
  test.setTimeout(120_000);
  const { quy } = await chuanBiDuLieu(page);
  const dm = await (await page.request.get('/api/danh-muc')).json();
  const congId = dm.congTho[0].id as number;
  const hangId = dm.matHang.find((m: { ma: string }) => m.ma === 'PT-01').id as number;

  mayChu.ai.dan(async (yc) => {
    const tin = yc.messages.slice(1);
    const cuoi = tin.at(-1);
    const chu = String(cuoi?.content ?? '');
    if (cuoi?.role === 'user') {
      if (chu.includes('còn nợ tiền')) return { ham: [{ ten: 'khach_con_no', dl: {} }] };
      if (chu.includes('sắp hết')) return { ham: [{ ten: 'ton_kho', dl: {} }] };
      if (chu.includes('Doanh thu')) return { ham: [{ ten: 'doanh_thu', dl: { tu: '2026-12-01', den: '2026-12-31' } }, { ten: 'so_quy', dl: {} }] };
      if (chu.includes('Ghi chi')) {
        return { ham: [{ ten: 'dien_phieu', dl: { chieu: 'chi', loaiChi: 'chi_phi', soTien: 450_000, quyId: quy, nhomId: null, nguoiNhan: 'Cửa hàng vật tư', lyDo: 'Mua giấy ráp', ngay: null } }] };
      }
      if (chu.includes('kêu lục cục')) return { chu: 'Có thể do rô-tuyn hoặc giảm xóc mòn. Cần kích xe lên kiểm tra trực tiếp trước khi kết luận.' };
      if (chu.includes('Móp cản trước')) {
        return {
          json: {
            hangMuc: [
              { loai: 'cong', id: congId, soLuong: 1, viSao: 'Sơn lại cản trước bị xước' },
              { loai: 'hang', id: hangId, soLuong: 1, viSao: 'Thay cản trước móp nặng' },
            ],
            canThem: ['Nẹp cản trước nếu gãy'],
            luuY: 'Kiểm tra thêm đèn gầm bên phải.',
          },
        };
      }
      if (chu.includes('chờ lâu')) {
        await new Promise((x) => setTimeout(x, 8000));
        return { chu: 'Đã trả lời chậm.' };
      }
      if (chu.includes('gặp lỗi')) return { loi: 500 };
    }
    const laPhieu = tin.some((t: { role?: string; content?: unknown }) => t.role === 'user' && String(t.content ?? '').includes('Ghi chi'));
    if (laPhieu) return { chu: 'Đã điền sẵn phiếu chi **450.000 đ** mua giấy ráp. Kiểm tra lại rồi bấm **Mở phiếu** để lưu vào sổ.' };
    return { chu: 'Có **1 khách** còn nợ:\n\n- A. Dũng nợ **1.800.000 đ**, quá hạn từ 19/12/2026\n- Nên gọi nhắc trong tuần này' };
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tro-ly');
  await expect(page.getByText('Xin chào! Tôi là GaraPro AI.')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Sẵn sàng' })).toBeVisible();
  await chup(page, 'tro-ly/chao-mung', false);

  // 1. Bấm việc nhanh Kiểm tra công nợ -> hiện bảng số liệu từ sổ và nguồn màn Công nợ.
  await page.getByRole('button', { name: /Kiểm tra công nợ/ }).click();
  await expect(page.getByText('Nên gọi nhắc trong tuần này')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Khách còn nợ' })).toContainText('1.800.000');
  await expect(page.getByRole('button', { name: 'màn Công nợ', exact: true })).toBeVisible();
  await chup(page, 'tro-ly/cong-no', false);

  // 2. Chọn ngữ cảnh xe bên phải -> hỏi doanh thu & ghi phiếu chi xem trước (tuyệt đối không tự ghi sổ).
  await page.getByRole('button', { name: 'Chọn xe' }).click();
  await page.locator('.tl-chon button', { hasText: '89C-112.99' }).click();
  await expect(page.getByLabel('Khách, xe, phiếu đang hỏi')).toContainText('89C-112.99');
  await expect(page.getByLabel('Khách, xe, phiếu đang hỏi')).toContainText('Toyota Vios');

  const o = page.getByLabel('Hỏi trợ lý', { exact: true });
  await o.fill('Ghi chi 450 nghìn mua giấy ráp');
  await o.press('Enter');
  const phieu = page.getByRole('region', { name: 'Phiếu chi xem trước' });
  await expect(phieu).toBeVisible();
  await expect(phieu).toContainText('Chưa ghi vào sổ');
  await expect(phieu).toContainText('450.000');
  await expect(phieu.getByRole('button', { name: 'Ghi vào sổ' })).toHaveCount(0);
  await chup(page, 'tro-ly/phieu-xem-truoc', false);

  // Bấm Chỉnh sửa đưa câu hỏi lại vào ô nhập.
  await phieu.getByRole('button', { name: 'Chỉnh sửa' }).click();
  await expect(o).toHaveValue('Ghi chi 450 nghìn mua giấy ráp');

  // 3. Từ chối file Word/Excel chưa hỗ trợ, nhận ảnh PNG hợp lệ.
  await page.getByLabel('Ảnh hoặc PDF gửi kèm').setInputFiles([{ name: 'bao-cao.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('abc') }]);
  await expect(page.getByText(CAU_TRO_LY.tepWord)).toBeVisible();
  await page.getByLabel('Ảnh hoặc PDF gửi kèm').setInputFiles([anhMau('vet-mop.png', [120, 140, 160])]);
  await expect(page.getByText('vet-mop.png')).toBeVisible();
  await page.getByRole('button', { name: 'Bỏ vet-mop.png' }).click();
  await expect(page.getByText('vet-mop.png')).toHaveCount(0);

  // 4. Kiểm tra 7 cỡ màn hình không tràn ngang.
  for (const w of [320, 375, 430, 768, 1024, 1366, 1920]) {
    await page.setViewportSize({ width: w, height: w < 700 ? 780 : 900 });
    const tran = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(tran, `Tràn ngang ở ${w}px`).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 375, height: 780 });
  await chup(page, 'tro-ly/dien-thoai', false);
  await page.getByRole('button', { name: 'Mở lịch sử trò chuyện' }).click();
  await expect(page.getByRole('dialog', { name: 'Các cuộc trò chuyện' })).toBeVisible();
  await chup(page, 'tro-ly/dien-thoai-lich-su', false);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Mở khung đang hỏi về' }).click();
  await expect(page.getByRole('dialog', { name: 'Khách, xe, phiếu' })).toBeVisible();
  await page.keyboard.press('Escape');

  // 5. Quay về desktop: kiểm tra chế độ Kỹ thuật ô tô, Dừng trả lời, Đổi tên & Xóa lịch sử.
  await page.setViewportSize({ width: 1440, height: 900 });
  const congCu = page.getByRole('region', { name: 'Công cụ AI' });
  const lichSu = page.getByRole('navigation', { name: 'Lịch sử trò chuyện' });
  await page.getByRole('button', { name: 'Cuộc trò chuyện mới' }).click();
  await congCu.getByRole('button', { name: 'Kỹ thuật ô tô' }).click();
  await o.fill('Gầm trước kêu lục cục khi qua gờ');
  await o.press('Enter');
  await expect(page.getByText('rô-tuyn hoặc giảm xóc')).toBeVisible();
  await expect(page.getByText(CAU_TRO_LY.kyThuat)).toBeVisible();

  // Dừng câu đang trả lời chậm.
  await o.fill('Câu này chờ lâu lắm');
  await o.press('Enter');
  await page.getByRole('button', { name: 'Dừng trả lời' }).click();
  await expect(page.getByText(CAU_TRO_LY.daDung)).toBeVisible();

  // Đổi tên cuộc trò chuyện và giữ lại sau khi tải lại trang.
  await lichSu.getByRole('button', { name: /^Việc khác với cuộc/ }).first().click();
  await page.getByRole('menuitem', { name: 'Đổi tên' }).click();
  const hop = page.getByRole('dialog', { name: 'Đổi tên cuộc trò chuyện' });
  await hop.locator('input').fill('Kiểm tra gầm xe Vios');
  await hop.getByRole('button', { name: 'Lưu tên' }).click();
  await expect(page.getByRole('heading', { name: 'Kiểm tra gầm xe Vios' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Kiểm tra gầm xe Vios' })).toBeVisible();

  // 6. Chế độ Báo giá -> Gợi ý hạng mục -> Đưa vào báo giá mới.
  await page.getByRole('button', { name: 'Cuộc trò chuyện mới' }).click();
  await congCu.getByRole('button', { name: 'Báo giá' }).click();
  const nguCanh = page.getByLabel('Khách, xe, phiếu đang hỏi');
  await nguCanh.getByRole('button', { name: 'Chọn xe', exact: true }).click();
  await page.getByRole('dialog', { name: 'Chọn xe' }).getByRole('button', { name: /89C-112\.99/ }).click();
  await o.fill('Móp cản trước cần sơn và thay');
  await page.getByRole('button', { name: 'Gợi ý hạng mục', exact: true }).click();
  const goiY = page.getByRole('region', { name: 'Gợi ý hạng mục báo giá' });
  await expect(goiY).toBeVisible();
  await expect(goiY).toContainText('Sơn cản trước');
  await expect(goiY).toContainText('Cản trước Toyota Vios');
  await goiY.getByRole('button', { name: 'Đưa vào báo giá mới' }).click();
  await expect(page).toHaveURL(/\/bao-gia\/lap\?bien=89C-112\.99/);
  await expect(page.getByRole('row', { name: /Sơn cản trước/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Cản trước Toyota Vios/ })).toBeVisible();
});

test('gợi ý ngữ cảnh từ màn chi tiết, ngăn kéo nhanh, trạng thái tắt AI và quyền kế toán', async ({ page, mayChu }) => {
  await chuanBiDuLieu(page);
  const xeId = (await (await page.request.get('/api/danh-muc')).json()).xe[0].id as number;
  mayChu.ai.dan(() => ({ chu: 'Đã xem hồ sơ xe 89C-112.99.' }));

  // Xem hồ sơ xe -> mở Trợ lý AI: chỉ mời gắn ngữ cảnh chứ không tự gắn.
  await page.goto(`/khach-xe/xe/${xeId}`);
  await expect(page.getByRole('heading', { name: '89C-112.99' })).toBeVisible();
  await page.getByRole('button', { name: 'Trợ lý AI' }).click();
  await expect(page).toHaveURL('/tro-ly');
  const goiY = page.getByRole('button', { name: /Hỏi về 89C-112\.99/ });
  await expect(goiY).toBeVisible();
  await goiY.click();
  await expect(page.getByText('Đang hỏi về 89C-112.99, Toyota Vios')).toBeVisible();

  // Tắt AI: hiện thông báo rõ, không cho gửi.
  await lamApi(page, '/cai-dat/ai', { bat: false });
  await page.reload();
  await expect(page.getByText('Mọi việc nhập tay vẫn làm bình thường.')).toBeVisible();
  await expect(page.getByLabel('Hỏi trợ lý', { exact: true })).toBeDisabled();

  // Kế toán dùng được Trợ lý AI khi AI bật lại.
  await lamApi(page, '/cai-dat/ai', { bat: true });
  await vaiTro(page, 'keToan');
  await page.goto('/tro-ly');
  const o = page.getByLabel('Hỏi trợ lý', { exact: true });
  await o.fill('Kiểm tra giúp xe 89C-112.99');
  await o.press('Enter');
  await expect(page.getByText('Đã xem hồ sơ xe 89C-112.99.')).toBeVisible();
});
