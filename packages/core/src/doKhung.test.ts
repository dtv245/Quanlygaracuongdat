import { createCanvas } from '@napi-rs/canvas';
import { describe, expect, it } from 'vitest';
import { canhBien, canhHoaDon, canhTrong } from '../../../tests/canhCamera.ts';
import { type AnhXam, doiTrang, doiXam, doNhoe, lechKhung, type NguonKhung, timBien, timGiay, xetKhung } from './doKhung.ts';
import { batDauChup, buocChup, type LoaiChup } from './mayChup.ts';

type Canh = ReturnType<typeof canhTrong>;
/** Thu khung hình về cạnh dài 640 như trên điện thoại rồi dò. */
function nho(c: Canh): [xam: AnhXam, trang: AnhXam] {
  const k = 640 / Math.max(c.width, c.height);
  const [r, h] = [Math.round(c.width * k), Math.round(c.height * k)];
  const x = createCanvas(r, h).getContext('2d');
  x.drawImage(c, 0, 0, r, h);
  const { data } = x.getImageData(0, 0, r, h);
  return [doiXam(data, r, h), doiTrang(data, r, h)];
}
const giay = (c: Canh) => timGiay(...nho(c));
const bien = (c: Canh) => timBien(nho(c)[0]);
const nhoe = (c: Canh) => doNhoe(doiXam(c.getContext('2d').getImageData((c.width - 480) / 2, (c.height - 480) / 2, 480, 480).data, 480, 480));

describe('Dò tờ hóa đơn', () => {
  it('thấy đủ 4 góc và chỉ đúng chỗ từng góc', () => {
    const g = giay(canhHoaDon({ to: 0.78 })) as [number, number][];
    // Giấy rộng 78% khung 360 điểm, cao gấp 1,38 bề ngang, nằm giữa khung.
    const dung = [[40, 126], [320, 126], [320, 514], [40, 514]];
    expect(g).toHaveLength(4);
    for (const [x, y] of dung) expect(Math.min(...g.map((p) => Math.hypot(p[0] - (x as number), p[1] - (y as number))))).toBeLessThan(6);
  });

  it.each([
    ['để nghiêng 25 độ', { nghieng: -25, to: 0.62 }],
    ['chụp chỗ tối', { sang: 0.45 }],
    ['bàn màu sáng', { nen: '#c9b79c' }],
    ['bóng điện thoại che nửa tờ giấy', { bong: true, nghieng: 8, to: 0.7, nen: '#8a7a66' }],
    ['hóa đơn có khung viền in', { vien: true }],
    ['điện thoại để ngang', { rong: 1280, cao: 720, to: 0.36 }],
  ])('%s vẫn thấy', (_, o) => expect(giay(canhHoaDon(o))).not.toBeNull());

  it.each([
    ['chỉ có mặt bàn', canhTrong()],
    ['mất hai góc bên phải', canhHoaDon({ x: 0.68 })],
    ['mất hai góc dưới', canhHoaDon({ y: 0.75 })],
    ['mất một góc', canhHoaDon({ nghieng: 20, x: 0.62, to: 0.7 })],
    ['thấy hết khung viền in nhưng mép giấy bị cắt', canhHoaDon({ vien: true, to: 0.98, x: 0.52 })],
    ['tờ giấy ở quá xa, chữ quá bé', canhHoaDon({ to: 0.35 })],
    ['đầu xe', canhBien()],
  ])('%s thì không nhận là hóa đơn', (_, c) => expect(giay(c)).toBeNull());
});

describe('Dò biển số', () => {
  it('biển hai hàng: chỉ đúng chỗ biển số', () => {
    const b = bien(canhBien({ to: 0.6 }));
    // Biển rộng 60% khung 360 điểm nên nằm từ 72 đến 288, chữ nằm gọn trong đó.
    expect(b).not.toBeNull();
    expect(b?.x0).toBeGreaterThan(72);
    expect(b?.x1).toBeLessThan(288);
    expect((b?.x1 as number) - (b?.x0 as number)).toBeGreaterThan(130);
  });

  it.each([
    ['biển một hàng', { hang: 1, to: 0.8 }],
    ['biển cũ 4 số', { tren: '29A', duoi: '1234' }],
    ['biển vàng', { mau: 'vang' }],
    ['biển xanh chữ trắng', { mau: 'xanh' }],
    ['xe màu trắng', { than: '#f0f0f0' }],
    ['chụp nghiêng 8 độ', { nghieng: 8 }],
    ['chụp chỗ tối', { sang: 0.45 }],
    ['điện thoại để ngang', { rong: 1280, cao: 720, to: 0.35 }],
  ] as const)('%s vẫn thấy', (_, o) => expect(bien(canhBien(o))).not.toBeNull());

  it.each([
    ['chỉ có mặt bàn', canhTrong()],
    ['biển bị cắt bên phải', canhBien({ x: 0.8 })],
    ['biển bị cắt bên trái', canhBien({ x: 0.2 })],
    ['biển một hàng bị cắt', canhBien({ hang: 1, to: 0.8, x: 0.68 })],
    ['biển ở quá xa', canhBien({ to: 0.2 })],
    ['tờ hóa đơn', canhHoaDon()],
  ])('%s thì không nhận là biển số', (_, c) => expect(bien(c)).toBeNull());
});

