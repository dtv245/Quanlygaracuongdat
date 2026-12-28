import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { conNo, soDuQuy } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { laiLoKy, laiMotXe } from '../../apps/server/src/nghiepVu/laiLo.ts';
import { type Nen, taoNen } from './so.ts';
import { MAT_KHAU, type MayThu, taoThu } from './thu.ts';

let t: MayThu;
let s: Nen;
let thoId: number;
beforeEach(async () => {
  t = await taoThu('2026-12-04T09:00:00+07:00');
  s = taoNen(t);
  thoId = t.db.insert(b.nhanVien).values({ ten: 'Nguyễn Văn Cường', viTri: 'Thợ gò', taoLuc: 0 }).returning().get().id;
  t.db.update(b.khach).set({ dienThoai: '0900000112' }).where(eq(b.khach.id, s.k.dung)).run();
});
afterEach(() => t.dong());

const DUYET = { duyet: { matKhau: MAT_KHAU.chu_gara } };
async function quaNgay(ngay: string, gio = '09:00') {
  t.datGio(ngay, gio);
  for (const [vai, tenDangNhap] of [['chu_gara', 'chugara'], ['ke_toan', 'hoakt']] as const) t.cookie[vai] = (await t.tho('POST', '/dang-nhap', { tenDangNhap, matKhau: MAT_KHAU[vai] })).cookie as string;
}
const lam = (duong: string, dl: unknown, tc = {}) => t.lam('ke_toan', duong, dl, tc);
const goi = (duong: string, dl: unknown, tc = {}) => t.goi('ke_toan', duong, dl, tc);
const loi = async (duong: string, dl: unknown) => (await goi(duong, dl)).nd.loi;
const xem = (duong: string) => t.xem('ke_toan', duong);
let soTep = 0;
const tep = (ten = 'anh.jpg', kieu = 'image/jpeg') => t.db.insert(b.tepDinhKem).values({ ten, kieu, kichThuoc: 10, bam: `ma${++soTep}`, luc: 0, nguoiId: 1 }).returning().get().id;
const nhom = (ten: string) => t.db.select().from(b.nhomThuChi).where(eq(b.nhomThuChi.ten, ten)).get()?.id as number;
const du = (quyId: number) => soDuQuy(t.db, quyId);
const laiThang12 = () => laiLoKy(t.db, '2026-12-01', '2026-12-31');

