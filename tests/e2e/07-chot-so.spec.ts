import type { Page } from '@playwright/test';
import { chon, chup, expect, lamApi, type MayChu, taiAnh, taoTaiKhoan, test, vaiTro } from './nen.ts';

const hop = (page: Page) => page.getByRole('dialog').last();
const bam = (page: Page, ten: string) => page.getByRole('button', { name: ten, exact: true }).last().click();
const o = (page: Page, nhan: string) => page.getByLabel(nhan, { exact: true }).last();
const xem = async (page: Page, duong: string) => (await page.request.get(`/api${duong}`)).json();
const the = (page: Page, ten: string, so: string) => expect(page.locator('.ant-card').filter({ hasText: new RegExp(`^${ten}${so}`) }).first()).toBeVisible();
async function cacLoi(page: Page, cau: string[]) {
  await expect(page.locator('.khung-loi').last()).toContainText(`còn ${cau.length} chỗ cần sửa`);
  for (const c of cau) await expect(page.getByText(c, { exact: true }).last()).toBeVisible();
}
const MK = 'chot-so-cua-hoa';
type Nen = { tienMat: number; vcb: number; mb: number; an: number };

async function phieuChi(page: Page, ngay: string, soTien: number, lyDo: string, tenNhom: string, quyId: number) {
  const nhomId = (await xem(page, '/danh-muc')).nhom.find((n: { ten: string }) => n.ten === tenNhom).id;
  return lamApi(page, '/thu-chi/chi', { loai: 'chi_phi', soTien, quyId, ngay, nhomId, nguoiNhan: null, xeId: null, lyDo, maGiaoDich: null, dong: null, dinhKy: null, tepIds: [await taiAnh(page)] });
}
/** Đơn chỉ có tiền công. Thu ngay một phần, còn lại ghi nợ. */
async function banLe(page: Page, ngay: string, ten: string, bienSo: string, dienThoai: string, tong: number, thuNgay: number, quyId: number | null, maGiaoDich: string | null = null) {
  const { khachId } = (await lamApi(page, '/khach-xe/them', { ten, dienThoai, bienSo, dongXe: 'Toyota Vios', soKm: 41_200 })) as { khachId?: number };
  const id = khachId ?? (await xem(page, '/danh-muc')).khach.find((k: { ten: string }) => k.ten === ten).id;
  return lamApi(page, '/don-ban/ban-le', { khachId: id, loaiKhach: 'le', ngay, dong: [{ loai: 'dich_vu', ten: 'Sơn cửa xe', dvt: 'Lần', soLuong: 1000, donGia: tong }], thuNgay, quyId, maGiaoDich, ghiNo: tong - thuNgay, hanTra: tong > thuNgay ? '2027-01-15' : null });
}
/** Các ngày 26 đến 30/12: ngày nào cũng có tiền cơm thợ trừ ngày 30. Đã chốt hết, két chiều 30 có 25.811.000 đ. */
async function den30(page: Page, mayChu: MayChu): Promise<Nen> {
  const quy = async (dl: object) => (await lamApi(page, '/quy/them', { tuNgay: '2026-12-01', ...dl })).id as number;
  const nh = (ten: string, soDuDau: number, so: string) => quy({ loai: 'ngan_hang', ten, nganHang: ten, soTaiKhoan: so, chuTaiKhoan: 'GARA CUONG DAT', soDuDau });
  const n = { tienMat: await quy({ loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 26_861_000 }), vcb: await nh('Vietcombank', 99_380_000, '0011000001'), mb: await nh('MB Bank', 47_500_000, '0033000003'), an: 0 };
  await lamApi(page, '/nhan-vien/luu', { ten: 'Nguyễn Thị Hoa', viTri: 'Kế toán', luongThang: 7_800_000 });
  await vaiTro(page, 'keToan');
  const ke = (await xem(page, '/nguoi-dung')).find((x: { tenDangNhap: string }) => x.tenDangNhap === 'hoakt');
  await lamApi(page, '/chot-so/dat-mat-khau', { nguoiId: ke.id, matKhau: MK, nhapLai: MK, gmail: ke.gmail });
  for (const [d, dem] of [['26', 26_661_000], ['28', 26_461_000], ['29', 26_261_000]] as const) {
    mayChu.datGio(`2026-12-${d}`, '17:31');
    await phieuChi(page, `2026-12-${d}`, 200_000, `Tiền cơm thợ ngày ${d}/12`, 'Ăn uống', n.tienMat);
    await lamApi(page, '/chot-so/chot', { ngay: `2026-12-${d}`, tienDem: dem, matKhau: MK });
  }
  mayChu.datGio('2026-12-30', '14:50');
  await banLe(page, '2026-12-30', 'Chủ xe 89A-204.55', '89A-204.55', '0900000455', 3_400_000, 3_400_000, n.mb, 'FT26364001');
  await phieuChi(page, '2026-12-30', 450_000, 'Mua giấy ráp P240, băng dính giấy 3M', 'Vật tư tiêu hao', n.tienMat);
  mayChu.datGio('2026-12-30', '17:35');
  await lamApi(page, '/chot-so/chot', { ngay: '2026-12-30', tienDem: 25_811_000, matKhau: MK });
  return n;
}
/** Ngày 31/12 của bản vẽ: ba đơn 9.039.000 đ, thu 2.039.000 đ, chi tiền điện 3.180.000 đ, chưa ghi tiền cơm thợ. */
async function ngay31(page: Page, mayChu: MayChu): Promise<Nen> {
  const n = await den30(page, mayChu);
  mayChu.datGio('2026-12-31', '10:05');
  await phieuChi(page, '2026-12-31', 3_180_000, 'Tiền điện xưởng tháng 12', 'Điện, nước', n.vcb);
  mayChu.datGio('2026-12-31', '11:30');
  await banLe(page, '2026-12-31', 'A. Hùng', '99A-318.20', '0900000318', 2_650_000, 0, null);
  mayChu.datGio('2026-12-31', '16:20');
  await banLe(page, '2026-12-31', 'A. Thắng', '89A-345.67', '0900000345', 1_539_000, 1_539_000, n.tienMat);
  mayChu.datGio('2026-12-31', '17:10');
  await lamApi(page, '/khach/luu-bao-hiem', { ten: 'Bảo Việt Hưng Yên', dienThoai: '0900000500' });
  const baoViet = (await xem(page, '/danh-muc')).khach.find((k: { loai: string }) => k.loai === 'cong_ty_bh').id;
  const g = await lamApi(page, '/bao-gia/luu', { bienSo: '89C-112.99', tenKhach: 'A. Dũng', dienThoai: '0900000112', dongXe: 'Toyota Vios', soKm: 42_850, loaiKhach: 'bao_hiem', congTyBhId: baoViet, soHoSo: 'BV-HY-2612-045', dong: [{ loai: 'dich_vu', phuongAn: 'sua_chua', ten: 'Gò, sơn tai xe trước', dvt: 'Lần', soLuong: 1000, donGia: 4_850_000, aiTra: 'bao_hiem' }], chietKhau: 0, hieuLucNgay: 15, henXong: '2027-01-02T17:00', tepIds: [await taiAnh(page)], chia: { mucTuTra: 500_000, giamDinh: 'Anh Nam', dienThoaiGiamDinh: '0900000333', tepIds: [] } });
  await lamApi(page, '/bao-gia/gui', { id: g.id });
  const ban = (await xem(page, `/bao-gia/chi-tiet?id=${g.id}`)).cacBan.at(-1);
  await lamApi(page, '/bao-gia/duyet', { id: g.id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: '2026-12-31T08:50', henXong: '2027-01-02T17:00', tepIds: [] });
  const don = await lamApi(page, '/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay: '2026-12-31' });
  const khoan = (await xem(page, `/don-ban/chi-tiet?id=${don.id}`)).khoan as { id: number; khachId: number; con: number }[];
  await lamApi(page, '/don-ban/thu', { donBanId: don.id, dong: khoan.map((k) => (k.khachId === baoViet ? { khoanId: k.id, cach: 'ghi_no', soTien: k.con, hanTra: '2027-01-15' } : { khoanId: k.id, cach: n.tienMat, soTien: k.con })) });
  return n;
}

test.beforeEach(async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-26', '08:00');
  await taoTaiKhoan(page);
});

