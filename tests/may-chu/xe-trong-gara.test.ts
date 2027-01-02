import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { type Ban, cong, hang, taoBan } from './ban.ts';

let m: Ban;
beforeEach(async () => void (m = await taoBan()));
afterEach(() => m.t.dong());

let soXe = 0;
/** Một xe mới vào gara, mỗi xe một biển số, một chủ. */
async function nhan(ten = 'A. Quân') {
  soXe += 1;
  const so = String(soXe).padStart(3, '0');
  const x = { bienSo: `29D-1${so[0]}${so[1]}.${so[2]}0`, dongXe: 'Hyundai Accent', tenKhach: `${ten} ${so}`, dienThoai: `0900001${so}`, soKm: 61_200 };
  const { id } = await m.lam('/tiep-nhan/nhan', x);
  return { id: id as number, ...x };
}
const ra = (id: number) => m.lam('/xe-trong-gara/khong-sua', { tiepNhanId: id });
const loiRa = async (duong: string, dl: unknown) => (await m.t.goi('ke_toan', duong, dl)).nd.thongBao;
const so = () => m.xem('/xe-trong-gara/so');
const choRa = (id: number) => m.xem(`/xe-trong-gara/cho-ra?id=${id}`);
/** Xe A. Dũng vào gara, khách duyệt một việc. */
async function dungDaDuyet() {
  const tn = await m.lam('/tiep-nhan/nhan', { bienSo: '89C-112.99', dongXe: 'Toyota Vios', tenKhach: 'A. Dũng', dienThoai: '0900000112', soKm: 42_850 });
  const g = await m.lap([cong('Sơn tai xe trước', 1_200_000)]);
  await m.duyet(g.id);
  return { tn: tn.id as number, bg: g.id };
}
const thu = async (donId: number, cach: number | 'ghi_no', soTien: number, hanTra?: string) => {
  const k = (await m.don(donId)).khoan[0];
  return m.lam('/don-ban/thu', { donBanId: donId, dong: [{ khoanId: k.id, cach, soTien, hanTra }] });
};
const giao = (donBanId: number, tc: object = {}) => ({ donBanId, nguoiNhan: 'A. Dũng', soKm: 42_855, luc: `${m.homNay()}T00:20`, phuTungCu: 'tra_khach', ...tc });

describe('Còn trong gara', () => {
  it('hôm qua còn 6 xe, hôm nay vào 2, ra 3 thì còn 5', async () => {
    const cu = [];
    for (let i = 0; i < 6; i++) cu.push(await nhan());
    await m.quaNgay('2026-12-31', '08:10');
    const moi = await nhan('A. Thắng');
    m.t.datGio('2026-12-31', '08:40');
    await nhan('C. Lan');
    m.t.datGio('2026-12-31', '16:35');
    await ra(moi.id);
    await ra((cu[0] as { id: number }).id);
    await ra((cu[1] as { id: number }).id);
    expect(await so()).toMatchObject({ con: 5, raTam: 0, ngoaiBai: 5, vao: 2, vaoLuc: ['08:10', '08:40'], ra: 3 });
    const nay = await m.xem('/xe-trong-gara/ngay?ngay=2026-12-31');
    expect(nay).toMatchObject({ dau: 6, vao: 2, ra: 3, con: 5 });
    expect(nay.xeVao.map((x: { bienSo: string; raLuc: number | null }) => [x.bienSo, x.raLuc !== null])).toContainEqual([moi.bienSo, true]);
    expect(nay.xeRa).toHaveLength(3);
    expect(nay.xeRa[0]).toMatchObject({ lyDo: 'Khách không sửa nữa', don: null, conNo: 0 });
    expect(await m.xem('/xe-trong-gara/ngay?ngay=2026-12-30')).toMatchObject({ dau: 0, vao: 6, ra: 0, con: 6 });
    expect(await m.xem('/xe-trong-gara')).toHaveLength(5);
  });

  it('tìm một xe thì thấy mọi lần vào ra', async () => {
    const x = await nhan('A. Hùng');
    await ra(x.id);
    const { bienSo, dongXe, tenKhach, dienThoai, soKm } = x;
    await m.quaNgay('2026-12-31');
    await m.lam('/tiep-nhan/nhan', { bienSo, dongXe, tenKhach, dienThoai, soKm });
    const kq = await m.xem(`/xe-trong-gara/tim?tim=${encodeURIComponent(bienSo.toLowerCase())}`);
    expect([kq.xeVao.length, kq.xeRa.length]).toEqual([2, 1]);
  });
});

