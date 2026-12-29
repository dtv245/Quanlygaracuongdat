// Tác vụ của Windows gọi file này. Chỉ rõ file cấu hình rồi mới mở máy chủ.
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';

const thuMuc = join(process.env.ProgramData ?? 'C:\\ProgramData', 'GaraPro');
process.env.NODE_ENV = 'production';
process.env.GARAPRO_CAU_HINH ??= join(thuMuc, 'cau-hinh.json');
try {
  await import('./apps/server/src/main.js');
} catch (e) {
  // Chạy ngầm nên không có cửa sổ nào để hiện lỗi. Một phút sau Windows tự thử lại.
  try {
    appendFileSync(join(thuMuc, 'loi-khoi-dong.txt'), `${new Date().toISOString()} ${e?.stack ?? e}\n`);
  } catch {
    // Không ghi được thì cũng phải thoát, để lần sau thử lại.
  }
  process.exit(1);
}
