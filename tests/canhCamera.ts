import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Canvas, createCanvas, GlobalFonts, type SKRSContext2D } from '@napi-rs/canvas';

/*
 * Vẽ những gì camera nhìn thấy: mặt bàn, tờ hóa đơn, đầu xe có biển số. Dùng cho kiểm thử dò khung hình và cho đoạn phim của camera giả.
 * Số trên hóa đơn và biển số là số trong bản vẽ, không phải của khách thật. Phông chữ lấy từ thư viện để máy nào vẽ cũng giống nhau.
 */
const PHONG = fileURLToPath(new URL('../node_modules/pdfjs-dist/standard_fonts/', import.meta.url));
GlobalFonts.registerFromPath(join(PHONG, 'LiberationSans-Regular.ttf'), 'Mau');
GlobalFonts.registerFromPath(join(PHONG, 'LiberationSans-Bold.ttf'), 'MauDam');

/** Số ngẫu nhiên có hạt giống, để lần nào vẽ cũng ra đúng một ảnh. */
function ngauNhien(hat: number) {
  let s = hat;
  return () => { s = (s * 1_103_515_245 + 12_345) % 2_147_483_648; return s / 2_147_483_648; };
}

type Canh = { rong?: number; cao?: number; /** Độ nhòe của cả khung, tính bằng điểm ảnh. */ nhoe?: number; /** 1 là sáng bình thường. */ sang?: number; hat?: number };
type Dat = { x?: number; y?: number; to?: number; nghieng?: number };

function matBan(c: SKRSContext2D, rong: number, cao: number, hat: number, mau: string) {
  const r = ngauNhien(hat);
  c.fillStyle = mau;
  c.fillRect(0, 0, rong, cao);
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,220,170'},${0.02 + r() * 0.06})`;
    c.fillRect(0, r() * cao, rong, 2 + r() * 14);
  }
}
/** Nhiễu của cảm biến, mỗi khung một khác nên hai khung đứng yên cũng không giống hệt nhau. */
function nhieu(c: SKRSContext2D, rong: number, cao: number, hat: number, manh: number, sang: number) {
  const d = c.getImageData(0, 0, rong, cao);
  const r = ngauNhien(hat);
  for (let i = 0; i < d.data.length; i += 4) {
    const n = (r() - 0.5) * manh;
    for (let k = 0; k < 3; k++) d.data[i + k] = (d.data[i + k] as number) * sang + n;
  }
  c.putImageData(d, 0, 0);
}
function canh({ rong = 720, cao = 1280, nhoe = 0, sang = 1, hat = 1 }: Canh, nen: string, ve: (c: SKRSContext2D, rong: number, cao: number) => void): Canvas {
  const trong = createCanvas(rong, cao);
  const c = trong.getContext('2d');
  matBan(c, rong, cao, 7, nen);
  ve(c, rong, cao);
  const ra = createCanvas(rong, cao);
  const c2 = ra.getContext('2d');
  c2.filter = `blur(${Math.max(0.6, nhoe)}px)`;
  c2.drawImage(trong, 0, 0);
  c2.filter = 'none';
  nhieu(c2, rong, cao, hat, 10, sang);
  return ra;
}
function dat(c: SKRSContext2D, rong: number, cao: number, { x = 0.5, y = 0.5, nghieng = 0 }: Dat) {
  c.translate(rong * x, cao * y);
  c.rotate((nghieng * Math.PI) / 180);
}