describe('Cho xe ra: máy chủ chặn khi chưa tính tiền', () => {
  it('khách đã duyệt mà chưa có đơn: không cho ra bằng cách nào, trừ ra tạm', async () => {
    const { tn, bg } = await dungDaDuyet();
    expect(await choRa(tn)).toMatchObject({ tinhTrang: 'da_duyet', baoGia: { id: bg, tong: 1_200_000 }, don: null, raTam: null });
    expect(await loiRa('/xe-trong-gara/khong-sua', { tiepNhanId: tn })).toBe('Lập đơn bán trước. Khách đổi ý thì hủy báo giá.');
    expect(await loiRa('/xe-trong-gara/giao-bao-hanh', { tiepNhanId: tn, nguoiNhan: 'A. Dũng', soKm: 42_855, luc: '2026-12-30T08:00' })).toBe('Lập đơn bán trước. Khách đổi ý thì hủy báo giá.');
    expect((await m.t.goi('ke_toan', '/tiep-nhan/tra-xe', { id: tn, lyDo: 'Khách không sửa nữa' })).ma).toBe(404);
    expect(await so()).toMatchObject({ con: 1, ra: 0 });
    // Khách đổi ý thì hủy báo giá, sau đó xe ra được.
    await m.lam('/bao-gia/huy', { id: bg, lyDo: 'Khách không làm nữa' });
    await ra(tn);
    expect(await so()).toMatchObject({ con: 0, ra: 1 });
  });

  it('khách từ chối báo giá: xe còn trong gara thì báo giá biết phiếu đang mở, cho ra rồi thì hết. Kho, quỹ, công nợ không đổi', async () => {
    const xe = { bienSo: '89C-112.99', dongXe: 'Toyota Vios', tenKhach: 'A. Dũng', dienThoai: '0900000112', soKm: 42_850 };
    const phieuMo = async (id: number) => (await m.xem(`/bao-gia/chi-tiet?id=${id}`)).phieuMo;
    // Báo giá lập qua điện thoại, xe vào sau.
    const g = await m.lap([cong('Sơn tai xe trước', 1_200_000), hang(m.s.h.den, 950_000)]);
    await m.lam('/bao-gia/gui', { id: g.id });
    expect(await phieuMo(g.id)).toBeNull();
    const cu = (await m.lam('/tiep-nhan/nhan', xe)).id;
    expect(await phieuMo(g.id)).toBe(cu);
    const truoc = m.s.chup();
    await m.lam('/bao-gia/tu-choi', { id: g.id, lyDo: 'Giá cao' });
    expect(await choRa(cu)).toMatchObject({ khongSua: null });
    await ra(cu);
    expect(m.s.chup()).toEqual(truoc);
    expect(await phieuMo(g.id)).toBeNull();
    // Báo giá của lần vào đã xong thì không nhận nhầm phiếu của lần vào sau.
    await m.quaNgay('2026-12-31');
    const sau = (await m.lam('/tiep-nhan/nhan', xe)).id;
    const g2 = await m.lap([cong('Sơn tai xe trước', 1_100_000)]);
    await m.lam('/bao-gia/gui', { id: g2.id });
    await m.lam('/bao-gia/tu-choi', { id: g2.id, lyDo: 'Giá cao' });
    expect(await phieuMo(g2.id)).toBe(sau);
    await ra(sau);
    await m.quaNgay('2027-01-02');
    await m.lam('/tiep-nhan/nhan', xe);
    expect(await phieuMo(g2.id)).toBeNull();
  });

  it('đã xuất phụ tùng cho xe mà chưa có đơn: phải trả lại kho mới cho ra', async () => {
    const x = await nhan();
    const xeId = (await m.xem('/xe-trong-gara'))[0].xeId;
    const { id } = await m.lam('/kho/xuat', { nguoiNhanId: m.tho, dungCho: `xe:${xeId}`, ngay: m.homNay(), dong: [{ matHangId: m.s.h.ba, soLuong: 1000 }] });
    expect(await choRa(x.id)).toMatchObject({ tinhTrang: 'da_xuat', soMon: 1 });
    expect(await loiRa('/xe-trong-gara/khong-sua', { tiepNhanId: x.id })).toBe('Chỉ chọn được khi khách chưa duyệt báo giá và chưa xuất phụ tùng.');
    const dongId = m.t.db.select().from(b.xuatKhoDong).all()[0]?.id;
    await m.lam('/kho/tra-lai', { xuatKhoId: id, dongId, soLuong: 1000, tinhTrang: 'dung_duoc', nguoiTraId: m.tho });
    await ra(x.id);
    expect(await so()).toMatchObject({ con: 0 });
  });

  it('có đơn chưa thu thì chưa giao, thu xong thì giao được, giao rồi không cho ra lần nữa', async () => {
    const { tn, bg } = await dungDaDuyet();
    const o = await m.taoDon(bg);
    expect(await choRa(tn)).toMatchObject({ tinhTrang: 'cho_thu', don: { id: o.id, tong: 1_200_000, daThu: 0 }, giao: 'Thu tiền, hoặc ghi nợ có hạn trả rồi mới giao xe.', khongSua: 'Đơn đã lập. Muốn bỏ thì hủy đơn trước.' });
    expect((await m.loi('/don-ban/giao-xe', giao(o.id))).thanhToan).toBeTruthy();
    expect(await loiRa('/xe-trong-gara/khong-sua', { tiepNhanId: tn })).toBe('Đơn đã lập. Muốn bỏ thì hủy đơn trước.');
    m.t.troi(60_000);
    await thu(o.id, 'ghi_no', 1_200_000, '2027-01-15');
    expect(await choRa(tn)).toMatchObject({ tinhTrang: 'giao_duoc', giao: null, don: { no: [{ ten: 'A. Dũng', con: 1_200_000, hanTra: '2027-01-15' }] } });
    m.t.troi(60_000);
    await m.lam('/don-ban/giao-xe', giao(o.id, { luc: '2026-12-30T09:02' }));
    expect(await so()).toMatchObject({ con: 0, vao: 1, ra: 1, chuaTra: { tien: 1_200_000, don: 1, xe: 1 } });
    expect(await loiRa('/xe-trong-gara/khong-sua', { tiepNhanId: tn })).toBe('Xe đã ra rồi.');
    expect((await m.xem('/xe-trong-gara/ngay?ngay=2026-12-30')).xeRa[0]).toMatchObject({ lyDo: 'Giao xe', nguoiLay: 'A. Dũng', don: { so: o.so }, daTra: 0, conNo: 1_200_000 });
  });

  it('đơn đã thu nhưng xe còn báo giá khác khách duyệt mà chưa lập đơn: gọi thẳng API giao xe cũng bị chặn', async () => {
    const { bg } = await dungDaDuyet();
    const o = await m.taoDon(bg);
    m.t.troi(60_000);
    await thu(o.id, m.s.q.tienMat, 1_200_000);
    const g2 = await m.lap([cong('Thay dầu, lọc dầu', 750_000)]);
    await m.duyet(g2.id);
    m.t.troi(60_000);
    expect(await loiRa('/don-ban/giao-xe', giao(o.id, { luc: '2026-12-30T09:02' }))).toBe('Lập đơn bán trước. Khách đổi ý thì hủy báo giá.');
    const o2 = await m.taoDon(g2.id);
    expect(await loiRa('/don-ban/giao-xe', giao(o.id, { luc: '2026-12-30T09:02' }))).toBe('Thu tiền, hoặc ghi nợ có hạn trả rồi mới giao xe.');
    await thu(o2.id, m.s.q.tienMat, 750_000);
    await m.lam('/don-ban/giao-xe', giao(o.id, { luc: '2026-12-30T09:02' }));
    expect(await so()).toMatchObject({ con: 0 });
  });

  it('hủy đơn đã giao thì xe trở lại danh sách trong gara', async () => {
    const { bg } = await dungDaDuyet();
    const o = await m.taoDon(bg);
    m.t.troi(60_000);
    await thu(o.id, 'ghi_no', 1_200_000, '2027-01-15');
    m.t.troi(60_000);
    await m.lam('/don-ban/giao-xe', giao(o.id, { luc: '2026-12-30T09:02' }));
    await m.lam('/don-ban/huy', { id: o.id, lyDo: 'Lập nhầm đơn' }, { duyet: { matKhau: 'mat-khau-chu' } });
    expect(await so()).toMatchObject({ con: 1, ra: 0, chuaTra: { tien: 0 } });
  });

  it('xe bảo hành gara chịu tiền: giao được khi không có đơn bán, ghi người nhận và số km', async () => {
    const { bg } = await dungDaDuyet();
    const o = await m.taoDon(bg);
    m.t.troi(60_000);
    await thu(o.id, m.s.q.tienMat, 1_200_000);
    m.t.troi(60_000);
    await m.lam('/don-ban/giao-xe', giao(o.id, { luc: '2026-12-30T09:02' }));
    m.t.db.update(b.donBanDong).set({ baoHanhThang: 6 }).run();
    m.t.db.update(b.baoHanh).set({ denNgay: '2027-06-30' }).run();
    await m.quaNgay('2027-01-10');
    const { don, dong } = await m.don(o.id);
    const { id } = await m.lam('/tiep-nhan/nhan-bao-hanh', { xeId: don.xeId, donBanId: o.id, donBanDongId: dong[0].id, loiGi: 'Sơn phồng một chỗ', aiChiu: 'gara' }, { xacNhan: { HET_BAO_HANH: true } });
    await m.lam('/kho/xuat', { nguoiNhanId: m.tho, dungCho: `xe:${don.xeId}`, ngay: m.homNay(), dong: [{ matHangId: m.s.h.ba, soLuong: 1000 }] });
    expect(await choRa(id)).toMatchObject({ tinhTrang: 'bao_hanh', giao: null });
    const truoc = m.s.chup();
    const dl = { tiepNhanId: id, nguoiNhan: 'C. Hạnh', soKm: 42_000, luc: '2027-01-10T10:00' };
    expect(await m.loi('/xe-trong-gara/giao-bao-hanh', dl)).toEqual({ dienThoaiNhan: 'Khác chủ xe thì phải có điện thoại người nhận', soKm: 'Nhỏ hơn lúc nhận 42.855 km', luc: 'Giờ này chưa tới' });
    await m.lam('/xe-trong-gara/giao-bao-hanh', { ...dl, dienThoaiNhan: '0900000518', soKm: 42_870, luc: '2027-01-10T09:00' });
    expect(m.s.chup()).toEqual(truoc);
    expect((await m.xem('/xe-trong-gara/ngay?ngay=2027-01-10')).xeRa[0]).toMatchObject({ lyDo: 'Giao xe', nguoiLay: 'C. Hạnh', don: null, conNo: 0 });
    expect(await so()).toMatchObject({ con: 0, ra: 1 });
  });

  it('nhận bảo hành mà khách trả tiền thì đi như xe thường, không giao khi chưa có đơn', async () => {
    const { bg } = await dungDaDuyet();
    const o = await m.taoDon(bg);
    m.t.troi(60_000);
    await thu(o.id, m.s.q.tienMat, 1_200_000);
    m.t.troi(60_000);
    await m.lam('/don-ban/giao-xe', giao(o.id, { luc: '2026-12-30T09:02' }));
    const { don, dong } = await m.don(o.id);
    const { id } = await m.lam('/tiep-nhan/nhan-bao-hanh', { xeId: don.xeId, donBanId: o.id, donBanDongId: dong[0].id, loiGi: 'Sơn phồng một chỗ', aiChiu: 'khach' });
    expect(await loiRa('/xe-trong-gara/giao-bao-hanh', { tiepNhanId: id, nguoiNhan: 'A. Dũng', soKm: 42_860, luc: '2026-12-30T09:02' })).toBe('Chưa có đơn bán. Bấm Khách không sửa nữa nếu khách lấy xe về.');
  });
});