const XE = { bienSo: '89C-112.99', tenKhach: 'A. Dũng', dienThoai: '0900000112', dongXe: 'Toyota Vios', soKm: 42_850 };
type Dong = Record<string, unknown>;
const cong = (ten: string, donGia: number, aiTra: string): Dong => ({ loai: 'dich_vu', ten, dvt: 'Lần', soLuong: 1000, donGia, aiTra });
const hang = (matHangId: number, donGia: number): Dong => ({ loai: 'hang_hoa', matHangId, dvt: 'Cái', soLuong: 1000, donGia, aiTra: 'bao_hiem' });
/** Đi hết các bước từ báo giá đến đơn bán đã ghi. */
async function donBaoHiem(ngay: string, soHoSo: string, dong: Dong[], mucTuTra: number): Promise<{ id: number; so: string; bgId: number }> {
  const g = await lam('/bao-gia/luu', { ...XE, loaiKhach: 'bao_hiem', congTyBhId: s.k.baoViet, soHoSo, dong, chietKhau: 0, hieuLuc: '2027-01-15', henXong: '2027-01-02T17:00', tepIds: [tep()], chia: { mucTuTra, giamDinh: 'Anh Nam', dienThoaiGiamDinh: '0900000333', tepIds: [] } });
  await lam('/bao-gia/gui', { id: g.id });
  const ban = (await xem(`/bao-gia/chi-tiet?id=${g.id}`)).cacBan.at(-1);
  await lam('/bao-gia/duyet', { id: g.id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: `${ngay}T08:50`, henXong: '2027-01-02T17:00', tepIds: [] });
  for (const v of (await xem(`/bao-gia/chi-tiet?id=${g.id}`)).viec) await lam('/phan-cong/luu', { id: v.id, thoId: v.thoId ?? thoId, henXong: v.henXong, trangThai: 'da_xong' });
  return { bgId: g.id, ...(await lam('/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay })) };
}
const donXem = (id: number) => xem(`/don-ban/chi-tiet?id=${id}`);
const khoanCua = async (donId: number, khachId: number): Promise<number> => (await donXem(donId)).khoan.find((k: { khachId: number }) => k.khachId === khachId).id;

/** Bảo Việt nợ hai đơn đúng như bản vẽ: BH-02 1.800.000 quá hạn 12 ngày, BH-142 4.350.000 hạn 15/01. */
async function hoSoBaoViet() {
  const d1 = await donBaoHiem('2026-12-04', 'BV-HY-2612-009', [hang(s.h.can, 1_800_000)], 0);
  const k1 = await khoanCua(d1.id, s.k.baoViet);
  await lam('/don-ban/thu', { donBanId: d1.id, dong: [{ khoanId: k1, cach: 'ghi_no', soTien: 1_800_000, hanTra: '2026-12-19' }] });
  await quaNgay('2026-12-31');
  const d2 = await donBaoHiem('2026-12-31', 'BV-HY-2612-045', [cong('Gò nắn tai xe trước', 900_000, 'bao_hiem'), cong('Sơn tai xe trước', 1_200_000, 'bao_hiem'), hang(s.h.can, 1_800_000), hang(s.h.den, 950_000)], 500_000);
  const k2 = await khoanCua(d2.id, s.k.baoViet);
  await lam('/don-ban/thu', { donBanId: d2.id, dong: [{ khoanId: await khoanCua(d2.id, s.k.dung), cach: s.q.tienMat, soTien: 500_000 }, { khoanId: k2, cach: 'ghi_no', soTien: 4_350_000, hanTra: '2027-01-15' }] }, { xacNhan: { [`NO_QUA_HAN_${s.k.baoViet}`]: true } });
  return { d1, d2, k1, k2 };
}
const thuNo = (tc: Record<string, unknown>) => ({ khachId: s.k.baoViet, quyId: s.q.vcb, ngay: '2026-12-31', maGiaoDich: 'FT26365118', noiDung: null, tepIds: [], ...tc });

describe('thu nợ từng phần', () => {
  it('Bảo Việt trả 4.000.000 đ: BH-02 hết nợ, BH-142 còn 2.150.000 đ, doanh thu và lãi không đổi', async () => {
    const { d1, d2, k1, k2 } = await hoSoBaoViet();
    const truoc = { quy: du(s.q.vcb), lai: laiThang12() };
    expect((await xem(`/cong-no/khach?id=${s.k.baoViet}`)).tuoi).toEqual({ tatCa: { tong: 6_150_000, don: [d1.so, d2.so] }, chuaDenHan: { tong: 4_350_000, don: [d2.so] }, duoi30: { tong: 1_800_000, don: [d1.so] }, tren30: { tong: 0, don: [] } });

    const kq = await lam('/cong-no/thu', thuNo({ soTien: 4_000_000, noiDung: 'BAO VIET HY TT SUA XE 89C11299', chia: [{ khoanId: k1, soTien: 1_800_000 }, { khoanId: k2, soTien: 2_200_000 }] }));
    expect(kq.conNo).toBe(2_150_000);
    expect([conNo(t.db, k1), conNo(t.db, k2)]).toEqual([0, 2_150_000]);
    expect(du(s.q.vcb)).toBe(truoc.quy + 4_000_000);
    expect(laiThang12()).toEqual(truoc.lai);
    expect((await donXem(d1.id)).trangThai).toBe('thu_du');
    expect((await donXem(d2.id)).trangThai).toBe('con_no');
    // Ở từng đơn chỉ thấy phần tiền của đơn đó.
    expect((await donXem(d2.id)).phieu.map((p: { soTien: number; tongPhieu: number }) => [p.soTien, p.tongPhieu])).toEqual([[500_000, 500_000], [2_200_000, 4_000_000]]);
    expect((await xem(`/thu-chi/chi-tiet?id=${kq.id}`)).thayDoi).toEqual(['Vietcombank từ 96.200.000 đ lên 100.200.000 đ.', 'Bảo Việt Hưng Yên nợ đơn BH-001 giảm 1.800.000 đ.', 'Bảo Việt Hưng Yên nợ đơn BH-002 giảm 2.200.000 đ.']);
  });

  it('báo đúng câu khi chia thiếu, chia thừa, quá số nợ của đơn, trùng mã, sai ngày', async () => {
    const { k1, k2 } = await hoSoBaoViet();
    const chia = (a: number, c: number) => [{ khoanId: k1, soTien: a }, { khoanId: k2, soTien: c }];
    expect(await loi('/cong-no/thu', thuNo({ soTien: 4_000_000, chia: chia(2_000_000, 1_500_000) }))).toEqual({ 'chia.0.soTien': 'Đơn này chỉ còn nợ 1.800.000 đ', chia: 'Còn 500.000 đ chưa chia' });
    expect(await loi('/cong-no/thu', thuNo({ soTien: 4_000_000, chia: chia(1_800_000, 2_600_000) }))).toEqual({ chia: 'Chia thừa 400.000 đ' });
    expect(await loi('/cong-no/thu', thuNo({ soTien: 0, quyId: null, chia: chia(0, 0) }))).toEqual({ soTien: 'Số tiền phải lớn hơn 0', quyId: 'Chọn quỹ nhận tiền' });
    expect(await loi('/cong-no/thu', thuNo({ soTien: 4_000_000, ngay: '2026-12-02', chia: chia(1_800_000, 2_200_000) }))).toEqual({ ngay: 'Trước ngày bán của đơn BH-001 (04/12)' });
    s.chot('2026-12-30');
    expect(await loi('/cong-no/thu', thuNo({ soTien: 1_800_000, ngay: '2026-12-30', chia: chia(1_800_000, 0) }))).toEqual({ ngay: 'Ngày 30/12 đã chốt sổ' });
    await lam('/cong-no/thu', thuNo({ soTien: 1_800_000, chia: chia(1_800_000, 0) }));
    expect(await loi('/cong-no/thu', thuNo({ soTien: 100_000, chia: chia(0, 100_000) }))).toEqual({ maGiaoDich: 'Mã này đã ghi ở phiếu PT-002' });
  });

  it('trả nhiều hơn số nợ thì phải chọn: giữ làm cọc, hoặc trả lại và phải có chủ gara duyệt', async () => {
    const { k1, k2 } = await hoSoBaoViet();
    const chia = [{ khoanId: k1, soTien: 1_800_000 }, { khoanId: k2, soTien: 4_350_000 }];
    const dl = (tc = {}) => thuNo({ soTien: 7_000_000, chia, ...tc });
    expect(await loi('/cong-no/thu', dl())).toEqual({ soTien: 'Nhiều hơn số nợ 850.000 đ. Sửa lại, hoặc chọn giữ làm tiền cọc.' });
    const truoc = du(s.q.vcb);
    expect((await goi('/cong-no/thu', dl({ xuLyThua: 'tra_lai' }))).nd.ma).toBe('CAN_DUYET');
    expect(du(s.q.vcb)).toBe(truoc);
    const tra = await lam('/cong-no/thu', dl({ xuLyThua: 'tra_lai' }), DUYET);
    expect(tra.phieu.map((p: { so: string }) => p.so)).toEqual(['PT-002', 'PC-001']);
    expect(du(s.q.vcb)).toBe(truoc + 6_150_000);
    // Hủy từ phiếu nào thì cả lần thu cũng trả lại, không để sót một nửa.
    await lam('/thu-chi/huy', { id: tra.phieu[1].id, lyDo: 'Ghi trùng', ghiChu: null }, DUYET);
    expect([du(s.q.vcb), conNo(t.db, k1), conNo(t.db, k2)]).toEqual([truoc, 1_800_000, 4_350_000]);

    const giu = await lam('/cong-no/thu', dl({ xuLyThua: 'giu_coc' }));
    expect(du(s.q.vcb)).toBe(truoc + 7_000_000);
    expect(s.chup().no).toMatchObject({ phai_thu: 0, coc: 850_000 });
    expect((await xem(`/cong-no/khach?id=${s.k.baoViet}`)).coc).toMatchObject([{ con: 850_000 }]);
    await lam('/thu-chi/huy', { id: giu.id, lyDo: 'Ghi trùng', ghiChu: null }, DUYET);
    expect(s.chup().no).toMatchObject({ phai_thu: 6_150_000, coc: 0 });
  });

  it('thu nợ cũ từ trước khi dùng phần mềm ghi vào nhóm Thu khoản nợ cũ, không thành doanh thu', async () => {
    const k = s.noCu('phai_thu', { khachId: s.k.dung }, 'Nợ cũ tháng 11', 3_200_000);
    await lam('/cong-no/thu', thuNo({ khachId: s.k.dung, soTien: 3_200_000, ngay: '2026-12-04', quyId: s.q.tienMat, maGiaoDich: null, chia: [{ khoanId: k, soTien: 3_200_000 }] }));
    const ds = await xem('/nhom?thang=2026-12');
    expect(ds.find((n: { ma: string }) => n.ma === 'thu_no')).toMatchObject({ soPhieu: 1, soTien: 3_200_000 });
    expect(laiThang12().doanhThu).toBe(0);
  });
});

describe('đổi hạn, giảm nợ, nhắc nợ', () => {
  it('đổi hạn: phải sau hạn cũ, có lý do, đơn hết quá hạn', async () => {
    const { k1 } = await hoSoBaoViet();
    expect(await loi('/cong-no/doi-han', { khoanId: k1, hanMoi: '2026-12-15', lyDo: null, nguoiDongY: null })).toEqual({ lyDo: 'Chọn lý do' });
    expect(await loi('/cong-no/doi-han', { khoanId: k1, hanMoi: '2026-12-15', lyDo: 'Khác', nguoiDongY: null })).toEqual({ hanMoi: 'Phải sau hạn cũ 19/12/2026' });
    expect((await lam('/cong-no/doi-han', { khoanId: k1, hanMoi: '2027-01-10', lyDo: 'Chờ bổ sung hồ sơ bảo hiểm', nguoiDongY: 'Phòng bồi thường Bảo Việt' })).soLan).toBe(1);
    expect((await xem(`/cong-no/khach?id=${s.k.baoViet}`)).tuoi).toMatchObject({ chuaDenHan: { tong: 6_150_000 }, duoi30: { tong: 0 } });
  });

  it('bảo hiểm duyệt 1.650.000 đ, gara chịu 150.000 đ: nợ giảm, lãi giảm 150.000 đ, quỹ không đổi', async () => {
    const { d1, k1 } = await hoSoBaoViet();
    const dl = (tc = {}) => ({ khoanId: k1, soDuyet: 1_650_000, aiChiu: 'gara', lyDo: 'Bảo hiểm trừ khấu hao', hanTra: null, tepIds: [], ...tc });
    expect(await loi('/cong-no/giam', dl({ aiChiu: null, lyDo: null }))).toEqual({ aiChiu: 'Chọn gara chịu hay thu thêm của khách', lyDo: 'Chọn lý do' });
    expect(await loi('/cong-no/giam', dl({ soDuyet: 1_950_000 }))).toEqual({ soDuyet: 'Nhiều hơn số đang nợ 1.800.000 đ' });
    const truoc = { lai: laiThang12().laiRong, xe: laiMotXe(t.db, d1.bgId).laiRong, quy: s.chup().quy };
    const g = await lam('/cong-no/giam', dl());
    expect(conNo(t.db, k1)).toBe(1_650_000);
    expect([laiThang12().laiRong, laiMotXe(t.db, d1.bgId).laiRong]).toEqual([truoc.lai - 150_000, truoc.xe - 150_000]);
    expect(s.chup().quy).toEqual(truoc.quy);
    await lam('/cong-no/huy-giam', { id: g.id, lyDo: 'Ghi nhầm số tiền', ghiChu: null }, DUYET);
    expect([conNo(t.db, k1), laiThang12().laiRong]).toEqual([1_800_000, truoc.lai]);
  });

  it('chuyển phần chênh sang chủ xe: tổng khách nợ và lãi không đổi, chủ xe có khoản nợ riêng', async () => {
    const { d1, k1 } = await hoSoBaoViet();
    const dl = { khoanId: k1, soDuyet: 1_650_000, aiChiu: 'chu_xe', lyDo: 'Bảo hiểm trừ khấu hao', hanTra: '2027-01-20', tepIds: [] };
    expect(await loi('/cong-no/giam', { ...dl, hanTra: null })).toEqual({ hanTra: 'Có ghi nợ thì phải có hạn trả' });
    const truoc = s.chup();
    await lam('/cong-no/giam', dl);
    expect([s.chup().no.phai_thu, s.chup().laiLo]).toEqual([truoc.no.phai_thu, truoc.laiLo]);
    expect((await donXem(d1.id)).khoan.map((k: { ten: string; con: number; hanTra: string }) => [k.ten, k.con, k.hanTra])).toEqual([['Bảo Việt Hưng Yên', 1_650_000, '2026-12-19'], ['A. Dũng', 150_000, '2027-01-20']]);
  });

  it('nhắc nợ: thiếu người, sai số điện thoại thì báo. Nhắc lại trong 3 ngày thì hỏi. Hẹn nhắc thành việc cần nhớ', async () => {
    const { d1, k1 } = await hoSoBaoViet();
    const dl = (tc = {}) => ({ khachId: s.k.baoViet, nguoiNhan: 'Chị Hà', dienThoai: '02213800000', khoanIds: [k1], noiDung: 'Gara xin nhắc khoản 1.800.000 đ', ...tc });
    expect(await loi('/cong-no/nhac', dl({ nguoiNhan: '', dienThoai: '0221 38' }))).toEqual({ nguoiNhan: 'Nhập tên người phụ trách bồi thường', dienThoai: 'Số điện thoại cần đủ 10 hoặc 11 số' });
    await lam('/cong-no/hen-nhac', { khachId: s.k.baoViet, khoanIds: [k1], ngay: '2027-01-02' });
    expect((await xem(`/cong-no/khach?id=${s.k.baoViet}`)).viec).toMatchObject([{ loai: 'nhac_no', ngay: '2027-01-02', noiDung: `Nhắc Bảo Việt Hưng Yên trả đơn ${d1.so}` }]);
    t.troi(60_000);
    await lam('/cong-no/nhac', dl());
    const sau = await xem(`/cong-no/khach?id=${s.k.baoViet}`);
    expect(sau.viec).toEqual([]);
    expect(sau.lichSu[0].cau).toBe(`Gửi tin nhắc đơn ${d1.so} qua Zalo cho Chị Hà`);
    const lai = await goi('/cong-no/nhac', dl());
    expect([lai.nd.ma, lai.nd.canhBao[0].noiDung]).toEqual(['CAN_XAC_NHAN', `Đơn ${d1.so} vừa nhắc ngày 31/12. Vẫn nhắc lại?`]);
    await quaNgay('2027-01-04');
    await lam('/cong-no/nhac', dl());
  });
});

describe('hồ sơ bảo hiểm', () => {
  it('thiếu giấy thì chỉ ra lý do chậm trả, tạo việc, bổ sung đủ 4 giấy thì việc xong', async () => {
    const { d1, k1 } = await hoSoBaoViet();
    const mo = async () => (await xem(`/cong-no/khach?id=${s.k.baoViet}`)).khoan.find((k: { id: number }) => k.id === k1).hoSo;
    const hs = await mo();
    expect(hs.thieu).toEqual(['Biên bản giám định', 'Báo giá bảo hiểm đã duyệt', 'Hóa đơn', 'Biên bản giao xe']);
    const giay = (ten: string, tepId: number | null, ngay: string | null) => ({ ten, tepId, ngay });
    const dl = [giay('Biên bản giám định', null, null), giay('Báo giá bảo hiểm đã duyệt', tep('baogia-bh02.pdf', 'application/pdf'), '2026-12-04'), giay('Hóa đơn', tep('hoadon-bh02.xml', 'application/xml'), '2026-12-04'), giay('Biên bản giao xe', tep(), '2026-12-01')];
    expect(await loi('/cong-no/ho-so', { hoSoId: hs.id, giay: dl })).toEqual({ 'giay.3.ngay': 'Trước ngày bán 04/12/2026' });
    Object.assign(dl[3] as object, { ngay: '2026-12-04' });
    expect(await lam('/cong-no/ho-so', { hoSoId: hs.id, giay: dl })).toMatchObject({ du: 3, tong: 4, thieu: ['Biên bản giám định'] });
    const k = await xem(`/cong-no/khach?id=${s.k.baoViet}`);
    expect(k.cham.cau).toBe(`Đơn ${d1.so} chưa có biên bản giám định, có thể vì vậy Bảo Việt Hưng Yên chưa chuyển tiền. Bổ sung giấy này trước rồi nhắc lại.`);
    await lam('/cong-no/viec-ho-so', { khoanId: k1 });
    expect((await goi('/cong-no/viec-ho-so', { khoanId: k1 })).nd.thongBao).toBe('Đã có việc bổ sung hồ sơ cho đơn này');
    Object.assign(dl[0] as object, { tepId: tep('giamdinh.xml', 'application/xml'), ngay: '2026-12-03' });
    expect(await loi('/cong-no/ho-so', { hoSoId: hs.id, giay: dl })).toEqual({ 'giay.0.tepId': 'Chỉ nhận ảnh hoặc PDF' });
    Object.assign(dl[0] as object, { tepId: tep('giamdinh-bh02.jpg') });
    expect(await lam('/cong-no/ho-so', { hoSoId: hs.id, giay: dl })).toMatchObject({ du: 4, thieu: [] });
    const sau = await xem(`/cong-no/khach?id=${s.k.baoViet}`);
    expect([sau.viec, sau.cham?.so]).toEqual([[], undefined]);
  });

  it('mỗi công ty bảo hiểm có danh sách giấy tờ riêng', async () => {
    const { k1 } = await hoSoBaoViet();
    await lam('/cong-no/giay-to', { khachId: s.k.baoViet, giayTo: ['Biên bản giám định', 'Giấy yêu cầu bồi thường'] });
    expect((await xem(`/cong-no/khach?id=${s.k.baoViet}`)).khoan.find((k: { id: number }) => k.id === k1).hoSo.thieu).toEqual(['Biên bản giám định', 'Giấy yêu cầu bồi thường']);
    expect((await goi('/cong-no/giay-to', { khachId: s.k.dung, giayTo: ['Biên bản'] })).nd.loi).toEqual({ khachId: 'Chọn công ty bảo hiểm' });
  });

  it('biên bản đối chiếu: tổng đơn 4.850.000, đã thu 500.000, còn nợ 4.350.000 và chỉ tính đến ngày cuối kỳ', async () => {
    const { d1, d2, k1 } = await hoSoBaoViet();
    const doc = (tu: string, den: string) => xem(`/in/doi-chieu-khach?id=${s.k.baoViet}&tu=${tu}&den=${den}`);
    expect(await doc('2026-12-01', '2026-12-31')).toMatchObject({
      tongCon: 6_150_000,
      dong: [{ so: d1.so, bienSo: '89C-112.99', tong: 1_800_000, daThu: 0, con: 1_800_000 }, { so: d2.so, tong: 4_850_000, daThu: 500_000, con: 4_350_000, nguoiKhacNo: 0 }],
    });
    await quaNgay('2027-01-05');
    await lam('/cong-no/thu', thuNo({ soTien: 1_800_000, ngay: '2027-01-05', chia: [{ khoanId: k1, soTien: 1_800_000 }] }));
    expect((await doc('2026-12-01', '2026-12-31')).tongCon).toBe(6_150_000);
    expect((await doc('2027-01-01', '2027-01-31')).tongCon).toBe(4_350_000);
  });
});

const chi = (tc: Record<string, unknown> = {}) => ({ loai: 'chi_phi', soTien: 350_000, quyId: s.q.tienMat, ngay: '2026-12-31', nhomId: nhom('Ăn uống'), nguoiNhan: 'Quán cơm Hương', xeId: null, lyDo: 'Tiền cơm thợ ngày 31/12', maGiaoDich: null, dong: null, dinhKy: null, tepIds: [], ...tc });

describe('phiếu chi', () => {
  beforeEach(() => quaNgay('2026-12-31'));

  it('chi tiền cơm 350.000 đ: quỹ giảm ngay, chi phí vận hành tăng, hủy thì trở lại như cũ', async () => {
    const truoc = s.chup();
    const kq = await lam('/thu-chi/chi', chi());
    expect(kq.quy).toEqual({ ten: 'Tiền mặt', truoc: 25_811_000, con: 25_461_000 });
    expect(kq.nhanXet).toEqual(['Chưa có phiếu nhóm Ăn uống nào trong ngày 31/12.']);
    expect(laiThang12()).toMatchObject({ chiPhi: 350_000, laiRong: -350_000 });
    expect((await xem(`/thu-chi/chi-tiet?id=${kq.id}`)).thayDoi).toEqual(['Tiền mặt từ 25.811.000 đ xuống 25.461.000 đ.', 'Chi phí vận hành tháng 12 tăng 350.000 đ.']);
    expect((await goi('/thu-chi/huy', { id: kq.id, lyDo: 'Ghi trùng', ghiChu: null })).nd.ma).toBe('CAN_DUYET');
    await lam('/thu-chi/huy', { id: kq.id, lyDo: 'Ghi trùng', ghiChu: null }, DUYET);
    expect(s.chup()).toEqual(truoc);
    // Phiếu hủy vẫn giữ số, vẫn nằm trong sổ, không cộng vào tổng.
    expect(await xem('/thu-chi?tu=2026-12-01&den=2026-12-31')).toMatchObject({ tongChi: 0, ds: [{ so: 'PC-001', trangThai: 'da_huy' }] });
    expect((await goi('/thu-chi/huy', { id: kq.id, lyDo: 'Ghi trùng', ghiChu: null })).nd.thongBao).toBe('Phiếu giữ lại để tra cứu.');
  });

  it('báo đúng câu từng ô của bản vẽ', async () => {
    const tcb = t.db.insert(b.quy).values({ ten: 'Techcombank', loai: 'ngan_hang' }).returning().get().id;
    s.chot('2026-12-30');
    expect(await loi('/thu-chi/chi', chi({ soTien: 0, nhomId: null, lyDo: 'cơm' }))).toEqual({ soTien: 'Số tiền phải lớn hơn 0', nhomId: 'Chọn nhóm để báo cáo tính đúng', lyDo: 'Ghi rõ hơn, ít nhất 5 chữ cái' });
    expect(await loi('/thu-chi/chi', chi({ quyId: tcb, ngay: '2026-12-30', tepIds: [tep('hoadon.xml', 'application/xml')] }))).toEqual({ quyId: 'Techcombank còn 0 đ. Chọn quỹ khác.', ngay: 'Ngày 30/12 đã chốt sổ. Chọn 31/12.', tepIds: 'hoadon.xml, chỉ nhận ảnh hoặc PDF' });
    expect(await loi('/thu-chi/chi', chi({ ngay: '2027-01-05' }))).toEqual({ ngay: 'Ngày này chưa tới' });
    // Trả nhà cung cấp, lương phải đi đúng loại phiếu, không chọn tay vào nhóm có sẵn.
    expect(await loi('/thu-chi/chi', chi({ nhomId: nhom('Trả nhà cung cấp') }))).toEqual({ nhomId: 'Chọn nhóm để báo cáo tính đúng' });
    expect(await loi('/thu-chi/chi', chi({ loai: 'khac', nhomId: null }))).toEqual({ nhomId: 'Chọn nhóm chi' });
  });

  it('một phiếu chia nhiều khoản: tổng các dòng bằng đúng tiền ra khỏi quỹ, mỗi khoản vào nhóm của mình', async () => {
    const dong = [{ nhomId: nhom('Vật tư tiêu hao'), noiDung: 'Giấy ráp, băng dính', soTien: 450_000 }, { nhomId: nhom('Sửa máy, dụng cụ'), noiDung: 'Đá cắt, lưỡi cưa', soTien: 300_000 }, { nhomId: nhom('Ăn uống'), noiDung: 'Nước uống cho thợ', soTien: 400_000 }];
    const dl = (d: unknown[], tc = {}) => chi({ soTien: 1_150_000, nguoiNhan: 'Cửa hàng Minh Tâm', nhomId: null, lyDo: null, dong: d, tepIds: [tep()], ...tc });
    expect(await loi('/thu-chi/chi', dl([dong[0], { ...dong[1], nhomId: null }, { ...dong[2], soTien: 0 }]))).toEqual({ 'dong.1.nhomId': 'Chọn nhóm cho dòng này', 'dong.2.soTien': 'Nhập số lớn hơn 0, hoặc xóa dòng', dong: 'Còn thiếu 400.000 đ so với tổng tiền trả' });
    expect(await loi('/thu-chi/chi', dl(dong, { soTien: 90_000_000 }))).toEqual({ dong: 'Còn thiếu 88.850.000 đ so với tổng tiền trả' });
    expect(await loi('/thu-chi/chi', dl([{ ...dong[0], soTien: 90_000_000 }], { soTien: 90_000_000 }))).toEqual({ quyId: 'Tiền mặt không đủ. Chọn quỹ khác.' });

    const truoc = du(s.q.tienMat);
    const kq = await lam('/thu-chi/chi', dl(dong));
    const so = t.db.select().from(b.soQuy).where(eq(b.soQuy.phieuId, kq.id)).all();
    expect(so.map((d) => d.soTien)).toEqual([-450_000, -300_000, -400_000]);
    expect(truoc - du(s.q.tienMat)).toBe(1_150_000);
    expect(s.phieu()).toMatchObject([{ so: 'PC-001', soTien: 1_150_000 }]);
    const ds = await xem('/nhom?thang=2026-12');
    expect(['Vật tư tiêu hao', 'Sửa máy, dụng cụ', 'Ăn uống'].map((ten) => ds.find((n: { ten: string }) => n.ten === ten)).map((n) => [n.soPhieu, n.soTien])).toEqual([[1, 450_000], [1, 300_000], [1, 400_000]]);
    // Nhật ký dòng tiền vẫn là một dòng cho một phiếu.
    expect((await xem('/quy/dong-tien?thang=2026-12')).dong.filter((d: { phieu: string }) => d.phieu === 'PC-001')).toMatchObject([{ soTien: -1_150_000, daHuy: false }]);
  });

  it('chi riêng cho một xe thì vào giá vốn của xe, không vào chi phí vận hành. Xe đã giao thì không chọn được', async () => {
    const x = t.db.insert(b.xe).values({ bienSo: '89A-477.20', dongXe: 'Toyota Vios', khachId: s.k.dung, taoLuc: 0 }).returning().get().id;
    expect(await loi('/thu-chi/chi', chi({ xeId: x }))).toEqual({ xeId: 'Xe này đã giao. Chọn xe khác.' });
    const dangLam = await donChuaXong();
    await lam('/thu-chi/chi', chi({ xeId: dangLam.xeId, nhomId: nhom('Vật tư tiêu hao'), lyDo: 'Thuê ngoài phay mâm xe' }));
    expect(laiThang12()).toMatchObject({ giaVon: 350_000, chiPhi: 0, laiRong: -350_000 });
    expect(laiMotXe(t.db, dangLam.bgId).giaVon).toBe(350_000);
  });

  it('cùng ngày, cùng nhóm, cùng số tiền thì hỏi lại. Từ 1.000.000 đ chưa có ảnh thì nhắc', async () => {
    await lam('/thu-chi/chi', chi());
    const lai = await goi('/thu-chi/chi', chi());
    expect([lai.nd.ma, lai.nd.canhBao[0].ngan]).toEqual(['CAN_XAC_NHAN', 'Giống phiếu PC-001. Vẫn lưu?']);
    await lam('/thu-chi/chi', chi(), { xacNhan: { [lai.nd.canhBao[0].ma]: true } });
    const lon = await goi('/thu-chi/chi', chi({ soTien: 3_180_000, nhomId: nhom('Điện, nước'), lyDo: 'Tiền điện xưởng tháng 12' }));
    expect(lon.nd.canhBao[0].tieuDe).toBe('Phiếu này chưa có ảnh chứng từ');
    await lam('/thu-chi/chi', chi({ soTien: 3_180_000, nhomId: nhom('Điện, nước'), lyDo: 'Tiền điện xưởng tháng 12', tepIds: [tep()] }));
    expect((await xem('/thu-chi?tu=2026-12-01&den=2026-12-31')).ds.map((p: { thieuAnh: boolean }) => p.thieuAnh)).toEqual([false, true, true]);
  });

  it('sửa nhóm và lý do: số dư quỹ giữ nguyên, báo cáo đổi nhóm. Ngày đã chốt thì chỉ thêm được ảnh', async () => {
    const kq = await lam('/thu-chi/chi', chi());
    const dong = () => t.db.select().from(b.soQuy).where(eq(b.soQuy.phieuId, kq.id)).all();
    const quy = du(s.q.tienMat);
    await lam('/thu-chi/sua', { id: kq.id, doiTuong: 'Cửa hàng Minh Tâm', lyDo: 'Nước uống và vật tư cho thợ', dong: [{ id: dong()[0]?.id, nhomId: nhom('Vật tư tiêu hao'), noiDung: null }] });
    expect([du(s.q.tienMat), laiThang12().chiPhi]).toEqual([quy, 350_000]);
    const p = await xem(`/thu-chi/chi-tiet?id=${kq.id}`);
    expect(p).toMatchObject({ dienGiai: 'Nước uống và vật tư cho thợ', doiTuong: 'Cửa hàng Minh Tâm', dong: [{ nhom: 'Vật tư tiêu hao', soTien: 350_000 }] });
    expect((await xem('/quy/dong-tien?thang=2026-12')).dong.filter((d: { phieu: string }) => d.phieu === 'PC-001')).toMatchObject([{ soTien: -350_000, daHuy: false, dienGiai: 'Nước uống và vật tư cho thợ' }]);
    const ds = await xem('/nhom?thang=2026-12');
    expect(['Ăn uống', 'Vật tư tiêu hao'].map((ten) => ds.find((n: { ten: string }) => n.ten === ten).soTien)).toEqual([0, 350_000]);

    s.chot('2026-12-31');
    expect((await goi('/thu-chi/sua', { id: kq.id, doiTuong: null, lyDo: 'Sửa sau khi chốt sổ', dong: [{ id: p.dong[0].id, nhomId: nhom('Ăn uống'), noiDung: null }] })).nd.thongBao).toBe('Ngày này đã chốt sổ.');
    expect(await loi('/thu-chi/huy', { id: kq.id, lyDo: 'Ghi trùng', ghiChu: null })).toEqual({ id: 'Ngày 31/12 đã chốt sổ. Lập phiếu điều chỉnh ngày hôm nay.' });
    await lam('/thu-chi/them-anh', { id: kq.id, tepIds: [tep()] });
    expect((await xem(`/thu-chi/chi-tiet?id=${kq.id}`)).tep).toHaveLength(1);
    // Hủy một phiếu đã sửa cũng trả lại đúng số.
    s.chot('2026-12-31', 'dang_sua');
    await lam('/thu-chi/huy', { id: kq.id, lyDo: 'Ghi trùng', ghiChu: null }, DUYET);
    expect([du(s.q.tienMat), laiThang12().chiPhi]).toEqual([quy + 350_000, 0]);
    expect((await xem('/quy/dong-tien?thang=2026-12')).dong.filter((d: { phieu: string }) => d.phieu === 'PC-001')).toMatchObject([{ daHuy: true }]);
  });

  /** Một xe đang làm, chưa lên đơn. */
  async function donChuaXong() {
    const g = await lam('/bao-gia/luu', { ...XE, loaiKhach: 'le', dong: [{ ...cong('Gò nắn tai xe trước', 900_000, 'khach') }], chietKhau: 0, hieuLuc: '2027-01-15', henXong: '2027-01-02T17:00', tepIds: [] });
    return { bgId: g.id as number, xeId: t.db.select().from(b.baoGia).where(eq(b.baoGia.id, g.id)).get()?.xeId as number };
  }
});

describe('phiếu thu', () => {
  beforeEach(() => quaNgay('2026-12-31'));
  const thu = (tc = {}) => ({ nhomId: nhom('Bán phế liệu'), ngay: '2026-12-31', soTien: 350_000, quyId: s.q.tienMat, maGiaoDich: null, nguoiNop: 'Cơ sở thu mua sắt vụn', lyDo: 'Bán cản cũ, vỏ kim loại hỏng tháng 12', tepIds: [], ...tc });

  it('bán phế liệu 350.000 đ vào thu nhập khác. Tiền bán hàng thì bắt thu từ đơn', async () => {
    await lam('/thu-chi/thu', thu());
    expect(laiThang12()).toMatchObject({ doanhThu: 0, thuKhac: 350_000, laiRong: 350_000 });
    expect(await loi('/thu-chi/thu', thu({ nhomId: nhom('Khách trả tiền đơn'), ngay: '2027-01-05' }))).toEqual({ nhomId: 'Tiền bán hàng phải thu từ đơn bán, để không ghi hai lần', ngay: 'Ngày này chưa tới' });
    expect(await loi('/thu-chi/thu', thu({ nhomId: null, soTien: -350_000, quyId: null, lyDo: 'sắt' }))).toEqual({ nhomId: 'Chọn nhóm thu', soTien: 'Nhập số lớn hơn 0', quyId: 'Chọn quỹ nhận tiền', lyDo: 'Ghi rõ hơn, ít nhất 5 chữ cái' });
  });

  it('thu một đơn: gõ thừa số 0 thì hỏi, thu đủ thì đơn thành Đã trả đủ. Hủy phiếu thì đơn nợ lại', async () => {
    const d = await lam('/don-ban/ban-le', { ngay: '2026-12-31', loaiKhach: 'le', khachId: s.k.dung, xeId: null, dong: [{ loai: 'dich_vu', ten: 'Đánh bóng toàn xe', dvt: 'Lần', soLuong: 1000, donGia: 2_650_000 }], thuNgay: 0, ghiNo: 2_650_000, hanTra: '2027-01-10', quyId: null, maGiaoDich: null });
    const khoanId = await khoanCua(d.id, s.k.dung);
    const dl = (tc = {}) => ({ khoanId, soTien: 2_650_000, quyId: s.q.vcb, ngay: '2026-12-31', maGiaoDich: 'FT26365142', nguoiNop: null, lyDo: 'Trả tiền đơn BH-001', tepIds: [], ...tc });
    expect(await loi('/thu-chi/thu-don', dl({ soTien: 26_500_000 }))).toEqual({ soTien: 'Đơn này chỉ còn 2.650.000 đ. Thừa số 0?' });
    expect(await loi('/thu-chi/thu-don', dl({ soTien: 2_700_000 }))).toEqual({ soTien: 'Đơn này chỉ còn 2.650.000 đ.' });
    expect(await loi('/thu-chi/thu-don', dl({ khoanId: null, lyDo: null }))).toEqual({ khoanId: 'Chọn đơn khách trả', lyDo: 'Nhập lý do thu' });
    const doanhThu = laiThang12().doanhThu;
    const p = await lam('/thu-chi/thu-don', dl());
    expect([(await donXem(d.id)).trangThai, laiThang12().doanhThu]).toEqual(['thu_du', doanhThu]);
    await lam('/thu-chi/huy', { id: p.id, lyDo: 'Ghi trùng', ghiChu: null }, DUYET);
    expect((await donXem(d.id)).trangThai).toBe('con_no');
  });

  it('phiếu tự tạo từ đơn thì hủy ở đơn: PT ghi Đã hủy, đơn trở lại Chưa thu tiền, kho và doanh thu giữ nguyên', async () => {
    const d = await lam('/don-ban/ban-le', { ngay: '2026-12-31', loaiKhach: 'le', khachId: s.k.dung, xeId: null, dong: [{ loai: 'hang_hoa', matHangId: s.h.ba, dvt: 'Cái', soLuong: 2000, donGia: 195_000 }], thuNgay: 390_000, ghiNo: 0, hanTra: null, quyId: s.q.tienMat, maGiaoDich: null });
    const phieu = s.phieu()[0];
    expect((await goi('/thu-chi/huy', { id: phieu?.id, lyDo: 'Ghi trùng', ghiChu: null })).nd.thongBao).toBe('Hủy ở chứng từ gốc để hai bên khớp nhau.');
    const truoc = s.chup();
    const dl = { id: d.id, lyDo: 'Khách chuyển khoản, ghi nhầm tiền mặt', ghiChu: 'Lập lại phiếu thu vào Vietcombank.' };
    expect((await goi('/don-ban/huy-thu', dl)).nd.ma).toBe('CAN_DUYET');
    await lam('/don-ban/huy-thu', dl, DUYET);
    const sau = s.chup();
    expect([sau.quy.tienMat, sau.kho, sau.laiLo, sau.no.phai_thu]).toEqual([truoc.quy.tienMat - 390_000, truoc.kho, truoc.laiLo, 390_000]);
    expect((await donXem(d.id)).trangThai).toBe('cho_thu');
    expect(s.phieu()[0]).toMatchObject({ so: 'PT-001', trangThai: 'da_huy' });
    await lam('/don-ban/thu', { donBanId: d.id, dong: [{ khoanId: await khoanCua(d.id, s.k.dung), cach: s.q.vcb, soTien: 390_000, maGiaoDich: 'FT1' }] });
    expect((await donXem(d.id)).trangThai).toBe('thu_du');
  });

  it('hoàn tiền đơn phải duyệt. Gara chịu thì lãi giảm, không thì khách nợ lại', async () => {
    const d = await lam('/don-ban/ban-le', { ngay: '2026-12-31', loaiKhach: 'le', khachId: s.k.dung, xeId: null, dong: [{ loai: 'dich_vu', ten: 'Đánh bóng toàn xe', dvt: 'Lần', soLuong: 1000, donGia: 1_000_000 }], thuNgay: 1_000_000, ghiNo: 0, hanTra: null, quyId: s.q.tienMat, maGiaoDich: null });
    const khoanId = await khoanCua(d.id, s.k.dung);
    const dl = (tc = {}) => ({ khoanId, soTien: 200_000, quyId: s.q.tienMat, maGiaoDich: null, aiChiu: 'gara', lyDo: 'Khách phàn nàn xước sơn', tepIds: [], ...tc });
    expect(await loi('/thu-chi/hoan-don', dl({ soTien: 1_200_000 }))).toEqual({ soTien: 'Lớn hơn số khách đã trả 1.000.000 đ' });
    expect((await goi('/thu-chi/hoan-don', dl())).nd.ma).toBe('CAN_DUYET');
    const truoc = { quy: du(s.q.tienMat), lai: laiThang12().laiRong };
    const p = await lam('/thu-chi/hoan-don', dl(), DUYET);
    expect([du(s.q.tienMat), laiThang12().laiRong, conNo(t.db, khoanId)]).toEqual([truoc.quy - 200_000, truoc.lai - 200_000, 0]);
    await lam('/thu-chi/huy', { id: p.id, lyDo: 'Ghi trùng', ghiChu: null }, DUYET);
    expect([du(s.q.tienMat), laiThang12().laiRong, conNo(t.db, khoanId)]).toEqual([truoc.quy, truoc.lai, 0]);
    await lam('/thu-chi/hoan-don', dl({ aiChiu: 'khach' }), DUYET);
    expect([laiThang12().laiRong, conNo(t.db, khoanId), (await donXem(d.id)).trangThai]).toEqual([truoc.lai, 200_000, 'cho_thu']);
  });

  it('phiếu cọc đã trừ vào đơn thì không hủy được, tiền trong quỹ và số nợ giữ nguyên', async () => {
    const g = await lam('/bao-gia/luu', { ...XE, loaiKhach: 'le', congTyBhId: null, soHoSo: null, dong: [{ loai: 'dich_vu', ten: 'Sơn cả xe', dvt: 'Lần', soLuong: 1000, donGia: 6_400_000 }], chietKhau: 0, hieuLuc: '2027-01-15', henXong: '2027-01-02T17:00', tepIds: [], chia: null });
    await lam('/bao-gia/gui', { id: g.id });
    const ban = (await xem(`/bao-gia/chi-tiet?id=${g.id}`)).cacBan.at(-1);
    await lam('/bao-gia/duyet', { id: g.id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: '2026-12-04T08:50', henXong: '2027-01-02T17:00', tepIds: [] });
    const c = await lam('/coc/nhan', { baoGiaId: g.id, soTien: 1_920_000, quyId: s.q.tienMat, maGiaoDich: null, ngay: '2026-12-04', khiBo: 'tru_phu_tung' });
    // Cọc còn giữ thì hoàn được, nên có trong gợi ý khi lập phiếu chi. Xe có báo giá đang làm cũng được gợi ý.
    expect(await xem('/thu-chi/goi-y')).toMatchObject({ coc: [{ khoanId: c.khoanId, con: 1_920_000 }], don: [], xe: [expect.any(Number)] });
    for (const v of (await xem(`/bao-gia/chi-tiet?id=${g.id}`)).viec) await lam('/phan-cong/luu', { id: v.id, thoId, henXong: v.henXong, trangThai: 'da_xong' });
    const d = await lam('/don-ban/tu-bao-gia', { baoGiaId: g.id, ngay: '2026-12-04' });
    const khoanId = await khoanCua(d.id, s.k.dung);
    await lam('/don-ban/thu', { donBanId: d.id, dong: [{ khoanId, cach: `coc:${c.khoanId}`, soTien: 1_920_000 }, { khoanId, cach: s.q.tienMat, soTien: 4_480_000 }] });
    expect(await xem('/thu-chi/goi-y')).toMatchObject({ coc: [], don: [{ id: khoanId, so: d.so, daTra: 6_400_000 }] });
    const cocPhieu = s.phieu().find((p) => p.soTien === 1_920_000);
    const truoc = s.chup();
    const r = await goi('/thu-chi/huy', { id: cocPhieu?.id, lyDo: 'Ghi trùng', ghiChu: null }, DUYET);
    expect(r.nd.loi).toEqual({ id: `Tiền cọc này đã dùng ở ${d.so}. Hủy lần đó trước.` });
    expect(s.chup()).toEqual(truoc);
    expect(s.phieu().find((p) => p.id === cocPhieu?.id)?.trangThai).toBe('da_ghi');
    // Hủy lần thu của đơn thì cọc trở lại, lúc đó mới hủy được phiếu cọc.
    await lam('/don-ban/huy-thu', { id: d.id, lyDo: 'Ghi trùng', ghiChu: null }, DUYET);
    expect(conNo(t.db, c.khoanId)).toBe(1_920_000);
    await lam('/thu-chi/huy', { id: cocPhieu?.id, lyDo: 'Ghi trùng', ghiChu: null }, DUYET);
    expect([du(s.q.tienMat), conNo(t.db, c.khoanId), conNo(t.db, khoanId)]).toEqual([25_811_000, 0, 6_400_000]);
  });

  it('chi tiết phiếu dẫn về đúng chứng từ gốc', async () => {
    const d = await lam('/don-ban/ban-le', { ngay: '2026-12-04', loaiKhach: 'le', khachId: s.k.dung, xeId: null, dong: [{ loai: 'dich_vu', ten: 'Rửa xe', dvt: 'Lần', soLuong: 1000, donGia: 100_000 }], thuNgay: 100_000, ghiNo: 0, hanTra: null, quyId: s.q.tienMat, maGiaoDich: null });
    const c = await lam('/quy/chuyen', { tuQuyId: s.q.tienMat, denQuyId: s.q.vcb, soTien: 1_000_000, phi: 0, lyDo: 'Nộp tiền mặt vào ngân hàng' });
    const tay = await lam('/thu-chi/chi', chi({ ngay: '2026-12-04' }));
    expect(c.id).toBeGreaterThan(0);
    expect((await xem(`/thu-chi/chi-tiet?id=${s.phieu()[0]?.id}`)).goc).toBe(`/ban-hang/${d.id}`);
    expect((await xem(`/thu-chi/chi-tiet?id=${tay.id}`)).goc).toBeNull();
    expect((await xem('/thu-chi/goi-y')).nguoiNhan).toEqual([(await xem(`/thu-chi/chi-tiet?id=${tay.id}`)).doiTuong]);
  });
});

describe('khoản định kỳ', () => {
  beforeEach(() => quaNgay('2026-12-31'));
  const dinhKy = (tc = {}) => ({ id: null, ten: 'Tiền thuê xưởng', nhomId: nhom('Mặt bằng'), soTien: 5_000_000, lapLai: 'thang', ngayTra: 5, nhacTruoc: 5, quyId: s.q.vcb, nguoiNhan: 'Chủ nhà', kyDau: null, ...tc });

  it('đến ngày thì nhắc và điền sẵn, không tự trừ tiền. Lưu phiếu thì sang kỳ sau, hủy phiếu thì kỳ đó lại chưa trả', async () => {
    const kq = await lam('/dinh-ky/luu', dinhKy());
    expect(kq).toMatchObject({ ngay: '2027-01-05', nhacTu: '2026-12-31' });
    const mo = async () => (await xem('/dinh-ky'))[0];
    expect(await mo()).toMatchObject({ ky: '2027-01', ngay: '2027-01-05', nhac: true, lap: 'Ngày 05 hằng tháng', tinhTrang: { cau: 'Còn 5 ngày' } });
    const truoc = s.chup();
    await quaNgay('2027-01-06');
    expect(await mo()).toMatchObject({ nhac: true, tinhTrang: { cau: 'Quá hạn 1 ngày' } });
    // Quá ngày trả mà không ai lập phiếu thì tiền vẫn nguyên.
    expect(s.chup()).toEqual(truoc);
    const dl = chi({ soTien: 5_000_000, quyId: s.q.vcb, ngay: '2027-01-06', nhomId: nhom('Mặt bằng'), lyDo: 'Tiền thuê xưởng tháng 1', dinhKy: { id: kq.id, ky: '2027-01' }, tepIds: [tep()] });
    const p = await lam('/thu-chi/chi', dl);
    expect(du(s.q.vcb)).toBe(truoc.quy.vcb - 5_000_000);
    expect(await mo()).toMatchObject({ ky: '2027-02', ngay: '2027-02-05', nhac: false, tinhTrang: { cau: 'Chưa đến hạn' }, lanTruoc: 5_000_000 });
    expect((await xem(`/thu-chi/chi-tiet?id=${p.id}`)).thayDoi).toContain('Khoản định kỳ Tiền thuê xưởng, kỳ tháng 1 đã trả.');
    const lai = await goi('/thu-chi/chi', { ...dl, soTien: 5_100_000, tepIds: [tep()] });
    expect(lai.nd.canhBao[0].noiDung).toBe('Khoản Tiền thuê xưởng kỳ tháng 1 đã có phiếu PC-001. Vẫn lập thêm?');
    expect((await goi('/dinh-ky/xoa', { id: kq.id })).nd.thongBao).toBe('Đã có phiếu của kỳ trước.');
    await lam('/thu-chi/huy', { id: p.id, lyDo: 'Ghi trùng', ghiChu: null }, DUYET);
    expect(await mo()).toMatchObject({ ky: '2027-01', nhac: true });
  });

  it('báo đúng 7 lỗi của bản vẽ, trùng tên thì chặn', async () => {
    expect(await loi('/dinh-ky/luu', dinhKy({ ten: 'ab', nhomId: null, soTien: -100_000, lapLai: null, ngayTra: 35, nhacTruoc: 50, quyId: null }))).toEqual({
      ten: 'Nhập tên khoản chi, từ 3 chữ cái', nhomId: 'Chọn nhóm chi', soTien: 'Nhập số từ 0. Để trống nếu mỗi tháng một khác.', lapLai: 'Chọn hằng tháng, quý hoặc năm', ngayTra: 'Nhập ngày từ 1 đến 31', nhacTruoc: 'Nhập từ 0 đến 15 ngày', quyId: 'Chọn quỹ',
    });
    await lam('/dinh-ky/luu', dinhKy({ ten: 'Tiền điện xưởng', soTien: null, ngayTra: 31 }));
    expect(await loi('/dinh-ky/luu', dinhKy({ ten: 'tiền điện xưởng' }))).toEqual({ ten: 'Đã có khoản này' });
    expect((await xem('/dinh-ky'))[0]).toMatchObject({ lap: 'Cuối tháng', ngay: '2026-12-31', tinhTrang: { cau: 'Đến hạn hôm nay' } });
  });

  it('tạm dừng thì thôi nhắc và không lập phiếu được, dùng lại thì tính từ kỳ gần nhất. Nhắc lại ngày mai', async () => {
    const { id } = await lam('/dinh-ky/luu', dinhKy());
    await lam('/dinh-ky/nhac-mai', { id });
    expect((await xem('/dinh-ky'))[0].nhac).toBe(false);
    await quaNgay('2027-01-01');
    expect((await xem('/dinh-ky'))[0].nhac).toBe(true);
    await lam('/dinh-ky/dung', { id, hoatDong: false });
    expect((await xem('/dinh-ky'))[0]).toMatchObject({ nhac: false, tinhTrang: { cau: 'Tạm dừng' } });
    expect((await goi('/thu-chi/chi', chi({ ngay: '2027-01-01', dinhKy: { id, ky: '2027-01' } }))).nd.thongBao).toBe('Khoản này đang tạm dừng.');
    await quaNgay('2027-04-10');
    await lam('/dinh-ky/dung', { id, hoatDong: true });
    expect((await xem('/dinh-ky'))[0]).toMatchObject({ ky: '2027-05', tinhTrang: { cau: 'Chưa đến hạn' } });
    await lam('/dinh-ky/xoa', { id });
    expect(await xem('/dinh-ky')).toEqual([]);
  });
});

describe('sổ thu chi', () => {
  it('đầu kỳ cộng thu trừ chi bằng hiện còn, chuyển quỹ không phải thu chi, in theo quỹ có số còn lại từng dòng', async () => {
    await quaNgay('2026-12-31', '16:00');
    await lam('/thu-chi/thu', { nhomId: nhom('Bán phế liệu'), ngay: '2026-12-31', soTien: 1_539_000, quyId: s.q.tienMat, maGiaoDich: null, nguoiNop: null, lyDo: 'Bán phế liệu cuối năm', tepIds: [] });
    await lam('/quy/chuyen', { tuQuyId: s.q.tienMat, denQuyId: s.q.vcb, soTien: 1_000_000, phi: 0, lyDo: 'Nộp tiền mặt vào ngân hàng' });
    await lam('/thu-chi/chi', chi());
    const moi = await xem('/thu-chi?tu=2026-12-31&den=2026-12-31');
    expect(moi).toMatchObject({ dauKy: 122_011_000, tongThu: 1_539_000, tongChi: 350_000, cuoiKy: 123_200_000, tienMat: 26_000_000, khac: 0 });
    expect(await xem(`/thu-chi?tu=2026-12-31&den=2026-12-31&quyId=${s.q.tienMat}`)).toMatchObject({ dauKy: 25_811_000, khac: -1_000_000, cuoiKy: 26_000_000 });
    expect(await xem(`/in/so-thu-chi?quyId=${s.q.tienMat}&tu=2026-12-31&den=2026-12-31`)).toMatchObject({
      quy: 'Tiền mặt', dau: 25_811_000, cuoi: 26_000_000, dong: [{ so: 'PT-001', soTien: 1_539_000, con: 27_350_000 }, { so: 'CQ-001', soTien: -1_000_000, con: 26_350_000 }, { so: 'PC-001', soTien: -350_000, con: 26_000_000 }],
    });
    const r = await t.app.inject({ method: 'GET', url: '/api/thu-chi/excel?tu=2026-12-01&den=2026-12-31', headers: { cookie: t.cookie.ke_toan as string } });
    expect([r.statusCode, r.rawPayload.subarray(0, 2).toString()]).toEqual([200, 'PK']);
  });
});
