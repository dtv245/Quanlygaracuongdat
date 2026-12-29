import { X509Certificate } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer as createHttp } from 'node:http';
import { createServer, request } from 'node:https';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DetailedPeerCertificate, TLSSocket } from 'node:tls';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { chayMayChu } from '../../apps/server/src/chay.ts';
import { capChungChi, layGoc } from '../../apps/server/src/khung/chungChi.ts';
import { type CongHttps, moHttps } from '../../apps/server/src/khung/https.ts';
import { docBan, moKhoaBan } from '../../apps/server/src/nghiepVu/khoiPhuc.ts';
import { cacNoi, saoLuuRaNoi } from '../../apps/server/src/nghiepVu/saoLuu.ts';
import { MAT_KHAU, taoThu } from './thu.ts';

const pem = (der: Buffer) => new X509Certificate(der).toString();
/** Gọi như trình duyệt trên điện thoại đã cài chứng chỉ gốc: chỉ tin đúng chứng chỉ đó. */
function goi(cong: number, duong: string, goc: Buffer | null): Promise<{ ma: number; nd: string; chungChi: DetailedPeerCertificate }> {
  return new Promise((xong, hong) => {
    const q = request({ host: '127.0.0.1', port: cong, path: duong, agent: false, ...(goc ? { ca: [pem(goc)] } : {}) }, (t) => {
      const chungChi = (t.socket as TLSSocket).getPeerCertificate(true);
      let nd = '';
      t.on('data', (d) => (nd += d)).on('end', () => xong({ ma: t.statusCode ?? 0, nd, chungChi }));
    });
    q.on('error', hong).end();
  });
}
const loi = (p: Promise<unknown>) => p.then(() => 'không lỗi', (e: { code?: string; message: string }) => `${e.code} ${e.message}`);
const thuMucTam = () => mkdtempSync(join(tmpdir(), 'garapro-https-'));

describe('Chứng chỉ gốc của gara', () => {
  const noi = thuMucTam();
  afterAll(() => rmSync(noi, { recursive: true, force: true }));
  const mo: { close: () => void }[] = [];
  afterEach(() => { for (const s of mo.splice(0)) s.close(); });
  const chayVoi = (diaChi: string[]) => new Promise<number>((xong) => {
    const s = createServer(capChungChi(goc, diaChi), (_q, t) => t.end('chao'));
    mo.push(s);
    s.listen(0, '127.0.0.1', () => xong((s.address() as AddressInfo).port));
  });
  const goc = layGoc(noi);

  it('tự ký, là chứng chỉ gốc, hạn khoảng 10 năm, điện thoại chỉ nhận phần công khai', () => {
    const c = new X509Certificate(goc.der);
    expect(c.ca).toBe(true);
    expect(c.verify(c.publicKey)).toBe(true);
    expect(c.subject).toBe(c.issuer);
    expect(goc.ten).toMatch(/^GaraPro [0-9A-F]{4}$/);
    expect(c.subject).toContain(`CN=${goc.ten}`);
    expect((Date.parse(c.validTo) - Date.now()) / 86_400_000).toBeGreaterThan(3600);
    expect(c.toString()).not.toContain('PRIVATE');
  });

  it('mở lại phần mềm vẫn là chứng chỉ đó, điện thoại không phải cài lại', () => {
    expect(layGoc(noi).der.equals(goc.der)).toBe(true);
  });

  it('chứng chỉ cấp cho trang: iPhone và Android nhận được, máy chưa cài chứng chỉ gốc thì không tin', async () => {
    const cong = await chayVoi(['127.0.0.1', '192.168.1.10']);
    const r = await goi(cong, '/', goc.der);
    expect(r).toMatchObject({ ma: 200, nd: 'chao' });
    expect(r.chungChi.subjectaltname).toBe('DNS:garapro.local, IP Address:127.0.0.1, IP Address:192.168.1.10');
    // Dùng để mở trang web, không quá 398 ngày.
    expect(r.chungChi.ext_key_usage).toEqual(['1.3.6.1.5.5.7.3.1']);
    expect((Date.parse(r.chungChi.valid_to) - Date.parse(r.chungChi.valid_from)) / 86_400_000).toBeLessThanOrEqual(398);
    expect(await loi(goi(cong, '/', null))).toContain('SELF_SIGNED_CERT_IN_CHAIN');
  });

  it('chỉ có giá trị cho địa chỉ trong mạng: cấp cho địa chỉ ngoài Internet thì điện thoại từ chối', async () => {
    for (const ngoai of ['8.8.8.8', '172.32.0.1', '193.168.1.1']) expect(await loi(goi(await chayVoi(['127.0.0.1', ngoai]), '/', goc.der))).toContain('permitted subtree violation');
    for (const trong of ['10.1.2.3', '172.31.9.9', '192.168.55.7']) expect((await goi(await chayVoi(['127.0.0.1', trong]), '/', goc.der)).ma).toBe(200);
  });

  it('khóa hỏng hoặc thiếu thì tự làm chứng chỉ mới, không làm sập phần mềm', () => {
    const khac = thuMucTam();
    const dau = layGoc(khac);
    rmSync(join(khac, 'chung-chi', 'khoa.bin'));
    const sau = layGoc(khac);
    expect(sau.der.equals(dau.der)).toBe(false);
    expect(new X509Certificate(sau.der).checkPrivateKey(sau.khoa)).toBe(true);
    rmSync(khac, { recursive: true, force: true });
  });
});

