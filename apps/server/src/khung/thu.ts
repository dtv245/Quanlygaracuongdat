import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createTransport } from 'nodemailer';
import { LoiNghiepVu } from './loi.ts';

export type Thu = { den: string; tieuDe: string; noiDung: string };
export type HopThu = (thu: Thu, cauHinh: { gmail: string; matKhauUngDung: string } | null) => Promise<void>;

const CHUA_GUI = 'Chưa gửi được thư. Kiểm tra mạng và mục Gmail gửi mã trong Cài đặt.';

/** Gửi thật qua Gmail bằng mật khẩu ứng dụng. */
export const guiQuaGmail: HopThu = async (thu, cauHinh) => {
  if (!cauHinh) throw new LoiNghiepVu('CHUA_KHAI_GMAIL', 'Chưa khai Gmail gửi mã. Chủ gara thêm ở Cài đặt, mục Gmail gửi mã.');
  try {
    await createTransport({ service: 'gmail', auth: { user: cauHinh.gmail, pass: cauHinh.matKhauUngDung }, connectionTimeout: 15_000, socketTimeout: 20_000 })
      .sendMail({ from: `Gara Cường Đạt <${cauHinh.gmail}>`, to: thu.den, subject: thu.tieuDe, text: thu.noiDung });
  } catch (e) {
    throw new LoiNghiepVu('CHUA_GUI_DUOC_THU', CHUA_GUI, { chiTiet: (e as { code?: string }).code ?? null }, 502);
  }
};

/** Hộp thư giả cho kiểm thử: mỗi lá thư là một file trong thư mục. */
export function hopThuGia(thuMuc: string): HopThu {
  let so = 0;
  return async (thu) => {
    mkdirSync(thuMuc, { recursive: true });
    writeFileSync(join(thuMuc, `${String(++so).padStart(3, '0')}.json`), JSON.stringify(thu));
  };
}