describe('Ra tạm', () => {
  it('vẫn tính là còn trong gara, tiền, kho, công nợ không đổi, quá giờ hẹn thì Tổng quan nhắc', async () => {
    const x = await nhan('C. Lan');
    await dungDaDuyet();
    const truoc = m.s.chup();
    const { nhat_ky: _bo, ...dongTruoc } = m.s.demDong();
    expect(await m.loi('/xe-trong-gara/ra-tam', { tiepNhanId: null, nguoiLai: '', henVe: '2026-12-30T08:00' })).toEqual({ tiepNhanId: 'Chọn xe đang ở gara', nguoiLai: 'Nhập tên người lái' });
    expect(await m.loi('/xe-trong-gara/ra-tam', { tiepNhanId: x.id, nguoiLai: 'Lê Hữu Nam', henVe: '2026-12-30T08:00' })).toEqual({ henVe: 'Giờ hẹn đã qua' });
    await m.lam('/xe-trong-gara/ra-tam', { tiepNhanId: x.id, nguoiLai: 'Lê Hữu Nam', henVe: '2026-12-30T17:00' });
    expect(await so()).toMatchObject({ con: 2, raTam: 1, ngoaiBai: 1, ra: 0 });
    expect(await m.loi('/xe-trong-gara/ra-tam', { tiepNhanId: x.id, nguoiLai: 'Lê Hữu Nam', henVe: '2026-12-30T17:00' })).toEqual({ tiepNhanId: 'Chọn xe đang ở gara' });
    expect(await loiRa('/xe-trong-gara/khong-sua', { tiepNhanId: x.id })).toBe('Xe đang ở ngoài. Bấm Xe đã về trước.');
    expect((await m.xem('/xe-trong-gara'))[0].raTam).toMatchObject({ nguoiLai: 'Lê Hữu Nam', henVe: '2026-12-30T17:00', tre: false });
    expect((await m.xem('/xe-trong-gara/ngay?ngay=2026-12-30')).xeRa[0]).toMatchObject({ lyDo: 'Ra tạm', nguoiLay: 'Lê Hữu Nam', dangRaTam: true });

    const nhac = async () => (await m.xem('/nhac-viec')).map((n: { cau: string }) => n.cau).filter((c: string) => c.includes('ra tạm'));
    m.t.datGio('2026-12-30', '16:59');
    expect(await nhac()).toEqual([]);
    m.t.datGio('2026-12-30', '17:00');
    expect(await nhac()).toEqual([`Xe ${x.bienSo} ra tạm, hẹn về 17:00, đã trễ`]);
    await m.lam('/xe-trong-gara/sua-hen', { tiepNhanId: x.id, henVe: '2026-12-30T18:30' });
    expect(await nhac()).toEqual([]);
    await m.lam('/xe-trong-gara/da-ve', { tiepNhanId: x.id });
    expect(await so()).toMatchObject({ con: 2, raTam: 0 });
    expect(m.s.chup()).toEqual(truoc);
    const { nhat_ky: _bo2, ...dongSau } = m.s.demDong();
    expect(dongSau).toEqual(dongTruoc);
  });

  it('xe đang ra tạm thì gọi thẳng API giao xe cũng không được', async () => {
    const { tn, bg } = await dungDaDuyet();
    const o = await m.taoDon(bg);
    m.t.troi(60_000);
    await thu(o.id, m.s.q.tienMat, 1_200_000);
    await m.lam('/xe-trong-gara/ra-tam', { tiepNhanId: tn, nguoiLai: 'Lê Hữu Nam', henVe: '2026-12-30T17:00' });
    expect(await loiRa('/don-ban/giao-xe', giao(o.id, { luc: '2026-12-30T09:01' }))).toBe('Xe đang ở ngoài. Bấm Xe đã về trước.');
  });
});

