import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { gioCua } from '@garapro/core';
import { and, desc, eq, isNull } from 'drizzle-orm';
import type { HeThong } from '../app.ts';
import { maXacNhan, type nguoiDung } from '../db/bang.ts';
import { LoiNghiepVu, LoiO } from '../khung/loi.ts';
import { docCaiDat } from './caiDat.ts';

const HAN = 10 * 60_000;
const CHO_GUI_LAI = 60_000;
const SAI_TOI_DA = 5;
export const SAI_MA = 'Mã không đúng hoặc đã hết hạn. Bấm Gửi lại mã.';

type MucDich = 'dang_nhap' | 'chot_so';
type NguoiDung = typeof nguoiDung.$inferSelect;

const bamMa = (ma: string, muoi: string) => createHash('sha256').update(`${muoi}:${ma}`).digest('hex');

/** hoa.nguyen@gmail.com → hoa•••@gmail.com */
export function cheGmail(gmail: string): string {
  const [ten = '', mien = ''] = gmail.split('@');
  return `${ten.slice(0, 3)}•••@${mien}`;
}

/** Gửi mã 6 số về Gmail đã đăng ký. Mã mới làm mã cũ hết dùng được. */
export async function guiMa(ht: HeThong, n: NguoiDung, mucDich: MucDich): Promise<{ gmail: string; luc: number }> {
  if (!n.gmail) throw new LoiO({ gmail: 'Tài khoản chưa đăng ký Gmail. Thêm ở Cài đặt, mục Người dùng.' });
  const { db } = ht.duLieu;
  const luc = ht.dongHo();
  const cuaNguoi = and(eq(maXacNhan.nguoiId, n.id), eq(maXacNhan.mucDich, mucDich));
  const cu = db.select().from(maXacNhan).where(cuaNguoi).orderBy(desc(maXacNhan.id)).get();
  if (cu && !cu.dungLuc && luc - cu.taoLuc < CHO_GUI_LAI) return { gmail: cheGmail(n.gmail), luc: cu.taoLuc };

  const ma = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const viec = mucDich === 'chot_so' ? 'đặt lại mật khẩu chốt sổ' : 'đặt lại mật khẩu đăng nhập';
  await ht.guiThu(
    {
      den: n.gmail,
      tieuDe: `Mã ${viec} GaraPro`,
      noiDung: `Mã của bạn là ${ma}\n\nDùng để ${viec} của tài khoản ${n.tenDangNhap}. Mã dùng một lần, hết hạn lúc ${gioCua(luc + HAN)}.\nNếu bạn không yêu cầu, hãy bỏ qua thư này và báo cho chủ gara.`,
    },
    docCaiDat(db, 'gui_thu'),
  );
  const muoi = randomBytes(12).toString('hex');
  db.update(maXacNhan).set({ dungLuc: luc }).where(and(cuaNguoi, isNull(maXacNhan.dungLuc))).run();
  db.insert(maXacNhan).values({ nguoiId: n.id, mucDich, bam: `${muoi}$${bamMa(ma, muoi)}`, taoLuc: luc, hetHan: luc + HAN }).run();
  return { gmail: cheGmail(n.gmail), luc };
}

/** Dùng mã. Đúng thì mã hết dùng được ngay. Sai 5 lần thì mã cũng bỏ. */
export function dungMa(ht: HeThong, nguoiId: number, mucDich: MucDich, ma: string): void {
  const { db } = ht.duLieu;
  const luc = ht.dongHo();
  const d = db
    .select()
    .from(maXacNhan)
    .where(and(eq(maXacNhan.nguoiId, nguoiId), eq(maXacNhan.mucDich, mucDich), isNull(maXacNhan.dungLuc)))
    .orderBy(desc(maXacNhan.id))
    .get();
  if (!d || d.hetHan <= luc) throw new LoiNghiepVu('SAI_MA', SAI_MA, { loi: { ma: SAI_MA } }, 422);
  const [muoi = '', dung = ''] = d.bam.split('$');
  if (!timingSafeEqual(Buffer.from(bamMa(ma, muoi), 'hex'), Buffer.from(dung, 'hex'))) {
    const saiLan = d.saiLan + 1;
    db.update(maXacNhan).set({ saiLan, dungLuc: saiLan >= SAI_TOI_DA ? luc : null }).where(eq(maXacNhan.id, d.id)).run();
    throw new LoiNghiepVu('SAI_MA', SAI_MA, { loi: { ma: SAI_MA } }, 422);
  }
  db.update(maXacNhan).set({ dungLuc: luc }).where(eq(maXacNhan.id, d.id)).run();
}