test('Tổng quan ngày 31/12 đúng bản vẽ, đếm két thiếu 200.000 đ, ghi phiếu cơm thợ, chốt sổ két 27.650.000 đ', async ({ page, mayChu }) => {
  await ngay31(page, mayChu);
  mayChu.datGio('2026-12-31', '17:28');
  await page.goto('/');
  await the(page, 'Doanh thu trong ngày', '9.039.000 đ3 đơn. Hôm qua 3.400.000 đ');
  await the(page, 'Tiền thu vào', '2.039.000 đ2 phiếu thu');
  await the(page, 'Tiền chi ra', '3.180.000 đ1 phiếu chi');
  await the(page, 'Khách ghi nợ hôm nay', '7.000.000 đ2 đơn chưa trả hết');
  await expect(page.getByText('Tổng quỹ hiện có174.950.000 đ')).toBeVisible();
  await expect(page.getByText('Tiền mặt trong két27.850.000 đ')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: '89C-112.99' })).toContainText(/A\. Dũng, Bảo Việt Hưng YênBảo hiểm.*4\.850\.000.*500\.000.*4\.350\.000/);
  const bieuDo = page.getByRole('group', { name: 'Doanh thu 14 ngày gần nhất' });
  await expect(bieuDo.getByRole('button')).toHaveCount(14);
  await bieuDo.getByRole('button', { name: 'Thứ Năm, 31/12: 9.039.000 đ' }).hover();
  await chup(page, 'giai-doan-7/tong-quan-ngay');

  await bam(page, 'Chốt sổ ngày này');
  await expect(page.getByRole('heading', { name: 'Chốt sổ ngày 31/12/2026' })).toBeVisible();
  for (const [m, so] of [['500.000', 40], ['200.000', 25], ['100.000', 18], ['50.000', 12], ['20.000', 10], ['10.000', 5]] as const) await o(page, `Số tờ ${m} đ`).fill(String(so));
  await expect(page.getByText('Tổng đếm được27.650.000 đ')).toBeVisible();
  await expect(page.getByText('Tồn đầu ngày25.811.000 đ')).toBeVisible();
  await expect(page.getByText('Thu tiền mặt, 2 phiếu+2.039.000 đ')).toBeVisible();
  await expect(page.getByText('Phải có trong két27.850.000 đ')).toBeVisible();
  await expect(page.getByText('Lệch so với số đếm-200.000 đ')).toBeVisible();
  await expect(page.getByText('Két thiếu 200.000 đ. Ngày 31/12 chưa có phiếu tiền cơm thợ, trong khi 3 trên 4 ngày gần đây có. Có thể đã chi mà chưa ghi sổ.')).toBeVisible();
  await chup(page, 'giai-doan-7/chot-so-lech');

  // Bấm Chốt khi còn lệch: phải ghi lý do, chọn người đếm, đúng mật khẩu.
  await bam(page, 'Chốt sổ');
  await o(page, 'Người đếm').click();
  await page.keyboard.press('Escape');
  await o(page, 'Mật khẩu chốt sổ').fill('1234');
  await bam(page, 'Chốt và khóa sổ');
  await cacLoi(page, ['Két thiếu 200.000\u00a0đ, ghi lý do']);
  await o(page, 'Lý do lệch').fill('Không rõ vì sao');
  await bam(page, 'Chốt và khóa sổ');
  await cacLoi(page, ['Mật khẩu không đúng']);
  await o(page, 'Lý do lệch').fill('');
  await o(page, 'Tiền đếm trong két').fill('');
  await cacLoi(page, ['Nhập số tiền đếm được', 'Mật khẩu không đúng']);
  await o(page, 'Tiền đếm trong két').fill('27650000');
  await chup(page, 'giai-doan-7/chot-so-loi');
  await bam(page, 'Ghi phiếu còn thiếu');
  await expect(o(page, 'Lý do chi')).toHaveValue('Tiền cơm thợ ngày 31/12');
  await bam(page, 'Ghi phiếu chi 200.000 đ');
  await expect(page.getByText('Đã lưu phiếu chi PC-006, 200.000 đ')).toBeVisible();
  await expect(page.getByText('Phải có trong két27.650.000 đ')).toBeVisible();
  await expect(page.getByText('Tổng quỹ cuối ngày174.750.000 đ')).toBeVisible();
  await expect(page.getByText('Tiền đếm trong két khớp với sổ')).toBeVisible();
  await chup(page, 'giai-doan-7/chot-so-kiem-tra');
  mayChu.datGio('2026-12-31', '17:42');
  await bam(page, 'Chốt sổ');
  await expect(page.getByText('Khớp với sổ').last()).toBeVisible();
  await o(page, 'Mật khẩu chốt sổ').fill(MK);
  await chup(page, 'giai-doan-7/chot-so-mat-khau');
  await bam(page, 'Chốt và khóa sổ');
  await expect(page.getByText('Đã chốt sổ ngày 31/12')).toBeVisible();
  await expect(page.getByText('Sổ đã chốt lúc 17:42, 31/12/2026, người chốt Nguyễn Thị Hoa')).toBeVisible();
  await the(page, 'Tiền mặt cuối ngày', '27.650.000 đKhớp với tiền đếm');

  // Ngày đã chốt: phiếu bị khóa, có chỉ đường.
  await page.goto('/quy-tien/thu-chi?phieu=9');
  await expect(page.getByText('Ngày 31/12 đã chốt sổ')).toBeVisible();
  await expect(page.getByText(/thuộc ngày đã chốt nên không sửa được/)).toBeVisible();
  await chup(page, 'giai-doan-7/phieu-ngay-da-chot');
});

