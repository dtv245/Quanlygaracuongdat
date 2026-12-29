import { thuongDau } from './danhMuc.ts';
import { cong, dinhDangTien } from './tien.ts';

/** Tờ tiền đang lưu hành, để đếm két. */
export const MENH_GIA = [500_000, 200_000, 100_000, 50_000, 20_000, 10_000, 5_000, 2_000, 1_000] as const;
export const tongDem = (soTo: Readonly<Record<number, number | null | undefined>>): number => cong(MENH_GIA, (m) => m * (soTo[m] ?? 0));

/** "+7,7%", "-28,5%", "0%". Kỳ trước bằng 0 thì chưa so được. */
export function phanTramDoi(nay: number, truoc: number): string | null {
  if (truoc === 0) return nay === 0 ? '0%' : null;
  const x = ((nay - truoc) / Math.abs(truoc)) * 100;
  const so = Math.abs(x).toFixed(1).replace('.', ',');
  return so === '0,0' ? '0%' : `${x > 0 ? '+' : '-'}${so}%`;
}

type KhoanChi = { ngay: string; noiDung: string; soTien: number };
/** Phiếu cùng một việc thường khác nhau ở ngày tháng: "Tiền cơm thợ ngày 30/12" và "Tiền cơm thợ". */
const gonNoiDung = (s: string) => s.replace(/\s*(ngày\s+)?\d{1,2}\/\d{1,2}(\/\d{4})?/gi, '').replace(/\s*tháng\s+\d{1,2}/gi, '').trim();

/**
 * Tìm khoản chi tiền mặt hay có mà hôm nay chưa ghi. So với các ngày gần đây có thu chi:
 * có ở ít nhất hai phần ba số ngày, và từ 3 ngày trở lên, thì coi là thói quen. Khoản đúng bằng số két thiếu đứng trước.
 */
export function timKhoanQuen(homNay: string, cacPhieu: readonly KhoanChi[], thieu: number): { noiDung: string; soTien: number; soNgay: number; tongNgay: number } | null {
  const truoc = cacPhieu.filter((p) => p.ngay < homNay);
  const tongNgay = new Set(truoc.map((p) => p.ngay)).size;
  const coHomNay = new Set(cacPhieu.filter((p) => p.ngay === homNay).map((p) => gonNoiDung(p.noiDung).toLowerCase()));
  const nhom = Map.groupBy(truoc, (p) => gonNoiDung(p.noiDung).toLowerCase());
  const ds = [...nhom].flatMap(([k, ps]) => {
    const soNgay = new Set(ps.map((p) => p.ngay)).size;
    if (!k || coHomNay.has(k) || soNgay < 3 || soNgay * 3 < tongNgay * 2) return [];
    const tien = ps.map((p) => p.soTien).toSorted((a, b) => a - b);
    return [{ noiDung: gonNoiDung(ps.at(-1)?.noiDung ?? ''), soTien: ps.some((p) => p.soTien === thieu) ? thieu : (tien[Math.floor(tien.length / 2)] ?? 0), soNgay, tongNgay }];
  });
  return ds.toSorted((a, b) => Number(b.soTien === thieu) - Number(a.soTien === thieu) || b.soNgay - a.soNgay)[0] ?? null;
}

type Muc = { ten: string; nay: number; truoc: number; /** Tăng thì lãi tăng hay giảm. */ dau: 1 | -1 };
const tangGiam = (m: Muc) => `${thuongDau(m.ten)} ${m.nay >= m.truoc ? 'tăng' : 'giảm'} ${dinhDangTien(Math.abs(m.nay - m.truoc))}`;
/** Vì sao lãi đổi so với tháng trước: hai mục đẩy cùng chiều nhiều nhất, và mục kéo ngược lại nhiều nhất. */
export function giaiThichLai(nay: number, truoc: number, muc: readonly Muc[], thangTruoc: string): string {
  const doi = nay - truoc;
  if (doi === 0) return `Lãi bằng ${thangTruoc}.`;
  const anhHuong = muc.map((m) => ({ ...m, ah: (m.nay - m.truoc) * m.dau })).filter((m) => m.ah !== 0);
  const cung = anhHuong.filter((m) => m.ah > 0 === doi > 0).toSorted((a, b) => Math.abs(b.ah) - Math.abs(a.ah)).slice(0, 2);
  const nguoc = anhHuong.filter((m) => m.ah > 0 !== doi > 0).toSorted((a, b) => Math.abs(b.ah) - Math.abs(a.ah))[0];
  return `Lãi ${doi > 0 ? 'tăng' : 'giảm'} ${dinhDangTien(Math.abs(doi))} so với ${thangTruoc}.${cung.length ? ` Nguyên nhân chính là ${cung.map(tangGiam).join(' và ')}` : ''}${nguoc ? `${cung.length ? ', trong khi' : ' Trong đó'} ${tangGiam(nguoc)}` : ''}${cung.length || nguoc ? '.' : ''}`;
}
/** Chi tháng này đổi vì nhóm nào. */
export function giaiThichChi(nay: number, truoc: number, nhom: readonly { ten: string; nay: number; truoc: number }[], thang: string): string {
  const doi = nay - truoc;
  if (doi === 0) return `Chi ${thang} bằng tháng trước.`;
  const cung = nhom.map((n) => ({ ten: n.ten, d: n.nay - n.truoc })).filter((n) => n.d !== 0 && n.d > 0 === doi > 0).toSorted((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2);
  const chieu = doi > 0 ? 'tăng' : 'giảm';
  return `Chi ${thang} ${chieu} ${dinhDangTien(Math.abs(doi))}.${cung.length ? ` Phần lớn là ${cung.map((n) => `${thuongDau(n.ten)}, ${chieu} ${dinhDangTien(Math.abs(n.d))}`).join(', và ')}.` : ''}`;
}

/** Mốc trên trục của biểu đồ cột: số tròn, từ 3 đến 6 vạch. */
export function vachBieuDo(lonNhat: number): number[] {
  if (lonNhat <= 0) return [0, 1];
  const tho = lonNhat / 5;
  const bac = 10 ** Math.floor(Math.log10(tho));
  const buoc = ([1, 2, 2.5, 5, 10].find((x) => x * bac >= tho) ?? 10) * bac;
  return Array.from({ length: Math.ceil(lonNhat / buoc - 1e-9) + 1 }, (_, i) => Number((i * buoc).toPrecision(12)));
}
