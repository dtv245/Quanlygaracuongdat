import { createECDH, createHash, createPrivateKey, createPublicKey, generateKeyPairSync, type KeyObject, randomBytes, sign, X509Certificate } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { docKhoa, ghiKhoa } from '../khoa.ts';

/*
 * Trình duyệt trên điện thoại chỉ cho dùng camera ở trang HTTPS. Phần mềm tự làm một chứng chỉ gốc cho riêng gara, điện thoại cài một lần.
 * Từ chứng chỉ gốc, mỗi lần bật máy chủ lại cấp một chứng chỉ ngắn hạn cho đúng các địa chỉ mạng đang có, nên đổi địa chỉ thì điện thoại không phải cài lại.
 * Chứng chỉ gốc ghi rõ chỉ dùng được cho địa chỉ trong mạng nhà. Lỡ lộ khóa cũng không giả được trang nào trên mạng Internet.
 */

// ---------- Ghi theo chuẩn DER, đủ cho hai loại chứng chỉ ở dưới.
const goi = (the: number, ...ruot: Buffer[]): Buffer => {
  const nd = Buffer.concat(ruot);
  const dai = nd.length < 128 ? [nd.length] : nd.length < 256 ? [0x81, nd.length] : [0x82, nd.length >> 8, nd.length & 255];
  return Buffer.concat([Buffer.from([the, ...dai]), nd]);
};
const day = (...x: Buffer[]) => goi(0x30, ...x);
const bo = (...x: Buffer[]) => goi(0x31, ...x);
const so = (b: Buffer) => goi(0x02, (b[0] as number) & 0x80 ? Buffer.concat([Buffer.from([0]), b]) : b);
const chuoiBit = (b: Buffer, thua = 0) => goi(0x03, Buffer.from([thua]), b);
const chuoiByte = (b: Buffer) => goi(0x04, b);
const chu = (t: string) => goi(0x0c, Buffer.from(t, 'utf8'));
const dung = goi(0x01, Buffer.from([0xff]));
const ma = (t: string) => {
  const [a, b, ...con] = t.split('.').map(Number) as [number, number, ...number[]];
  const ra = [a * 40 + b];
  for (const n of con) {
    const nhom = [n & 127];
    for (let v = n >> 7; v > 0; v >>= 7) nhom.unshift((v & 127) | 128);
    ra.push(...nhom);
  }
  return goi(0x06, Buffer.from(ra));
};
/** Chuẩn bắt dùng năm 2 số tới hết 2049, từ 2050 mới dùng năm 4 số. */
const gio = (ms: number) => {
  const t = `${new Date(ms).toISOString().replace(/\.\d+Z$/, '').replaceAll(/[-:T]/g, '')}Z`;
  return Number(t.slice(0, 4)) < 2050 ? goi(0x17, Buffer.from(t.slice(2))) : goi(0x18, Buffer.from(t));
};
const ten = (cn: string) => day(bo(day(ma('2.5.4.10'), chu('GaraPro'))), bo(day(ma('2.5.4.3'), chu(cn))));
const mo = (oid: string, nd: Buffer, batBuoc = false) => day(ma(oid), ...(batBuoc ? [dung] : []), chuoiByte(nd));
const ipByte = (ip: string) => Buffer.from(ip.split('.').map(Number));
const ECDSA_SHA256 = day(ma('1.2.840.10045.4.3.2'));
const DUNG_CHO_WEB = mo('2.5.29.37', day(ma('1.3.6.1.5.5.7.3.1')));

/** Tên máy trong mạng nhà. Khai ra để mọi tên miền khác đều bị coi là sai. */
const TEN_MIEN = 'garapro.local';
/** Các dải địa chỉ chỉ có trong mạng nhà, và địa chỉ của chính máy. */
const DAI_MANG = [['10.0.0.0', '255.0.0.0'], ['172.16.0.0', '255.240.0.0'], ['192.168.0.0', '255.255.0.0'], ['169.254.0.0', '255.255.0.0'], ['127.0.0.0', '255.0.0.0']] as const;

const NGAY = 86_400_000;
/** Hạn chứng chỉ gốc. Hết hạn thì phần mềm làm cái mới, điện thoại phải cài lại. */
const HAN_GOC = 3650 * NGAY;
/** iPhone không nhận chứng chỉ trang web dài hơn 825 ngày, Chrome là 398. */
const HAN_TRANG = 397 * NGAY;

type Cap = { tenCap: string; khoaCap: KeyObject; maKhoaCap: Buffer };
function lamChungChi(cap: Cap, cho: { ten: string; khoa: KeyObject; tu: number; den: number; mo: Buffer[] }): Buffer {
  const than = day(
    goi(0xa0, so(Buffer.from([2]))),
    // Số sê-ri ngẫu nhiên, bit đầu bằng 0 để luôn là số dương.
    so(Buffer.concat([Buffer.from([0x40 | (randomBytes(1)[0] as number & 0x3f)]), randomBytes(15)])),
    ECDSA_SHA256,
    ten(cap.tenCap),
    day(gio(cho.tu), gio(cho.den)),
    ten(cho.ten),
    cho.khoa.export({ type: 'spki', format: 'der' }),
    goi(0xa3, day(...cho.mo, mo('2.5.29.14', chuoiByte(maKhoa(cho.khoa))), mo('2.5.29.35', day(goi(0x80, cap.maKhoaCap))))),
  );
  return day(than, ECDSA_SHA256, chuoiBit(sign('sha256', than, { key: cap.khoaCap, dsaEncoding: 'der' })));
}
/** Mã nhận ra một khóa: băm 65 byte cuối của khóa công khai P-256. */
const maKhoa = (k: KeyObject) => createHash('sha1').update(k.export({ type: 'spki', format: 'der' }).subarray(-65)).digest();

