import { cachNgay, congThang, dinhDangNgay, ngayTrongThang, thangCua } from './ngay.ts';
import { thuongGara } from './banHang.ts';
import { thuongDau } from './danhMuc.ts';
import { cong, dinhDangTien } from './tien.ts';

// ---------- Khoản chi định kỳ
export const LAP_LAI = { thang: 'Hằng tháng', quy: 'Hằng quý', nam: 'Hằng năm' } as const;
export type LapLai = keyof typeof LAP_LAI;
const SO_THANG: Record<LapLai, number> = { thang: 1, quy: 3, nam: 12 };

/** Ngày trả của một kỳ, kỳ viết dạng "2026-12". Tháng ngắn thì lấy ngày cuối tháng. */
export const ngayCuaKy = (ky: string, ngayTra: number): string => `${ky}-${String(Math.min(ngayTra, ngayTrongThang(ky))).padStart(2, '0')}`;

/** Kỳ đầu tiên: tháng này nếu ngày trả chưa qua, không thì tháng sau. */
export function kyDauTien(homNay: string, ngayTra: number): string {
  const thang = thangCua(homNay);
  return ngayCuaKy(thang, ngayTra) >= homNay ? thang : congThang(thang, 1);
}

export const kySau = (ky: string, lapLai: LapLai): string => congThang(ky, SO_THANG[lapLai]);

/** Kỳ sớm nhất chưa có phiếu chi. Hủy phiếu của kỳ nào thì kỳ đó lại thành chưa trả. */
export function kyToi(d: { kyDau: string; lapLai: LapLai }, daTra: ReadonlySet<string>): string {
  let ky = d.kyDau;
  while (daTra.has(ky)) ky = kySau(ky, d.lapLai);
  return ky;
}

/** Kỳ đầu khi dùng lại sau lúc tạm dừng: kỳ gần nhất chưa qua, vẫn đúng nhịp quý, năm cũ. */
export function kyDungLai(d: { kyDau: string; lapLai: LapLai; ngayTra: number }, homNay: string): string {
  let ky = d.kyDau;
  while (ngayCuaKy(ky, d.ngayTra) < homNay) ky = kySau(ky, d.lapLai);
  return ky;
}

/** "Ngày 05 hằng tháng", "Cuối tháng", "Ngày 05/06 hằng năm" */
export function vietLap(d: { lapLai: LapLai; ngayTra: number; kyDau: string }): string {
  if (d.ngayTra === 31 && d.lapLai === 'thang') return 'Cuối tháng';
  const ngay = String(d.ngayTra).padStart(2, '0');
  return `Ngày ${ngay}${d.lapLai === 'nam' ? `/${d.kyDau.slice(5)}` : ''} ${thuongDau(LAP_LAI[d.lapLai])}`;
}

/** "tháng 12" với khoản hằng tháng và hằng quý, "năm 2026" với khoản hằng năm. */
export const vietKy = (ky: string, lapLai: LapLai): string => (lapLai === 'nam' ? `năm ${ky.slice(0, 4)}` : `tháng ${Number(ky.slice(5))}`);

/** Đã tới lúc nhắc chưa. Bấm Nhắc lại ngày mai thì hôm nay thôi nhắc. */
export const denLucNhac = (d: { hoatDong: boolean; ngay: string; nhacTruoc: number; nhacTu: string | null }, homNay: string): boolean =>
  d.hoatDong && cachNgay(homNay, d.ngay) <= d.nhacTruoc && (d.nhacTu === null || d.nhacTu <= homNay);

// ---------- Công nợ khách
export const LY_DO_DOI_HAN = ['Khách xin lùi', 'Chờ bổ sung hồ sơ bảo hiểm', 'Khác'];
export const LY_DO_GIAM_NO = ['Bảo hiểm trừ khấu hao', 'Bớt cho khách quen', 'Khác'];
export const AI_CHIU_CHENH = { gara: 'Gara chịu', chu_xe: 'Chuyển sang nợ của chủ xe' } as const;
export type AiChiuChenh = keyof typeof AI_CHIU_CHENH;
/** Giấy tờ công ty bảo hiểm cần để trả tiền. Mỗi công ty sửa được danh sách riêng. */
export const GIAY_TO_BH = ['Biên bản giám định', 'Báo giá bảo hiểm đã duyệt', 'Hóa đơn', 'Biên bản giao xe'];
export const BIEN_BAN_GIAO_XE = 'Biên bản giao xe';