describe('Đã ra, chưa trả tiền', () => {
  it('bằng đúng phần nợ gắn với xe ở màn Công nợ, gồm cả nợ cũ của xe. Xe chưa giao và nợ không gắn xe để riêng', async () => {
    const { bg } = await dungDaDuyet();
    const o = await m.taoDon(bg);
    m.t.troi(60_000);
    await thu(o.id, 'ghi_no', 1_200_000, '2027-01-15');
    const chua = () => m.xem('/xe-trong-gara/chua-tra');
    // Đã ghi nợ nhưng xe còn ở gara thì chưa phải xe đã ra.
    expect(await chua()).toMatchObject({ ds: [], tong: 0, chuaGiao: 1_200_000, khongXe: 0, phaiThu: 1_200_000 });
    m.t.troi(60_000);
    await m.lam('/don-ban/giao-xe', giao(o.id, { luc: '2026-12-30T09:02' }));
    m.s.noCu('phai_thu', { khachId: m.s.k.baoViet }, 'BH-02', 1_800_000);
    const xeId = (await m.don(o.id)).don.xeId;
    m.s.noCu('phai_thu', { khachId: m.s.k.dung, xeId, hanTra: '2026-12-19' }, 'Nợ cũ', 300_000, '2026-11-04');

    const kq = await chua();
    expect(kq).toMatchObject({ tong: 1_500_000, chuaGiao: 0, khongXe: 1_800_000, phaiThu: 3_300_000 });
    expect(kq.ds.map((x: { so: string; con: number; quaHan: boolean; dangOGara: boolean }) => [x.so, x.con, x.quaHan, x.dangOGara])).toEqual([[o.so, 1_200_000, false, false], ['Nợ cũ', 300_000, true, false]]);
    const congNo: { so: string; bienSo: string | null; con: number }[] = await m.xem('/cong-no');
    const phaiThu = congNo.filter((k) => k.so === 'phai_thu');
    const tong = (ds: { con: number }[]) => ds.reduce((t, k) => t + k.con, 0);
    expect(tong(phaiThu.filter((k) => k.bienSo))).toBe(kq.tong + kq.chuaGiao);
    expect(tong(phaiThu)).toBe(kq.phaiThu);

    // Khách trả nốt thì xe tự ra khỏi danh sách.
    for (const k of kq.ds) await m.lam('/cong-no/thu', { khachId: k.khachId, soTien: k.con, quyId: m.s.q.tienMat, ngay: m.homNay(), chia: [{ khoanId: k.khoanId, soTien: k.con }], tepIds: [] });
    expect(await chua()).toMatchObject({ ds: [], tong: 0, khongXe: 1_800_000, phaiThu: 1_800_000 });
    expect((await so()).chuaTra).toEqual({ tien: 0, soDong: 0, don: 0, xe: 0 });
  });

  it('xe còn nợ cũ quay lại gara: danh sách trong gara và form nhận xe đều hiện nợ', async () => {
    const { bg } = await dungDaDuyet();
    const o = await m.taoDon(bg);
    m.t.troi(60_000);
    await thu(o.id, 'ghi_no', 1_200_000, '2027-01-15');
    m.t.troi(60_000);
    await m.lam('/don-ban/giao-xe', giao(o.id, { luc: '2026-12-30T09:02' }));
    await m.quaNgay('2027-01-05');
    expect((await m.xem('/xe/tra-bien?bienSo=89C-112.99')).dangNo).toBe(1_200_000);
    await m.lam('/tiep-nhan/nhan', { bienSo: '89C-112.99', dongXe: 'Toyota Vios', tenKhach: 'A. Dũng', dienThoai: '0900000112', soKm: 43_000 });
    expect((await m.xem('/xe-trong-gara'))[0]).toMatchObject({ bienSo: '89C-112.99', noCu: 1_200_000 });
    expect((await m.xem('/xe-trong-gara/chua-tra')).ds[0]).toMatchObject({ dangOGara: true, con: 1_200_000 });
  });
});

