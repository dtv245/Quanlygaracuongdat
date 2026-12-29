import { appendFileSync, renameSync, statSync } from 'node:fs';
import { chayMayChu } from './chay.ts';
import { docCauHinh } from './cauHinh.ts';

/** Cài bằng bộ cài thì máy chủ chạy ngầm, không có cửa sổ. Lỗi ghi ra file để người cài xem được. */
const { tepNhatKy } = docCauHinh();
if (tepNhatKy) {
  const ghi = (...a: unknown[]) => {
    try {
      if ((statSync(tepNhatKy, { throwIfNoEntry: false })?.size ?? 0) > 5_000_000) renameSync(tepNhatKy, `${tepNhatKy}.cu`);
      appendFileSync(tepNhatKy, `${new Date().toISOString()} ${a.map((x) => (x instanceof Error ? (x.stack ?? x.message) : String(x))).join(' ')}\n`);
    } catch {
      /* Không ghi được nhật ký thì vẫn phải chạy tiếp. */
    }
  };
  console.log = ghi;
  console.error = ghi;
  process.on('uncaughtException', (e) => { ghi('Lỗi không lường trước', e); process.exit(1); });
}

const { diaChi, dong } = await chayMayChu();
console.log(`GaraPro đang chạy ở ${diaChi}`);

let dangDong = false;
async function tat() {
  if (dangDong) return;
  dangDong = true;
  await dong();
  process.exit(0);
}
process.on('SIGINT', tat);
process.on('SIGTERM', tat);
