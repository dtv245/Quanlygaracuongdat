import { eq } from 'drizzle-orm';
import * as b from '../../apps/server/src/db/bang.ts';
import { type Nen, taoNen } from './so.ts';
import { MAT_KHAU, type MayThu, taoThu } from './thu.ts';

type Dong = Record<string, unknown>;
export const XE = { bienSo: '89C-112.99', tenKhach: 'A. Dũng', dienThoai: '0900000112', dongXe: 'Toyota Vios', soKm: 42_850 };
export const cong = (ten: string, donGia: number, tc: Dong = {}): Dong => ({ loai: 'dich_vu', phuongAn: 'sua_chua', ten, dvt: 'Lần', soLuong: 1000, donGia, ...tc });
export const hang = (matHangId: number, donGia: number, tc: Dong = {}): Dong => ({ loai: 'hang_hoa', phuongAn: 'thay_the', matHangId, dvt: 'Cái', soLuong: 1000, donGia, ...tc });

/** Máy chủ thật với dữ liệu nền, cộng các bước hay dùng của một lần sửa xe. */
export async function taoBan(luc = '2026-12-30T09:00:00+07:00', aiDiaChi?: string) {
  const t: MayThu = await taoThu(luc, aiDiaChi);
  const s: Nen = taoNen(t);
  t.db.update(b.khach).set({ dienThoai: '0900000112' }).where(eq(b.khach.id, s.k.dung)).run();
  const tho = t.db.insert(b.nhanVien).values({ ten: 'Nguyễn Văn Cường', viTri: 'Thợ gò', taoLuc: 0 }).returning().get().id;
  const homNay = () => new Date(t.ht.dongHo() + 7 * 3_600_000).toISOString().slice(0, 10);
  const lam = (duong: string, dl: unknown, tc: Parameters<MayThu['goi']>[3] = {}) => t.lam('ke_toan', duong, dl, tc);
  const xem = (duong: string) => t.xem('ke_toan', duong);
  const loi = async (duong: string, dl: unknown) => (await t.goi('ke_toan', duong, dl)).nd.loi;
  const bg = (id: number) => xem(`/bao-gia/chi-tiet?id=${id}`);
  const baoGia = (dong: Dong[], tc: Dong = {}) => ({ ...XE, loaiKhach: 'le', dong, chietKhau: 0, hieuLucNgay: 15, henXong: '2027-01-02T17:00', tepIds: [], ...tc });
  const lap = (dong: Dong[], tc: Dong = {}): Promise<{ id: number; so: string; tong: number }> => lam('/bao-gia/luu', baoGia(dong, tc));
  async function duyet(id: number) {
    const ban = (await bg(id)).cacBan.at(-1);
    await lam('/bao-gia/gui', { id, banId: ban.id });
    return lam('/bao-gia/duyet', { id, banId: ban.id, dong: ban.dong.map((d: { id: number }) => ({ id: d.id, dongY: true })), cach: 'dien_thoai', nguoi: 'A. Dũng', luc: `${homNay()}T00:10`, henXong: '2027-01-05T17:00', tepIds: [] });
  }
  const taoDon = (baoGiaId: number): Promise<{ id: number; so: string; tong: number }> => lam('/don-ban/tu-bao-gia', { baoGiaId, ngay: homNay() });
  const don = (id: number) => xem(`/don-ban/chi-tiet?id=${id}`);
  /** Sang ngày khác thì phiên cũ hết hạn, hai người vào lại. */
  async function quaNgay(ngay: string, gio = '09:00') {
    t.datGio(ngay, gio);
    for (const [vai, tenDangNhap] of [['chu_gara', 'chugara'], ['ke_toan', 'hoakt']] as const) t.cookie[vai] = (await t.tho('POST', '/dang-nhap', { tenDangNhap, matKhau: MAT_KHAU[vai] })).cookie as string;
  }
  return { t, s, tho, homNay, lam, xem, loi, bg, baoGia, lap, duyet, taoDon, don, quaNgay };
}
export type Ban = Awaited<ReturnType<typeof taoBan>>;
