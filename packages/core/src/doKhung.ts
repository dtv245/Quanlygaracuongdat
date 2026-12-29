/*
 * Dò tờ giấy và biển số trên khung hình của camera. Chạy ngay trên điện thoại, chỉ dùng phép tính trên điểm ảnh, không gửi gì đi đâu.
 * Khung hình đưa vào nên thu về cạnh dài khoảng 640 điểm. Riêng độ nét thì đo trên một mảnh cắt nguyên cỡ.
 */
import type { KhungHinh, LoaiChup } from './mayChup.ts';

export type AnhXam = { rong: number; cao: number; diem: Uint8Array };
export type Diem = [x: number, y: number];
export type Hop = { x0: number; y0: number; x1: number; y1: number };

/** Ảnh màu của canvas thành ảnh xám. */
export function doiXam(mau: ArrayLike<number>, rong: number, cao: number): AnhXam {
  const diem = new Uint8Array(rong * cao);
  for (let i = 0, j = 0; i < diem.length; i++, j += 4) diem[i] = ((mau[j] as number) * 77 + (mau[j + 1] as number) * 150 + (mau[j + 2] as number) * 29) >> 8;
  return { rong, cao, diem };
}

/** Lấy màu yếu nhất ở mỗi điểm. Giấy trắng vẫn sáng, còn mặt gỗ, bìa màu hay ánh đèn vàng tối hẳn đi. */
export function doiTrang(mau: ArrayLike<number>, rong: number, cao: number): AnhXam {
  const diem = new Uint8Array(rong * cao);
  for (let i = 0, j = 0; i < diem.length; i++, j += 4) diem[i] = Math.min(mau[j] as number, mau[j + 1] as number, mau[j + 2] as number);
  return { rong, cao, diem };
}

/** Thu nhỏ bằng trung bình từng ô vuông k điểm, chữ và nhiễu mờ đi còn mảng giấy thì giữ nguyên. */
export function thuNhoXam({ rong, cao, diem }: AnhXam, k: number): AnhXam {
  const [r, c] = [Math.floor(rong / k), Math.floor(cao / k)];
  const ra = new Uint8Array(r * c);
  for (let y = 0; y < c; y++)
    for (let x = 0; x < r; x++) {
      let t = 0;
      for (let b = 0; b < k; b++) for (let a = 0, i = (y * k + b) * rong + x * k; a < k; a++, i++) t += diem[i] as number;
      ra[y * r + x] = t / (k * k);
    }
  return { rong: r, cao: c, diem: ra };
}

type Mang = Hop & { so: number; /** Mép trái và mép phải của từng dòng, tính từ y0. */ trai: Int32Array; phai: Int32Array };
/** Các mảng điểm liền nhau có dấu 1. */
function cacMang(dau: Uint8Array, rong: number, cao: number, itNhat: number): Mang[] {
  const nhan = new Int32Array(rong * cao);
  const hang = new Int32Array(rong * cao);
  const ra: Mang[] = [];
  for (let g = 0; g < dau.length; g++) {
    if (!dau[g] || nhan[g]) continue;
    let [dauHang, cuoi] = [0, 1];
    hang[0] = g;
    nhan[g] = 1;
    let [x0, y0, x1, y1] = [rong, cao, -1, -1];
    while (dauHang < cuoi) {
      const i = hang[dauHang++] as number;
      const x = i % rong;
      const y = (i - x) / rong;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (x > 0 && dau[i - 1] && !nhan[i - 1]) { nhan[i - 1] = 1; hang[cuoi++] = i - 1; }
      if (x < rong - 1 && dau[i + 1] && !nhan[i + 1]) { nhan[i + 1] = 1; hang[cuoi++] = i + 1; }
      if (y > 0 && dau[i - rong] && !nhan[i - rong]) { nhan[i - rong] = 1; hang[cuoi++] = i - rong; }
      if (y < cao - 1 && dau[i + rong] && !nhan[i + rong]) { nhan[i + rong] = 1; hang[cuoi++] = i + rong; }
    }
    if (cuoi < itNhat) continue;
    const trai = new Int32Array(y1 - y0 + 1).fill(rong);
    const phai = new Int32Array(y1 - y0 + 1).fill(-1);
    for (let k = 0; k < cuoi; k++) {
      const i = hang[k] as number;
      const x = i % rong;
      const d = (i - x) / rong - y0;
      if (x < (trai[d] as number)) trai[d] = x;
      if (x > (phai[d] as number)) phai[d] = x;
    }
    ra.push({ x0, y0, x1, y1, so: cuoi, trai, phai });
  }
  return ra;
}

