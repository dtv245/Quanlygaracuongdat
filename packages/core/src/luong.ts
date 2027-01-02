import { congThang, thuCua } from './ngay.ts';
import type { LoaiCong } from './quyTac/luong.ts';
import { cong, HE_SO_SL, nhanChia, thanhTien } from './tien.ts';

/** Lương theo công: lương tháng ÷ số công đủ tháng × số công. Số công nhân 1.000, 26,5 công là 26500. */
export const luongTheoCong = (luongThang: number, soCong: number, congDuThang = 26 * HE_SO_SL): number => nhanChia(luongThang, soCong, congDuThang);

/** Làm chủ nhật thì công nhân 1,5: cả ngày 1,5 công, nửa ngày 0,75 công. */
export const HE_SO_CHU_NHAT = 1500;
/** Số công ghi cho một ngày. congThem là phần cộng thêm vì làm chủ nhật, không tính vào số ngày đi làm. */
export function congCuaNgay(ngay: string, loai: LoaiCong, congNuaNgay: number): { soCong: number; congThem: number } {
  const goc = loai === 'ca_ngay' ? HE_SO_SL : loai === 'nua_ngay' ? congNuaNgay : 0;
  const soCong = thuCua(ngay) === 0 ? nhanChia(goc, HE_SO_CHU_NHAT, HE_SO_SL) : goc;
  return { soCong, congThem: soCong - goc };
}

export type LuongVao = { luongThang: number; soCong: number; congDuThang?: number; cong?: number[]; tru?: number[]; daUng?: number };
export type LuongRa = { theoCong: number; tongCong: number; tongTru: number; chiPhi: number; ungTru: number; conNhan: number; ungConLai: number };

/** Còn nhận = lương theo công + các khoản cộng − các khoản trừ − đã ứng. Ứng quá thì phần thừa sang tháng sau. */
export function tinhLuong(v: LuongVao): LuongRa {
  const theoCong = luongTheoCong(v.luongThang, v.soCong, v.congDuThang);
  const tongCong = cong(v.cong ?? [], (x) => x);
  const tongTru = cong(v.tru ?? [], (x) => x);
  const chiPhi = theoCong + tongCong - tongTru;
  const daUng = v.daUng ?? 0;
  const ungTru = Math.min(daUng, Math.max(chiPhi, 0));
  return { theoCong, tongCong, tongTru, chiPhi, ungTru, conNhan: chiPhi - ungTru, ungConLai: daUng - ungTru };
}

/** Tiền của một khoản trong tháng: theo ngày thì nhân số ngày đi làm, cả tháng thì giữ nguyên. */
export const tienKhoan = (k: { theo: 'thang' | 'ngay'; soTien: number }, soNgay: number): number => (k.theo === 'ngay' ? thanhTien(soNgay, k.soTien) : k.soTien);

/**
 * Chi phí lương dồn từ đầu tháng đến hết một ngày. Phần theo công chia theo ngày công đã chấm, phần cả tháng chia đều theo ngày.
 * Lấy số dồn hai ngày trừ nhau thì ra từng ngày, nên các ngày cộng lại luôn đúng bằng cả tháng.
 */
export function chiaLuongTheoNgay(v: { theoNgay: number; caThang: number; congCaThang: number }, congDen: number, ngayThu: number, soNgay: number): number {
  const theoNgay = v.congCaThang > 0 ? nhanChia(v.theoNgay, congDen, v.congCaThang) : nhanChia(v.theoNgay, ngayThu, soNgay);
  return theoNgay + nhanChia(v.caThang, ngayThu, soNgay);
}

type PhieuUng = { khoanId: number; thang: string; con: number };
/**
 * Tiền ứng phải trừ vào lương một tháng. Đi lần lượt từ tháng cũ: mỗi tháng chưa trả giữ lại phần sẽ trừ vào lương tháng đó,
 * phiếu cũ trừ trước. Tháng nào ứng quá lương thì phần thừa sang tháng sau.
 */
export function ungCuaThang<T extends PhieuUng>(phieu: readonly T[], thang: string, luongChuaTra: (thang: string) => number): (T & { con: number })[] {
  let cho: (T & { con: number })[] = [];
  const cacThang = [...new Set(phieu.map((p) => p.thang).filter((t) => t < thang))].toSorted();
  const dau = cacThang[0];
  const duyet: string[] = [];
  if (dau) for (let t = dau; t < thang; t = congThang(t, 1)) duyet.push(t);
  for (const t of duyet) {
    cho.push(...phieu.filter((p) => p.thang === t && p.con > 0));
    let giu = cho.length ? Math.max(luongChuaTra(t), 0) : 0;
    cho = cho.map((p) => {
      const lay = Math.min(p.con, giu);
      giu -= lay;
      return { ...p, con: p.con - lay };
    }).filter((p) => p.con > 0);
  }
  return [...cho, ...phieu.filter((p) => p.thang === thang && p.con > 0)];
}

/** Một dòng bảng lương, cũng là bản chép lại khi trả lương. */
export type LuongMotNguoi = LuongRa & {
  soCong: number;
  /** Số công cộng từ bảng chấm công. Khác soCong khi ô ngày công đã sửa tay. */
  congCham: number;
  /** Số ngày đi làm để tính khoản theo ngày: số công bỏ phần cộng thêm của chủ nhật. Bản trả lương cũ không có. */
  soNgay?: number;
  luongThang: number;
  congDuThang: number;
  /** muc là mức một ngày hoặc cả tháng, null khi người này không có trong khoản. tay là ô đã sửa tay. */
  khoan: { khoanId: number; ten: string; dau: 'cong' | 'tru'; theo: 'thang' | 'ngay'; muc: number | null; soTien: number; moiThang: boolean; tay: boolean }[];
  ung: { khoanId: number; so: string; ngay: string; soTien: number }[];
  daUng: number;
};
