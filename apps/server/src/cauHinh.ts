import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type CauHinh = {
  thuMuc: string;
  tepDuLieu: string;
  tepKhoa: string;
  cong: number;
  /** Cổng HTTPS cho điện thoại dùng camera trong trang. */
  congHttps: number;
  diaChi: string;
  thuMucWeb: string;
  /** Nơi sao lưu thứ nhất khi chủ gara chưa chọn nơi khác. */
  thuMucSaoLuu: string;
  /** Bộ cài đặt file này để lỗi của máy chủ được ghi lại, vì chạy ngầm thì không có cửa sổ nào. */
  tepNhatKy: string | null;
};

/** File do bộ cài tạo cạnh phần mềm. Cập nhật không ghi đè file này. */
type TepCauHinh = { duLieu?: string; saoLuu?: string; cong?: number; congHttps?: number; diaChi?: string };

export function docCauHinh(env: NodeJS.ProcessEnv = process.env): CauHinh {
  const tep = env.GARAPRO_CAU_HINH;
  const c: TepCauHinh = tep ? (JSON.parse(readFileSync(tep, 'utf8').replace(/^\uFEFF/, '')) as TepCauHinh) : {};
  const thuMuc = env.GARAPRO_DU_LIEU ?? c.duLieu ?? join(process.cwd(), 'du-lieu');
  mkdirSync(thuMuc, { recursive: true });
  const cong = Number(env.GARAPRO_CONG ?? c.cong ?? 8088);
  return {
    thuMuc,
    tepDuLieu: join(thuMuc, 'garapro.db'),
    tepKhoa: join(thuMuc, 'khoa.bin'),
    cong,
    // Cổng 0 là lấy cổng trống bất kỳ, dùng khi chạy kiểm thử.
    congHttps: Number(env.GARAPRO_CONG_HTTPS ?? c.congHttps ?? (cong ? 8443 : 0)),
    diaChi: env.GARAPRO_DIA_CHI ?? c.diaChi ?? '127.0.0.1',
    thuMucWeb: env.GARAPRO_WEB ?? fileURLToPath(new URL('../../web/dist', import.meta.url)),
    thuMucSaoLuu: env.GARAPRO_SAO_LUU ?? c.saoLuu ?? join(thuMuc, 'sao-luu'),
    tepNhatKy: tep ? join(thuMuc, 'nhat-ky-may-chu.txt') : null,
  };
}

export type DongHo = () => number;

/** Giờ của máy. Khi chạy kiểm thử thì đọc giờ giả từ file, để thử được các ngày khác nhau. */
export function taoDongHo(env: NodeJS.ProcessEnv = process.env): DongHo {
  const tep = env.GARAPRO_TEP_GIO;
  if (env.NODE_ENV === 'test' && tep) {
    return () => (existsSync(tep) ? Date.parse(readFileSync(tep, 'utf8').trim()) : Date.now());
  }
  return () => Date.now();
}