const cheo = (o: Diem, a: Diem, b: Diem) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** Đường bao lồi của một mảng, theo chiều kim đồng hồ. */
function baoLoi(m: Mang): Diem[] {
  const d: Diem[] = [];
  m.trai.forEach((x, i) => { d.push([x, m.y0 + i], [(m.phai[i] as number) + 1, m.y0 + i], [x, m.y0 + i + 1], [(m.phai[i] as number) + 1, m.y0 + i + 1]); });
  d.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const nua = (ds: Diem[]) => {
    const r: Diem[] = [];
    for (const p of ds) {
      while (r.length > 1 && cheo(r.at(-2) as Diem, r.at(-1) as Diem, p) <= 0) r.pop();
      r.push(p);
    }
    r.pop();
    return r;
  };
  return [...nua(d), ...nua(d.toReversed())];
}
const dienTich = (d: Diem[]) => Math.abs(d.reduce((t, p, i) => { const q = d[(i + 1) % d.length] as Diem; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
/** Tứ giác lớn nhất nằm trong đường bao lồi: chọn từng cặp đỉnh chéo nhau, rồi lấy đỉnh xa nhất ở mỗi bên. */
function tuGiac(bao: Diem[]): Diem[] | null {
  let nhat: Diem[] | null = null;
  let lon = 0;
  for (let i = 0; i < bao.length; i++)
    for (let j = i + 2; j < bao.length; j++) {
      const [a, c] = [bao[i] as Diem, bao[j] as Diem];
      let [xa1, xa2, p1, p2] = [0, 0, -1, -1];
      for (let k = i + 1; k < j; k++) { const s = Math.abs(cheo(a, c, bao[k] as Diem)); if (s > xa1) { xa1 = s; p1 = k; } }
      for (let k = j + 1; k < i + bao.length; k++) { const s = Math.abs(cheo(a, c, bao[k % bao.length] as Diem)); if (s > xa2) { xa2 = s; p2 = k % bao.length; } }
      if (p1 < 0 || p2 < 0 || xa1 + xa2 <= lon) continue;
      lon = xa1 + xa2;
      nhat = [a, bao[p1] as Diem, c, bao[p2] as Diem];
    }
  return nhat;
}
const goc = (a: Diem, o: Diem, b: Diem) => {
  const [x1, y1, x2, y2] = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]];
  return (Math.acos((x1 * x2 + y1 * y2) / (Math.hypot(x1, y1) * Math.hypot(x2, y2))) * 180) / Math.PI;
};

/** Chia ảnh thành hai nhóm sáng, tối sao cho khác nhau nhất (cách của Otsu). Trả độ sáng trung bình của hai nhóm. */
function haiNhom(diem: Uint8Array): { toi: number; sang: number } {
  const dem = new Float64Array(256);
  let tong = 0;
  for (const v of diem) { dem[v] = (dem[v] as number) + 1; tong += v; }
  let [n0, t0, tot, kq] = [0, 0, -1, { toi: 0, sang: 0 }];
  for (let v = 0; v < 255; v++) {
    n0 += dem[v] as number;
    t0 += v * (dem[v] as number);
    const n1 = diem.length - n0;
    if (!n0 || !n1) continue;
    const [toi, sang] = [t0 / n0, (tong - t0) / n1];
    const khac = n0 * n1 * (sang - toi) ** 2;
    if (khac > tot) { tot = khac; kq = { toi, sang }; }
  }
  return kq;
}

/** Mức sáng để thử, tính từ nhóm tối (0) tới nhóm sáng (1). Nền có chỗ sáng thì một mức không đủ. */
const MUC_SANG = [0.2, 0.35, 0.5, 0.65, 0.8];
/** Độ gắt của mép giấy để thử. Dùng khi có bóng đổ: nửa tờ giấy tối hơn cả mặt bàn nhưng mép thì vẫn gắt. */
const MUC_MEP = [7, 11, 16];
/**
 * Tờ giấy thấy đủ 4 góc: một mảng hình bốn cạnh, sáng hơn xung quanh, không chạm mép khung hình và đủ lớn. Không thấy thì trả null.
 * Đưa vào ảnh xám và ảnh màu yếu nhất của cùng một khung hình. Giấy trắng hay chữ mờ thì hàm đo độ nhòe loại ra.
 */
export function timGiay(...cacAnh: AnhXam[]): Diem[] | null {
  let nhat: Diem[] | null = null;
  let lon = 0;
  for (const anh of cacAnh) {
    const k = Math.max(1, Math.round(Math.max(anh.rong, anh.cao) / 240));
    const a = thuNhoXam(anh, k);
    const { toi, sang } = haiNhom(a.diem);
    if (sang - toi < 35) continue;
    const mep = doGat(a);
    for (const dau of [...MUC_SANG.map((m) => a.diem.map((v) => (v > toi + (sang - toi) * m ? 1 : 0))), ...MUC_MEP.map((m) => mep.map((v) => (v < m ? 1 : 0)))]) {
      const g = mangBonCanh(a, dau, lon);
      if (g) { lon = g.lon; nhat = g.goc4.map(([x, y]) => [x * k, y * k]); }
    }
  }
  return nhat;
}
/** Mỗi điểm khác điểm bên cạnh nhiều nhất bao nhiêu. */
function doGat({ rong, cao, diem }: AnhXam): Uint8Array {
  const ra = new Uint8Array(diem.length);
  for (let y = 1; y < cao - 1; y++)
    for (let x = 1; x < rong - 1; x++) {
      const i = y * rong + x;
      ra[i] = Math.max(Math.abs((diem[i + 1] as number) - (diem[i - 1] as number)), Math.abs((diem[i + rong] as number) - (diem[i - rong] as number)));
    }
  return ra;
}
/** Cạnh p-q là mép giấy khi phía trong sáng hơn hẳn phía ngoài. Khung viền in trên giấy thì hai phía đều là giấy nên bị loại. */
function laMepGiay({ rong, cao, diem }: AnhXam, p: Diem, q: Diem, trong: Diem): boolean {
  const dai = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const huong = cheo(p, q, trong) > 0 ? 1 : -1;
  const [nx, ny] = [(-(q[1] - p[1]) / dai) * huong, ((q[0] - p[0]) / dai) * huong];
  const lech: number[] = [];
  for (let t = 0.1; t <= 0.9; t += 0.04) {
    const o = (xa: number) => { const [x, y] = [Math.round(p[0] + (q[0] - p[0]) * t + nx * xa), Math.round(p[1] + (q[1] - p[1]) * t + ny * xa)]; return x < 0 || y < 0 || x >= rong || y >= cao ? null : (diem[y * rong + x] as number); };
    // Giấy cong thì mép phồng ra vài điểm so với đường thẳng nối hai góc, nên nhìn xa thêm một chút.
    const [vao, ra] = [o(4), o(-7) ?? o(-4)];
    if (vao !== null && ra !== null) lech.push(vao - ra);
  }
  return lech.length > 10 && (lech.toSorted((x, y) => x - y)[lech.length >> 1] as number) >= 8;
}
/** Mảng bốn cạnh lớn hơn `lon` (phần khung hình) trong các điểm được đánh dấu. */
function mangBonCanh(a: AnhXam, dau: Uint8Array, lon: number): { goc4: Diem[]; lon: number } | null {
  const ca = a.diem.length;
  let nhat: { goc4: Diem[]; lon: number } | null = null;
  for (const m of cacMang(dau, a.rong, a.cao, ca * 0.05)) {
    if (m.x0 <= 1 || m.y0 <= 1 || m.x1 >= a.rong - 2 || m.y1 >= a.cao - 2) continue;
    const bao = baoLoi(m);
    const dt = dienTich(bao);
    if (dt < ca * 0.16 || dt / ca <= (nhat?.lon ?? lon)) continue;
    // Đếm cả chữ và ô trống nằm giữa mép trái và mép phải của từng dòng.
    if (m.trai.reduce((t, x, i) => t + (m.phai[i] as number) - x + 1, 0) / dt < 0.93) continue;
    const goc4 = tuGiac(bao);
    if (!goc4 || dienTich(goc4) / dt < 0.93 || goc4.some((o, i) => { const g = goc(goc4[(i + 3) % 4] as Diem, o, goc4[(i + 1) % 4] as Diem); return g < 55 || g > 125; })) continue;
    if (!goc4.every((p, i) => laMepGiay(a, p, goc4[(i + 1) % 4] as Diem, goc4[(i + 2) % 4] as Diem))) continue;
    nhat = { goc4, lon: dt / ca };
  }
  return nhat;
}

/** Đánh dấu điểm tối hơn (hoặc sáng hơn) hẳn vùng quanh nó, để nắng gắt hay bóng râm không làm mất chữ. */
function khacQuanh({ rong, cao, diem }: AnhXam, banKinh: number, toiHon: boolean): Uint8Array {
  const r = rong + 1;
  const tich = new Float64Array(r * (cao + 1));
  for (let y = 0; y < cao; y++) for (let x = 0, t = 0; x < rong; x++) { t += diem[y * rong + x] as number; tich[(y + 1) * r + x + 1] = (tich[y * r + x + 1] as number) + t; }
  const dau = new Uint8Array(diem.length);
  for (let y = 0; y < cao; y++) {
    const [a, b] = [Math.max(0, y - banKinh), Math.min(cao, y + banKinh + 1)];
    for (let x = 0; x < rong; x++) {
      const [c, d] = [Math.max(0, x - banKinh), Math.min(rong, x + banKinh + 1)];
      const tb = ((tich[b * r + d] as number) - (tich[a * r + d] as number) - (tich[b * r + c] as number) + (tich[a * r + c] as number)) / ((b - a) * (d - c));
      const v = diem[y * rong + x] as number;
      if (toiHon ? v < tb - 12 && v < tb * 0.86 : v > tb + 12 && v > tb * 1.14) dau[y * rong + x] = 1;
    }
  }
  return dau;
}

type Chu = Hop & { c: number; g: number };
/** Các hàng ký tự cao gần bằng nhau, đứng sát nhau và thẳng hàng. */
function cacHang(ds: Chu[]): Chu[][] {
  const theoX = ds.toSorted((a, b) => a.x0 - b.x0);
  const dung = new Set<Chu>();
  const ra: Chu[][] = [];
  for (const dau of theoX) {
    if (dung.has(dau)) continue;
    const h = [dau];
    for (const x of theoX) {
      const cuoi = h.at(-1) as Chu;
      if (x.x0 <= cuoi.x0 || dung.has(x)) continue;
      const ho = x.x0 - cuoi.x1;
      if (ho > cuoi.c * 0.9) break;
      if (ho > -0.15 * cuoi.c && Math.abs(x.c - cuoi.c) <= 0.16 * cuoi.c && Math.abs(x.c - dau.c) <= 0.25 * dau.c && Math.abs(x.g - cuoi.g) <= 0.2 * cuoi.c) h.push(x);
    }
    if (h.length > 1) { h.forEach((x) => dung.add(x)); ra.push(h); }
  }
  return ra;
}
const hopCua = (h: Chu[]): Hop => ({ x0: Math.min(...h.map((x) => x.x0)), y0: Math.min(...h.map((x) => x.y0)), x1: Math.max(...h.map((x) => x.x1)), y1: Math.max(...h.map((x) => x.y1)) });
const caoTb = (h: Chu[]) => h.reduce((t, x) => t + x.c, 0) / h.length;
const giuaTb = (h: Chu[]) => h.reduce((t, x) => t + x.g, 0) / h.length;

/**
 * Biển số xe Việt Nam: một hàng 7 đến 9 ký tự, hoặc hai hàng gồm 2 đến 4 ký tự ở trên và 4 đến 5 số ở dưới. Tìm theo hàng ký tự nên biển trắng,
 * vàng, xanh hay đỏ đều được. Biển phải nằm trọn trong khung hình và đủ lớn để đọc.
 */
export function timBien(anh: AnhXam): Hop | null {
  const { rong, cao } = anh;
  const ngan = Math.min(rong, cao);
  let nhat: Hop | null = null;
  for (const toiHon of [true, false]) {
    const dau = khacQuanh(anh, Math.round(ngan / 14), toiHon);
    const mang = cacMang(dau, rong, cao, 20);
    // Mảng chạm mép khung hình: có thể là một ký tự đang bị cắt.
    const cham = mang.filter((m) => m.x0 === 0 || m.y0 === 0 || m.x1 === rong - 1 || m.y1 === cao - 1);
    const chu: Chu[] = mang.flatMap((m) => {
      const [r, c] = [m.x1 - m.x0 + 1, m.y1 - m.y0 + 1];
      return c >= ngan * 0.035 && c <= ngan * 0.45 && r / c > 0.1 && r / c < 1.05 && m.so / (r * c) > 0.18 ? [{ x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1, c, g: (m.y0 + m.y1) / 2 }] : [];
    });
    if (chu.length > 400) continue;
    const hang = cacHang(chu);
    const thu = hang.filter((h) => h.length >= 7 && h.length <= 9);
    for (const tren of hang)
      for (const duoi of hang) {
        if (tren === duoi || tren.length < 2 || tren.length > 4 || duoi.length < 4 || duoi.length > 5 || tren.length + duoi.length < 7) continue;
        const [a, b, ca, cb] = [hopCua(tren), hopCua(duoi), caoTb(tren), caoTb(duoi)];
        const xuong = giuaTb(duoi) - giuaTb(tren);
        // Hai hàng canh giữa với nhau. Lệch hẳn sang một bên là hàng dưới đang thiếu số.
        const lech = Math.abs((a.x0 + a.x1 - b.x0 - b.x1) / 2);
        if (xuong > 0.85 * cb && xuong < 1.7 * cb && lech < 0.35 * cb && ca / cb > 0.7 && ca / cb < 1.4 && b.x1 - b.x0 < 5.5 * cb) thu.push([...tren, ...duoi]);
      }
    for (const h of thu) {
      const v = hopCua(h);
      const c = caoTb(h);
      const le = 0.15 * c;
      if (v.x0 < le || v.y0 < le || v.x1 > rong - le || v.y1 > cao - le || v.x1 - v.x0 < ngan * 0.28) continue;
      if (cham.some((m) => m.y0 < v.y1 && m.y1 > v.y0 && m.y1 - m.y0 < 2 * c && m.x0 < v.x1 + 1.2 * c && m.x1 > v.x0 - 1.2 * c)) continue;
      if (!nhat || v.x1 - v.x0 > nhat.x1 - nhat.x0) nhat = v;
    }
  }
  return nhat;
}

/**
 * Độ nhòe, tính bằng điểm ảnh: nét đen sang trắng gấp thì gần 0,5, mờ tay hoặc lấy nét sai thì lớn dần. Không phụ thuộc giấy sáng hay tối.
 * Mảnh ảnh gần như một màu thì không biết nét hay mờ, trả vô cùng.
 */
export function doNhoe({ rong, cao, diem }: AnhXam): number {
  const dem = new Float64Array(256);
  const doc = new Float64Array(256);
  let n = 0;
  for (let y = 1; y < cao - 1; y++)
    for (let x = 1; x < rong - 1; x++) {
      const i = y * rong + x;
      const v = diem[i] as number;
      dem[v] = (dem[v] as number) + 1;
      const d = Math.max(Math.abs((diem[i + 1] as number) - (diem[i - 1] as number)), Math.abs((diem[i + rong] as number) - (diem[i - rong] as number)));
      doc[d] = (doc[d] as number) + 1;
      n++;
    }
  const moc = (d: Float64Array, ti: number) => { let t = 0; for (let v = 0; v < 256; v++) { t += d[v] as number; if (t >= n * ti) return v; } return 255; };
  const khoang = moc(dem, 0.98) - moc(dem, 0.01);
  const nhay = moc(doc, 0.995);
  if (khoang < 40 || nhay < 4) return Number.POSITIVE_INFINITY;
  return khoang / ((nhay / 2) * 2.507);
}

/** Hai khung hình lệch nhau bao nhiêu, tính bằng mức sáng trung bình mỗi điểm. Bỏ qua phần cả khung cùng sáng lên hay tối đi. */
export function lechKhung(a: AnhXam, b: AnhXam): number {
  const n = Math.min(a.diem.length, b.diem.length);
  let [ta, tb] = [0, 0];
  for (let i = 0; i < n; i++) { ta += a.diem[i] as number; tb += b.diem[i] as number; }
  const bu = (ta - tb) / n;
  let t = 0;
  for (let i = 0; i < n; i++) t += Math.abs((a.diem[i] as number) - (b.diem[i] as number) - bu);
  return t / n;
}

/** Một khung hình của camera: ảnh thu nhỏ để dò, và hàm cắt mảnh nguyên cỡ để đo độ nét. */
export type NguonKhung = { xam: AnhXam; trang: AnhXam; /** Một điểm ở ảnh thu nhỏ bằng bao nhiêu điểm ở khung hình gốc. */ tiLe: number; manh: (x: number, y: number, rong: number, cao: number) => AnhXam };
/** Mức nhòe còn đọc được, tính bằng điểm ảnh ở khung hình ngang 1080. Biển số chữ to và ảnh xe không phải đọc chữ nên cho mờ hơn. */
const NHOE_NHAT: Record<LoaiChup, number> = { hoa_don: 1.35, bien_so: 3, anh_xe: 3 };
/** Khung sau lệch khung trước ít hơn mức này là đang giữ yên: xê dịch chưa tới 1% bề ngang. */
const YEN = 3;
/** Lệch hơn mức này so với tấm vừa chụp là đã chuyển máy sang chỗ khác. */
const DOI_CANH = 12;

/** Xét một khung hình: có thấy thứ cần chụp không, có rõ không, có yên so với khung trước không. */
export function xetKhung(loai: LoaiChup, k: NguonKhung, truoc: AnhXam | null, daChup: AnhXam | null): KhungHinh & { nho: AnhXam } {
  const nho = thuNhoXam(k.xam, 6);
  const { rong, cao } = k.xam;
  const muc = NHOE_NHAT[loai] * Math.max(1, (Math.min(rong, cao) * k.tiLe) / 1080);
  // Mảnh cắt luôn nằm trọn trong khung hình, vì mép khung cũng là một nét gấp và làm sai số đo.
  const trong = (giua: number, canh: number, het: number) => Math.max(0, Math.min(Math.floor(het * k.tiLe) - canh, Math.round(giua * k.tiLe - canh / 2)));
  /** Độ nhòe ở từng chỗ, bỏ những chỗ không có chữ hay cạnh nào để đo. */
  const nhoe = (tam: Diem[], canh: number) => tam.map(([x, y]) => doNhoe(k.manh(trong(x, canh, rong), trong(y, canh, cao), canh, canh))).filter(Number.isFinite).toSorted((a, b) => a - b);
  let thay = true;
  let ro = false;
  if (loai === 'hoa_don') {
    const g = timGiay(k.xam, k.trang);
    thay = !!g;
    if (g) {
      const [a, b, c, d] = g as [Diem, Diem, Diem, Diem];
      // Chữ có thể chỉ ở nửa trên tờ giấy nên đo ở nhiều chỗ rồi lấy mức ở giữa.
      const diem = (u: number, v: number): Diem => [0, 1].map((i) => (a[i] as number) * (1 - u) * (1 - v) + (b[i] as number) * u * (1 - v) + (c[i] as number) * u * v + (d[i] as number) * (1 - u) * v) as Diem;
      const n = nhoe([[0.5, 0.25], [0.25, 0.5], [0.5, 0.5], [0.75, 0.5], [0.5, 0.75]].map(([u, v]) => diem(u as number, v as number)), 280);
      ro = (n[n.length >> 1] ?? Number.POSITIVE_INFINITY) <= muc;
    }
  } else if (loai === 'bien_so') {
    const b = timBien(k.xam);
    thay = !!b;
    if (b) ro = nhoe([[(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]], Math.min(640, Math.round((b.x1 - b.x0) * k.tiLe))).some((x) => x <= muc);
  } else ro = nhoe([[0.5, 0.5], [0.3, 0.35], [0.7, 0.35], [0.3, 0.65], [0.7, 0.65]].map(([u, v]) => [rong * (u as number), cao * (v as number)]), 280).some((x) => x <= muc);
  return { thay, ro, yen: !!truoc && lechKhung(nho, truoc) < YEN, doiCanh: !!daChup && lechKhung(nho, daChup) > DOI_CANH, nho };
}
