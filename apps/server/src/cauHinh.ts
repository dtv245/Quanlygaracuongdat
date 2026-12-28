import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type CauHinh = {
  thuMuc: string;
  tepDuLieu: string;
  tepKhoa: string;
  cong: number;
  diaChi: string;
  thuMucWeb: string;
};

export function docCauHinh(env: NodeJS.ProcessEnv = process.env): CauHinh {
  const thuMuc = env.GARAPRO_DU_LIEU ?? join(process.cwd(), 'du-lieu');
  mkdirSync(thuMuc, { recursive: true });
  return {
    thuMuc,
    tepDuLieu: join(thuMuc, 'garapro.db'),
    tepKhoa: join(thuMuc, 'khoa.bin'),
    cong: Number(env.GARAPRO_CONG ?? 8088),
    diaChi: env.GARAPRO_DIA_CHI ?? '127.0.0.1',
    thuMucWeb: env.GARAPRO_WEB ?? fileURLToPath(new URL('../../web/dist', import.meta.url)),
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
