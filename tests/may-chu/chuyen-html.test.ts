import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { laiLoKy } from '../../apps/server/src/nghiepVu/laiLo.ts';
import { type MayThu, taoThu } from './thu.ts';

let t: MayThu;
beforeEach(async () => void (t = await taoThu()));
afterEach(() => t.dong());

/** Dữ liệu mẫu lấy thẳng từ file HTML cũ, đúng như nút Sao lưu của nó ghi ra. */
const nguon = readFileSync(new URL('../../docs/ban-cu/garapro.html', import.meta.url), 'utf8');
// oxlint-disable-next-line typescript/no-explicit-any -- dữ liệu cũ không có kiểu
const mau = (): any => JSON.parse(JSON.stringify(runInNewContext(`(${/const defaultData = (\{[\s\S]*?\n {4}\});/.exec(nguon)?.[1]})`)));
const dl = (d = mau(), tc = {}) => ({ noiDung: JSON.stringify(d, null, 2), tenTep: 'GaraPro_CuongDat_Backup_2026-12-31.json', ngay: '2026-12-31', sua: {}, ...tc });
const chuyen = (d?: unknown, tc = {}, hoi = {}) => t.goi('chu_gara', '/chuyen-html', dl(d, tc), hoi);
const quy = async () => Object.fromEntries((await t.xem('chu_gara', '/danh-muc')).quy.map((q: { ten: string; soDu: number }) => [q.ten, q.soDu]));
const ton = async () => Object.fromEntries((await t.xem('chu_gara', '/danh-muc')).matHang.map((m: { ma: string; ton: number }) => [m.ma, m.ton]));

