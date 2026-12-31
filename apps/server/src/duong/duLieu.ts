import { randomBytes } from 'node:crypto';
import { createWriteStream, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import type { Readable } from 'node:stream';
import { CAU_DU_LIEU, loiTheoO, type NguonSaoLuu, QtDocHtml, QtKhoiPhuc, QtNoiSaoLuu, QtXemSaoLuu, soVoiHtml } from '@garapro/core';
import { count, gt } from 'drizzle-orm';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { z } from 'zod';
import type { HeThong } from '../app.ts';
import { donBan, nguoiDung, phieuMua, phieuThuChi } from '../db/bang.ts';
import { LoiNghiepVu, LoiO } from '../khung/loi.ts';
import { type Nguoi, NguCanh } from '../khung/nguCanh.ts';
import { KHONG_CO_DL, kiemQuyen, viec, xem } from '../khung/viec.ts';
import { docCaiDat, ghiCaiDat } from '../nghiepVu/caiDat.ts';
import { docNoiDung, soHienTai, tomTatHtml } from '../nghiepVu/chuyenHtml.ts';
import { chuanBi, docBan, moKhoaBan, noiCoTep } from '../nghiepVu/khoiPhuc.ts';
import { nguoiTuYeuCau, thuMatKhau } from '../nghiepVu/phien.ts';
import { cacNoi, coTep, docDau, dsBan, KEM_TEP_TOI_DA, saoLuuRaNoi, taoBanSaoLuu, tenBan, thuNoi, trangThaiSaoLuu } from '../nghiepVu/saoLuu.ts';
import { laMayChinh } from './congKhai.ts';

const BAN_TOI_DA = 700 * 1024 * 1024;
const thuMucTam = (ht: HeThong) => join(ht.cauHinh.thuMuc, 'tam');

xem({ duong: '/sao-luu', quyen: 'ca_hai', hoi: KHONG_CO_DL, lam: ({ ht }) => trangThaiSaoLuu(ht) });
viec({
  duong: '/sao-luu/noi',
  ten: 'Đổi nơi sao lưu',
  quyen: 'chu_gara',
  schema: QtNoiSaoLuu,
  lam: (nc, dl) => {
    const cu = docCaiDat(nc.db, 'sao_luu');
    for (const o of ['noi1', 'noi2'] as const) {
      const loi = dl[o] && dl[o] !== cu?.[o] ? thuNoi(dl[o]) : null;
      if (loi) nc.loi(o, loi);
    }
    nc.dungNeuLoi();
    ghiCaiDat(nc.db, 'sao_luu', dl, nc.luc);
    nc.ghi('Đổi nơi sao lưu', { loai: 'cai_dat', truocSau: [dl.noi1 ?? nc.ht.cauHinh.thuMucSaoLuu, dl.noi2].filter(Boolean).join(' và ') });
  },
});

const doc = <S extends z.ZodType>(schema: S, dl: unknown): z.output<S> => {
  const kq = schema.safeParse(dl);
  if (!kq.success) throw new LoiO(loiTheoO(kq.error));
  return kq.data;
};

export function duongDuLieu(app: FastifyInstance, ht: HeThong): void {
  const { db } = ht.duLieu;
  // File sao lưu có thể vài trăm MB nên ghi thẳng xuống đĩa, không giữ cả file trong bộ nhớ.
  app.addContentTypeParser('application/x-garapro-sao-luu', (_req, nd, xong) => xong(null, nd));
  rmSync(thuMucTam(ht), { recursive: true, force: true });

  app.post('/api/sao-luu/ngay', async (req) => {
    const { nguoi } = nguoiTuYeuCau(ht, req);
    const kq = saoLuuRaNoi(ht, 'tay');
    new NguCanh({ ht, nguoi }).ghi('Sao lưu', { truocSau: kq.map((k) => (k.ten ? `${k.ten} ở ${k.duong}` : `${k.duong}: ${k.loi}`)).join('. ') });
    return { kq };
  });
  app.get('/api/sao-luu/tai-ve', async (req, tra) => {
    const { nguoi } = nguoiTuYeuCau(ht, req);
    const kem = coTep(ht) <= KEM_TEP_TOI_DA;
    const { nd, dau } = taoBanSaoLuu(ht, kem);
    new NguCanh({ ht, nguoi }).ghi('Tải bản sao lưu về máy', { truocSau: kem ? 'Kèm ảnh và file' : 'Không kèm ảnh vì quá nặng' });
    return tra.type('application/json').header('Content-Disposition', `attachment; filename="${tenBan(dau.luc, 'tay')}"`).send(nd);
  });

  // ---------- Khôi phục
  /** Chỉ chủ gara. Máy mới tinh chưa có tài khoản nào thì cho khôi phục ngay trên máy chính. */
  const ai = (req: FastifyRequest): Nguoi | null => {
    if (db.select({ n: count() }).from(nguoiDung).get()?.n === 0) {
      if (!laMayChinh(req)) throw new LoiNghiepVu('KHONG_PHAI_MAY_CHINH', 'Mở phần mềm trên máy chính để khôi phục dữ liệu', {}, 403);
      return null;
    }
    const { nguoi } = nguoiTuYeuCau(ht, req);
    if (nguoi.vaiTro !== 'chu_gara') throw new LoiNghiepVu('KHONG_QUYEN', CAU_DU_LIEU.chiChuGara, { tieuDe: 'Chỉ chủ gara khôi phục được dữ liệu' }, 403);
    return nguoi;
  };
  const duongBan = (n: NguonSaoLuu): { duong: string; ten: string } => {
    const goc = 'ma' in n ? thuMucTam(ht) : (cacNoi(ht).find((x) => x.noi === n.noi)?.duong ?? '');
    const ten = 'ma' in n ? `${n.ma}.json` : n.ten;
    if (!goc || !existsSync(join(goc, ten))) throw new LoiO({ nguon: 'Không thấy file này nữa, chọn lại' });
    return { duong: join(goc, ten), ten: 'ma' in n ? 'File này' : ten };
  };
  app.get('/api/khoi-phuc/ds', async (req) => { ai(req); return dsBan(ht); });
  app.post('/api/khoi-phuc/tai-len', { bodyLimit: BAN_TOI_DA }, async (req) => {
    ai(req);
    mkdirSync(thuMucTam(ht), { recursive: true });
    for (const t of readdirSync(thuMucTam(ht))) if (statSync(join(thuMucTam(ht), t)).mtimeMs < Date.now() - 3_600_000) rmSync(join(thuMucTam(ht), t), { force: true });
    const ma = randomBytes(12).toString('hex');
    const tam = join(thuMucTam(ht), `${ma}.tam`);
    await pipeline(req.body as Readable, createWriteStream(tam));
    if (!docDau(tam)) { try { docBan(tam); } finally { rmSync(tam, { force: true }); } }
    renameSync(tam, join(thuMucTam(ht), `${ma}.json`));
    return { ma };
  });
  app.post('/api/khoi-phuc/xem', async (req) => {
    ai(req);
    const { nguon } = doc(QtXemSaoLuu, req.body);
    const { dau } = docBan(duongBan(nguon).duong);
    const sau = (b: typeof donBan | typeof phieuMua | typeof phieuThuChi) => db.select({ n: count() }).from(b).where(gt(b.luc, dau.luc)).get()?.n ?? 0;
    return { luc: dau.luc, phienBan: dau.phienBan, phan: dau.phan, soTep: dau.soTep, canMatKhau: dau.dang === 1, seMat: { donBan: sau(donBan), phieuMua: sau(phieuMua), phieuThuChi: sau(phieuThuChi) } };
  });
  app.post('/api/khoi-phuc/lam', async (req, tra) => {
    const nguoi = ai(req);
    const dl = doc(QtKhoiPhuc, req.body);
    const { duong, ten } = duongBan(dl.nguon);
    const ban = docBan(duong);
    let khoa: Buffer | null;
    if (ban.dau.dang === 1) {
      let mo: Buffer | null = null;
      const con = thuMatKhau(ht, 'khoi_phuc', () => (mo = moKhoaBan(ban, dl.matKhau)) !== null);
      if (con !== null || !mo) throw new LoiO({ matKhau: CAU_DU_LIEU.saiMatKhau });
      khoa = mo;
    } else {
      khoa = moKhoaBan(ban, '');
      if (!khoa) throw new LoiO({ nguon: CAU_DU_LIEU.hong });
    }
    const kq = chuanBi(ht, ban, khoa, ten, nguoi, noiCoTep(ht));
    // Trả lời xong mới khởi động lại, để trình duyệt biết là đã nhận.
    tra.raw.once('finish', () => setTimeout(() => ht.khoiDongLai?.(), 100));
    return { ...kq, luc: ban.dau.luc };
  });

  // ---------- Bản HTML cũ: đọc thử và so số, không ghi gì
  app.post('/api/chuyen-html/doc', { bodyLimit: 24 * 1024 * 1024 }, async (req) => {
    kiemQuyen(nguoiTuYeuCau(ht, req).nguoi, 'chu_gara');
    const dl = doc(QtDocHtml, req.body);
    return tomTatHtml(db, docNoiDung(dl.noiDung, dl.sua));
  });
  app.post('/api/chuyen-html/so', { bodyLimit: 24 * 1024 * 1024 }, async (req) => {
    nguoiTuYeuCau(ht, req);
    const dl = doc(QtDocHtml, req.body);
    return soVoiHtml(docNoiDung(dl.noiDung, dl.sua), soHienTai(db));
  });
}