describe('Kiểm xe', () => {
  it('lưu ai kiểm, lúc nào, lệch xe nào. Không đổi tiền, kho, công nợ', async () => {
    const [a, c, d] = [await nhan('A. Tuấn'), await nhan('A. Quân'), await nhan('C. Lan')];
    await m.lam('/xe-trong-gara/ra-tam', { tiepNhanId: d.id, nguoiLai: 'Lê Hữu Nam', henVe: '2026-12-30T17:00' });
    const truoc = m.s.chup();
    m.t.datGio('2026-12-30', '17:31');
    const nhac = async () => (await m.xem('/nhac-viec')).some((n: { ma: string }) => n.ma === 'kiem_xe');
    expect(await nhac()).toBe(true);
    expect(await m.lam('/xe-trong-gara/kiem', { thay: [a.id], xeLa: ['89A-477.20'] })).toMatchObject({ trongSo: 3, khop: 1, raTam: 1, khongThay: 1, xeLa: 1, lech: 2, nguoi: 'Nguyễn Thị Hoa' });
    expect(await nhac()).toBe(false);
    expect(m.s.chup()).toEqual(truoc);
    const [k] = await m.xem('/xe-trong-gara/lan-kiem');
    expect(k).toMatchObject({ nguoi: 'Nguyễn Thị Hoa', trongSo: 3, lech: 2, chuaXuLy: 2 });
    expect(k.viec.map((v: { bienSo: string; loai: string }) => [v.bienSo, v.loai])).toEqual([[c.bienSo, 'khong_thay'], [d.bienSo, 'tre_hen'], ['89A-477.20', 'xe_la']]);
    expect(k.viec[0].ke).toBe('Xe vào từ 30/12, có thể đã lấy xe mà quên ghi.');

    // Xử lý đúng việc thì chỗ lệch tự hết, có ghi đã làm gì.
    await ra(c.id);
    await m.lam('/xe-trong-gara/da-ve', { tiepNhanId: d.id });
    await m.lam('/tiep-nhan/nhan', { bienSo: '89A-477.20', dongXe: 'Kia Morning', tenKhach: 'A. Bình', dienThoai: '0900000720', soKm: 12_000 });
    const [xong] = await m.xem('/xe-trong-gara/lan-kiem');
    expect(xong).toMatchObject({ viec: [], chuaXuLy: 0, xuLy: [`${c.bienSo} khách đã lấy xe`, '89A-477.20 đã nhận xe'] });
    expect((await m.xem(`/in/kiem-xe?id=${k.id}`)).dong).toHaveLength(4);
  });

  it('khách đã duyệt mà chưa tính tiền: kiểm xe không thấy cũng không cho bỏ qua luật xe ra', async () => {
    const { tn } = await dungDaDuyet();
    await m.lam('/xe-trong-gara/kiem', { thay: [], xeLa: [] });
    expect(await loiRa('/xe-trong-gara/khong-sua', { tiepNhanId: tn })).toBe('Lập đơn bán trước. Khách đổi ý thì hủy báo giá.');
    const [k] = await m.xem('/xe-trong-gara/lan-kiem');
    await m.lam('/xe-trong-gara/xu-ly', { dongId: k.viec[0].dongId, cach: 'da_thay' });
    expect((await m.xem('/xe-trong-gara/lan-kiem'))[0]).toMatchObject({ viec: [], xuLy: ['89C-112.99 đã tìm thấy'] });
    expect(await so()).toMatchObject({ con: 1 });
  });

  it('gõ biển của xe đang có trong sổ thì tính là đã thấy. Kiểm lại thì lần cũ theo lần mới', async () => {
    const x = await nhan();
    await m.lam('/xe-trong-gara/kiem', { thay: [], xeLa: ['89A-477.20'] });
    expect(await m.lam('/xe-trong-gara/kiem', { thay: [], xeLa: [x.bienSo, x.bienSo] })).toMatchObject({ trongSo: 1, khop: 1, lech: 0 });
    const ds = await m.xem('/xe-trong-gara/lan-kiem');
    expect(ds[0]).toMatchObject({ lech: 0, viec: [] });
    expect(ds[1]).toMatchObject({ lech: 2, chuaXuLy: 0, xuLy: [`${x.bienSo} kiểm lại đã thấy xe`, '89A-477.20 kiểm lại không còn thấy'] });
  });

  it('màn Chốt sổ có kết quả kiểm xe, còn lệch vẫn chốt được', async () => {
    await nhan();
    expect((await m.xem('/chot-so?ngay=2026-12-30')).kiemXe).toBeNull();
    await m.lam('/xe-trong-gara/kiem', { thay: [], xeLa: [] });
    expect((await m.xem('/chot-so?ngay=2026-12-30')).kiemXe).toMatchObject({ trongSo: 1, lech: 1, chuaXuLy: 1, nguoi: 'Nguyễn Thị Hoa' });
    await m.lam('/chot-so/dat-mat-khau', { nguoiId: 2, gmail: 'hoa.ke.toan@example.com', matKhau: 'khoa-so-cuoi-ngay', nhapLai: 'khoa-so-cuoi-ngay' }).catch(() => undefined);
    const { ket } = await m.xem('/chot-so?ngay=2026-12-30');
    await m.lam('/chot-so/chot', { ngay: '2026-12-30', tienDem: ket.cuoi, lyDoLech: null, nguoiDemId: null, matKhau: 'khoa-so-cuoi-ngay' });
  });
});

