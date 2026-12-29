const SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const HANG = ['', ' nghìn', ' triệu', ' tỷ', ' nghìn tỷ', ' triệu tỷ'];

function baSo(n: number, dayDu: boolean): string {
  const [t, c, d] = [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
  const chu: string[] = [];
  if (t || dayDu) chu.push(`${SO[t]} trăm`);
  if (c > 1) chu.push(`${SO[c]} mươi`);
  else if (c === 1) chu.push('mười');
  else if (d && (t || dayDu)) chu.push('linh');
  if (d) chu.push(d === 1 && c > 1 ? 'mốt' : d === 5 && c > 0 ? 'lăm' : (SO[d] as string));
  return chu.join(' ');
}

/** 3740000 → "Ba triệu bảy trăm bốn mươi nghìn đồng" */
export function tienBangChu(n: number): string {
  let con = Math.abs(Math.round(n));
  if (con === 0) return 'Không đồng';
  const nhom: number[] = [];
  while (con > 0) {
    nhom.push(con % 1000);
    con = Math.floor(con / 1000);
  }
  const chu = nhom
    .map((v, i) => (v ? `${baSo(v, i < nhom.length - 1)}${HANG[i]}` : ''))
    .filter(Boolean)
    .toReversed()
    .join(' ');
  const cau = `${n < 0 ? 'âm ' : ''}${chu} đồng`;
  return cau.charAt(0).toUpperCase() + cau.slice(1);
}

/** Câu trên tờ báo giá: "Mười bốn triệu bảy trăm hai mươi nghìn đồng chẵn" */
export const tienBangChuChan = (n: number): string => (Math.round(n) === 0 ? tienBangChu(n) : `${tienBangChu(n)} chẵn`);