test('kiểm xe còn lệch 1 xe: hiện đúng câu, bấm vào xem được chỗ lệch, vẫn chốt sổ được', async ({ page, mayChu }) => {
  await ngay31(page, mayChu);
  const xe = [['29D-560.18', 'A. Quân', '0900000518'], ['99A-402.71', 'A. Tuấn', '0900000271'], ['89A-118.36', 'C. Thảo', '0900000836'], ['30G-771.08', 'Anh Phúc', '0900000108']] as const;
  const phieu: number[] = [];
  for (const [bienSo, tenKhach, dienThoai] of xe) phieu.push((await lamApi(page, '/tiep-nhan/nhan', { bienSo, tenKhach, dienThoai, dongXe: 'Toyota Vios', soKm: 41_200 })).id);
  mayChu.datGio('2026-12-31', '17:35');
  await lamApi(page, '/xe-trong-gara/kiem', { thay: phieu.slice(0, 3), xeLa: [] });
  await page.goto('/chot-so');
  const CAU = 'Kiểm xe còn lệch 1 xe, vẫn chốt được';
  await expect(page.getByText(CAU, { exact: true })).toBeVisible();
  const khop = page.getByRole('link', { name: '3 xe khớp', exact: true });
  await expect(khop).toBeVisible();
  await expect(page.getByRole('button', { name: 'Chốt sổ', exact: true })).toBeEnabled();
  await chup(page, 'khop-ban-ve/chot-so-kiem-xe-lech');
  await khop.click();
  await expect(page.locator('.cho-lech')).toHaveCount(1);
  await expect(page.locator('.cho-lech')).toContainText('30G-771.08');

  await page.goto('/chot-so');
  await expect(page.getByText(CAU, { exact: true })).toBeVisible();
  await bam(page, 'Chốt sổ');
  await o(page, 'Tiền đếm trong két').fill('27850000');
  await o(page, 'Mật khẩu chốt sổ').fill(MK);
  await bam(page, 'Chốt và khóa sổ');
  await expect(page.getByText('Đã chốt sổ ngày 31/12')).toBeVisible();
  await expect(page.getByText('Sổ đã chốt lúc 17:35, 31/12/2026, người chốt Nguyễn Thị Hoa')).toBeVisible();
  // Chốt sổ không tự xử lý chỗ lệch.
  expect((await xem(page, '/xe-trong-gara/lan-kiem'))[0].chuaXuLy).toBe(1);
});