describe('Kiểm xe rồi cho sổ khớp với bãi', () => {
  const kiem = (dl: object) => m.lam('/xe-trong-gara/kiem', { thay: [], xeLa: [], ...dl });
  const lanDau = async () => (await m.xem('/xe-trong-gara/lan-kiem'))[0];

  it('xe không thấy, xác nhận đã ra: phiếu đóng, đếm là xe ra trong ngày, không đổi tiền, kho, công nợ', async () => {
    const [a, c] = [await nhan('A. Tuấn'), await nhan('A. Quân')];
    const truoc = m.s.chup();
    expect(await kiem({ thay: [a.id], ra: [c.id] })).toMatchObject({ khop: 1, khongThay: 1, lech: 0, daRa: [c.bienSo], chuaRa: [] });
    expect(m.s.chup()).toEqual(truoc);
    expect(await so()).toMatchObject({ con: 1, vao: 2, ra: 1 });
    expect((await m.xem('/xe-trong-gara/ngay?ngay=2026-12-30')).xeRa).toMatchObject([{ bienSo: c.bienSo, lyDo: 'Kiểm xe không còn ngoài bãi', don: null, conNo: 0 }]);
    expect(await lanDau()).toMatchObject({ viec: [], chuaXuLy: 0, xuLy: [`${c.bienSo} đã ghi xe ra`], moLai: [{ bienSo: c.bienSo }] });
  });

  it('chỉ ghi ra xe được xác nhận. Xe đã thấy hay xe không chọn thì vẫn ở trong gara', async () => {
    const [a, c] = [await nhan(), await nhan()];
    expect(await kiem({ thay: [a.id], ra: [a.id] })).toMatchObject({ daRa: [], lech: 1 });
    expect(await so()).toMatchObject({ con: 2, ra: 0 });
    expect((await lanDau()).viec).toMatchObject([{ bienSo: c.bienSo, loai: 'khong_thay' }]);
  });

  it('khách đã duyệt mà chưa lập đơn, có đơn mà chưa thu: không ghi ra, báo còn vướng gì', async () => {
    const { tn, bg } = await dungDaDuyet();
    const viSao = 'Lập đơn bán trước. Khách đổi ý thì hủy báo giá.';
    expect((await m.xem('/xe-trong-gara'))[0]).toMatchObject({ vuong: viSao });
    expect(await kiem({ ra: [tn] })).toMatchObject({ daRa: [], chuaRa: [{ bienSo: '89C-112.99', viSao }], lech: 1 });
    expect((await lanDau()).viec[0].ke).toBe(`Xe không còn ngoài bãi mà chưa tính tiền xong. ${viSao}`);
    const d = await m.taoDon(bg);
    expect((await kiem({ ra: [tn] })).chuaRa[0].viSao).toBe('Thu tiền, hoặc ghi nợ có hạn trả rồi mới giao xe.');
    expect(await so()).toMatchObject({ con: 1, ra: 0 });

    // Đã ghi nợ có hạn trả thì ghi ra được. Nợ vào Đã ra, chưa trả tiền. Đơn vẫn chờ ghi người nhận, số km.
    await thu(d.id, 'ghi_no', 1_200_000, '2027-01-15');
    const truoc = m.s.chup();
    expect(await kiem({ ra: [tn] })).toMatchObject({ daRa: ['89C-112.99'], chuaRa: [], lech: 0 });
    expect(m.s.chup()).toEqual(truoc);
    expect((await m.xem('/xe-trong-gara/chua-tra'))).toMatchObject({ tong: 1_200_000, chuaGiao: 0, ds: [{ bienSo: '89C-112.99' }] });
    expect((await m.xem('/xe-trong-gara/ngay?ngay=2026-12-30')).xeRa[0]).toMatchObject({ lyDo: 'Kiểm xe không còn ngoài bãi', don: { id: d.id }, conNo: 1_200_000 });
    const phieu = (await lanDau()).moLai[0].dongId;
    await m.lam('/don-ban/giao-xe', giao(d.id, { luc: `${m.homNay()}T09:00` }));
    expect((await m.don(d.id)).giao).toMatchObject({ nguoiNhan: 'A. Dũng' });
    expect(await so()).toMatchObject({ con: 0, ra: 1 });
    // Đã ghi giao xe thật thì không mở lại phiếu được nữa.
    expect((await lanDau()).moLai).toEqual([]);
    expect(await loiRa('/xe-trong-gara/mo-lai', { dongId: phieu })).toBe('Xe này đã có phiếu mới hoặc đã ghi giao xe, không mở lại phiếu cũ được.');
  });

  it('ghi nhầm là đã ra thì mở lại đúng phiếu cũ, một lần thôi. Đã có phiếu mới thì không', async () => {
    const x = await nhan();
    await kiem({ ra: [x.id] });
    const { dongId } = (await lanDau()).moLai[0];
    await m.lam('/xe-trong-gara/mo-lai', { dongId });
    expect(await m.xem('/xe-trong-gara')).toMatchObject([{ tiepNhanId: x.id }]);
    expect(await so()).toMatchObject({ con: 1, vao: 1, ra: 0 });
    expect((await lanDau()).xuLy).toEqual([`${x.bienSo} ghi nhầm là đã ra, đã mở lại phiếu`]);
    expect((await m.t.goi('ke_toan', '/xe-trong-gara/mo-lai', { dongId })).ma).not.toBe(200);
    await kiem({ ra: [x.id] });
    const lan2 = (await lanDau()).moLai[0].dongId;
    await m.lam('/tiep-nhan/nhan', { bienSo: x.bienSo, dongXe: x.dongXe, tenKhach: x.tenKhach, dienThoai: x.dienThoai, soKm: x.soKm });
    expect(await loiRa('/xe-trong-gara/mo-lai', { dongId: lan2 })).toContain('đã có phiếu mới');
    expect(await so()).toMatchObject({ con: 1 });
  });

  it('xe ra tạm mà thấy ngoài bãi thì ghi là đã về', async () => {
    const x = await nhan();
    await m.lam('/xe-trong-gara/ra-tam', { tiepNhanId: x.id, nguoiLai: 'Lê Hữu Nam', henVe: '2026-12-30T17:00' });
    expect(await kiem({ xeLa: [x.bienSo] })).toMatchObject({ khop: 1, raTam: 0, xeLa: 0, lech: 0, daVe: [x.bienSo] });
    expect(await so()).toMatchObject({ con: 1, raTam: 0, ngoaiBai: 1 });
  });
});

