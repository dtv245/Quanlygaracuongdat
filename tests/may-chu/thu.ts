import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ngayCua, type VaiTro } from '@garapro/core';
import { type HeThong, taoApp } from '../../apps/server/src/app.ts';
import { nhatKy } from '../../apps/server/src/db/bang.ts';
import { moDuLieu, moSqlite } from '../../apps/server/src/db/mo.ts';
import { bamMatKhau } from '../../apps/server/src/khung/matKhau.ts';
import type { Thu } from '../../apps/server/src/khung/thu.ts';
import { kiemTraSo } from '../../apps/server/src/nghiepVu/kiemTraSo.ts';

export const MAT_KHAU: Record<VaiTro, string> = { chu_gara: 'mat-khau-chu', ke_toan: 'mat-khau-ke-toan' };
/** Mật khẩu 6 số dùng trong kiểm thử. */
export const PIN = '246810';
export type Tra = { ma: number; nd: any }; // oxlint-disable-line typescript/no-explicit-any -- nội dung JSON tùy đường gọi

type TuyChon = { xacNhan?: Record<string, string | true>; duyet?: { matKhau?: string; cho?: boolean }; khoa?: string; kiemTra?: boolean };

/** Máy chủ thật với file dữ liệu tạm, đồng hồ và hộp thư giả. */
export async function taoThu(dau = '2026-12-31T17:15:00+07:00', aiDiaChi = 'http://127.0.0.1:1', /** Sổ của bản phần mềm cũ, viết bằng SQL. Có thì mở sổ đó ra cập nhật chứ không lập sổ mới. */ soCu?: string) {
  const thuMuc = mkdtempSync(join(tmpdir(), 'garapro-'));
  const khoa = randomBytes(32);
  if (soCu) {
    const cu = moSqlite(join(thuMuc, 'garapro.db'), khoa);
    cu.pragma('foreign_keys = OFF');
    cu.exec(soCu);
    for (const [ten, vai] of [['chugara', 'chu_gara'], ['hoakt', 'ke_toan']] as const) cu.prepare('UPDATE nguoi_dung SET mat_khau = ? WHERE ten_dang_nhap = ?').run(bamMatKhau(MAT_KHAU[vai]), ten);
    cu.close();
  }
  const duLieu = moDuLieu(join(thuMuc, 'garapro.db'), khoa);
  let luc = Date.parse(dau);
  const thu: Thu[] = [];
  const ht: HeThong = {
    cauHinh: { thuMuc, tepDuLieu: join(thuMuc, 'garapro.db'), tepKhoa: join(thuMuc, 'khoa.bin'), cong: 0, congHttps: 0, diaChi: '127.0.0.1', thuMucWeb: join(thuMuc, 'khong-co'), thuMucSaoLuu: join(thuMuc, 'sao-luu'), tepNhatKy: null },
    duLieu,
    khoa,
    dongHo: () => luc,
    guiThu: async (t) => void thu.push(t),
    // Không dặn gì thì trỏ vào cổng không có ai nghe, để kiểm thử không bao giờ gọi ra ngoài.
    aiDiaChi,
  };
  const app = await taoApp(ht);
  const cookie: Partial<Record<VaiTro, string>> = {};

  const tho = async (phuongThuc: 'GET' | 'POST', duong: string, body?: unknown, ck?: string, dau: Record<string, string> = {}): Promise<Tra & { cookie?: string }> => {
    const r = await app.inject({
      method: phuongThuc,
      url: `/api${duong}`,
      headers: { ...(ck ? { cookie: ck } : {}), ...dau },
      ...(body === undefined ? {} : { payload: body as object }),
    });
    const dat = r.headers['set-cookie'];
    return { ma: r.statusCode, nd: r.json(), ...(dat ? { cookie: String(dat).split(';')[0] as string } : {}) };
  };

  const t = {
    app,
    ht,
    db: duLieu.db,
    sqlite: duLieu.sqlite,
    thu,
    thuMuc,
    tho,
    cookie,
    datGio: (ngay: string, gio = '09:00') => void (luc = Date.parse(`${ngay}T${gio}:00+07:00`)),
    troi: (ms: number) => void (luc += ms),
    /** Gọi một việc ghi, trả cả mã HTTP để kiểm cả lúc bị từ chối. */
    goi: (vai: VaiTro, duong: string, dl: unknown = {}, tc: TuyChon = {}): Promise<Tra> =>
      tho('POST', duong, { dl, xacNhan: tc.xacNhan ?? {}, duyet: tc.duyet }, cookie[vai], {
        'x-khoa-yeu-cau': tc.khoa ?? randomUUID(),
        ...(tc.kiemTra ? { 'x-kiem-tra': '1' } : {}),
      }),
    /** Gọi một việc phải thành công. */
    lam: async (vai: VaiTro, duong: string, dl: unknown = {}, tc: TuyChon = {}) => {
      const r = await t.goi(vai, duong, dl, tc);
      if (r.ma !== 200) throw new Error(`${duong} → ${r.ma} ${JSON.stringify(r.nd)}`);
      return r.nd;
    },
    /** Nhập thẳng vào kho, kèm mật khẩu 6 số. Chưa đặt mật khẩu thì đặt luôn. */
    nhapTon: async (vai: VaiTro, dong: unknown[], them: object = {}) => {
      if (!(await t.xem(vai, '/quy/mat-khau-so-du')).daDat) await t.lam('chu_gara', '/cai-dat/mat-khau-so-du', { matKhauMoi: PIN, nhapLai: PIN });
      return t.lam(vai, '/kho/ton-dau', { dong, matKhau: PIN, ...them });
    },
    xem: async (vai: VaiTro, duong: string): Promise<any> => { // oxlint-disable-line typescript/no-explicit-any -- nội dung JSON tùy đường gọi
      const r = await tho('GET', duong, undefined, cookie[vai]);
      if (r.ma !== 200) throw new Error(`${duong} → ${r.ma} ${JSON.stringify(r.nd)}`);
      return r.nd;
    },
    /** Tải một file lên, trả về mã file. */
    taiTep: async (vai: VaiTro, ten: string, nd: Buffer): Promise<number> => {
      const r = await app.inject({ method: 'POST', url: '/api/tep', headers: { cookie: cookie[vai] as string, 'content-type': 'application/octet-stream', 'x-ten-tep': encodeURIComponent(ten) }, payload: nd });
      if (r.statusCode !== 200) throw new Error(`Tải ${ten}: ${r.body}`);
      return r.json().id;
    },
    nhatKy: () => duLieu.db.select().from(nhatKy).all(),
    /** Kiểm thử cố ý sửa thẳng cơ sở dữ liệu thì tắt phần so sổ ở cuối. */
    soSo: true,
    /** Sau mỗi kiểm thử, quỹ, kho, công nợ và chứng từ phải khớp nhau, dù kiểm thử đó không hỏi tới. */
    dong: async () => {
      const lech = t.soSo ? kiemTraSo(duLieu.db, ngayCua(luc)).filter((m) => m.chan && !m.khop) : [];
      await app.close();
      duLieu.sqlite.close();
      rmSync(thuMuc, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      if (lech.length) throw new Error(`Sổ không khớp sau kiểm thử: ${lech.map((m) => `${m.ten}: ${m.chiTiet}`).join('. ')}`);
    },
  };

  if (soCu) {
    for (const [vai, tenDangNhap] of [['chu_gara', 'chugara'], ['ke_toan', 'hoakt']] as const) cookie[vai] = (await tho('POST', '/dang-nhap', { tenDangNhap, matKhau: MAT_KHAU[vai] })).cookie as string;
    return t;
  }
  const r1 = await tho('POST', '/cai-dat-lan-dau', { ten: 'Chủ gara', tenDangNhap: 'chugara', gmail: 'chu@example.com', matKhau: MAT_KHAU.chu_gara, nhapLai: MAT_KHAU.chu_gara });
  cookie.chu_gara = r1.cookie as string;
  await t.lam('chu_gara', '/nguoi-dung/tao', { ten: 'Nguyễn Thị Hoa', vaiTro: 'ke_toan', tenDangNhap: 'hoakt', gmail: 'hoa.ke.toan@example.com', matKhau: MAT_KHAU.ke_toan, nhapLai: MAT_KHAU.ke_toan });
  cookie.ke_toan = (await tho('POST', '/dang-nhap', { tenDangNhap: 'hoakt', matKhau: MAT_KHAU.ke_toan })).cookie as string;
  return t;
}
export type MayThu = Awaited<ReturnType<typeof taoThu>>;