test('chủ gara chỉ xem sổ đã chốt, kế toán mở khóa ngày 30/12, thêm phiếu 300.000 đ rồi chốt lại', async ({ page, mayChu, context }) => {
  await ngay31(page, mayChu);
  mayChu.datGio('2026-12-31', '18:00');
  await vaiTro(page, 'chu');
  await page.goto('/so-ngay/2026-12-30');
  await expect(page.getByText('Sổ đã chốt lúc 17:35, 30/12/2026, người chốt Nguyễn Thị Hoa')).toBeVisible();
  await expect(page.getByText('Sổ đã mã hóa. Bạn xem và in được, chỉ kế toán mới sửa được.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mở khóa để sửa' })).toHaveCount(0);
  await the(page, 'Tiền mặt cuối ngày', '25.811.000 đKhớp với tiền đếm');
  await chup(page, 'giai-doan-7/so-ngay-chu-gara');
  await page.goto('/chot-so?ngay=2026-12-31');
  await expect(page.getByText('Chỉ kế toán chốt được sổ')).toBeVisible();

  await vaiTro(page, 'keToan');
  await page.goto('/so-ngay/2026-12-30');
  await expect(page.getByText('Bạn là kế toán nên có thể mở khóa để sửa.')).toBeVisible();
  await bam(page, 'Mở khóa để sửa');
  await o(page, 'Ngày cần mở').fill('27/12/2026');
  await o(page, 'Ngày cần mở').press('Enter');
  await o(page, 'Mật khẩu chốt sổ').fill('1234');
  await bam(page, 'Mở khóa');
  await cacLoi(page, ['Ghi lý do sửa']);
  await o(page, 'Lý do sửa').fill('Quên ghi phiếu chi tiền cơm thợ.');
  await bam(page, 'Mở khóa');
  await cacLoi(page, ['Ngày này chưa chốt', 'Mật khẩu không đúng']);
  await chup(page, 'giai-doan-7/mo-khoa-loi');
  await o(page, 'Ngày cần mở').fill('30/12/2026');
  await o(page, 'Ngày cần mở').press('Enter');
  await o(page, 'Mật khẩu chốt sổ').fill(MK);
  await chup(page, 'giai-doan-7/mo-khoa');
  mayChu.datGio('2026-12-31', '18:05');
  await bam(page, 'Mở khóa');
  await expect(page.getByText('Sổ ngày 30/12 đang mở để sửa')).toBeVisible();
  await expect(page.getByText('Hoa mở lúc 18:05, 31/12. Lý do: quên ghi phiếu chi tiền cơm thợ. Sửa xong bấm Chốt lại sổ.')).toBeVisible();

  mayChu.datGio('2026-12-31', '18:07');
  await bam(page, 'Phiếu chi');
  await o(page, 'Số tiền').fill('300000');
  await chon(page, 'Nhóm chi', 'Ăn uống');
  await o(page, 'Lý do chi').fill('Tiền cơm thợ ngày 30/12');
  await bam(page, 'Ghi phiếu chi 300.000 đ');
  await the(page, 'Tiền chi ra', '750.000 đ2 phiếu chi, trước khi sửa 450.000 đ');
  await the(page, 'Tiền mặt cuối ngày', '25.511.000 đTrước khi sửa 25.811.000 đ');
  await expect(page.getByRole('row').filter({ hasText: 'Mới thêm' })).toContainText('Tiền cơm thợ ngày 30/12');
  await expect(page.getByRole('row').filter({ hasText: 'Thêm phiếu chi PC-006' })).toContainText('Tiền chi 450.000 thành 750.000 đ');
  await expect(page.getByRole('row').filter({ hasText: 'Mở khóa sổ' })).toContainText('Lý do: Quên ghi phiếu chi tiền cơm thợ.');
  await chup(page, 'giai-doan-7/dang-sua');
  await bam(page, 'Chốt lại sổ');
  await o(page, 'Mật khẩu chốt sổ').fill(MK);
  await chup(page, 'giai-doan-7/chot-lai');
  await hop(page).getByRole('button', { name: 'Chốt lại sổ' }).click();
  await expect(page.getByText('Đã chốt lại sổ ngày 30/12')).toBeVisible();
  await the(page, 'Tiền mặt cuối ngày', '25.511.000 đĐếm hôm chốt 25.811.000 đ');
  const [giay] = await Promise.all([context.waitForEvent('page'), bam(page, 'In sổ ngày')]);
  await expect(giay.getByText('Đã chốt lúc 18:07, 31/12, người chốt Nguyễn Thị Hoa, đã sửa 1 lần')).toBeVisible();
  await expect(giay.getByRole('row').filter({ hasText: 'Tổng 1 đơn' })).toContainText('3.400.000');
  await chup(giay, 'giai-doan-7/in-so-ngay');
  await giay.close();
  await page.goto('/?xem=thang&thang=2026-12');
  await expect(page.getByRole('row').filter({ hasText: '30/12/2026' })).toContainText('sửa 1 lần');
});

