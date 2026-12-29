import { taoApp } from './app.ts';
import { docCauHinh, taoDongHo } from './cauHinh.ts';
import { moDuLieu } from './db/mo.ts';
import { layKhoa } from './khoa.ts';
import { guiQuaGmail, hopThuGia } from './khung/thu.ts';

const cauHinh = docCauHinh();
const khoa = layKhoa(cauHinh.tepKhoa, cauHinh.tepDuLieu);
const duLieu = moDuLieu(cauHinh.tepDuLieu, khoa);
const thuGia = process.env.NODE_ENV === 'test' ? process.env.GARAPRO_THU_GIA : undefined;
const app = await taoApp({ cauHinh, duLieu, khoa, dongHo: taoDongHo(), guiThu: thuGia ? hopThuGia(thuGia) : guiQuaGmail, aiDiaChi: process.env.NODE_ENV === 'test' ? process.env.GARAPRO_AI_DIA_CHI : undefined });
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