export type KhoanTuoi = { con: number; hanTra: string | null };
/** Chia nợ theo thời gian quá hạn. Khoản chưa hẹn ngày trả thì chưa tính là quá hạn. */
export function chiaTuoiNo<T extends KhoanTuoi>(ds: readonly T[], homNay: string) {
  const qua = (k: T) => (k.hanTra ? cachNgay(k.hanTra, homNay) : 0);
  const nhom = (loc: (n: number) => boolean) => {
    const cua = ds.filter((k) => k.con > 0 && loc(qua(k)));
    return { tong: cong(cua, (k) => k.con), ds: cua };
  };
  return { tatCa: nhom(() => true), chuaDenHan: nhom((n) => n <= 0), duoi30: nhom((n) => n > 0 && n <= 30), tren30: nhom((n) => n > 30) };
}

/** Gõ số gấp khoảng 10 lần số thật thì hỏi có thừa số 0 không. */
export const thuaSo0 = (go: number, that: number): boolean => that > 0 && go >= that * 5 && go <= that * 20;

type DonNhac = { so: string; bienSo?: string | null | undefined; con: number; hanTra: string | null };
/** Tin nhắc nợ soạn sẵn, người dùng sửa được rồi tự gửi bằng Zalo. */
export function tinNhacNo({ don, tenGara, baoHiem, giong = 'lich_su' }: { don: readonly DonNhac[]; tenGara: string; baoHiem: boolean; giong?: 'lich_su' | 'dut_khoat' }): string {
  const ke = (d: DonNhac) => `${dinhDangTien(d.con)} của đơn ${d.so}${d.bienSo ? `, xe ${d.bienSo}` : ''}${d.hanTra ? `, hạn ngày ${dinhDangNgay(d.hanTra)}` : ''}`;
  const gara = thuongGara(tenGara);
  const dau = don.length === 1 && don[0] ? `Chào anh chị, ${gara} xin nhắc khoản ${ke(don[0])}.` : `Chào anh chị, ${gara} xin nhắc ${don.length} khoản, tổng ${dinhDangTien(cong(don, (d) => d.con))}:\n${don.map((d) => `- ${ke(d)}`).join('\n')}`;
  if (giong === 'dut_khoat') return `${dau}\n${baoHiem ? 'Đề nghị anh chị trả lời ngày chuyển khoản trong 3 ngày tới. Hồ sơ thiếu giấy tờ nào thì báo ngay để gara bổ sung.' : 'Đề nghị anh chị trả trong 3 ngày tới. Nếu đã chuyển tiền thì báo lại để gara ghi sổ.'}`;
  return `${dau}\n${baoHiem ? 'Nếu hồ sơ còn thiếu giấy tờ, anh chị báo giúp gara để bổ sung.' : 'Anh chị thu xếp trả giúp gara. Nếu đã chuyển tiền thì báo lại để gara ghi sổ.'}`;
}

/** Vì sao bảo hiểm chưa trả: đơn quá hạn mà hồ sơ còn thiếu giấy. Tính bằng quy tắc, không cần AI. */
export function lyDoChamTra(ds: readonly { so: string; hanTra: string | null; con: number; thieu: readonly string[] | null }[], ten: string, homNay: string): { so: string; cau: string } | null {
  const k = ds.find((d) => d.con > 0 && d.hanTra !== null && d.hanTra < homNay && d.thieu?.length);
  if (!k?.thieu) return null;
  return { so: k.so, cau: `Đơn ${k.so} chưa có ${k.thieu.map(thuongDau).join(', ')}, có thể vì vậy ${ten} chưa chuyển tiền. Bổ sung ${k.thieu.length > 1 ? 'các giấy này' : 'giấy này'} trước rồi nhắc lại.` };
}