test('Tổng quan theo tháng, năm, bộ lọc: các màn ra cùng một số, in và xuất Excel', async ({ page, mayChu, context }) => {
  await ngay31(page, mayChu);
  await page.goto('/');
  await page.getByText('Tháng', { exact: true }).click();
  await the(page, 'Doanh thu tháng 12', '12.439.000 đTháng 11 chưa có số');
  await expect(page.getByText(/Đã chốt 4 trên 27 ngày làm việc/)).toBeVisible();
  const hang = (ten: string) => page.getByRole('row').filter({ hasText: ten });
  await expect(hang('31/12/2026')).toContainText(/3.*9\.039\.000.*2\.039\.000.*3\.180\.000.*Chưa chốt sổ.*Chốt sổ/);
  await expect(hang('30/12/2026')).toContainText(/1.*3\.400\.000.*Đã chốt sổ.*17:35.*Xem sổ/);
  await chup(page, 'giai-doan-7/tong-quan-thang');
  await chon(page, 'Lọc trạng thái sổ', 'Đã chốt sổ');
  await expect(page.locator('tbody tr.ant-table-row')).toHaveCount(4);
  await page.getByRole('group', { name: 'Doanh thu từng ngày trong tháng' }).getByRole('button', { name: /30\/12/ }).click();
  await the(page, 'Doanh thu trong ngày', '3.400.000 đ1 đơn');
  // Lịch có hình khóa ở ngày đã chốt.
  await page.getByLabel('Chọn ngày xem').click();
  await expect(page.locator('.o-lich').filter({ hasText: /^30$/ }).getByLabel('Đã chốt sổ')).toBeVisible();
  await expect(page.locator('.o-lich .khoa')).toHaveCount(4);
  await chup(page, 'giai-doan-7/chon-ngay');
  await page.keyboard.press('Escape');

  await page.getByText('Năm', { exact: true }).click();
  await the(page, 'Doanh thu năm 2026', '12.439.000 đ1 tháng');
  await expect(hang('Tháng 12/2026')).toContainText(/12\.439\.000.*0 đ.*12\.439\.000.*Chưa có số/);
  await chup(page, 'giai-doan-7/tong-quan-nam');

  await page.getByText('Khoảng ngày', { exact: true }).click();
  await chon(page, 'Lọc khách', 'Bảo hiểm');
  await chon(page, 'Lọc cách trả tiền', 'Còn nợ');
  await expect(page.getByText('Đang lọc: khách bảo hiểm, còn nợ')).toBeVisible();
  await the(page, 'Doanh thu theo bộ lọc', '4.850.000 đ1 đơn');
  await the(page, 'Còn nợ', '4.350.000 đ1 đơn');
  await expect(page.locator('tbody tr.ant-table-row')).toHaveCount(1);
  await chup(page, 'giai-doan-7/bo-loc');
  const [giay] = await Promise.all([context.waitForEvent('page'), bam(page, 'In')]);
  await expect(giay.getByText('Dịch vụ và phụ tùng, Bảo hiểm, Còn nợ')).toBeVisible();
  await chup(giay, 'giai-doan-7/in-don-loc');
  await giay.close();
  await bam(page, 'Bỏ lọc');
  await the(page, 'Doanh thu theo bộ lọc', '12.439.000 đ4 đơn');

  await page.getByRole('navigation').locator('..').getByRole('button', { name: 'Xuất Excel' }).click();
  await o(page, 'Từ ngày').fill('31/12/2026');
  await o(page, 'Từ ngày').press('Tab');
  await o(page, 'Đến ngày').fill('01/12/2026');
  await o(page, 'Đến ngày').press('Tab');
  await bam(page, 'Xuất file');
  await cacLoi(page, ['Chọn ít nhất 1 phần', 'Trước ngày bắt đầu 31/12/2026', 'Chọn Có hoặc Không']);
  await chup(page, 'giai-doan-7/xuat-excel-loi');
  await o(page, 'Từ ngày').fill('01/12/2026');
  await o(page, 'Từ ngày').press('Tab');
  await o(page, 'Đến ngày').fill('31/12/2026');
  await o(page, 'Đến ngày').press('Tab');
  await hop(page).getByText('Chọn tất cả').click();
  await chon(page, 'Cột giá vốn và lãi', 'Không');
  await expect(hop(page)).toContainText('Số trang trong file6');
  await expect(hop(page)).toContainText('GaraPro_12-2026.xlsx');
  await chup(page, 'giai-doan-7/xuat-excel');
  const [tep] = await Promise.all([page.waitForEvent('download'), bam(page, 'Xuất file')]);
  expect(tep.suggestedFilename()).toBe('GaraPro_12-2026.xlsx');
});