export type ChungChiGoc = { ten: string; der: Buffer; khoa: KeyObject };

function khoaTuSo(d: Buffer): KeyObject {
  const e = createECDH('prime256v1');
  e.setPrivateKey(d);
  const p = e.getPublicKey();
  const b64 = (b: Buffer) => b.toString('base64url');
  return createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: b64(d), x: b64(p.subarray(1, 33)), y: b64(p.subarray(33)) }, format: 'jwk' });
}

function taoGoc(luc: number): { goc: ChungChiGoc; so: Buffer } {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const d = Buffer.from(privateKey.export({ format: 'jwk' }).d as string, 'base64url');
  // Bốn ký tự cuối để phân biệt khi máy chính cài lại và điện thoại còn chứng chỉ cũ.
  const tenGoc = `GaraPro ${randomBytes(2).toString('hex').toUpperCase()}`;
  const cong = createPublicKey(privateKey);
  const dai = [goi(0x82, Buffer.from(TEN_MIEN)), ...DAI_MANG.map(([m, n]) => goi(0x87, ipByte(m), ipByte(n)))].map((x) => day(x));
  const der = lamChungChi(
    { tenCap: tenGoc, khoaCap: privateKey, maKhoaCap: maKhoa(cong) },
    {
      ten: tenGoc, khoa: cong, tu: luc - 2 * NGAY, den: luc + HAN_GOC,
      mo: [mo('2.5.29.19', day(dung, so(Buffer.from([0]))), true), mo('2.5.29.15', chuoiBit(Buffer.from([0b0000_0100]), 2), true), DUNG_CHO_WEB, mo('2.5.29.30', day(goi(0xa0, ...dai)), true)],
    },
  );
  return { goc: { ten: tenGoc, der, khoa: privateKey }, so: d };
}

const tenGocCua = (c: X509Certificate) => /CN=(.+)/.exec(c.subject)?.[1] ?? 'GaraPro';

/**
 * Lấy chứng chỉ gốc của gara, chưa có hoặc sắp hết hạn thì làm mới. Khóa để cạnh dữ liệu trên máy chính và được Windows bảo vệ như khóa dữ liệu,
 * không nằm trong bản sao lưu. Mang bản sao lưu sang máy khác thì máy đó tự làm chứng chỉ gốc riêng.
 */
export function layGoc(thuMuc: string, luc = Date.now()): ChungChiGoc {
  const noi = join(thuMuc, 'chung-chi');
  const [tepKhoa, tepGoc] = [join(noi, 'khoa.bin'), join(noi, 'garapro.crt')];
  if (existsSync(tepKhoa) && existsSync(tepGoc)) {
    try {
      const der = readFileSync(tepGoc);
      const c = new X509Certificate(der);
      const khoa = khoaTuSo(docKhoa(tepKhoa));
      if (c.checkPrivateKey(khoa) && Date.parse(c.validTo) > luc + HAN_TRANG) return { ten: tenGocCua(c), der, khoa };
    } catch (e) {
      console.error('Chứng chỉ cũ không dùng được, làm chứng chỉ mới', e);
    }
  }
  mkdirSync(noi, { recursive: true });
  const { goc, so: d } = taoGoc(luc);
  ghiKhoa(tepKhoa, d);
  writeFileSync(`${tepGoc}.tam`, goc.der, { flush: true });
  renameSync(`${tepGoc}.tam`, tepGoc);
  return goc;
}

const pem = (der: Buffer) => `-----BEGIN CERTIFICATE-----\n${(der.toString('base64').match(/.{1,64}/g) ?? []).join('\n')}\n-----END CERTIFICATE-----\n`;

/** Cấp chứng chỉ cho trang web ở các địa chỉ đang có. Khóa chỉ nằm trong bộ nhớ, tắt máy chủ là mất. */
export function capChungChi(goc: ChungChiGoc, diaChi: string[], luc = Date.now()): { key: string; cert: string } {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const der = lamChungChi(
    { tenCap: goc.ten, khoaCap: goc.khoa, maKhoaCap: maKhoa(createPublicKey(goc.khoa)) },
    {
      ten: 'May chinh cua gara', khoa: publicKey, tu: luc - 2 * NGAY, den: luc - 2 * NGAY + HAN_TRANG,
      mo: [mo('2.5.29.19', day(), true), mo('2.5.29.15', chuoiBit(Buffer.from([0b1000_0000]), 7), true), DUNG_CHO_WEB, mo('2.5.29.17', day(goi(0x82, Buffer.from(TEN_MIEN)), ...diaChi.map((ip) => goi(0x87, ipByte(ip)))))],
    },
  );
  return { key: privateKey.export({ type: 'pkcs8', format: 'pem' }) as string, cert: pem(der) + pem(goc.der) };
}