const DONG = [['Sơn lót 2K Sikkens', '5', '302.400', '1.512.000'], ['Bả Matit trét Autowave', '8', '162.000', '1.296.000'], ['Giấy ráp P240, hộp 100 tờ', '3', '102.600', '307.800']] as const;
/** Mặt bàn có tờ hóa đơn. `to` là bề ngang tờ giấy so với khung hình. */
export const canhHoaDon = (o: Canh & Dat & { khongChu?: boolean; /** Có khung viền in quanh tờ giấy như hóa đơn điện tử. */ vien?: boolean; /** Bóng của điện thoại che nửa tờ giấy. */ bong?: boolean; nen?: string } = {}) =>
  canh(o, o.nen ?? '#6b4a30', (c, rong, cao) => {
    const r = rong * (o.to ?? 0.78);
    const h = r * 1.38;
    dat(c, rong, cao, o);
    c.translate(-r / 2, -h / 2);
    c.shadowColor = 'rgba(0,0,0,.5)';
    c.shadowBlur = 14;
    c.fillStyle = '#f4f2ec';
    c.fillRect(0, 0, r, h);
    c.shadowBlur = 0;
    if (o.bong) {
      const g = c.createLinearGradient(0, 0, r, h);
      g.addColorStop(0, 'rgba(0,0,0,.62)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(-rong, -cao, rong * 3, cao * 3);
    }
    if (o.khongChu) return;
    const k = r / 420;
    c.fillStyle = '#1d1d1d';
    if (o.vien) { c.strokeStyle = '#333'; c.lineWidth = 3 * k; c.strokeRect(14 * k, 14 * k, r - 28 * k, h - 28 * k); }
    const viet = (t: string, x: number, y: number, co = 13, dam = false, can: 'left' | 'center' | 'right' = 'left') => { c.font = `${co * k}px ${dam ? 'MauDam' : 'Mau'}`; c.textAlign = can; c.fillText(t, x * k, y * k); };
    viet('HÓA ĐƠN BÁN HÀNG', 210, 46, 20, true, 'center');
    viet('Ngày 31 tháng 12 năm 2026', 210, 70, 13, false, 'center');
    viet('Ký hiệu 1C26TPG, số 0002841', 210, 90, 13, false, 'center');
    ['Bên bán: NPP Sơn PPG Chính Hãng', 'Mã số thuế: 0900000009', 'Bên mua: Gara Cường Đạt', 'Địa chỉ: Thôn Thổ Hoàng, Xã Ân Thi, Hưng Yên'].forEach((t, i) => viet(t, 26, 124 + i * 22));
    const cot = [26, 204, 244, 318, 394];
    c.strokeStyle = '#555';
    c.lineWidth = 1.2 * k;
    [['Tên hàng', 'SL', 'Đơn giá', 'Thành tiền'] as const, ...DONG].forEach((d, i) => {
      const y = 218 + i * 30;
      c.strokeRect(26 * k, y * k, 368 * k, 30 * k);
      d.forEach((t, j) => viet(t, j ? (cot[j + 1] as number) - 5 : 31, y + 20, 12, !i, j ? 'right' : 'left'));
    });
    for (const x of cot.slice(1, 4)) { c.beginPath(); c.moveTo(x * k, 218 * k); c.lineTo(x * k, 338 * k); c.stroke(); }
    viet('Tổng thanh toán', 26, 370, 15, true);
    viet('3.115.800', 394, 370, 15, true, 'right');
    viet('Người mua hàng', 110, 430, 13, false, 'center');
    viet('Người bán hàng', 310, 430, 13, false, 'center');
  });

const MAU_BIEN = { trang: ['#f3f3ef', '#141414'], vang: ['#e8b41c', '#141414'], xanh: ['#17479e', '#f4f4f4'] } as const;
/** Đầu xe có biển số, một hàng hoặc hai hàng. `to` là bề ngang biển số so với khung hình. */
export const canhBien = (o: Canh & Dat & { hang?: 1 | 2; mau?: keyof typeof MAU_BIEN; than?: string; tren?: string; duoi?: string } = {}) =>
  canh(o, '#4a4d52', (c, rong, cao) => {
    const hai = (o.hang ?? 2) === 2;
    const [tren, duoi] = [o.tren ?? '89C', o.duoi ?? '112.99'];
    const r = rong * (o.to ?? 0.6);
    const h = r * (hai ? 0.5 : 0.212);
    // Thân xe và cản trước: các mảng lớn, có khe gió ở dưới.
    c.fillStyle = o.than ?? '#a7adb5';
    c.fillRect(rong * 0.02, cao * 0.24, rong * 0.96, cao * 0.44);
    c.fillStyle = '#1b1c1f';
    c.fillRect(rong * 0.1, cao * 0.61, rong * 0.8, cao * 0.05);
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#3a3c40' : '#26282b'; c.fillRect(rong * 0.12, cao * (0.27 + i * 0.012), rong * 0.76, cao * 0.012); }
    dat(c, rong, cao, o);
    c.translate(-r / 2, -h / 2);
    const [nen, chu] = MAU_BIEN[o.mau ?? 'trang'];
    c.fillStyle = nen;
    c.beginPath();
    c.roundRect(0, 0, r, h, h * 0.07);
    c.fill();
    c.strokeStyle = chu;
    c.lineWidth = r * 0.008;
    c.beginPath();
    c.roundRect(r * 0.012, r * 0.012, r * 0.976, h - r * 0.024, h * 0.06);
    c.stroke();
    c.fillStyle = chu;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    // Ký tự trên biển thật hẹp và cách nhau một khe, dấu gạch và dấu chấm chỉ chiếm nửa ô.
    const rai = (t: string, y: number, co: number, ngang: number) => {
      const cs = Array.from(t, (x) => ({ x, r: /[.-]/.test(x) ? 0.45 : 1 }));
      const o1 = ngang / cs.reduce((s, x) => s + x.r, 0);
      let x0 = (r - ngang) / 2;
      c.font = `${co}px MauDam`;
      for (const { x, r: phan } of cs) {
        c.save();
        c.translate(x0 + (o1 * phan) / 2, y);
        if (phan === 1) c.scale(Math.min(1, (o1 * 0.78) / c.measureText(x).width), 1);
        c.fillText(x, 0, 0);
        c.restore();
        x0 += o1 * phan;
      }
    };
    if (hai) { rai(tren, h * 0.28, h * 0.5, r * 0.4); rai(duoi, h * 0.73, h * 0.55, r * 0.8); }
    else rai(`${tren}-${duoi}`, h * 0.54, h * 0.95, r * 0.9);
  });

/** Cảnh không có giấy, không có biển: chỉ mặt bàn. */
export const canhTrong = (o: Canh = {}) => canh(o, '#6b4a30', () => undefined);
