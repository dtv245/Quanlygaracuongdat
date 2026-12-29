import { boDau } from './chu.ts';
import { congNgay, dinhDangNgayNgan, laNgay } from './ngay.ts';
import { LOAI_CONG, type LoaiCong } from './quyTac/luong.ts';

type Nguoi = { id: number; ten: string };
export type CauChamCong = { ngay: string; dong: { nhanVienId: number; loai: LoaiCong }[]; conLai: LoaiCong | null; loi: string | null };

const CUM: [LoaiCong | 'con_lai' | 'bo_qua', string[]][] = [
  ['nua_ngay', ['di lam nua ngay', 'di lam nua buoi', 'lam nua ngay', 'lam nua buoi', 'di nua ngay', 'nghi nua ngay', 'nghi nua buoi', 'nua ngay', 'nua buoi', 'nua cong']],
  ['nghi', ['khong di lam', 'nghi phep', 'nghi lam', 'nghi', 'vang']],
  ['ca_ngay', ['di lam day du', 'di day du', 'di lam ca ngay', 'lam ca ngay', 'di lam du', 'di du', 'lam du', 'ca ngay', 'di lam', 'lam', 'du']],
  ['con_lai', ['nhung nguoi con lai', 'nguoi con lai', 'con lai', 'nhung nguoi khac', 'nguoi khac', 'ca xuong', 'tat ca moi nguoi', 'tat ca', 'moi nguoi']],
  ['bo_qua', ['hom nay', 'hom qua', 'hom kia', 'ngay', 'va', 'thi', 'deu', 'xin', 'cung', 'anh', 'chi', 'bac', 'chu', 'em', 'nhung', 'con']],
];
const DS_CUM = CUM.flatMap(([loai, ds]) => ds.map((c) => ({ loai, day: c.split(' ') }))).toSorted((a, b) => b.day.length - a.day.length);
const VI_DU = 'Ví dụ: Hôm nay Hải nghỉ, còn lại đi đủ.';
const tach = (s: string) => s.normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/**
 * Đọc câu "Hôm nay Hải nghỉ, còn lại đi đủ". Chỉ dùng quy tắc nên chạy được khi mất mạng.
 * Chỗ nào không hiểu thì nói rõ chỗ đó, không đoán.
 */
export function docCauChamCong(cau: string, nguoi: Nguoi[], homNay: string): CauChamCong {
  const kq: CauChamCong = { ngay: homNay, dong: [], conLai: null, loi: null };
  const sai = (loi: string): CauChamCong => ({ ...kq, dong: [], conLai: null, loi });

  const m = /(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/.exec(cau);
  if (m) {
    const ghep = (nam: string | number) => `${nam}-${m[2]?.padStart(2, '0')}-${m[1]?.padStart(2, '0')}`;
    kq.ngay = ghep(m[3] ?? homNay.slice(0, 4));
    // Tháng 1 nói "31/12" là nói năm trước.
    if (!m[3] && kq.ngay > homNay) kq.ngay = ghep(Number(homNay.slice(0, 4)) - 1);
    if (!laNgay(kq.ngay)) return sai('Không có ngày này');
  } else {
    const k = boDau(cau);
    if (/hom qua/.test(k)) kq.ngay = congNgay(homNay, -1);
    else if (/hom kia/.test(k)) kq.ngay = congNgay(homNay, -2);
  }

  const goc = tach(m ? cau.replace(m[0], ' ') : cau);
  const chu = goc.map(boDau);
  const ten = nguoi.map((n) => ({ ...n, goc: tach(n.ten), chu: tach(n.ten).map(boDau) }));
  const khopTai = (ds: string[], i: number, day: string[]) => day.length > 0 && day.every((t, j) => ds[i + j] === t);

  const da = new Map<number, LoaiCong>();
  let cho: number[] = [];
  let choConLai = false;
  for (let i = 0; i < chu.length; ) {
    const cum = DS_CUM.find((c) => khopTai(chu, i, c.day));
    let trung: typeof ten = [];
    let dai = 0;
    for (const n of [4, 3, 2, 1]) {
      trung = ten.filter((t) => t.chu.length >= n && khopTai(chu, i, t.chu.slice(-n)));
      if (trung.length) {
        dai = n;
        break;
      }
    }
    // "Lâm" vừa là tên vừa giống chữ "làm": gõ đúng dấu thì theo dấu, không dấu thì đầu câu là tên.
    const dungDau = trung.some((t) => khopTai(goc, i, t.goc.slice(-dai)));
    if (trung.length && (!cum || dai > cum.day.length || dungDau || (dai === cum.day.length && !cho.length && !choConLai && goc[i] === chu[i]))) {
      if (trung.length > 1) return sai(`Có ${trung.length} người tên ${trung[0]?.ten.trim().split(/\s+/).slice(-dai).join(' ')}. Ghi rõ cả họ tên.`);
      cho.push((trung[0] as Nguoi).id);
      i += dai;
      continue;
    }
    if (!cum) return sai(`Chưa hiểu chữ "${goc[i]}". ${VI_DU}`);
    i += cum.day.length;
    if (cum.loai === 'bo_qua') continue;
    if (cum.loai === 'con_lai') {
      choConLai = true;
      continue;
    }
    if (!cho.length && !choConLai) return sai(`Ghi rõ ai nghỉ, ai đi làm. ${VI_DU}`);
    for (const id of cho) {
      if (da.has(id) && da.get(id) !== cum.loai) return sai(`${nguoi.find((n) => n.id === id)?.ten} bị ghi hai lần khác nhau. ${VI_DU}`);
      da.set(id, cum.loai);
    }
    if (choConLai) kq.conLai = cum.loai;
    cho = [];
    choConLai = false;
  }
  if (cho.length || choConLai || (!da.size && !kq.conLai)) return sai(`Ghi rõ ai nghỉ, ai đi làm. ${VI_DU}`);
  kq.dong = nguoi.flatMap((n) => {
    const loai = da.get(n.id) ?? kq.conLai;
    return loai ? [{ nhanVienId: n.id, loai }] : [];
  });
  return kq;
}

/** Đọc lại điều máy vừa hiểu, để người dùng xem trước khi lưu: "ngày 31/12, Phạm Văn Hải nghỉ, 5 người còn lại làm cả ngày". */
export function keCauChamCong(kq: CauChamCong, nguoi: Nguoi[]): string {
  const viet = (l: LoaiCong) => (l === 'nghi' ? 'nghỉ' : `làm ${LOAI_CONG[l].toLowerCase()}`);
  const ten = (loai: LoaiCong, ds: typeof kq.dong) => (ds.length ? [`${ds.map((d) => nguoi.find((n) => n.id === d.nhanVienId)?.ten).join(', ')} ${viet(loai)}`] : []);
  const rieng = kq.dong.filter((d) => d.loai !== kq.conLai);
  const conLai = kq.dong.length - rieng.length;
  const cau = (['nghi', 'nua_ngay', 'ca_ngay'] as const).flatMap((l) => ten(l, rieng.filter((d) => d.loai === l)));
  if (kq.conLai && conLai) cau.push(`${rieng.length ? `${conLai} người còn lại` : `cả ${conLai} người`} ${viet(kq.conLai)}`);
  return `ngày ${dinhDangNgayNgan(kq.ngay)}, ${cau.join(', ')}`;
}