describe('Kiểm xe bằng điện thoại', () => {
  const may = (duong: string, tc: { ck?: string; than?: object } = {}) =>
    m.t.app.inject({ method: tc.than ? 'POST' : 'GET', url: `/api${duong}`, remoteAddress: '192.168.1.23', headers: { ...(tc.ck ? { cookie: tc.ck } : {}), 'user-agent': 'iPhone' }, ...(tc.than ? { payload: tc.than } : {}) });
  const noi = async (viec?: string) => {
    const r = await m.t.tho('POST', '/chup/tao-ma', viec ? { viec } : {}, m.t.cookie.ke_toan);
    const kq = await may('/chup/noi', { than: { ma: (r.nd.diaChi[0] as string).split('/chup/')[1] } });
    return String(kq.headers['set-cookie']).split(';')[0] as string;
  };

  it('mã kiểm xe chỉ kiểm xe được, mã chụp hóa đơn chỉ gửi hóa đơn được', async () => {
    const x = await nhan('A. Tuấn');
    const [kiem, hoaDon] = [await noi('kiem_xe'), await noi()];
    expect((await may('/chup/toi', { ck: kiem })).json()).toMatchObject({ viec: 'kiem_xe', nguoi: 'Nguyễn Thị Hoa' });
    expect((await may('/chup/toi', { ck: hoaDon })).json()).toMatchObject({ viec: 'hoa_don' });
    expect((await may('/chup/kiem-xe', { ck: kiem })).json()).toEqual([{ tiepNhanId: x.id, bienSo: x.bienSo, khach: x.tenKhach, dongXe: x.dongXe, raTam: false, luc: expect.any(Number), vuong: null }]);
    for (const d of ['/xe-trong-gara', '/xe-trong-gara/chua-tra', '/cong-no', '/danh-muc', '/chup/hoa-don/1']) expect((await may(d, { ck: kiem })).statusCode, d).toBe(401);
    expect((await may('/chup/hoa-don', { ck: kiem, than: { tepIds: [1] } })).statusCode).toBe(401);
    for (const d of ['/chup/kiem-xe', '/chup/doi-bien?bien=89A-477.20']) expect((await may(d, { ck: hoaDon })).statusCode, d).toBe(401);
    expect((await may('/chup/kiem-xe', { ck: hoaDon, than: { thay: [], xeLa: [] } })).statusCode).toBe(401);
    expect((await may('/chup/kiem-xe')).statusCode).toBe(401);
  });

  it('đánh dấu xe, thêm xe lạ, lưu một lần. Máy tính thấy ngay kết quả', async () => {
    const a = await nhan('A. Tuấn');
    const cu = await nhan('A. Bình');
    await ra(cu.id);
    const ck = await noi('kiem_xe');
    expect((await may(`/chup/doi-bien?bien=${encodeURIComponent(cu.bienSo)}`, { ck })).json()).toEqual({ bienSo: cu.bienSo, trongSo: null, lanTruoc: 'tháng 12', moLai: null });
    expect((await may('/chup/doi-bien?bien=89a47720', { ck })).json()).toEqual({ bienSo: '89A-477.20', trongSo: null, lanTruoc: null, moLai: null });
    expect((await may(`/chup/doi-bien?bien=${encodeURIComponent(a.bienSo)}`, { ck })).json()).toMatchObject({ trongSo: { tiepNhanId: a.id, raTam: false } });
    expect((await may('/chup/doi-bien?bien=89A', { ck })).statusCode).toBe(422);
    const truoc = m.s.chup();
    expect((await may('/chup/kiem-xe', { ck, than: { thay: [a.id], xeLa: [cu.bienSo] } })).json()).toMatchObject({ khop: 1, lech: 1, xeLa: 1, nguoi: 'Nguyễn Thị Hoa' });
    expect(m.s.chup()).toEqual(truoc);
    expect((await m.xem('/xe-trong-gara/lan-kiem'))[0].viec).toMatchObject([{ bienSo: cu.bienSo, loai: 'xe_la', khach: cu.tenKhach }]);
  });

  it('thấy lại xe mà lần kiểm trước ghi nhầm là đã ra thì mở lại phiếu cũ ngay trên điện thoại', async () => {
    const x = await nhan('A. Tuấn');
    const [ck, hoaDon] = [await noi('kiem_xe'), await noi()];
    expect((await may('/chup/kiem-xe', { ck, than: { thay: [], xeLa: [], ra: [x.id] } })).json()).toMatchObject({ daRa: [x.bienSo], lech: 0 });
    const { moLai } = (await may(`/chup/doi-bien?bien=${encodeURIComponent(x.bienSo)}`, { ck })).json();
    expect(moLai).toEqual(expect.any(Number));
    expect((await may('/chup/mo-lai', { ck: hoaDon, than: { dongId: moLai } })).statusCode).toBe(401);
    expect((await may('/chup/mo-lai', { ck, than: { dongId: moLai } })).json()).toMatchObject({ id: x.id, bienSo: x.bienSo });
    expect((await may('/chup/kiem-xe', { ck })).json()).toMatchObject([{ tiepNhanId: x.id }]);
  });

  it('xe chưa có trong sổ khi kiểm trên điện thoại thì đưa thẳng vào tiếp nhận xe được, mã hóa đơn bị chặn', async () => {
    const cu = await nhan('A. Bình');
    await ra(cu.id);
    const [ck, hoaDon] = [await noi('kiem_xe'), await noi()];
    expect((await may('/chup/tra-bien?bien=89A-477.20', { ck: hoaDon })).statusCode).toBe(401);
    expect((await may('/chup/tiep-nhan', { ck: hoaDon, than: { bienSo: '89A-477.20', dongXe: 'Kia Morning', tenKhach: 'A. Sơn', dienThoai: '0900000720', soKm: 12_000 } })).statusCode).toBe(401);

    // Xe quen trả sẵn thông tin cũ; xe mới trả xe: null.
    expect((await may(`/chup/tra-bien?bien=${encodeURIComponent(cu.bienSo)}`, { ck })).json()).toMatchObject({ bienSo: cu.bienSo, dangOXuong: null, xe: { dongXe: cu.dongXe }, khach: { ten: cu.tenKhach } });
    expect((await may('/chup/tra-bien?bien=89a47720', { ck })).json()).toMatchObject({ bienSo: '89A-477.20', dangOXuong: null, xe: null, khach: null });

    // Tiếp nhận xe mới ngay từ màn kiểm xe trên điện thoại.
    // Điện thoại không có mật khẩu 6 số nên có gửi kèm giờ vào thì cũng bỏ qua.
    const r = await may('/chup/tiep-nhan', { ck, than: { bienSo: '89a47720', dongXe: 'Kia Morning', tenKhach: 'A. Sơn', dienThoai: '0900000720', soKm: 12_000, luc: '2026-12-01T08:00' } });
    expect(r.statusCode).toBe(200);
    const kq = r.json();
    expect(m.t.db.select().from(b.tiepNhan).where(eq(b.tiepNhan.id, kq.id)).get()?.ngay).toBe(m.homNay());
    expect(kq).toMatchObject({ bienSo: '89A-477.20', so: expect.stringMatching(/^TN-/) });
    expect((await may('/chup/kiem-xe', { ck })).json()).toEqual(expect.arrayContaining([expect.objectContaining({ tiepNhanId: kq.id, bienSo: '89A-477.20', khach: 'A. Sơn' })]));

    // Xe đang ở xưởng rồi thì chặn tiếp nhận lần hai.
    const trung = await may('/chup/tiep-nhan', { ck, than: { bienSo: '89A-477.20', dongXe: 'Kia Morning', tenKhach: 'A. Sơn', dienThoai: '0900000720', soKm: 12_100 } });
    expect(trung.statusCode).toBe(422);
    expect(trung.json().loi.bienSo).toContain(kq.so);
  });
});

it('phụ tùng trong báo giá khách duyệt chưa lập đơn cũng chặn xe ra', async () => {
  await m.lam('/tiep-nhan/nhan', { bienSo: '89C-112.99', dongXe: 'Toyota Vios', tenKhach: 'A. Dũng', dienThoai: '0900000112', soKm: 42_850 });
  const g = await m.lap([hang(m.s.h.can, 1_800_000)]);
  const [x] = await m.xem('/xe-trong-gara');
  // Khách chưa trả lời thì khách lấy xe về được.
  expect(await choRa(x.tiepNhanId)).toMatchObject({ tinhTrang: 'chua_duyet', khongSua: null });
  await m.duyet(g.id);
  expect(await choRa(x.tiepNhanId)).toMatchObject({ tinhTrang: 'da_duyet', khongSua: 'Lập đơn bán trước. Khách đổi ý thì hủy báo giá.' });
});
