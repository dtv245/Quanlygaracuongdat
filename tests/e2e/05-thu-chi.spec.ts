import type { Page } from '@playwright/test';
import { anhMau, chon, chup, dienNgay, expect, lamApi, MAT_KHAU, taiAnh, taoTaiKhoan, test, vaiTro } from './nen.ts';

const hop = (page: Page) => page.getByRole('dialog').last();
const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).last().click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true }).last();
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();
async function cacLoi(page: Page, cau: string[]) {
  await expect(page.locator('.khung-loi').last()).toContainText(`còn ${cau.length} chỗ cần sửa`);
  for (const c of cau) await expect(page.getByText(c, { exact: true }).first()).toBeVisible();
}
const the = (page: Page, ten: string, so: string) => expect(page.locator('.ant-card').filter({ hasText: new RegExp(`^${ten}${so}`) })).toBeVisible();
/** Nút khóa phải nói lý do khi đưa chuột vào. Chờ ngăn chi tiết trượt ra xong rồi mới đưa chuột. */
async function viSaoKhoa(page: Page, nut: string, cau: string) {
  const b = page.getByRole('button', { name: nut, exact: true }).last();
  await expect(b).toBeDisabled();
  await expect(b).toBeInViewport({ ratio: 1 });
  await b.hover({ force: true });
  await expect(page.getByRole('tooltip', { name: cau })).toBeVisible();
}
async function duyetNgay(page: Page) {
  await page.getByLabel('Mật khẩu chủ gara').fill(MAT_KHAU.chu);
  await bam(page, 'Duyệt ngay');
}