describe('chuyển dữ liệu từ bản HTML', () => {
  it('quỹ, tồn kho, công nợ bằng đúng số cũ. Phiếu cũ chỉ để tra cứu, không vào báo cáo', async () => {
    const r = await chuyen();
    expect(r).toMatchObject({ ma: 200, nd: { quy: 134_550_000, phaiThu: 1_800_000, phaiTra: 2_400_000, soMon: 4, soPhieuCu: 9, soNhanVien: 2 } });
    expect(await quy()).toEqual({ 'Tiền mặt': 19_550_000, Vietcombank: 80_000_000, 'MB Bank': 35_000_000 });
    expect(await ton()).toEqual({ 'PT-01': 1000, 'PT-02': 10_000, 'SN-01': 5000, 'SN-02': 8000 });
    expect((await t.xem('ke_toan', '/cong-no')).map((k: { ten: string; gocSo: string; con: number; ngay: string }) => [k.ten, k.gocSo, k.con, k.ngay])).toEqual([['Phụ Tùng Hùng Phát', 'MH-102 cũ', 2_400_000, '2026-12-03'], ['Bảo Việt Hưng Yên', 'BH-02 cũ', 1_800_000, '2026-12-04']]);
    const lai = laiLoKy(t.db, '2026-01-01', '2027-12-31');
    expect([lai.doanhThu, lai.giaVon, lai.chiPhi, lai.laiRong]).toEqual([0, 0, 0, 0]);
    expect(t.db.select().from(b.phieuThuChi).all()).toEqual([]);
    const cu = await t.xem('ke_toan', '/chuyen-html/phieu-cu?loai=mua');
    expect(cu.ds.map((p: { so: string; soTien: number }) => [p.so, p.soTien])).toEqual([['MH-102', 2_400_000], ['MH-101', 2_600_000]]);
    expect(cu.lan.tenTep).toBe('GaraPro_CuongDat_Backup_2026-12-31.json');
    // Lương tháng nhập mới, nên nhân viên có tên mà chưa có mức lương.
    expect((await t.xem('ke_toan', '/nhan-vien')).map((n: { ten: string; viTri: string; luongThang: number }) => [n.ten, n.viTri, n.luongThang])).toEqual([['Nguyễn Văn Cường', 'Thợ gò', 0], ['Trần Văn Đạt', 'Thợ sơn', 0]]);
    expect((await t.xem('ke_toan', '/xe/chi-tiet?id=1')).xe).toMatchObject({ bienSo: '89A-345.67', dongXe: 'Toyota Vios 2021' });
  });

  it('chạy lần hai thì hỏi trước khi thay. Thay xong là số của file mới, không cộng thêm', async () => {
    await chuyen();
    const d = mau();
    d.soquy[0].tien = 21_000_000;
    d.kho[1].ton = 7;
    d.banhang[1].tt = 'Tiền mặt';
    const hoi = await chuyen(d);
    expect(hoi.nd).toMatchObject({ ma: 'CAN_XAC_NHAN', canhBao: [{ tieuDe: 'Đã có dữ liệu. Thay thế?' }] });
    expect(await quy()).toMatchObject({ 'Tiền mặt': 19_550_000 });
    expect((await chuyen(d, {}, { xacNhan: { [hoi.nd.canhBao[0].ma]: true } })).ma).toBe(200);
    expect(await quy()).toEqual({ 'Tiền mặt': 20_550_000, Vietcombank: 80_000_000, 'MB Bank': 35_000_000 });
    expect(await ton()).toMatchObject({ 'PT-02': 7000, 'SN-01': 5000 });
    expect((await t.xem('ke_toan', '/cong-no')).map((k: { ten: string }) => k.ten)).toEqual(['Phụ Tùng Hùng Phát']);
    expect((await t.xem('ke_toan', '/nhan-vien'))).toHaveLength(2);
    expect((await t.xem('ke_toan', '/chuyen-html/phieu-cu')).ds).toHaveLength(9);
  });

  it('đã hủy tay một khoản nợ chuyển sang, rồi chuyển lại: vẫn ra đúng số của file', async () => {
    await chuyen();
    const no = (await t.xem('ke_toan', '/cong-no')).find((k: { ten: string }) => k.ten === 'Bảo Việt Hưng Yên');
    const huy = await t.goi('chu_gara', '/cong-no/huy-no-dau', { id: no.id, lyDo: 'Ghi nhầm khách' });
    expect(huy.ma).toBe(200);
    expect(await t.xem('ke_toan', '/cong-no')).toHaveLength(1);
    const hoi = await chuyen();
    expect(hoi.nd.canhBao).toHaveLength(1);
    expect((await chuyen(undefined, {}, { xacNhan: { [hoi.nd.canhBao[0].ma]: true } })).ma).toBe(200);
    expect((await t.xem('ke_toan', '/cong-no')).map((k: { con: number }) => k.con)).toEqual([2_400_000, 1_800_000]);
  });

  it('đã nhập phiếu mới thì không cho chuyển lại, để số không bị cộng hai lần', async () => {
    await chuyen();
    const { nhom, quy: q } = await t.xem('ke_toan', '/danh-muc');
    await t.lam('ke_toan', '/thu-chi/chi', { loai: 'chi_phi', soTien: 100_000, quyId: q[0].id, nhomId: nhom.find((n: { ten: string }) => n.ten === 'Ăn uống').id, ngay: '2026-12-31', lyDo: 'Tiền cơm thợ', nguoiNhan: '', xeId: null, maGiaoDich: '', dong: null, dinhKy: null, tepIds: [] });
    const r = await chuyen();
    expect(r).toMatchObject({ ma: 409, nd: { ma: 'DA_CO_PHIEU' } });
    expect(r.nd.thongBao).toContain('PC-001');
    expect(await quy()).toMatchObject({ 'Tiền mặt': 19_450_000 });
  });

  it('còn dòng lỗi thì không chuyển gì. Chọn cách xử lý xong thì chuyển được và vẫn khớp', async () => {
    const d = mau();
    d.kho.push({ kho: 'Kho Sơn Gò', ma: 'SN-02', ten: 'Bả Matit', dvt: 'Cái', ton: 3, dongia: 160_000 });
    d.banhang.push({ id: 'BH-12', ngay: '2026-12-05', doituong: 'Khách lẻ', khach: 'C. Lan', loai: 'Hàng hóa', maHangKho: 'PT-09', ten: 'Gương', sl: 1, dongia: 500_000, tong: 500_000, tt: 'Tiền mặt' });
    const doc = await t.tho('POST', '/chuyen-html/doc', { noiDung: JSON.stringify(d) }, t.cookie.chu_gara);
    expect(doc.nd.muc.map((m: { ten: string; soDong: number; docDuoc: number }) => [m.ten, m.soDong, m.docDuoc])).toEqual([['Quỹ tiền', 4, 4], ['Kho', 5, 4], ['Bán hàng', 3, 2], ['Mua hàng', 2, 2], ['Công nợ', 2, 2], ['Báo giá', 1, 1], ['Nhân viên', 2, 2]]);
    expect(doc.nd.tamUng).toEqual([{ ten: 'Nguyễn Văn Cường', soTien: 1_000_000 }, { ten: 'Trần Văn Đạt', soTien: 500_000 }]);
    expect((await chuyen(d)).nd.loi).toEqual({ 'kho:4': 'Dòng 5: mã SN-02 bị trùng. Chọn dòng giữ lại.', 'ban:2': 'Dòng 3: bán PT-09 nhưng kho không có mã này. Tạo mã, hoặc bỏ dòng.' });
    expect(t.db.select().from(b.quy).all()).toEqual([]);
    expect((await chuyen(d, { sua: { 'kho:4': 'cong', 'ban:2': 'tao' } })).ma).toBe(200);
    expect(await ton()).toMatchObject({ 'SN-02': 11_000, 'PT-09': 0 });
  });

  it('chỉ chủ gara chuyển được, file lạ thì báo đúng câu', async () => {
    expect((await t.goi('ke_toan', '/chuyen-html', dl())).ma).toBe(403);
    expect((await t.tho('POST', '/chuyen-html/doc', { noiDung: '{"a":1}' }, t.cookie.ke_toan)).ma).toBe(403);
    for (const noiDung of ['{"a":1}', 'không phải json']) expect((await t.tho('POST', '/chuyen-html/doc', { noiDung }, t.cookie.chu_gara)).nd.loi).toEqual({ tep: 'File dữ liệu không đúng cấu trúc GaraPro' });
  });

  it('chạy song song: chuyển xong thì không lệch chỗ nào, nhập thiếu một phiếu bên này thì chỉ ra đúng chỗ', async () => {
    await chuyen();
    const so = async (d: unknown) => (await t.tho('POST', '/chuyen-html/so', { noiDung: JSON.stringify(d) }, t.cookie.ke_toan)).nd;
    const dau = await so(mau());
    expect([dau.quy.lech, dau.kho.lech, dau.phaiThu.lech, dau.phaiTra.lech]).toEqual([[], [], [], []]);
    const d = mau();
    d.soquy.push({ id: 9, ngay: '2027-01-01 09:00', kenh: 'Tiền mặt', loai: 'Chi', lydo: 'Tiền cơm', tien: 350_000 });
    d.kho[0].ton = 0;
    const s = await so(d);
    expect(s.quy.lech).toEqual([{ ten: 'Tiền mặt', cu: 19_200_000, moi: 19_550_000 }]);
    expect(s.kho.lech).toEqual([{ ten: 'PT-01, Cản trước Toyota Vios', cu: 0, moi: 1000 }]);
  });
});
