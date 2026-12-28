import { taoApp } from './app.ts';
import { docCauHinh, taoDongHo } from './cauHinh.ts';
import { moDuLieu } from './db/mo.ts';
import { layKhoa } from './khoa.ts';

const cauHinh = docCauHinh();
const duLieu = moDuLieu(cauHinh.tepDuLieu, layKhoa(cauHinh.tepKhoa, cauHinh.tepDuLieu));
const app = await taoApp({ cauHinh, duLieu, dongHo: taoDongHo() });
const diaChi = await app.listen({ port: cauHinh.cong, host: cauHinh.diaChi });
console.log(`GaraPro đang chạy ở ${diaChi}`);

let dangDong = false;
async function dong() {
  if (dangDong) return;
  dangDong = true;
  await app.close();
  duLieu.sqlite.close();
  process.exit(0);
}
process.on('SIGINT', dong);
process.on('SIGTERM', dong);