type Nen = { tienMat: number; vcb: number; dung: number; baoViet: number; can: number; den: number; tho: number };
let n: Nen;
async function nen(page: Page): Promise<Nen> {
  const id = async (duong: string, dl: object): Promise<number> => (await lamApi(page, duong, dl)).id;
  const tienMat = await id('/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 25_811_000, tuNgay: '2026-12-01' });
  const vcb = await id('/quy/them', { loai: 'ngan_hang', ten: 'Vietcombank', nganHang: 'Vietcombank', soTaiKhoan: '0011000001', chuTaiKhoan: 'GARA CUONG DAT', soDuDau: 96_200_000, tuNgay: '2026-12-01' });
  await id('/quy/them', { loai: 'ngan_hang', ten: 'Techcombank', nganHang: 'Techcombank', soTaiKhoan: '0022000002', chuTaiKhoan: 'GARA CUONG DAT', soDuDau: 0, tuNgay: '2026-12-01' });
  await lamApi(page, '/kho/ton-dau', { dong: [{ ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 2000, giaVon: 1_250_000 }, { ma: 'PT-11', ten: 'Đèn sương mù trái Vios', kho: 'phu_tung', dvt: 'Cái', soLuong: 1000, giaVon: 620_000 }] });
  const tho = await id('/nhan-vien/luu', { ten: 'Nguyễn Văn Cường', viTri: 'Thợ gò', luongThang: 9_500_000 });
  await lamApi(page, '/khach-xe/them', { ten: 'A. Dũng', dienThoai: '0900000112', loai: 'le', bienSo: '89C-112.99', dongXe: 'Toyota Vios', namSx: 2020 });
  const baoViet = await id('/khach/luu-bao-hiem', { ten: 'Bảo Việt Hưng Yên', dienThoai: '0900000500' });
  const dm = await xem(page, '/danh-muc');
  const hang = (ma: string) => dm.matHang.find((m: { ma: string }) => m.ma === ma).id;
  return { tienMat, vcb, tho, baoViet, dung: dm.khach.find((k: { ten: string }) => k.ten === 'A. Dũng').id, can: hang('PT-01'), den: hang('PT-11') };
}

type Dong = Record<string, unknown>;
const cong = (ten: string, donGia: number): Dong => ({ loai: 'dich_vu', ten, dvt: 'Lần', soLuong: 1000, donGia, aiTra: 'bao_hiem' });
const hang = (matHangId: number, donGia: number): Dong => ({ loai: 'hang_hoa', matHangId, dvt: 'Cái', soLuong: 1000, donGia, aiTra: 'bao_hiem' });
/** Làm trọn một xe bảo hiểm qua API, trả về đơn bán đã ghi và khoản nợ của từng người. */
async function donBaoHiem(page: Page, ngay: string, soHoSo: string, dong: Dong[], mucTuTra: number) {
  const g = await lamApi(page, '/bao-gia/luu', { bienSo: '89C-112.99', tenKhach: 'A. Dũng', dienThoai: '0900000112', dongXe: 'Toyota Vios', soKm: 42_850, loaiKhach: 'bao_hiem', congTyBhId: n.baoViet, soHoSo, dong, chietKhau: 0, hieuLuc: '2027-01-15', henXong: '2027-01-02T17:00', tepIds: [await taiAnh(page)], chia: { mucTuTra, giamDinh: 'Anh Nam', dienThoaiGiamDinh: '0900000333', tepIds: [] } });
  await lamApi(page, '/bao-gia/gui', { id: g.id });
  const ban = (await xem(page, `/bao-gia/chi-tiet?id=${g.id}`)).cacBan.at(-1);
  await lamApi(page, '/bao-gia/duyet', { id: g.id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: `${ngay}T08:50`, henXong: '2027-01-02T17:00', tepIds: [] });
  for (const v of (await xem(page, `/bao-gia/chi-tiet?id=${g.id}`)).viec) await lamApi(page, '/phan-cong/luu', { id: v.id, thoId: v.thoId ?? n.tho, henXong: v.henXong, trangThai: 'da_xong' });
  const don = await lamApi(page, '/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay });
  const khoan = (await xem(page, `/don-ban/chi-tiet?id=${don.id}`)).khoan as { id: number; khachId: number }[];
  return { id: don.id as number, cua: (khachId: number) => khoan.find((k) => k.khachId === khachId)?.id };
}

test.beforeEach(async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-04', '09:30');
  await taoTaiKhoan(page);
  await vaiTro(page, 'chu');
  n = await nen(page);
});

test('Bảo Việt trả 4.000.000 đ: BH-001 hết nợ, BH-002 còn 2.150.000 đ, đủ các form công nợ', async ({ page, mayChu, context }) => {
  test.setTimeout(180_000);
  const d1 = await donBaoHiem(page, '2026-12-04', 'BV-HY-2612-009', [hang(n.can, 1_800_000)], 0);
  await lamApi(page, '/don-ban/thu', { donBanId: d1.id, dong: [{ khoanId: d1.cua(n.baoViet), cach: 'ghi_no', soTien: 1_800_000, hanTra: '2026-12-19' }] });
  mayChu.datGio('2026-12-24', '09:00');
  await vaiTro(page, 'keToan');
  await lamApi(page, '/cong-no/nhac', { khachId: n.baoViet, nguoiNhan: 'Chị Hà', dienThoai: '02213800000', khoanIds: [d1.cua(n.baoViet)], noiDung: 'Gara xin nhắc khoản 1.800.000 đ' });
  mayChu.datGio('2026-12-31', '17:12');
  await vaiTro(page, 'keToan');
  const d2 = await donBaoHiem(page, '2026-12-31', 'BV-HY-2612-045', [cong('Gò nắn tai xe trước', 900_000), cong('Sơn tai xe trước', 1_200_000), hang(n.can, 1_800_000), hang(n.den, 950_000)], 500_000);
  const thu = { donBanId: d2.id, dong: [{ khoanId: d2.cua(n.dung), cach: n.tienMat, soTien: 500_000 }, { khoanId: d2.cua(n.baoViet), cach: 'ghi_no', soTien: 4_350_000, hanTra: '2027-01-15' }] };
  const r = await page.request.post('/api/don-ban/thu', { data: { dl: thu, xacNhan: { [`NO_QUA_HAN_${n.baoViet}`]: true } } });
  expect(r.ok()).toBe(true);

  // ---------- Sổ công nợ của Bảo Việt
  await page.goto('/cong-no');
  await page.getByRole('link', { name: 'Bảo Việt Hưng Yên' }).first().click();
  await expect(page.getByRole('heading', { name: 'Bảo Việt Hưng Yên' })).toBeVisible();
  await the(page, 'Đang nợ', '6.150.000 đ2 đơn');
  await the(page, 'Chưa đến hạn', '4.350.000 đBH-002');
  await the(page, 'Quá hạn dưới 30 ngày', '1.800.000 đBH-001');
  await the(page, 'Quá hạn trên 30 ngày', '0 đKhông có');
  await expect(page.getByText('Quá hạn 12 ngày')).toBeVisible();
  await expect(page.getByText('Gửi tin nhắc đơn BH-001 qua Zalo cho Chị Hà')).toBeVisible();

  // ---------- Hồ sơ bảo hiểm
  await page.getByRole('row').filter({ hasText: 'BH-001' }).getByRole('button', { name: /^Thiếu biên bản giám định/ }).click();
  const file = (ten: string) => hop(page).getByRole('row').filter({ hasText: ten }).locator('input[type=file]');
  await file('Báo giá bảo hiểm đã duyệt').setInputFiles(anhMau('baogia-bh001.png', [220, 220, 200]));
  await file('Hóa đơn').setInputFiles(anhMau('hoadon-bh001.png', [200, 220, 220]));
  await file('Biên bản giao xe').setInputFiles(anhMau('giaoxe-bh001.png', [220, 200, 220]));
  await dienNgay(page, 'Báo giá bảo hiểm đã duyệt, ngày trên giấy', '04/12/2026');
  await dienNgay(page, 'Hóa đơn, ngày trên giấy', '04/12/2026');
  await dienNgay(page, 'Biên bản giao xe, ngày trên giấy', '01/12/2026');
  await expect(hop(page).getByText('Trước ngày bán 04/12/2026')).toBeVisible();
  await expect(hop(page).getByText('Chưa có file. Xin bản chụp từ giám định viên.')).toBeVisible();
  await expect(hop(page).getByText('Sai ngày')).toBeVisible();
  await chup(page, 'giai-doan-5/ho-so-loi');
  await dienNgay(page, 'Biên bản giao xe, ngày trên giấy', '04/12/2026');
  await expect(hop(page).getByText('Đủ 3 trên 4')).toBeVisible();
  await bam(page, 'Lưu hồ sơ');
  await expect(page.getByText('Đủ 3 trên 4. Còn thiếu biên bản giám định.')).toBeVisible();
  await expect(page.getByText('Đơn BH-001 chưa có biên bản giám định, có thể vì vậy Bảo Việt Hưng Yên chưa chuyển tiền. Bổ sung giấy này trước rồi nhắc lại.')).toBeVisible();
  await bam(page, 'Tạo việc bổ sung hồ sơ');
  await expect(page.getByText('Bổ sung biên bản giám định cho đơn BH-001, hồ sơ BV-HY-2612-009')).toBeVisible();
  await chup(page, 'giai-doan-5/cong-no-khach');

  // ---------- Nhắc nợ
  await context.route('https://zalo.me/**', (r2) => r2.fulfill({ body: 'zalo' }));
  await bam(page, 'Nhắc nợ');
  await expect(o(page, 'Nội dung tin')).toHaveValue('Chào anh chị, gara Cường Đạt xin nhắc khoản 1.800.000 đ của đơn BH-001, xe 89C-112.99, hạn ngày 19/12/2026.\nNếu hồ sơ còn thiếu giấy tờ, anh chị báo giúp gara để bổ sung.');
  await expect(hop(page).getByText('Đơn BH-001 đã nhắc ngày 24/12. Hồ sơ đơn BH-001 đang thiếu biên bản giám định, nên bổ sung trước khi nhắc.')).toBeVisible();
  await o(page, 'Người nhận').fill('');
  await o(page, 'Điện thoại').fill('0221 38');
  await bam(page, 'Đã nhắc');
  await expect(page.locator('.khung-loi').last()).toContainText('Chưa gửi được, còn 2 chỗ cần sửa');
  await expect(hop(page).getByText('Nhập tên người phụ trách bồi thường')).toBeVisible();
  await expect(hop(page).getByText('Số điện thoại cần đủ 10 hoặc 11 số')).toBeVisible();
  await expect(hop(page).getByRole('button', { name: 'Mở Zalo để gửi' })).toBeDisabled();
  await chup(page, 'giai-doan-5/nhac-no-loi');
  await o(page, 'Người nhận').fill('Chị Hà');
  await o(page, 'Điện thoại').fill('0221 380 0000');
  const zalo = context.waitForEvent('page');
  await bam(page, 'Mở Zalo để gửi');
  expect((await zalo).url()).toBe('https://zalo.me/02213800000');
  await (await zalo).close();
  await bam(page, 'Đã nhắc');
  await expect(page.getByText('Đã lưu lần nhắc Bảo Việt Hưng Yên')).toBeVisible();

  // ---------- Đổi hạn, giảm nợ
  const dong1 = page.getByRole('row').filter({ hasText: 'Quá hạn 12 ngày' });
  await dong1.getByRole('button', { name: 'Đổi hạn' }).click();
  await dienNgay(page, 'Hạn mới', '15/12/2026');
  await bam(page, 'Lưu hạn mới');
  await cacLoi(page, ['Phải sau hạn cũ 19/12/2026', 'Chọn lý do']);
  await chup(page, 'giai-doan-5/doi-han-loi');
  await dienNgay(page, 'Hạn mới', '10/01/2027');
  await chon(page, 'Lý do', 'Chờ bổ sung hồ sơ bảo hiểm');
  await expect(hop(page).getByText('Từ Quá hạn thành Chưa đến hạn')).toBeVisible();
  await bam(page, 'Hủy');
  await dong1.getByRole('button', { name: 'Giảm nợ' }).click();
  await o(page, 'Bảo hiểm duyệt trả').fill('1950000');
  await bam(page, 'Lưu điều chỉnh');
  await cacLoi(page, ['Nhiều hơn số đang nợ 1.800.000 đ', 'Chọn gara chịu hay thu thêm của khách', 'Chọn lý do']);
  await chup(page, 'giai-doan-5/giam-no-loi');
  await o(page, 'Bảo hiểm duyệt trả').fill('1650000');
  await expect(o(page, 'Phần chênh')).toHaveValue('150.000 đ');
  await chon(page, 'Ai chịu phần chênh', 'Gara chịu');
  await chon(page, 'Lý do', 'Bảo hiểm trừ khấu hao');
  await expect(hop(page).getByText('Báo cáo lãi lỗ giảm')).toBeVisible();
  await chup(page, 'giai-doan-5/giam-no');
  await bam(page, 'Hủy');

  // ---------- Thu 4.000.000 đ
  const truoc = (await xem(page, `/don-ban/chi-tiet?id=${d2.id}`)).lai;
  await bam(page, 'Thu tiền');
  await o(page, 'Số tiền nhận').fill('7000000');
  await expect(hop(page).getByText('Khách trả nhiều hơn số nợ 850.000 đ')).toBeVisible();
  await o(page, 'Số tiền nhận').fill('4000000');
  await expect(o(page, 'BH-001, thu lần này')).toHaveValue('1.800.000');
  await expect(o(page, 'BH-002, thu lần này')).toHaveValue('2.200.000');
  await o(page, 'BH-001, thu lần này').fill('2000000');
  await o(page, 'BH-002, thu lần này').fill('1500000');
  await chon(page, 'Nhận vào quỹ', 'Vietcombank');
  await o(page, 'Mã giao dịch').fill('ft26365118');
  await bam(page, 'Xác nhận thu tiền');
  await cacLoi(page, ['Đơn này chỉ còn nợ 1.800.000 đ', 'Còn 500.000 đ chưa chia']);
  await chup(page, 'giai-doan-5/thu-no-loi');
  await o(page, 'BH-001, thu lần này').fill('1800000');
  await o(page, 'BH-002, thu lần này').fill('2200000');
  await expect(hop(page).getByText('Trả hết đơn này')).toBeVisible();
  await expect(hop(page).getByText('Chưa dùng lần nào')).toBeVisible();
  await o(page, 'Nội dung chuyển khoản').fill('BAO VIET HY TT SUA XE 89C11299');
  await chup(page, 'giai-doan-5/thu-no');
  await bam(page, 'Xác nhận thu tiền');
  await expect(page.getByText('Đã thu 4.000.000 đ của Bảo Việt Hưng Yên')).toBeVisible();
  await the(page, 'Đang nợ', '2.150.000 đ1 đơn');
  await expect(page.getByRole('row').filter({ hasText: 'BH-002' })).toContainText('2.150.000 đ');
  expect((await xem(page, `/don-ban/chi-tiet?id=${d1.id}`)).trangThai).toBe('thu_du');
  // Thu nợ không làm tăng doanh thu và lãi của đơn.
  expect((await xem(page, `/don-ban/chi-tiet?id=${d2.id}`)).lai).toEqual(truoc);

  // ---------- Biên bản đối chiếu
  await page.goto(`/in/doi-chieu-khach/${n.baoViet}?tu=2026-12-01&den=2026-12-30`);
  await expect(page.getByRole('heading', { name: 'Biên bản đối chiếu công nợ' })).toBeVisible();
  await expect(page.getByText('Bằng chữ: Một triệu tám trăm nghìn đồng.')).toBeVisible();
  await page.goto(`/in/doi-chieu-khach/${n.baoViet}?tu=2026-12-01&den=2026-12-31`);
  await expect(page.getByRole('row').filter({ hasText: 'BH-002' })).toHaveText('31/12/2026BH-00289C-112.994.850.0002.700.0002.150.000');
  await chup(page, 'giai-doan-5/in-doi-chieu');
});

test('sổ thu chi: phiếu chi sai và đúng, chia nhiều khoản, phiếu thu, sửa nội dung, hủy, in sổ', async ({ page, mayChu, context }) => {
  test.setTimeout(180_000);
  mayChu.datGio('2026-12-31', '16:20');
  await vaiTro(page, 'keToan');
  const ban = await lamApi(page, '/don-ban/ban-le', { ngay: '2026-12-31', loaiKhach: 'le', khachId: n.dung, xeId: null, dong: [{ loai: 'dich_vu', ten: 'Đánh bóng toàn xe', dvt: 'Lần', soLuong: 1000, donGia: 2_650_000 }], thuNgay: 0, ghiNo: 2_650_000, hanTra: '2027-01-10', quyId: null, maGiaoDich: null });
  const ban2 = await lamApi(page, '/don-ban/ban-le', { ngay: '2026-12-31', loaiKhach: 'le', khachId: n.dung, xeId: null, dong: [{ loai: 'dich_vu', ten: 'Rửa xe, hút bụi', dvt: 'Lần', soLuong: 1000, donGia: 1_539_000 }], thuNgay: 1_539_000, ghiNo: 0, hanTra: null, quyId: n.tienMat, maGiaoDich: null });

  // ---------- Phiếu chi còn lỗi
  await page.goto('/quy-tien');
  await bam(page, 'Ghi thu chi');
  await page.getByRole('menuitem', { name: 'Chi tiền' }).click();
  await expect(page.getByRole('heading', { name: 'Lập phiếu chi PC-001' })).toBeVisible();
  await o(page, 'Số tiền').fill('0');
  await chon(page, 'Trả từ quỹ', 'Techcombank');
  await dienNgay(page, 'Ngày chi', '05/01/2027');
  await o(page, 'Lý do').fill('cơm');
  await bam(page, 'Lưu phiếu chi');
  await cacLoi(page, ['Số tiền phải lớn hơn 0', 'Ngày này chưa tới', 'Chọn nhóm để báo cáo tính đúng', 'Ghi rõ hơn, ít nhất 5 chữ cái']);
  await o(page, 'Số tiền').fill('350000');
  await expect(page.getByText('Techcombank còn 0 đ. Chọn quỹ khác.')).toBeVisible();
  await chup(page, 'giai-doan-5/phieu-chi-loi');
  await chon(page, 'Trả từ quỹ', 'Tiền mặt');
  await dienNgay(page, 'Ngày chi', '31/12/2026');
  await chon(page, 'Nhóm chi', 'Ăn uống');
  await o(page, 'Người nhận').fill('Quán cơm Hương');
  await o(page, 'Lý do').fill('Tiền cơm thợ ngày 31/12');
  await page.locator('input[type=file]').setInputFiles(anhMau('hoadon-com.png', [230, 220, 200]));
  await expect(page.getByText('Chưa có phiếu nhóm Ăn uống nào trong ngày 31/12.')).toBeVisible();
  await expect(page.locator('.ant-card').filter({ hasText: /^Sau khi lưu/ })).toContainText('Tiền mặt trước27.350.000 đChi lần này-350.000 đTiền mặt còn27.000.000 đ');
  await chup(page, 'giai-doan-5/phieu-chi');
  await bam(page, 'Lưu và lập phiếu nữa');
  await expect(page.getByText('Đã lưu phiếu chi PC-001, 350.000 đ')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Lập phiếu chi PC-002' })).toBeVisible();
  await expect(o(page, 'Lý do')).toHaveValue('');

  // ---------- Một phiếu chia nhiều khoản
  await bam(page, 'Chia nhiều khoản');
  await o(page, 'Người nhận').fill('Cửa hàng Minh Tâm');
  await o(page, 'Tổng tiền trả').fill('1150000');
  await chon(page, 'Dòng 1, nhóm chi', 'Vật tư tiêu hao');
  await o(page, 'Dòng 1, nội dung').fill('Giấy ráp, băng dính');
  await o(page, 'Dòng 1, số tiền').fill('450000');
  await o(page, 'Dòng 2, nội dung').fill('Đá cắt, lưỡi cưa');
  await o(page, 'Dòng 2, số tiền').fill('300000');
  await bam(page, 'Thêm dòng');
  await chon(page, 'Dòng 3, nhóm chi', 'Ăn uống');
  await o(page, 'Dòng 3, nội dung').fill('Nước uống cho thợ');
  await o(page, 'Dòng 3, số tiền').fill('0');
  await bam(page, 'Lưu phiếu chi');
  await cacLoi(page, ['Chọn nhóm cho dòng này', 'Nhập số lớn hơn 0, hoặc xóa dòng', 'Còn thiếu 400.000 đ so với tổng tiền trả']);
  await chup(page, 'giai-doan-5/chia-khoan-loi');
  await chon(page, 'Dòng 2, nhóm chi', 'Sửa máy, dụng cụ');
  await o(page, 'Dòng 3, số tiền').fill('400000');
  await chup(page, 'giai-doan-5/chia-khoan');
  await bam(page, 'Lưu phiếu chi');
  await expect(hop(page).getByText('Phiếu chi từ 1.000.000 đ nên có ảnh hóa đơn', { exact: false })).toBeVisible();
  await bam(page, 'Lưu, thêm ảnh sau');
  await expect(page.getByText('Đã lưu phiếu chi PC-002, 1.150.000 đ')).toBeVisible();

  // ---------- Phiếu thu
  await expect(page.getByRole('heading', { name: 'Sổ thu chi' })).toBeVisible();
  await page.getByRole('button', { name: 'Phiếu thu', exact: true }).click();
  await chon(page, 'Đơn bán', 'BH-001');
  await expect(o(page, 'Lý do')).toHaveValue('Trả tiền đơn BH-001');
  await o(page, 'Số tiền').fill('26500000');
  await dienNgay(page, 'Ngày thu', '05/01/2027');
  await o(page, 'Lý do').fill('');
  await bam(page, 'Lưu phiếu thu');
  await cacLoi(page, ['Đơn này chỉ còn 2.650.000 đ. Thừa số 0?', 'Chọn quỹ nhận tiền', 'Ngày này chưa tới', 'Nhập lý do thu']);
  await chup(page, 'giai-doan-5/phieu-thu-loi');
  await o(page, 'Số tiền').fill('2650000');
  await chon(page, 'Thu vào quỹ', 'Vietcombank');
  await dienNgay(page, 'Ngày thu', '31/12/2026');
  await o(page, 'Mã giao dịch').fill('FT26365142');
  await o(page, 'Lý do').fill('Trả tiền đơn BH-001');
  await expect(hop(page).getByText('Thu đủ đơn này')).toBeVisible();
  await expect(hop(page).getByText('98.850.000 đ')).toBeVisible();
  await expect(hop(page).getByText('Đã trả đủ')).toBeVisible();
  await expect(hop(page).getByText('Chưa dùng lần nào')).toBeVisible();
  await chup(page, 'giai-doan-5/phieu-thu');
  await bam(page, 'Lưu phiếu thu');
  await expect(page.getByText('Đơn BH-001 đã trả đủ.')).toBeVisible();
  expect((await xem(page, `/don-ban/chi-tiet?id=${ban.id}`)).trangThai).toBe('thu_du');
  await page.getByRole('button', { name: 'Phiếu thu', exact: true }).click();
  await chon(page, 'Thu về việc gì', 'Thu khác');
  await chon(page, 'Nhóm thu', 'Bán phế liệu');
  await o(page, 'Số tiền').fill('350000');
  await chon(page, 'Thu vào quỹ', 'Tiền mặt');
  await o(page, 'Lý do').fill('Bán cản cũ, vỏ kim loại hỏng tháng 12');
  await expect(hop(page).getByText('Thu nhập khác')).toBeVisible();
  await bam(page, 'Lưu phiếu thu');
  await expect(page.getByText('Đã lưu phiếu thu PT-003, 350.000 đ')).toBeVisible();

  // ---------- Sổ: đầu kỳ cộng thu trừ chi bằng hiện còn
  await the(page, 'Đầu tháng', '0 đ');
  await the(page, 'Tổng thu', '4.539.000 đ');
  await the(page, 'Tổng chi', '1.500.000 đ');
  await the(page, 'Hiện còn', '125.050.000 đTiền mặt 26.200.000 đ');
  await expect(page.getByText('Đang hiện 5 trên 5 phiếu. Phiếu đã hủy không cộng vào tổng. Chuyển quỹ và số dư ban đầu thêm 122.011.000 đ, không tính là thu hay chi.')).toBeVisible();
  await chup(page, 'giai-doan-5/so-thu-chi');
  await page.getByRole('tab', { name: 'Chưa có ảnh chứng từ' }).click();
  await expect(page.locator('.ant-table-tbody .ant-table-row')).toHaveCount(1);
  await expect(page.getByRole('row').filter({ hasText: 'PC-002' })).toContainText('Vật tư tiêu hao, Sửa máy, dụng cụ, Ăn uống');
  await page.getByRole('tab', { name: 'Tất cả' }).click();

  // ---------- Chi tiết phiếu, sửa nội dung, hủy
  await bam(page, 'PC-001');
  await expect(hop(page).getByText('Tiền mặt từ 27.350.000 đ xuống 27.000.000 đ.')).toBeVisible();
  await expect(hop(page).getByText('Chi phí vận hành tháng 12 tăng 350.000 đ.')).toBeVisible();
  await chup(page, 'giai-doan-5/chi-tiet-phieu');
  await bam(page, 'Sửa nội dung');
  await o(page, 'Lý do').fill('Tiền nước uống cho thợ ngày 31/12');
  await bam(page, 'Lưu thay đổi');
  await expect(page.getByText('Đã sửa nội dung PC-001')).toBeVisible();
  await expect(hop(page).getByText('Tiền nước uống cho thợ ngày 31/12', { exact: true })).toBeVisible();
  await bam(page, 'Hủy phiếu');
  await hop(page).getByRole('button', { name: 'Hủy phiếu' }).click();
  await expect(hop(page).getByText('Chọn lý do hủy')).toBeVisible();
  await chon(page, 'Lý do', 'Ghi trùng');
  await chup(page, 'giai-doan-5/huy-phieu');
  await hop(page).getByRole('button', { name: 'Hủy phiếu' }).click();
  await duyetNgay(page);
  await expect(page.getByRole('dialog').getByText('Đã hủy', { exact: true })).toBeVisible();
  await viSaoKhoa(page, 'Hủy phiếu', 'Phiếu giữ lại để tra cứu.');
  await bam(page, 'Đóng');
  await the(page, 'Tổng chi', '1.150.000 đ');

  // ---------- Phiếu tự tạo từ đơn: hủy ở đơn bán
  await bam(page, 'PT-001');
  await viSaoKhoa(page, 'Hủy phiếu', 'Hủy ở chứng từ gốc để hai bên khớp nhau.');
  await bam(page, 'Mở chứng từ gốc');
  await expect(page.getByRole('heading', { name: `Đơn bán ${ban2.so}` })).toBeVisible();
  await bam(page, 'Hủy lần thu tiền');
  await chon(page, 'Lý do', 'Khách chuyển khoản, ghi nhầm tiền mặt');
  await o(page, 'Ghi rõ thêm').fill('Lập lại phiếu thu vào Vietcombank.');
  await chup(page, 'giai-doan-5/huy-lan-thu');
  await hop(page).getByRole('button', { name: 'Hủy lần thu tiền' }).click();
  await duyetNgay(page);
  await expect(page.getByText('Còn phải thu 1.539.000 đ')).toBeVisible();

  // ---------- In
  await page.goto(`/in/so-thu-chi/${n.tienMat}?tu=2026-12-31&den=2026-12-31`);
  await expect(page.getByText('Tồn đầu ngày')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'PC-002' })).toContainText('-1.150.00024.661.000');
  await chup(page, 'giai-doan-5/in-so-thu-chi');
  const phieu = (await xem(page, '/thu-chi?tu=2026-12-01&den=2026-12-31')).ds.find((p: { so: string }) => p.so === 'PT-002');
  await page.goto(`/in/phieu/${phieu.id}`);
  await expect(page.getByText('Bằng chữ: Hai triệu sáu trăm năm mươi nghìn đồng.')).toBeVisible();
  for (const k of ['Người thu', 'Chủ gara']) await expect(page.locator('.cho-ky').getByText(k, { exact: true })).toBeVisible();
  await chup(page, 'giai-doan-5/in-phieu-thu');
  expect(context.pages()).toHaveLength(1);
});