test('báo cáo lãi lỗ, thu chi, kiểm tra sổ sách', async ({ page, mayChu, context }) => {
  await ngay31(page, mayChu);
  await page.goto('/bao-cao');
  await the(page, 'Lợi nhuận ròng', '8.209.000 đ');
  await expect(page.getByRole('row').filter({ hasText: 'Tổng doanh thu' })).toContainText('12.439.000');
  await expect(page.getByRole('row').filter({ hasText: 'Chi phí vận hành' })).toContainText('-4.230.000');
  await expect(page.getByText('Cần chú ý: 7.000.000 đ khách còn nợ đã tính vào doanh thu nhưng chưa thu được tiền.')).toBeVisible();
  await chup(page, 'giai-doan-7/bao-cao-lai-lo');
  const [giay] = await Promise.all([context.waitForEvent('page'), bam(page, 'In báo cáo')]);
  await expect(giay.getByRole('row').filter({ hasText: 'Lợi nhuận ròng' })).toContainText('8.209.000');
  await chup(giay, 'giai-doan-7/in-lai-lo');
  await giay.goto('/in/bao-cao-thu-chi/2026-12');
  await expect(giay.getByText('Cuối tháng').locator('..')).toContainText('174.950.000 đ');
  await giay.close();

  await page.getByRole('tab', { name: 'Thu chi' }).click();
  await the(page, 'Tổng thu', '5.439.000 đ');
  await the(page, 'Tổng chi', '4.230.000 đ');
  await the(page, 'Cuối tháng', '174.950.000 đ');
  await expect(page.getByText('Đầu tháng cộng thu trừ chi không bằng cuối tháng')).toHaveCount(0);
  await chup(page, 'giai-doan-7/bao-cao-thu-chi');
  await page.getByRole('link', { name: 'Ăn uống' }).click();
  await expect(page.getByRole('heading', { name: 'Sổ thu chi' })).toBeVisible();
  await expect(page.locator('tbody tr.ant-table-row')).toHaveCount(3);

  await page.goto('/bao-cao/kiem-tra');
  await the(page, 'Đã kiểm tra', '9 mục');
  await the(page, 'Cần xử lý', '0 mục');
  await expect(page.getByRole('row').filter({ hasText: 'Sổ các ngày đã chốt' })).toContainText('4 ngày, đúng như lúc chốt');
  await expect(page.getByRole('row').filter({ hasText: 'Phải thu và đơn ghi nợ' })).toContainText('Khớp');
  await chup(page, 'giai-doan-7/kiem-tra-so');
});

