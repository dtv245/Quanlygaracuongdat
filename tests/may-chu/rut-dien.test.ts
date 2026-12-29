import { type ChildProcess, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as b from '../../apps/server/src/db/bang.ts';
import { moDuLieu } from '../../apps/server/src/db/mo.ts';
import { docKhoa, ghiKhoa } from '../../apps/server/src/khoa.ts';
import { apDungKhoiPhuc, chuanBi } from '../../apps/server/src/nghiepVu/khoiPhuc.ts';
import { kiemTraSo } from '../../apps/server/src/nghiepVu/kiemTraSo.ts';
import { taoBanSaoLuu } from '../../apps/server/src/nghiepVu/saoLuu.ts';
import { taoNen } from './so.ts';
import { taoThu } from './thu.ts';

// Mất điện giữa hai lần đổi tên file: cho lần đổi tên thứ n hỏng, rồi bật lại.
const hong = vi.hoisted(() => ({ con: Number.POSITIVE_INFINITY }));
vi.mock('node:fs', async (goc) => {
  const that = await goc<typeof import('node:fs')>();
  return { ...that, renameSync: (a: string, z: string) => { if (hong.con-- <= 0) throw new Error('mất điện'); that.renameSync(a, z); } };
});

const GOC = new URL('../..', import.meta.url);
let thuMuc: string;
beforeEach(() => void (thuMuc = mkdtempSync(join(tmpdir(), 'garapro-rut-dien-'))));
afterEach(() => { hong.con = Number.POSITIVE_INFINITY; rmSync(thuMuc, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); });

function bat(): Promise<{ tt: ChildProcess; diaChi: string }> {
  const tt = spawn(process.execPath, ['apps/server/src/main.ts'], { cwd: GOC, env: { ...process.env, NODE_ENV: 'test', GARAPRO_DU_LIEU: thuMuc, GARAPRO_CONG: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((xong, loi) => {
    let ra = '';
    const doc = (d: Buffer) => { ra += d.toString(); const m = /ở (http:\/\/\S+)/.exec(ra); if (m) xong({ tt, diaChi: m[1] as string }); };
    tt.stdout?.on('data', doc);
    tt.stderr?.on('data', doc);
    tt.on('exit', (ma) => loi(new Error(`Máy chủ tắt sớm (${ma}): ${ra}`)));
  });
}

it('tắt ngang tiến trình lúc đang lưu, nhiều lần: mọi phiếu đã báo Đã lưu đều còn, ba sổ vẫn khớp', async () => {
  let cookie = '';
  const daLuu = new Set<string>();
  let q: { tienMat: number; nhom: number; hang: number; ncc: number } | undefined;
  for (let vong = 0; vong < 4; vong++) {
    const { tt, diaChi } = await bat();
    const tat = new Promise((x) => tt.once('exit', x));
    const goi = async (duong: string, dl: unknown) => {
      const r = await fetch(`${diaChi}/api${duong}`, { method: 'POST', headers: { 'content-type': 'application/json', cookie, 'x-khoa-yeu-cau': randomUUID() }, body: JSON.stringify(dl) });
      const ck = r.headers.get('set-cookie');
      if (ck) cookie = ck.split(';')[0] as string;
      if (!r.ok) throw new Error(`${duong}: ${r.status} ${await r.text()}`);
      return r.json();
    };
    const lam = (duong: string, dl: unknown) => goi(duong, { dl });
    const homNay = (await (await fetch(`${diaChi}/api/he-thong`)).json()).homNay as string;
    if (!q) {
      await goi('/cai-dat-lan-dau', { ten: 'Chủ gara', tenDangNhap: 'chugara', gmail: 'chu@example.com', matKhau: 'mat-khau-chu', nhapLai: 'mat-khau-chu' });
      const tienMat = (await lam('/quy/them', { loai: 'tien_mat', ten: 'Tiền mặt', soDuDau: 900_000_000, tuNgay: homNay })).id;
      const ncc = (await lam('/ncc/luu', { ten: 'Phụ Tùng Hùng Phát', dienThoai: '0900000321', nhomHang: ['Phụ tùng'], soNgayNo: 30 })).id;
      const hang = (await lam('/mat-hang/luu', { ma: 'PT-01', ten: 'Cản trước Toyota Vios', kho: 'phu_tung', dvt: 'Cái', giaVon: 100_000, giaBan: 130_000 })).id;
      const dm = await (await fetch(`${diaChi}/api/danh-muc`, { headers: { cookie } })).json();
      q = { tienMat, ncc, hang, nhom: dm.nhom.find((n: { ten: string }) => n.ten === 'Ăn uống').id };
    }
    const { tienMat, ncc, hang, nhom } = q;
    // Mỗi phiếu mua trả ngay đụng cả ba sổ. Gửi liên tục rồi rút điện vào một lúc bất kỳ.
    const dung = new AbortController();
    const tho = Array.from({ length: 4 }, async (_, k) => {
      for (let i = 0; !dung.signal.aborted; i++) {
        try {
          const kq = k % 2 ? await lam('/mua-hang/nhap-nhanh', { nccId: ncc, ngayDat: homNay, cachTra: tienMat, hanTra: null, maGiaoDich: '', dong: [{ matHangId: hang, dvt: 'Cái', soLuong: 1000, donGia: 100_000, giam: 0 }], tepIds: [] })
            : await lam('/thu-chi/chi', { loai: 'chi_phi', soTien: 1000 + vong * 100_000 + k * 10_000 + i, quyId: tienMat, nhomId: nhom, ngay: homNay, lyDo: 'Tiền cơm thợ', nguoiNhan: '', xeId: null, maGiaoDich: '', dong: null, dinhKy: null, tepIds: [] });
          daLuu.add(kq.so);
        } catch { return; }
      }
    });
    await new Promise((x) => setTimeout(x, 300 + vong * 170));
    tt.kill('SIGKILL');
    dung.abort();
    await Promise.all([...tho, tat]);

    const { sqlite, db } = moDuLieu(join(thuMuc, 'garapro.db'), docKhoa(join(thuMuc, 'khoa.bin')));
    try {
      expect(sqlite.pragma('integrity_check', { simple: true })).toBe('ok');
      expect(kiemTraSo(db, homNay).filter((m) => m.chan && !m.khop)).toEqual([]);
      const co = new Set([...db.select({ so: b.phieuMua.so }).from(b.phieuMua).all(), ...db.select({ so: b.phieuThuChi.so }).from(b.phieuThuChi).all()].map((x) => x.so));
      expect([...daLuu].filter((x) => !co.has(x))).toEqual([]);
      // Phiếu mua nào có trong sổ thì đủ cả kho, công nợ và phiếu chi, không có phiếu nửa vời.
      const so = (cau: string) => (sqlite.prepare(cau).get() as { n: number }).n;
      expect(so('SELECT count(*) n FROM phieu_mua')).toBe(so("SELECT count(*) n FROM the_kho WHERE loai = 'mua'"));
      expect(so('SELECT sum(so_luong) / 1000 * 100000 n FROM the_kho') ?? 0).toBe(-(so("SELECT sum(so_tien) n FROM so_quy WHERE ct_loai = 'tra_mua'") ?? 0));
    } finally {
      sqlite.close();
    }
  }
  expect(daLuu.size).toBeGreaterThan(8);
}, 180_000);

describe('mất điện giữa lúc khôi phục', () => {
  it('hỏng ở bất kỳ bước nào thì bật lại vẫn ra đúng dữ liệu, không có file nửa cũ nửa mới', async () => {
    const t = await taoThu();
    t.soSo = false;
    taoNen(t);
    await t.taiTep('ke_toan', 'a.png', Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
    const ban = JSON.parse(taoBanSaoLuu(t.ht, true).nd);
    let soBuoc = 0;
    for (let buoc = 0; buoc < 20; buoc++) {
      // Máy đang có dữ liệu khác, khóa khác.
      const cu = join(thuMuc, `may-${buoc}`);
      const cauHinh = { ...t.ht.cauHinh, thuMuc: cu, tepDuLieu: join(cu, 'garapro.db'), tepKhoa: join(cu, 'khoa.bin'), thuMucSaoLuu: join(cu, 'sao-luu') };
      mkdirSync(cu);
      const khoa = Buffer.alloc(32, buoc + 1);
      ghiKhoa(cauHinh.tepKhoa, khoa);
      const ht = { ...t.ht, cauHinh, khoa, duLieu: moDuLieu(cauHinh.tepDuLieu, khoa) };
      chuanBi(ht, ban, t.ht.khoa, 'x', null, []);
      // Không đóng file dữ liệu cũ cho sạch, để vẫn còn phần ghi dở nằm bên cạnh.
      ht.duLieu.db.insert(b.nhanVien).values({ ten: 'Người của máy cũ', taoLuc: 0 }).run();
      if (process.platform === 'win32') ht.duLieu.sqlite.close();
      hong.con = buoc;
      let dut = false;
      try { apDungKhoiPhuc(cauHinh); } catch (e) { expect((e as Error).message).toBe('mất điện'); dut = true; }
      hong.con = Number.POSITIVE_INFINITY;
      if (dut) expect(apDungKhoiPhuc(cauHinh)).toBe(true);
      if (ht.duLieu.sqlite.open) ht.duLieu.sqlite.close();
      const moi = moDuLieu(cauHinh.tepDuLieu, docKhoa(cauHinh.tepKhoa));
      try {
        expect(moi.db.select().from(b.nhanVien).all(), `bước ${buoc}`).toEqual([]);
        expect(moi.db.select().from(b.matHang).all()).toHaveLength(4);
        expect(kiemTraSo(moi.db, '2026-12-31').filter((m) => m.chan && !m.khop)).toEqual([]);
        const [tep] = moi.db.select().from(b.tepDinhKem).all();
        expect(existsSync(join(cu, 'tep', (tep?.bam ?? '').slice(0, 2), tep?.bam ?? 'x'))).toBe(true);
      } finally {
        moi.sqlite.close();
      }
      if (!dut) { soBuoc = buoc; break; }
    }
    expect(soBuoc).toBeGreaterThan(3);
    await t.dong();
  }, 180_000);
});