test('khoản định kỳ: đến ngày thì nhắc và điền sẵn phiếu chi, bấm lưu thì tiền mới ra khỏi quỹ', async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-31', '08:00');
  await vaiTro(page, 'keToan');
  await page.goto('/quy-tien/dinh-ky');
  await bam(page, 'Thêm khoản định kỳ');
  await o(page, 'Số tiền').fill('-100000');
  await o(page, 'Ngày trả').fill('35');
  await o(page, 'Nhắc trước').fill('50');
  await bam(page, 'Lưu khoản định kỳ');
  await cacLoi(page, ['Nhập tên khoản chi, từ 3 chữ cái', 'Chọn nhóm chi', 'Nhập số từ 0. Để trống nếu mỗi tháng một khác.', 'Chọn hằng tháng, quý hoặc năm', 'Nhập ngày từ 1 đến 31', 'Nhập từ 0 đến 15 ngày', 'Chọn quỹ']);
  await chup(page, 'giai-doan-5/dinh-ky-loi');
  await o(page, 'Tên khoản chi').fill('Tiền thuê xưởng');
  await chon(page, 'Nhóm chi', 'Mặt bằng');
  await o(page, 'Số tiền').fill('5000000');
  await chon(page, 'Lặp lại', 'Hằng tháng');
  await o(page, 'Ngày trả').fill('5');
  await o(page, 'Nhắc trước').fill('5');
  await chon(page, 'Trả từ quỹ', 'Vietcombank');
  await o(page, 'Người nhận').fill('Chủ nhà xưởng');
  await expect(hop(page).getByText('05/01/2027')).toBeVisible();
  await expect(hop(page).getByText('31/12/2026')).toBeVisible();
  await bam(page, 'Lưu khoản định kỳ');
  await expect(page.getByText('Đã lưu khoản Tiền thuê xưởng')).toBeVisible();
  await expect(page.getByText('Vietcombank còn 96.200.000 đ, đủ để trả.')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Tiền thuê xưởng' })).toContainText('Còn 5 ngày');
  await chup(page, 'giai-doan-5/dinh-ky');

  // Đến ngày trả, mở Tổng quan thấy nhắc. Quỹ vẫn nguyên.
  mayChu.datGio('2027-01-05', '09:00');
  await vaiTro(page, 'keToan');
  await page.goto('/');
  await expect(page.getByText('Tiền thuê xưởng')).toBeVisible();
  const du = async () => (await xem(page, '/danh-muc')).quy.find((q: { id: number }) => q.id === n.vcb).soDu;
  expect(await du()).toBe(96_200_000);
  await bam(page, 'Lập phiếu chi');
  await expect(page.getByText('Điền sẵn từ khoản định kỳ Tiền thuê xưởng, tháng 1, trả ngày 05/01/2027. Sửa số tiền thật rồi lưu.')).toBeVisible();
  await expect(o(page, 'Số tiền')).toHaveValue('5.000.000');
  await expect(o(page, 'Người nhận')).toHaveValue('Chủ nhà xưởng');
  await expect(o(page, 'Lý do')).toHaveValue('Tiền thuê xưởng tháng 1');
  await chup(page, 'giai-doan-5/dinh-ky-dien-san');
  expect(await du()).toBe(96_200_000);
  await page.locator('input[type=file]').setInputFiles(anhMau('bien-nhan.png', [220, 220, 220]));
  await expect(page.getByAltText('bien-nhan.png')).toBeVisible();
  await bam(page, 'Lưu phiếu chi');
  await expect(page.getByText('Đã lưu phiếu chi PC-001, 5.000.000 đ')).toBeVisible();
  expect(await du()).toBe(91_200_000);
  await expect(page.getByRole('row').filter({ hasText: 'Tiền thuê xưởng' })).toContainText('05/02/2027');
  await expect(page.getByText('Khoản sắp đến hạn')).toHaveCount(0);
});

