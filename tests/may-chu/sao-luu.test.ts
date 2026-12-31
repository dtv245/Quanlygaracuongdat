import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { HeThong } from '../../apps/server/src/app.ts';
import * as b from '../../apps/server/src/db/bang.ts';
import { buocDaQua, chepTruocCapNhat, moDuLieu, moSqlite, SO_BUOC } from '../../apps/server/src/db/mo.ts';
import { docKhoa, ghiKhoa } from '../../apps/server/src/khoa.ts';
import { maHoa } from '../../apps/server/src/khung/maHoa.ts';
import { khoaTuMatKhau } from '../../apps/server/src/khung/matKhau.ts';
import { apDungKhoiPhuc, chuanBi, docBan, timKhoaBan } from '../../apps/server/src/nghiepVu/khoiPhuc.ts';
import { kiemTraSo } from '../../apps/server/src/nghiepVu/kiemTraSo.ts';
import { banCuBo, docDau, mocGanNhat, neuDenGio, saoLuuRaNoi, taoBanSaoLuu } from '../../apps/server/src/nghiepVu/saoLuu.ts';
import { docTep } from '../../apps/server/src/nghiepVu/tep.ts';
import { type Nen, taoNen } from './so.ts';
import { MAT_KHAU, type MayThu, taoThu } from './thu.ts';

let t: MayThu;
let s: Nen;
let sl: string;
beforeEach(async () => {
  t = await taoThu();
  s = taoNen(t);
  s.noCu('phai_thu', { khachId: s.k.baoViet }, 'BH-02', 1_800_000);
  sl = t.ht.cauHinh.thuMucSaoLuu;
});
afterEach(() => t.dong());

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const luc = (ngay: string, gio: string) => Date.parse(`${ngay}T${gio}:00+07:00`);