test('đặt mật khẩu chốt sổ, quên thì lấy lại bằng mã Gmail', async ({ page, mayChu }) => {
  mayChu.datGio('2026-12-31', '18:02');
  await vaiTro(page, 'keToan');
  await page.goto('/cai-dat/chot-so');
  await expect(page.getByText('Chưa đặt, chưa chốt sổ được')).toBeVisible();
  await bam(page, 'Đặt mật khẩu chốt sổ');
  await o(page, 'Mật khẩu mới').fill('1234');
  await o(page, 'Nhập lại mật khẩu').fill('12345');
  await o(page, 'Gmail nhận mã khi quên mật khẩu').fill('hoa.gmail.com');
  await bam(page, 'Lưu mật khẩu');
  await cacLoi(page, ['Cần ít nhất 8 ký tự', 'Không giống ô bên trên', 'Thiếu dấu @. Ví dụ: ten@gmail.com']);
  await chup(page, 'giai-doan-7/dat-mat-khau-loi');
  await o(page, 'Mật khẩu mới').fill(MK);
  await o(page, 'Nhập lại mật khẩu').fill(MK);
  await o(page, 'Gmail nhận mã khi quên mật khẩu').fill('hoa.ke.toan@example.com');
  await expect(page.getByText('Gmail đã đăng ký')).toBeVisible();
  await chup(page, 'giai-doan-7/dat-mat-khau');
  await bam(page, 'Lưu mật khẩu');
  await expect(page.getByText('Đã đặt mật khẩu chốt sổ')).toBeVisible();

  await bam(page, 'Quên hoặc đổi mật khẩu');
  await expect(page.getByRole('button', { name: 'Đổi mật khẩu', exact: true })).toBeDisabled();
  await bam(page, 'Gửi mã');
  await expect(page.getByText('Đã gửi mã lúc 18:02. Mã dùng một lần, hết hạn sau 10 phút.')).toBeVisible();
  const ma = /\d{6}/.exec(mayChu.thuCuoi().noiDung)?.[0] as string;
  await o(page, 'Mã trong thư').fill(ma.slice(0, 5));
  await o(page, 'Mật khẩu mới').fill('1234');
  await o(page, 'Nhập lại mật khẩu').fill('12345');
  await bam(page, 'Đổi mật khẩu');
  await cacLoi(page, ['Mã có 6 số', 'Cần ít nhất 8 ký tự', 'Không giống ô Mật khẩu mới']);
  await chup(page, 'giai-doan-7/quen-mat-khau-loi');
  await o(page, 'Mã trong thư').fill(ma);
  await o(page, 'Mật khẩu mới').fill('mat-khau-chot-moi');
  await o(page, 'Nhập lại mật khẩu').fill('mat-khau-chot-moi');
  await chup(page, 'giai-doan-7/quen-mat-khau');
  await bam(page, 'Đổi mật khẩu');
  await expect(page.getByText('Đã đổi mật khẩu chốt sổ')).toBeVisible();
  // Chủ gara chỉ xem được tình trạng.
  await vaiTro(page, 'chu');
  await page.goto('/cai-dat/chot-so');
  await expect(page.getByText(/Đã đặt lúc 31\/12, 18:02/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Quên hoặc đổi mật khẩu' })).toHaveCount(0);
  await chup(page, 'giai-doan-7/cai-dat-chot-so');
});

test('màn hình điện thoại: các màn chính không tràn ngang, bấm được cột biểu đồ', async ({ page, mayChu }) => {
  await ngay31(page, mayChu);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [duong, ten] of [['/', 'Tổng quan'], ['/?xem=thang', 'Tổng quan'], ['/chot-so', 'Chốt sổ ngày 31/12/2026'], ['/so-ngay/2026-12-30', 'Sổ ngày 30/12/2026'], ['/bao-cao', 'Báo cáo lãi lỗ'], ['/bao-cao/thu-chi', 'Báo cáo thu chi'], ['/bang-luong', 'Bảng lương'], ['/cham-cong', 'Chấm công']] as const) {
    await page.goto(duong);
    await expect(page.getByRole('heading', { name: ten })).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), duong).toBeLessThanOrEqual(0);
    if (duong === '/' || duong === '/chot-so') await chup(page, `giai-doan-7/dien-thoai-${duong === '/' ? 'tong-quan' : 'chot-so'}`);
  }
  await page.goto('/');
  await page.getByRole('group', { name: 'Doanh thu 14 ngày gần nhất' }).getByRole('button', { name: /30\/12/ }).click();
  await the(page, 'Doanh thu trong ngày', '3.400.000 đ1 đơn');
});