test('bấm Lưu khi ảnh còn đang tải thì chờ tải xong rồi mới lưu, không mất ảnh, tải hỏng thì chưa lưu', async ({ page }) => {
  await vaiTro(page, 'keToan');
  let hong = false;
  await page.route('**/api/tep', async (r) => {
    await new Promise((x) => setTimeout(x, 1500));
    await (hong ? r.fulfill({ status: 500, contentType: 'application/json', body: '{"ma":"LOI","thongBao":"Chưa tải được file"}' }) : r.continue());
  });
  const phieu = async (soTien: string, lyDo: string) => {
    await page.goto('/quy-tien/phieu-chi');
    await o(page, 'Số tiền').fill(soTien);
    await chon(page, 'Trả từ quỹ', 'Tiền mặt');
    await chon(page, 'Nhóm chi', 'Ăn uống');
    await o(page, 'Người nhận').fill('Quán cơm Hương');
    await o(page, 'Lý do').fill(lyDo);
    await page.locator('input[type=file]').setInputFiles(anhMau('hoadon-com.png', [230, 220, 200]));
    await bam(page, 'Lưu phiếu chi');
  };
  const so = async () => (await xem(page, '/thu-chi?tu=2026-12-01&den=2026-12-31')).ds;
  await phieu('120000', 'Tiền cơm thợ buổi trưa');
  await expect(page.getByText('Đã lưu phiếu chi PC-001, 120.000 đ')).toBeVisible();
  const ds = await so();
  expect((await xem(page, `/thu-chi/chi-tiet?id=${ds[0].id}`)).tep).toHaveLength(1);

  hong = true;
  await phieu('90000', 'Tiền cơm thợ buổi tối');
  await expect(page.locator('.ant-message').getByText('Chưa tải được file')).toBeVisible();
  await expect(o(page, 'Lý do')).toHaveValue('Tiền cơm thợ buổi tối');
  expect(await so()).toHaveLength(1);
  // Ảnh hỏng thì vẫn lưu được phiếu không ảnh, nhưng phải do người dùng bấm lại.
  await bam(page, 'Lưu phiếu chi');
  await expect(page.getByText('Đã lưu phiếu chi PC-002, 90.000 đ')).toBeVisible();
});