/** Một máy khác: thư mục trống, khóa riêng, chưa có tài khoản nào. */
async function mayMoi(lam: (ht: HeThong) => Promise<void> | void) {
  const thuMuc = mkdtempSync(join(tmpdir(), 'garapro-may-moi-'));
  const khoa = randomBytes(32);
  const cauHinh = { ...t.ht.cauHinh, thuMuc, tepDuLieu: join(thuMuc, 'garapro.db'), tepKhoa: join(thuMuc, 'khoa.bin'), thuMucSaoLuu: join(thuMuc, 'sao-luu') };
  const ht: HeThong = { ...t.ht, cauHinh, khoa, duLieu: moDuLieu(cauHinh.tepDuLieu, khoa) };
  try {
    await lam(ht);
  } finally {
    if (ht.duLieu.sqlite.open) ht.duLieu.sqlite.close();
    rmSync(thuMuc, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

describe('sao lưu 18:00', () => {
  it('đến 18:00 thì ghi ra hai nơi, mỗi ngày một bản. Máy tắt lúc 18:00 thì bật lên làm bù', async () => {
    const noi2 = join(t.thuMuc, 'usb');
    await t.lam('chu_gara', '/sao-luu/noi', { noi1: null, noi2 });
    expect(neuDenGio(t.ht)).toEqual([]);
    t.datGio('2026-12-31', '18:00');
    expect(neuDenGio(t.ht).map((k) => [k.noi, k.ten, k.loi])).toEqual([['noi1', 'GaraPro_CuongDat_Backup_2026-12-31.json', null], ['noi2', 'GaraPro_CuongDat_Backup_2026-12-31.json', null]]);
    expect(neuDenGio(t.ht)).toEqual([]);
    expect(readdirSync(noi2)).toContain('GaraPro_CuongDat_Backup_2026-12-31.json');
    // Ngày 1/1 máy tắt cả buổi tối, sáng 2/1 bật lên thì có ngay bản mới.
    t.datGio('2027-01-02', '08:00');
    expect(neuDenGio(t.ht).map((k) => k.ten)).toEqual(['GaraPro_CuongDat_Backup_2027-01-02.json', 'GaraPro_CuongDat_Backup_2027-01-02.json']);
    expect((await t.xem('ke_toan', '/sao-luu')).noi.map((n: { luc: number; loi: null }) => [n.luc, n.loi])).toEqual([[luc('2027-01-02', '08:00'), null], [luc('2027-01-02', '08:00'), null]]);
  });

  it('một nơi hỏng thì nơi kia vẫn có bản, chuông báo đúng chỗ hỏng, sửa xong thì tự làm bù', async () => {
    const usb = join(t.thuMuc, 'usb');
    await t.lam('chu_gara', '/sao-luu/noi', { noi1: null, noi2: join(usb, 'GaraPro') });
    t.datGio('2026-12-31', '18:00');
    neuDenGio(t.ht);
    // Rút USB: chỗ đó không còn là thư mục nữa.
    rmSync(usb, { recursive: true });
    writeFileSync(usb, 'không phải thư mục');
    t.datGio('2027-01-01', '18:00');
    expect(neuDenGio(t.ht).map((k) => [k.noi, k.loi])).toEqual([['noi1', null], ['noi2', 'Không ghi được vào thư mục này']]);
    expect((await t.xem('ke_toan', '/nhac-viec'))[0]).toMatchObject({ ma: 'sao_luu', cau: 'Sao lưu tự động bị lỗi. Không ghi được vào thư mục này. Bản gần nhất là 31/12.', nut: 'Chọn nơi lưu khác' });
    expect(neuDenGio(t.ht)).toEqual([]);
    rmSync(usb);
    expect(neuDenGio(t.ht).map((k) => [k.noi, k.loi])).toEqual([['noi2', null]]);
    expect((await t.xem('ke_toan', '/nhac-viec')).some((n: { ma: string }) => n.ma === 'sao_luu')).toBe(false);
  });

  it('ổ không có thì không cho chọn. Chỉ chủ gara đổi được nơi lưu', async () => {
    expect((await t.goi('ke_toan', '/sao-luu/noi', { noi1: null, noi2: null })).ma).toBe(403);
    const o = process.platform === 'win32' ? 'Q:\\GaraPro' : join(t.ht.cauHinh.tepDuLieu, 'x');
    expect((await t.goi('chu_gara', '/sao-luu/noi', { noi1: null, noi2: o })).nd.loi.noi2).toBe(process.platform === 'win32' ? 'Chưa cắm USB' : 'Không ghi được vào thư mục này');
    expect((await t.goi('chu_gara', '/sao-luu/noi', { noi1: 'SaoLuu', noi2: null })).nd.loi.noi1).toContain('Ghi đủ đường dẫn');
    expect((await t.goi('chu_gara', '/sao-luu/noi', { noi1: sl, noi2: `${sl}/` })).nd.loi.noi2).toBe('Hai nơi phải khác nhau');
  });

  it('giữ 30 ngày gần nhất và bản đầu mỗi tháng, không đụng file khác', () => {
    const ten = (n: string) => `GaraPro_CuongDat_Backup_${n}.json`;
    const co = [ten('2026-12-30'), ten('2026-12-01'), ten('2026-11-30'), ten('2026-11-02'), ten('2026-11-01'), ten('2025-11-01'), 'anh-cuoi.json', 'GaraPro_CuongDat_TruocKhoiPhuc_2026-01-01_0900.json'];
    expect(banCuBo(co, '2026-12-31')).toEqual([ten('2025-11-01'), ten('2026-11-02'), ten('2026-11-30')]);
    expect(mocGanNhat(luc('2026-12-31', '17:59'))).toBe(luc('2026-12-30', '18:00'));
    expect(mocGanNhat(luc('2026-12-31', '18:00'))).toBe(luc('2026-12-31', '18:00'));
  });
});

describe('khôi phục trên một máy khác', () => {
  it('chỉ cần file .json, không cần mật khẩu: quỹ, kho, nợ, ảnh, tài khoản đều như cũ', async () => {
    const anh = await t.taiTep('ke_toan', 'hoa-don.png', PNG);
    const truoc = s.chup();
    const [ban] = saoLuuRaNoi(t.ht, 'tay');
    const tep = join(sl, ban?.ten as string);
    await mayMoi(async (ht) => {
      const b1 = docBan(tep);
      const khoa = timKhoaBan(ht, b1);
      expect(khoa.equals(t.ht.khoa)).toBe(true);
      expect(chuanBi(ht, b1, khoa, 'x.json', null, [sl])).toMatchObject({ thieuTep: 0, luuTruoc: null });
      ht.duLieu.sqlite.close();
      expect(apDungKhoiPhuc(ht.cauHinh)).toBe(true);
      expect(apDungKhoiPhuc(ht.cauHinh)).toBe(false);
      const k2 = docKhoa(ht.cauHinh.tepKhoa);
      const moi: HeThong = { ...ht, khoa: k2, duLieu: moDuLieu(ht.cauHinh.tepDuLieu, k2) };
      try {
        const { db } = moi.duLieu;
        expect(kiemTraSo(db, '2026-12-31').filter((m) => m.chan && !m.khop)).toEqual([]);
        const tong = (bang: string, cot: string) => (moi.duLieu.sqlite.prepare(`SELECT sum(${cot}) s FROM ${bang}`).get() as { s: number }).s;
        expect([tong('so_quy', 'so_tien'), tong('cong_no', 'so_tien')]).toEqual([truoc.quy.tienMat + truoc.quy.vcb, truoc.no.phai_thu]);
        expect(docTep(moi, anh).nd.equals(PNG)).toBe(true);
        expect(db.select().from(b.nguoiDung).all().map((n) => n.tenDangNhap)).toEqual(['chugara', 'hoakt']);
        // Mọi máy phải đăng nhập lại, và nhật ký ghi rõ đã khôi phục.
        expect(db.select().from(b.phien).all()).toEqual([]);
        expect(db.select().from(b.nhatKy).all().at(-1)).toMatchObject({ viec: 'Khôi phục dữ liệu' });
      } finally {
        moi.duLieu.sqlite.close();
      }
    });
    expect(s.chup()).toEqual(truoc);
  });

  it('cắm USB sang máy mới: chỉ chọn file .json, phần mềm tự thấy thư mục ảnh nằm cạnh nó', async () => {
    const usb = join(t.thuMuc, 'usb');
    await t.lam('chu_gara', '/sao-luu/noi', { noi1: null, noi2: usb });
    await t.taiTep('ke_toan', 'hoa-don.png', PNG);
    const [, ban] = saoLuuRaNoi(t.ht, 'tay');
    await mayMoi((ht) => {
      const b1 = docBan(join(usb, ban?.ten as string));
      expect(chuanBi(ht, b1, timKhoaBan(ht, b1), 'x', null, []).thieuTep).toBe(0);
    });
  });

  it('bản tải về máy có kèm ảnh, không cần thư mục nào khác', async () => {
    await t.taiTep('ke_toan', 'hoa-don.png', PNG);
    const r = await t.app.inject({ method: 'GET', url: '/api/sao-luu/tai-ve', headers: { cookie: t.cookie.ke_toan as string } });
    expect(r.headers['content-disposition']).toContain('GaraPro_CuongDat_Backup_2026-12-31_1715.json');
    await mayMoi((ht) => {
      const tep = join(ht.cauHinh.thuMuc, 'tai-ve.json');
      writeFileSync(tep, r.rawPayload);
      const b1 = docBan(tep);
      expect(chuanBi(ht, b1, timKhoaBan(ht, b1), 'x', null, []).thieuTep).toBe(0);
    });
    // Không có ảnh đi kèm thì vẫn khôi phục được, và nói rõ thiếu bao nhiêu ảnh.
    await mayMoi((ht) => {
      const tep = join(ht.cauHinh.thuMuc, 'khong-anh.json');
      writeFileSync(tep, taoBanSaoLuu(t.ht).nd);
      const b1 = docBan(tep);
      expect(chuanBi(ht, b1, timKhoaBan(ht, b1), 'x', null, []).thieuTep).toBe(1);
    });
  });

  it('file sao lưu không lộ tên khách, số tiền, và khôi phục không cần mật khẩu', async () => {
    const { nd } = taoBanSaoLuu(t.ht);
    for (const x of ['Bảo Việt', 'chugara', 'Tiền mặt', '25811000', t.ht.khoa.toString('hex')]) expect(nd.includes(x), x).toBe(false);
    expect(nd.includes(t.ht.khoa.toString('base64'))).toBe(true);
    expect(Buffer.from(JSON.parse(nd).duLieu, 'base64').subarray(0, 15).toString('latin1')).not.toBe('SQLite format 3');
    const b1 = JSON.parse(nd);
    const khoa = timKhoaBan(t.ht, b1);
    expect(khoa.equals(t.ht.khoa)).toBe(true);
    expect(() => timKhoaBan(t.ht, { ...b1, dau: { ...b1.dau, khoaDuLieu: 'abc' } })).toThrow('File bị hỏng, chọn bản khác');
    const hong = Buffer.from(b1.duLieu, 'base64');
    hong[5000] = (hong[5000] as number) ^ 255;
    expect(() => chuanBi(t.ht, { ...b1, duLieu: hong.toString('base64') }, khoa, 'x', null, [])).toThrow('File bị hỏng, chọn bản khác');
    expect(existsSync(join(t.thuMuc, 'khoi-phuc-cho'))).toBe(false);
  });

  it('đổi mật khẩu không ảnh hưởng khả năng mở bản sao lưu mới', async () => {
    const cu = JSON.parse(taoBanSaoLuu(t.ht).nd);
    await t.lam('chu_gara', '/doi-mat-khau', { hienTai: MAT_KHAU.chu_gara, matKhau: 'mat-khau-moi-1', nhapLai: 'mat-khau-moi-1' });
    const moi = JSON.parse(taoBanSaoLuu(t.ht).nd);
    expect(timKhoaBan(t.ht, moi).equals(t.ht.khoa)).toBe(true);
    expect(timKhoaBan(t.ht, cu).equals(t.ht.khoa)).toBe(true);
  });

  it('chọn nhầm file, file thiếu phần, bản có sổ lệch: báo đúng câu, dữ liệu đang dùng không đổi', async () => {
    const tep = join(t.thuMuc, 'baocao.xlsx');
    writeFileSync(tep, 'PK\x03\x04');
    expect(() => docBan(tep)).toThrow('Không phải file sao lưu. Chọn file có đuôi .json');
    writeFileSync(tep, taoBanSaoLuu(t.ht).nd.slice(0, 20_000));
    expect(() => docBan(tep)).toThrow('File bị hỏng, chọn bản khác');
    const truoc = s.chup();
    /** Sửa ruột của bản sao lưu rồi đóng gói lại đúng khóa, để thử lớp kiểm tra phía trong. */
    const suaBan = (lam: (d: ReturnType<typeof moDuLieu>['sqlite']) => void) => {
      const dich = join(t.thuMuc, 'sua');
      rmSync(dich, { recursive: true, force: true });
      mkdirSync(dich);
      const goc = JSON.parse(taoBanSaoLuu(t.ht).nd);
      const duong = join(dich, 'garapro.db');
      writeFileSync(duong, Buffer.from(goc.duLieu, 'base64'));
      const { sqlite } = moDuLieu(duong, t.ht.khoa);
      sqlite.pragma('foreign_keys = OFF');
      for (const { name } of sqlite.prepare("SELECT name FROM sqlite_master WHERE type = 'trigger'").all() as { name: string }[]) sqlite.exec(`DROP TRIGGER ${name}`);
      lam(sqlite);
      sqlite.pragma('wal_checkpoint(TRUNCATE)');
      sqlite.close();
      const nd = readFileSync(duong);
      return { ...goc, dau: { ...goc.dau, bam: createHash('sha256').update(nd).digest('hex') }, duLieu: nd.toString('base64') };
    };
    const thu = (ban: ReturnType<typeof suaBan>) => () => chuanBi(t.ht, ban, t.ht.khoa, 'garapro-2812.json', null, []);
    expect(thu(suaBan((d) => d.exec('UPDATE cong_no SET so_tien = -5')))).toThrow('Sổ trong bản sao lưu không khớp: Phải thu và đơn ghi nợ');
    expect(thu(suaBan((d) => d.exec("INSERT INTO __drizzle_migrations (hash, created_at) VALUES ('ban-sau', 9999999999999)")))).toThrow('Bản sao lưu này do phần mềm mới hơn tạo ra');
    expect(thu(suaBan((d) => d.exec('DROP TABLE cong_no')))).toThrow('garapro-2812.json bị thiếu phần công nợ. Dữ liệu hiện tại chưa bị thay đổi.');
    expect(s.chup()).toEqual(truoc);
    expect(existsSync(join(t.thuMuc, 'khoi-phuc-cho'))).toBe(false);
  });
});

describe('khôi phục qua màn hình', () => {
  const goi = (vai: 'chu_gara' | 'ke_toan' | null, duong: string, than: unknown) => t.tho('POST', duong, than, vai ? t.cookie[vai] : undefined);
  it('chỉ chủ gara, gõ KHOI PHUC. Tự lưu bản hiện tại trước, rồi mới thay', async () => {
    let batLai = 0;
    t.ht.khoiDongLai = () => void batLai++;
    t.datGio('2026-12-31', '18:00');
    neuDenGio(t.ht);
    const nguon = { noi: 'noi1', ten: 'GaraPro_CuongDat_Backup_2026-12-31.json' };
    t.datGio('2026-12-31', '19:00');
    await t.lam('ke_toan', '/quy/chuyen', { tuQuyId: s.q.vcb, denQuyId: s.q.tienMat, soTien: 1_000_000, ngay: '2026-12-31', maGiaoDich: 'FT1', dienGiai: 'Rút tiền', phi: 0, ghiChu: '' }).catch(() => undefined);
    expect((await goi('ke_toan', '/khoi-phuc/lam', { nguon, xacNhan: 'KHOI PHUC' })).nd).toMatchObject({ thongBao: 'Bạn đang dùng tài khoản kế toán. Đăng nhập tài khoản chủ gara để khôi phục từ bản sao lưu.' });
    expect((await goi(null, '/khoi-phuc/lam', { nguon, xacNhan: 'KHOI PHUC' })).ma).toBe(401);
    expect((await goi('chu_gara', '/khoi-phuc/lam', { nguon, xacNhan: 'khoi' })).nd.loi).toEqual({ xacNhan: 'Gõ đúng chữ KHOI PHUC' });
    expect((await goi('chu_gara', '/khoi-phuc/xem', { nguon })).nd).toMatchObject({ luc: luc('2026-12-31', '18:00'), seMat: { donBan: 0, phieuMua: 0 } });
    expect((await goi('chu_gara', '/khoi-phuc/xem', { nguon: { noi: 'noi1', ten: '../garapro.db' } })).ma).toBe(422);
    const r = await goi('chu_gara', '/khoi-phuc/lam', { nguon, xacNhan: 'KHOI PHUC' });
    expect(r.nd).toMatchObject({ luuTruoc: 'GaraPro_CuongDat_TruocKhoiPhuc_2026-12-31_1900.json', thieuTep: 0 });
    expect(docDau(join(sl, r.nd.luuTruoc))?.luc).toBe(luc('2026-12-31', '19:00'));
    expect(existsSync(join(t.thuMuc, 'khoi-phuc-cho', 'xong.json'))).toBe(true);
    await new Promise((x) => setTimeout(x, 200));
    expect(batLai).toBe(1);
    expect((await t.xem('chu_gara', '/khoi-phuc/ds')).map((x: { truocKhoiPhuc: boolean }) => x.truocKhoiPhuc)).toEqual([true, false]);
  });

  it('tải file từ máy khác lên: file lạ thì báo, đúng thì đọc được ngày và số phần', async () => {
    const len = (nd: Buffer | string) => t.app.inject({ method: 'POST', url: '/api/khoi-phuc/tai-len', headers: { cookie: t.cookie.chu_gara as string, 'content-type': 'application/x-garapro-sao-luu' }, payload: nd });
    expect((await len('abc')).json().loi).toEqual({ nguon: 'Không phải file sao lưu. Chọn file có đuôi .json' });
    const { ma } = (await len(taoBanSaoLuu(t.ht).nd)).json();
    const x = (await goi('chu_gara', '/khoi-phuc/xem', { nguon: { ma } })).nd;
    expect(Object.keys(x.phan)).toHaveLength(8);
    expect(t.db.select().from(b.nguoiDung).where(eq(b.nguoiDung.vaiTro, 'chu_gara')).all()).toHaveLength(1);
    expect(readFileSync(join(t.thuMuc, 'tam', `${ma}.json`), 'utf8').startsWith('{"dau":')).toBe(true);
  });
});

describe('bản sao lưu trước 1.4.0, khóa bằng mật khẩu chủ gara lúc đó', () => {
  /** Đúng dạng file của bản 1.3.0: khóa dữ liệu bị bọc bằng mật khẩu, trong file không có khóa nào dùng ngay được. */
  const banCu = (ht: HeThong, matKhau: string) => {
    const goc = JSON.parse(taoBanSaoLuu(ht).nd);
    const { khoaDuLieu: _, ...d } = { ...goc.dau, dang: 1, phienBan: '1.3.0', muoi: randomBytes(16).toString('base64') };
    const khoaBoc = maHoa(khoaTuMatKhau(matKhau, Buffer.from(d.muoi, 'base64')), ht.khoa, JSON.stringify([d.dang, d.phienBan, d.luc, d.phan, d.soTep, d.bam, d.muoi]));
    return { ...goc, dau: { ...d, khoaBoc } };
  };
  const nguon = { noi: 'noi1', ten: 'GaraPro_CuongDat_Backup_2026-12-30.json' };
  const cat = (ban: unknown) => { mkdirSync(sl, { recursive: true }); writeFileSync(join(sl, nguon.ten), JSON.stringify(ban)); };
  const CAU_MAY_KHAC = 'Bản sao lưu này do phần mềm cũ tạo trên máy khác nên không mở được ở đây. Cập nhật phần mềm trên máy đó, bấm Sao lưu ngay, rồi chọn bản mới.';

  it('trên chính máy đã tạo ra nó thì khôi phục được ngay, dù mật khẩu chủ gara đã đổi từ lâu', async () => {
    cat(banCu(t.ht, 'mat-khau-da-quen'));
    const truoc = s.chup();
    s.noCu('phai_thu', { khachId: s.k.baoViet }, 'BH-03', 500_000);
    expect(s.chup()).not.toEqual(truoc);
    const x = await t.tho('POST', '/khoi-phuc/xem', { nguon }, t.cookie.chu_gara);
    expect([x.ma, Object.keys(x.nd.phan).length]).toEqual([200, 8]);
    const r = await t.tho('POST', '/khoi-phuc/lam', { nguon, xacNhan: 'KHOI PHUC' }, t.cookie.chu_gara);
    expect([r.ma, r.nd.luuTruoc]).toEqual([200, 'GaraPro_CuongDat_TruocKhoiPhuc_2026-12-31_1715.json']);
    const { sqlite } = moDuLieu(join(t.thuMuc, 'khoi-phuc-cho', 'garapro.db'), t.ht.khoa);
    expect((sqlite.prepare('SELECT sum(so_tien) s FROM cong_no').get() as { s: number }).s).toBe(truoc.no.phai_thu);
    sqlite.close();
    // File thử khóa được dọn ngay, không để lại bản chép dữ liệu nào.
    expect(readdirSync(join(t.thuMuc, 'tam'))).toEqual([]);
  });

  it('máy đã khôi phục từ máy khác nên đổi khóa: vẫn mở được bản cũ, nhờ khóa cất cùng dữ liệu trước đó', async () => {
    await mayMoi((ht) => {
      const cu = banCu(ht, 'mat-khau-cu');
      const khoaCu = ht.khoa;
      const b1 = JSON.parse(taoBanSaoLuu(t.ht).nd);
      ghiKhoa(ht.cauHinh.tepKhoa, ht.khoa);
      chuanBi(ht, b1, timKhoaBan(ht, b1), 'x', null, []);
      ht.duLieu.sqlite.close();
      expect(apDungKhoiPhuc(ht.cauHinh)).toBe(true);
      const khoa = docKhoa(ht.cauHinh.tepKhoa);
      expect(khoa.equals(khoaCu)).toBe(false);
      expect(timKhoaBan({ ...ht, khoa }, cu).equals(khoaCu)).toBe(true);
    });
  });

  it('của máy khác thì báo ngay lúc chọn file và chỉ cách làm. File hỏng thì báo hỏng. Dữ liệu không đổi', async () => {
    const truoc = s.chup();
    await mayMoi((ht) => cat(banCu(ht, MAT_KHAU.chu_gara)));
    for (const duong of ['/khoi-phuc/xem', '/khoi-phuc/lam']) {
      const r = await t.tho('POST', duong, { nguon, xacNhan: 'KHOI PHUC' }, t.cookie.chu_gara);
      expect([r.ma, r.nd.loi]).toEqual([422, { nguon: CAU_MAY_KHAC }]);
    }
    const hong = banCu(t.ht, MAT_KHAU.chu_gara);
    cat({ ...hong, duLieu: `AAAA${hong.duLieu.slice(4)}` });
    expect((await t.tho('POST', '/khoi-phuc/xem', { nguon }, t.cookie.chu_gara)).nd.loi).toEqual({ nguon: 'File bị hỏng, chọn bản khác' });
    expect(s.chup()).toEqual(truoc);
    expect(existsSync(join(t.thuMuc, 'khoi-phuc-cho'))).toBe(false);
  });
});

describe('cập nhật phần mềm', () => {
  it('bản mới đổi cấu trúc dữ liệu thì chép file cũ ra trước. Bản cũ không mở được dữ liệu của bản mới', () => {
    const tep = join(t.thuMuc, 'cu.db');
    const cho = join(t.thuMuc, 'truoc-cap-nhat');
    expect(chepTruocCapNhat(tep, t.ht.khoa, cho)).toBeNull();
    const lam = (cau: string) => { const { sqlite } = moDuLieu(tep, t.ht.khoa); sqlite.exec(cau); sqlite.close(); };
    lam('CREATE TABLE danh_dau (a)');
    expect(chepTruocCapNhat(tep, t.ht.khoa, cho)).toBeNull();
    const s1 = moSqlite(tep, t.ht.khoa);
    s1.exec('DELETE FROM __drizzle_migrations WHERE created_at = (SELECT max(created_at) FROM __drizzle_migrations)');
    s1.close();
    const den = chepTruocCapNhat(tep, t.ht.khoa, cho) as string;
    const s2 = moSqlite(den, t.ht.khoa);
    expect([buocDaQua(s2), s2.prepare("SELECT name FROM sqlite_master WHERE name = 'danh_dau'").get()]).toEqual([SO_BUOC - 1, { name: 'danh_dau' }]);
    s2.close();
    const s3 = moSqlite(tep, t.ht.khoa);
    s3.exec("INSERT INTO __drizzle_migrations (hash, created_at) VALUES ('a', 1), ('b', 2)");
    s3.close();
    expect(() => chepTruocCapNhat(tep, t.ht.khoa, cho)).toThrow('bản phần mềm mới hơn');
  });
});
