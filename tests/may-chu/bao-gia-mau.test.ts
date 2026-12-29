import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { tonKho } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { kiemTraSo } from '../../apps/server/src/nghiepVu/kiemTraSo.ts';
import { tongKy } from '../../apps/server/src/nghiepVu/soLieu.ts';
import { type Ban, cong, hang, taoBan } from './ban.ts';

let m: Ban;
beforeEach(async () => { m = await taoBan('2026-12-20T09:00:00+07:00'); });
afterEach(() => m.t.dong());

type D = Record<string, unknown>;
const viec = (ten: string, phuongAn: string, dvt: string, soLuong: number, donGia: number, tc: D = {}): D => cong(ten, donGia, { phuongAn, dvt, soLuong: soLuong * 1000, ...tc });
/** Đúng 11 dòng của tờ báo giá mẫu docs/man-hinh/mau-bao-gia.png. */
export const TO_MAU: D[] = [
  viec('Dầu máy', 'thay_the', 'Lít', 4, 160_000, { xuatXu: 'Total' }), viec('Bi may ơ trước lái', 'thay_the', 'Cái', 1, 750_000, { xuatXu: 'Nhật Bản' }), viec('Chụp bụi láp trong', 'thay_the', 'Cái', 2, 170_000, { xuatXu: 'Nhật Bản' }),
  viec('Chụp bụi láp ngoài', 'thay_the', 'Cái', 2, 170_000, { xuatXu: 'Nhật Bản' }), viec('Má phanh sau', 'thay_the', 'Bộ', 1, 1_350_000, { xuatXu: 'Toyota' }), viec('Lốp', 'thay_the', 'Quả', 4, 2_450_000, { xuatXu: 'Michelin' }),
  viec('Chắn bùn lòng dè trước lái', 'thay_the', 'Cái', 1, 400_000, { xuatXu: 'Nhật Bản' }), viec('Chắn bùn gầm máy giữa', 'thay_the', 'Cái', 1, 400_000, { xuatXu: 'Nhật Bản' }), viec('Láng đĩa phanh sau', 'sua_chua', 'Cái', 2, 150_000),
  viec('Công thợ', 'sua_chua', 'Công', 1, 400_000), viec('Sơn quây xe (Khuyến mãi miễn phí)', 'son_go', 'Xe', 1, 8_000_000, { mienPhi: true }),
];
const inBg = (id: number) => m.xem(`/in/bao-gia?id=${id}`);
const khop = () => expect(kiemTraSo(m.t.db, m.homNay()).filter((x) => !x.khop)).toEqual([]);

it('báo giá 11 dòng như ảnh mẫu, dòng cuối miễn phí 8.000.000 đ: tổng 14.720.000 đ, bản in đủ phương án, xuất xứ, hiệu lực 15 ngày', async () => {
  for (const so of ['BG-261220-01', 'BG-261220-02', 'BG-261220-03']) expect((await m.lap([cong('Bảo dưỡng định kỳ', 870_000)])).so).toBe(so);
  expect((await m.xem('/so-tiep')).BG).toBe('BG-261220-04');
  const g = await m.lap(TO_MAU);
  expect(g).toMatchObject({ so: 'BG-261220-04', tong: 14_720_000 });
  const t = await inBg(g.id);
  expect(t).toMatchObject({ so: 'BG-261220-04', ngay: '2026-12-20', hieuLucNgay: 15, diaChi: null, tinhTrang: null, soKhung: null, baoHiem: null, tien: { tienHang: 14_720_000, chietKhau: 0, tong: 14_720_000 } });
  expect(t.dong).toHaveLength(11);
  expect(t.dong[0]).toMatchObject({ ten: 'Dầu máy', phuongAn: 'thay_the', xuatXu: 'Total', dvt: 'Lít', soLuong: 4000, donGia: 160_000, thanhTien: 640_000 });
  expect(t.dong[10]).toMatchObject({ phuongAn: 'son_go', donGia: 8_000_000, mienPhi: true, thanhTien: 0 });
  // Bản đưa khách không có giá vốn, tồn kho, ghi chú nội bộ.
  expect(JSON.stringify(t)).not.toMatch(/giaVon|"ton"|ghiChuNoiBo/);
  expect((await m.bg(g.id)).baoGia.hieuLuc).toBe('2027-01-04');
  khop();
});

