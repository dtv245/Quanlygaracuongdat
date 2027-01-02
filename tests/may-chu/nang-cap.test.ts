import { readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { soDuQuy, tonKho } from '../../apps/server/src/nghiepVu/ghiSo.ts';
import { dangGiu } from '../../apps/server/src/nghiepVu/giuHang.ts';
import { type MayThu, taoThu } from './thu.ts';

/**
 * Sổ mẫu do chính bản 1.1.0 tạo ra qua API: một xe đã giao còn bảo hiểm nợ, một xe đã trả bằng nút Trả xe cũ,
 * một báo giá có giảm từng dòng đang chờ khách, một xe thợ đang làm theo phân công, một đơn bán lẻ còn nợ.
 */
const doc = (ten: string) => readFileSync(new URL(`../so-mau/${ten}`, import.meta.url), 'utf8');
const SO_CU = doc('ban-1.1.0.sql');
type DongSo = { ten: string; soLuong: number; donGia: number; giam: number; thanhTien?: number };
const LUC_CU = JSON.parse(doc('ban-1.1.0.json')) as {
  chup: { quy: { tienMat: number; vcb: number }; kho: Record<string, number>; giu: { den: number }; no: { phai_thu: number } };
  don: { id: number; so: string; khoan: [number, number][]; dong: DongSo[] }[];
  baoGia: { id: number; so: string; trangThai: string; tien: Record<string, unknown>; dong: DongSo[] }[];
};

let t: MayThu;
const xem = (duong: string) => t.xem('ke_toan', duong);
beforeEach(async () => void (t = await taoThu('2026-12-30T17:00:00+07:00', undefined, SO_CU)));
afterEach(() => t.dong());

describe('Cập nhật từ bản 1.1.0', () => {
  it('mọi bảng cũ giữ nguyên từng dòng, từng cột', () => {
    const cu = new Database(':memory:');
    cu.pragma('foreign_keys = OFF');
    cu.exec(SO_CU);
    const bang = (cu.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%'").all() as { name: string }[]).map((x) => x.name);
    expect(bang.length).toBeGreaterThan(40);
    let soDong = 0;
    for (const ten of bang) {
      if (ten === 'phien') continue; // Phiên đăng nhập, mở lại phần mềm thì đăng nhập lại.
      const cot = (cu.pragma(`table_info(${ten})`) as { name: string }[]).map((c) => c.name).filter((c) => !(ten === 'nguoi_dung' && c === 'mat_khau'));
      const doc = (d: Database.Database) => d.prepare(`SELECT ${cot.map((c) => `"${c}"`).join(',')} FROM "${ten}" ORDER BY rowid`).raw().all();
      const truoc = doc(cu);
      soDong += truoc.length;
      // Bảng cũ chỉ được có thêm dòng mới ở cuối, ví dụ nhật ký đăng nhập, không được đổi dòng đã có.
      expect(doc(t.sqlite).slice(0, truoc.length), ten).toEqual(truoc);
    }
    expect(soDong).toBeGreaterThan(150);
    expect(t.sqlite.pragma('foreign_key_check')).toEqual([]);
    cu.close();
  });

  it('quỹ, kho, công nợ, tiền từng báo giá và từng đơn bằng lúc còn bản cũ', async () => {
    expect([soDuQuy(t.db, 1), soDuQuy(t.db, 2)]).toEqual([LUC_CU.chup.quy.tienMat, LUC_CU.chup.quy.vcb]);
    expect([1, 2, 3, 4].map((id) => tonKho(t.db, id))).toEqual(Object.values(LUC_CU.chup.kho));
    expect(dangGiu(t.db, 2)).toBe(LUC_CU.chup.giu.den);
    for (const d of LUC_CU.don) {
      const nay = await xem(`/don-ban/chi-tiet?id=${d.id}`);
      expect(nay.khoan.map((k: { phaiTra: number; con: number }) => [k.phaiTra, k.con])).toEqual(d.khoan);
      expect(nay.dong).toMatchObject(d.dong);
    }
    for (const g of LUC_CU.baoGia) {
      const nay = await xem(`/bao-gia/chi-tiet?id=${g.id}`);
      expect(nay.baoGia.so).toBe(g.so);
      // Báo giá cũ có giảm 10% và 5% ở từng dòng thì tiền vẫn như đã báo khách.
      expect(nay.tien).toEqual({ ...g.tien, giamTien: 0 });
      expect(nay.cacBan.at(-1).dong).toMatchObject(g.dong);
      // Phiếu cũ ở trạng thái Đang làm thì hiện là Khách đã duyệt.
      expect(nay.trangThai).toBe(g.trangThai === 'dang_lam' ? 'da_duyet' : g.trangThai);
    }
  });

  it('phiếu đã giao, đã trả vẫn xem được, xe đang ở xưởng vào màn Xe trong gara, nợ cũ vào Đã ra chưa trả tiền', async () => {
    const ds = (await xem('/tiep-nhan')) as { bienSo: string; trangThai: string }[];
    expect(ds.map((x) => [x.bienSo, x.trangThai]).toSorted()).toEqual([['89A-204.55', 'dang_o_xuong'], ['89A-345.67', 'dang_o_xuong'], ['89C-112.99', 'da_giao'], ['99A-318.20', 'da_tra']]);
    expect(((await xem('/xe-trong-gara')) as { bienSo: string }[]).map((x) => x.bienSo).toSorted()).toEqual(['89A-204.55', '89A-345.67']);
    expect(await xem('/xe-trong-gara/ngay?ngay=2026-12-30')).toMatchObject({ dau: 0, vao: 4, ra: 2, con: 2 });
    const no = await xem('/xe-trong-gara/chua-tra');
    expect(no.ds).toMatchObject([{ bienSo: '89C-112.99', con: 4_350_000 }]);
    expect(no.tong + no.khongXe + no.chuaGiao).toBe(LUC_CU.chup.no.phai_thu);
    // Xe có báo giá đã duyệt ở bản cũ thì bản mới vẫn không cho ra khi chưa có đơn.
    const lan = ((await xem('/xe-trong-gara')) as { bienSo: string; tiepNhanId: number }[]).find((x) => x.bienSo === '89A-204.55');
    expect((await t.goi('ke_toan', '/xe-trong-gara/khong-sua', { tiepNhanId: lan?.tiepNhanId })).ma).toBe(409);
    // Xe đang làm dở ở bản cũ đi tiếp được đến lúc giao.
    const don = await t.lam('ke_toan', '/don-ban/tu-bao-gia', { baoGiaId: 3, ngay: '2026-12-30' });
    expect(don.tong).toBe(1_490_000);
  });
});