test('đến 17:30 thì nhắc kế toán chốt sổ, chuông có đủ việc cần làm', async ({ page, mayChu }) => {
  await den30(page, mayChu);
  mayChu.datGio('2026-12-31', '17:29');
  await vaiTro(page, 'keToan');
  await page.goto('/kho');
  await expect(page.getByRole('heading', { name: 'Kho' })).toBeVisible();
  await expect(page.getByText('Đến giờ chốt sổ hôm nay')).toHaveCount(0);
  mayChu.datGio('2026-12-31', '17:30');
  await page.reload();
  await expect(page.getByText('Đã 17:30. Đếm két và chốt trước khi về.')).toBeVisible();
  await chup(page, 'giai-doan-7/den-gio-chot');
  await page.getByRole('button', { name: 'Thông báo' }).click();
  await expect(page.getByRole('tooltip')).toContainText('Đến giờ chốt sổ hôm nay');
  await page.getByRole('tooltip').getByRole('button', { name: 'Chốt sổ' }).click();
  await expect(page.getByRole('heading', { name: 'Chốt sổ ngày 31/12/2026' })).toBeVisible();
  // Chủ gara không bị hiện lời nhắc chốt sổ, vì không chốt được.
  await vaiTro(page, 'chu');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/kho');
  await expect(page.getByRole('heading', { name: 'Kho' })).toBeVisible();
  await expect(page.getByText('Đã 17:30. Đếm két và chốt trước khi về.')).toHaveCount(0);
});
