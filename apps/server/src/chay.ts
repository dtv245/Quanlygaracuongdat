import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { type HeThong, taoApp } from './app.ts';
import { docCauHinh, taoDongHo } from './cauHinh.ts';
import { chepTruocCapNhat, type DuLieu, moDuLieu } from './db/mo.ts';
import { layKhoa } from './khoa.ts';
import { type CongHttps, moHttps } from './khung/https.ts';
import { guiQuaGmail, hopThuGia } from './khung/thu.ts';
import { apDungKhoiPhuc } from './nghiepVu/khoiPhuc.ts';

/** Bật máy chủ, và bật lại ngay trong tiến trình này sau khi khôi phục dữ liệu. */
export async function chayMayChu(): Promise<{ diaChi: string; dong: () => Promise<void> }> {
  const cauHinh = docCauHinh();
  const thu = process.env.NODE_ENV === 'test';
  const thuGia = thu ? process.env.GARAPRO_THU_GIA : undefined;
  let app: FastifyInstance;
  let duLieu: DuLieu;
  let https: CongHttps | null = null;
  let { cong, congHttps } = cauHinh;

  const mo = async (): Promise<string> => {
    if (apDungKhoiPhuc(cauHinh)) console.log('Đã thay dữ liệu bằng bản sao lưu');
    const khoa = layKhoa(cauHinh.tepKhoa, cauHinh.tepDuLieu);
    const banCu = chepTruocCapNhat(cauHinh.tepDuLieu, khoa, join(cauHinh.thuMuc, 'truoc-cap-nhat'));
    if (banCu) console.log(`Đã chép dữ liệu trước khi cập nhật: ${banCu}`);
    duLieu = moDuLieu(cauHinh.tepDuLieu, khoa);
    const ht: HeThong = { cauHinh, duLieu, khoa, dongHo: taoDongHo(), guiThu: thuGia ? hopThuGia(thuGia) : guiQuaGmail, aiDiaChi: thu ? process.env.GARAPRO_AI_DIA_CHI : undefined, khoiDongLai: () => void lamLai() };
    app = await taoApp(ht);
    const diaChi = await app.listen({ port: cong, host: cauHinh.diaChi });
    const d = app.server.address();
    // Cổng 0 là lấy cổng trống bất kỳ. Bật lại thì phải giữ đúng cổng cũ, để trình duyệt đang mở nối lại được.
    if (typeof d === 'object' && d) cong = d.port;
    https = await moHttps({ thuMuc: cauHinh.thuMuc, cong: congHttps, host: cauHinh.diaChi, xuLy: (q, t) => app.routing(q, t) });
    if (https) { ht.https = https; congHttps = https.cong; }
    return diaChi;
  };
  const dongLai = async () => {
    await https?.dong();
    app.server.closeAllConnections();
    await app.close();
    duLieu.sqlite.close();
  };
  let dangLam: Promise<unknown> = Promise.resolve();
  const lamLai = () => (dangLam = dangLam.then(dongLai).then(mo).catch((e) => { console.error('Không bật lại được', e); process.exit(1); }));

  const diaChi = await mo();
  return { diaChi, dong: async () => { await dangLam; await dongLai(); } };
}