describe('Cổng HTTPS', () => {
  it('đổi địa chỉ mạng thì tự cấp lại chứng chỉ, vẫn từ chứng chỉ gốc cũ', async () => {
    const thuMuc = thuMucTam();
    let ip = ['192.168.1.10'];
    const h = (await moHttps({ thuMuc, cong: 0, host: '127.0.0.1', xuLy: (_q, t) => void t.end('ok'), layDiaChi: () => ip })) as CongHttps;
    const truoc = await goi(h.cong, '/', h.goc.der);
    ip = ['192.168.7.33'];
    h.xemDiaChi();
    const sau = await goi(h.cong, '/', h.goc.der);
    expect(truoc.chungChi.subjectaltname).toContain('192.168.1.10');
    expect(sau.chungChi.subjectaltname).toContain('192.168.7.33');
    expect(sau.chungChi.subjectaltname).not.toContain('192.168.1.10');
    expect(sau.chungChi.issuerCertificate.fingerprint256).toBe(truoc.chungChi.issuerCertificate.fingerprint256);
    await h.dong();
    rmSync(thuMuc, { recursive: true, force: true });
  });

  it('cổng đang có phần mềm khác dùng thì bỏ qua, trả null chứ không báo lỗi', async () => {
    const thuMuc = thuMucTam();
    const chiem = createHttp().listen(0, '127.0.0.1');
    await new Promise((x) => chiem.once('listening', x));
    expect(await moHttps({ thuMuc, cong: (chiem.address() as AddressInfo).port, host: '127.0.0.1', xuLy: () => undefined })).toBeNull();
    chiem.close();
    rmSync(thuMuc, { recursive: true, force: true });
  });
});

describe('Máy chủ thật chạy hai cổng', () => {
  const thuMuc = thuMucTam();
  const cu = { ...process.env };
  let may: Awaited<ReturnType<typeof chayMayChu>>;
  beforeAll(async () => {
    Object.assign(process.env, { GARAPRO_DU_LIEU: thuMuc, GARAPRO_CONG: '0', GARAPRO_DIA_CHI: '127.0.0.1' });
    may = await chayMayChu();
  });
  afterAll(async () => {
    await may.dong();
    process.env = cu;
    rmSync(thuMuc, { recursive: true, force: true });
  });

  it('cổng thường vẫn chạy như cũ, cổng HTTPS trả cùng một phần mềm', async () => {
    const chung = await (await fetch(`${may.diaChi}/api/he-thong`)).json();
    expect(chung).toMatchObject({ chuaCaiDat: true });
    const { cong, tenChungChi } = (await (await fetch(`${may.diaChi}/api/chup/https`)).json()) as { cong: number; tenChungChi: string };
    const tai = await fetch(`${may.diaChi}/chung-chi/garapro.crt`);
    expect(tai.headers.get('content-type')).toBe('application/x-x509-ca-cert');
    const goc = Buffer.from(await tai.arrayBuffer());
    expect(new X509Certificate(goc).subject).toContain(tenChungChi);
    const r = await goi(cong, '/api/he-thong', goc);
    expect(JSON.parse(r.nd)).toMatchObject({ phienBan: (chung as { phienBan: string }).phienBan, chuaCaiDat: true });
    expect((await goi(cong, '/chung-chi/thu', goc)).ma).toBe(204);
  });

  it('trang ở cổng thường chỉ được gọi tới chính máy này, qua cổng thường hoặc cổng HTTPS', async () => {
    const { cong } = (await (await fetch(`${may.diaChi}/api/chup/https`)).json()) as { cong: number };
    expect((await fetch(`${may.diaChi}/api/he-thong`)).headers.get('content-security-policy')).toMatch(new RegExp(`connect-src 'self' https://127\\.0\\.0\\.1:${cong}$`));
  });
});

it('khóa chứng chỉ không nằm trong bản sao lưu, kể cả khi mở bản đó ra', async () => {
  const t = await taoThu();
  layGoc(t.thuMuc);
  const khoa = JSON.parse(readFileSync(join(t.thuMuc, 'chung-chi', 'khoa.bin'), 'utf8')).khoa as string;
  saoLuuRaNoi(t.ht, 'tay');
  const noi = cacNoi(t.ht)[0]?.duong as string;
  const cacTep = readdirSync(noi, { recursive: true }).map(String);
  expect(cacTep.length).toBeGreaterThan(0);
  expect(cacTep.filter((x) => /chung-chi|khoa\.bin|\.crt/.test(x))).toEqual([]);
  const ban = docBan(join(noi, cacTep.find((x) => x.endsWith('.json')) as string));
  expect(moKhoaBan(ban, MAT_KHAU.chu_gara)).not.toBeNull();
  expect(JSON.stringify(ban)).not.toContain(khoa);
  expect(Object.keys(ban.dau.phan).filter((x) => /chung|khoa|cert/i.test(x))).toEqual([]);
  expect(existsSync(join(t.thuMuc, 'chung-chi', 'garapro.crt'))).toBe(true);
  await t.dong();
});