it('sang ngày khác thì số báo giá đếm lại từ 01, báo giá sau không trùng số', async () => {
  await m.lap([cong('Bảo dưỡng định kỳ', 870_000)]);
  await m.quaNgay('2026-12-21');
  expect([(await m.lap([cong('Bảo dưỡng định kỳ', 870_000)])).so, (await m.lap([cong('Bảo dưỡng định kỳ', 870_000)])).so]).toEqual(['BG-261221-01', 'BG-261221-02']);
  khop();
});

it('phiếu cũ giữ số BG-142, báo giá mới không đụng vào số cũ', async () => {
  const cu = await m.lap([cong('Bảo dưỡng định kỳ', 870_000)]);
  m.t.db.update(b.baoGia).set({ so: 'BG-142' }).where(eq(b.baoGia.id, cu.id)).run();
  expect((await m.lap([cong('Bảo dưỡng định kỳ', 870_000)])).so).toBe('BG-261220-01');
  expect((await m.bg(cu.id)).so).toBe('BG-142');
});

it('phương án bắt buộc, hiệu lực từ 1 ngày, gọi thẳng API cũng bị chặn', async () => {
  expect(await m.loi('/bao-gia/luu', m.baoGia([cong('Gò nắn tai xe', 900_000, { phuongAn: null }), cong('Sơn tai xe', 900_000)], { hieuLucNgay: 0 }))).toEqual({ 'dong.0.phuongAn': 'Chọn phương án', hieuLucNgay: 'Từ 1 ngày trở lên' });
  const g = await m.lap([cong('Gò nắn tai xe', 900_000)]);
  await m.duyet(g.id);
  expect(await m.loi('/bao-gia/phat-sinh', { id: g.id, dong: [cong('Thay giá đỡ cản', 450_000, { phuongAn: undefined })], nguoiPhatHienId: m.tho, henXong: '2027-01-05T17:00', moTa: 'Tháo cản mới thấy gãy giá đỡ', tepIds: [] })).toEqual({ 'dong.0.phuongAn': 'Chọn phương án' });
});

it('phụ tùng miễn phí: kho vẫn trừ, không vào đơn bán, công nợ, doanh thu; trả lại thì không hoàn tiền', async () => {
  const { t, s } = m;
  const [canTruoc, denTruoc] = [tonKho(t.db, s.h.can), tonKho(t.db, s.h.den)];
  const g = await m.lap([hang(s.h.can, 1_800_000), hang(s.h.den, 950_000, { mienPhi: true }), cong('Sơn tai xe', 1_200_000, { phuongAn: 'son_go', mienPhi: true })], { chietKhau: 1000 });
  expect(g.tong).toBe(1_620_000);
  await m.duyet(g.id);
  const o = await m.taoDon(g.id);
  expect(o.tong).toBe(1_620_000);
  expect([tonKho(t.db, s.h.can), tonKho(t.db, s.h.den)]).toEqual([canTruoc - 1000, denTruoc - 1000]);
  const d = await m.don(o.id);
  expect(d).toMatchObject({ tong: 1_620_000, conNo: 1_620_000 });
  expect(d.dong.map((x: D) => [x['mienPhi'], x['donGia'], x['thanhTien']])).toEqual([[false, 1_800_000, 1_800_000], [true, 950_000, 0], [true, 1_200_000, 0]]);
  expect(tongKy(t.db, '2026-12-20', '2026-12-20')).toMatchObject({ doanhThu: 1_620_000, phuTung: 1_620_000, dichVu: 0 });
  khop();

  await m.lam('/don-ban/thu', { donBanId: o.id, dong: [{ khoanId: d.khoan[0].id, cach: s.q.tienMat, soTien: 1_620_000 }] });
  const den = d.dong[1].id as number;
  await m.lam('/don-ban/tra-hang', { donBanId: o.id, dong: [{ id: den, soLuong: 1000, tinhTrang: 'dung_duoc' }], lyDo: 'Khách không cần nữa', cachXuLy: 'hoan_tien', quyId: s.q.tienMat, maGiaoDich: null, nccId: null, tepIds: [] });
  expect(tonKho(t.db, s.h.den)).toBe(denTruoc);
  expect((await m.don(o.id)).traHang[0]).toMatchObject({ soTien: 0 });
  khop();
});