describe('Độ nét và giữ yên', () => {
  it('ảnh nét dưới 1,2 điểm, càng mờ số càng lớn, chụp chỗ tối vẫn đo như nhau', () => {
    expect(nhoe(canhHoaDon())).toBeLessThan(1.2);
    expect(nhoe(canhHoaDon({ sang: 0.45 }))).toBeLessThan(1.2);
    expect(nhoe(canhBien())).toBeLessThan(1.2);
    expect(nhoe(canhHoaDon({ nhoe: 3 }))).toBeGreaterThan(2);
    expect(nhoe(canhBien({ nhoe: 6 }))).toBeGreaterThan(5);
    expect(nhoe(canhBien({ nhoe: 8 }))).toBeGreaterThan(nhoe(canhBien({ nhoe: 4 })));
  });

  it('mặt bàn trống, tờ giấy trắng không chữ: không biết nét hay mờ nên không bao giờ coi là rõ', () => {
    expect(nhoe(canhTrong())).toBe(Number.POSITIVE_INFINITY);
    expect(nhoe(canhHoaDon({ khongChu: true }))).toBe(Number.POSITIVE_INFINITY);
  });

  it('hai khung chỉ khác nhiễu hoặc đèn sáng lên thì coi là yên, xê dịch thì lệch nhiều', () => {
    const a = nho(canhHoaDon({ hat: 1 }))[0];
    const yen = lechKhung(a, nho(canhHoaDon({ hat: 2 }))[0]);
    const dich = lechKhung(a, nho(canhHoaDon({ hat: 2, x: 0.53 }))[0]);
    expect(yen).toBeLessThan(3);
    expect(dich).toBeGreaterThan(yen * 3);
    const sangLen: AnhXam = { ...a, diem: a.diem.map((v) => Math.min(255, v + 6)) };
    expect(lechKhung(a, sangLen)).toBeLessThan(1);
  });
});

/** Cho máy xem một đoạn phim, mỗi cảnh vài giây, mỗi giây 4 khung. Trả các lúc máy tự chụp và lúc có lời nhắc. */
function xemPhim(loai: LoaiChup, phim: [giay: number, ve: (hat: number) => Canh][]) {
  let [t, luc, hat] = [batDauChup(0), 0, 1];
  let [truoc, daChup]: [AnhXam | null, AnhXam | null] = [null, null];
  const chup: number[] = [];
  let nhac: number | null = null;
  for (const [giay, ve] of phim) {
    // Hai khung nhiễu khác nhau thay phiên là đủ, vẽ hết từng khung thì rất lâu.
    const khung = [ve(hat++), ve(hat++)].map((c): NguonKhung => {
      const [xam, trang] = nho(c);
      return { xam, trang, tiLe: c.width / xam.rong, manh: (x, y, r, h) => doiXam(c.getContext('2d').getImageData(x, y, r, h).data, r, h) };
    });
    for (const het = luc + giay * 1000; luc < het; luc += 250) {
      const k = xetKhung(loai, khung[(luc / 250) % 2] as NguonKhung, truoc, daChup);
      truoc = k.nho;
      const b = buocChup(t, k, luc, loai, 'tu_dong');
      t = b.t;
      if (b.chup) { chup.push(luc); daChup = k.nho; }
      if (b.nhac) nhac ??= luc;
    }
  }
  return { chup: chup.length, nhac };
}
describe('Xem cả đoạn phim', () => {
  it.each([
    ['hóa đơn', 'hoa_don', (hat: number) => canhHoaDon({ hat, nghieng: 3 })],
    ['biển số hai hàng', 'bien_so', (hat: number) => canhBien({ hat })],
    ['biển số một hàng', 'bien_so', (hat: number) => canhBien({ hat, hang: 1, to: 0.8 })],
  ] as const)('%s: đưa vào khung rồi giữ yên thì tự chụp đúng một lần', (_, loai, ve) => {
    expect(xemPhim(loai, [[1, (hat) => canhTrong({ hat })], [8, ve]])).toEqual({ chup: 1, nhac: null });
  });

  it.each([
    ['khung trống', 'hoa_don', (hat: number) => canhTrong({ hat })],
    ['hóa đơn mờ', 'hoa_don', (hat: number) => canhHoaDon({ hat, nhoe: 4 })],
    ['hóa đơn thiếu góc', 'hoa_don', (hat: number) => canhHoaDon({ hat, x: 0.68 })],
    ['tờ giấy trắng', 'hoa_don', (hat: number) => canhHoaDon({ hat, khongChu: true })],
    ['không có biển số', 'bien_so', (hat: number) => canhTrong({ hat })],
    ['biển số mờ', 'bien_so', (hat: number) => canhBien({ hat, nhoe: 6 })],
    ['biển số bị cắt', 'bien_so', (hat: number) => canhBien({ hat, x: 0.8 })],
  ] as const)('%s: không tự chụp, sau 10 giây có lời nhắc', (_, loai, ve) => {
    expect(xemPhim(loai, [[10.5, ve]])).toEqual({ chup: 0, nhac: 10_000 });
  });

  it('ảnh xe để Tự động: chuyển từ đầu xe sang chỗ khác thì chụp thêm tấm nữa', () => {
    expect(xemPhim('anh_xe', [[4, (hat) => canhBien({ hat })], [4, (hat) => canhHoaDon({ hat, bong: true })]]).chup).toBe(2);
  });
});