it('tặng món thấp hơn giá vốn không phải xin duyệt, bán dưới giá vốn thì vẫn phải xin', async () => {
  const den = m.s.h.den;
  expect((await m.t.goi('ke_toan', '/bao-gia/luu', m.baoGia([hang(den, 100_000, { mienPhi: true })]))).ma).toBe(200);
  expect((await m.t.goi('ke_toan', '/bao-gia/luu', m.baoGia([hang(den, 100_000)]))).ma).toBe(409);
});

it('khách bảo hiểm: dòng miễn phí không tính cho bên nào', async () => {
  const g = await m.lap([cong('Gò nắn tai xe', 900_000, { aiTra: 'bao_hiem' }), cong('Sơn quây xe', 8_000_000, { phuongAn: 'son_go', aiTra: 'bao_hiem', mienPhi: true }), cong('Cân chỉnh đèn', 350_000, { aiTra: 'khach' })],
    { loaiKhach: 'bao_hiem', congTyBhId: m.s.k.baoViet, soHoSo: 'BV-HY-2612-045', chia: { mucTuTra: 200_000, giamDinh: null, dienThoaiGiamDinh: null, tepIds: [] } });
  expect(g.tong).toBe(1_250_000);
  expect(await inBg(g.id)).toMatchObject({ baoHiem: 'Bảo Việt Hưng Yên', chia: { baoHiem: 700_000, khach: 550_000 } });
});

it('xuất xứ nhớ theo mặt hàng, để trống lần sau thì vẫn nhớ', async () => {
  const xuatXu = async () => (await m.xem('/danh-muc')).matHang.find((x: { id: number }) => x.id === m.s.h.can).xuatXu;
  expect(await xuatXu()).toBeNull();
  await m.lap([hang(m.s.h.can, 1_800_000, { xuatXu: 'Toyota' })]);
  expect(await xuatXu()).toBe('Toyota');
  await m.lap([hang(m.s.h.can, 1_800_000, { xuatXu: '' })]);
  expect(await xuatXu()).toBe('Toyota');
});

it('địa chỉ và tình trạng xe chỉ nằm trên báo giá, hồ sơ khách và xe không đổi', async () => {
  const dau = await m.lap([cong('Bảo dưỡng định kỳ', 870_000)]);
  const { xeId, khachId } = (await m.bg(dau.id)).baoGia;
  const hoSo = () => [m.t.db.select().from(b.xe).where(eq(b.xe.id, xeId)).get(), m.t.db.select().from(b.khach).where(eq(b.khach.id, khachId)).get()];
  const truoc = hoSo();
  const g = await m.lap([cong('Bảo dưỡng định kỳ', 870_000)], { diaChi: 'Thôn Đông, xã Ân Thi', tinhTrang: 'Va chạm phía trước bên lái' });
  expect(await inBg(g.id)).toMatchObject({ diaChi: 'Thôn Đông, xã Ân Thi', tinhTrang: 'Va chạm phía trước bên lái' });
  expect(hoSo()).toEqual(truoc);
});

it('không còn giảm từng dòng: gửi thẳng API bị bỏ qua, phiếu cũ có sẵn thì sửa bản mới vẫn giữ số tiền', async () => {
  const g = await m.lap([cong('Bảo dưỡng định kỳ', 1_000_000, { giam: 1000 })]);
  expect(g.tong).toBe(1_000_000);
  m.t.db.update(b.baoGiaDong).set({ giam: 1000 }).run();
  await m.lam('/bao-gia/gui', { id: g.id });
  const cu = (await m.bg(g.id)).cacBan[0];
  expect(cu.tien.tong).toBe(900_000);
  const kq = await m.lam('/bao-gia/ban-moi', { id: g.id, dong: [...cu.dong.map((d: D) => ({ ...d, gocId: d['id'] })), cong('Rửa khoang máy', 200_000, { giam: 5000 })], chietKhau: 0, lyDo: 'Khách đổi hạng mục' });
  expect(kq.tong).toBe(1_100_000);
});

it('cả phiếu miễn phí thì đơn 0 đ, sổ vẫn khớp', async () => {
  const g = await m.lap([cong('Sơn quây xe', 8_000_000, { phuongAn: 'son_go', mienPhi: true })]);
  expect(g.tong).toBe(0);
  await m.duyet(g.id);
  expect((await m.taoDon(g.id)).tong).toBe(0);
  khop();
});
