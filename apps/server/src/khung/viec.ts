import { eq } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { loiTheoO, type VaiTro } from '@garapro/core';
import { z } from 'zod';
import type { HeThong } from '../app.ts';
import { yeuCauDaLam, yeuCauDuyet } from '../db/bang.ts';
import { matKhauChuGara, nguoiTuYeuCau } from '../nghiepVu/phien.ts';
import { LoiNghiepVu, LoiO } from './loi.ts';
import { type Nguoi, NguCanh } from './nguCanh.ts';

export type Quyen = 'ca_hai' | VaiTro;

/** Một việc ghi dữ liệu. Cả việc chạy trong một giao dịch, lỗi ở đâu cũng trả lại toàn bộ. */
export type Viec<S extends z.ZodType = z.ZodType> = {
  duong: string;
  ten: string;
  quyen: Quyen;
  schema: S | ((nc: NguCanh) => S);
  /** Cỡ lớn nhất của nội dung gửi lên, khi nhiều hơn 2 MB. */
  toiDa?: number;
  /** Chạy trước và ngoài giao dịch, để số lần nhập sai mật khẩu vẫn được đếm khi việc bị trả lại. Kết quả nằm ở nc.truoc. */
  truoc?: (ht: HeThong, dl: unknown) => unknown;
  lam: (nc: NguCanh, dl: z.output<S>) => unknown;
  /** Chạy sau khi đã ghi xong, ví dụ cho AI đọc ảnh vừa nhận. Không chờ kết quả. */
  sau?: (ht: HeThong) => void;
};
export type Xem<S extends z.ZodType = z.ZodType> = {
  duong: string;
  quyen: Quyen;
  hoi: S;
  lam: (nc: NguCanh, hoi: z.output<S>) => unknown;
};

/** Một đường tải file: Excel, mẫu nhập. */
export type TaiVe<S extends z.ZodType = z.ZodType> = {
  duong: string;
  quyen: Quyen;
  hoi: S;
  lam: (nc: NguCanh, hoi: z.output<S>) => Promise<{ ten: string; kieu: string; nd: Buffer }>;
};

const moiTaiVe = new Map<string, TaiVe>();
const moiViec = new Map<string, Viec>();
const moiXem = new Map<string, Xem>();

export function viec<S extends z.ZodType>(v: Viec<S>): void {
  if (moiViec.has(v.duong)) throw new Error(`Trùng việc ${v.duong}`);
  moiViec.set(v.duong, v as unknown as Viec);
}
export function xem<S extends z.ZodType>(x: Xem<S>): void {
  if (moiXem.has(x.duong)) throw new Error(`Trùng đường xem ${x.duong}`);
  moiXem.set(x.duong, x as unknown as Xem);
}
export function taiVe<S extends z.ZodType>(t: TaiVe<S>): void {
  if (moiTaiVe.has(t.duong)) throw new Error(`Trùng đường tải ${t.duong}`);
  moiTaiVe.set(t.duong, t as unknown as TaiVe);
}
export const dsViec = () => [...moiViec.values()];
export const dsXem = () => [...moiXem.values()];
export const KHONG_CO_DL = z.object({});

const PhongBi = z.object({
  dl: z.unknown(),
  xacNhan: z.record(z.string(), z.union([z.string(), z.literal(true)])).default({}),
  duyet: z.object({ matKhau: z.string().optional(), cho: z.boolean().optional() }).nullish(),
});

export function kiemQuyen(nguoi: Nguoi, quyen: Quyen): void {
  if (quyen !== 'ca_hai' && nguoi.vaiTro !== quyen) {
    throw new LoiNghiepVu('KHONG_QUYEN', quyen === 'chu_gara' ? 'Chỉ chủ gara làm được việc này' : 'Chỉ kế toán làm được việc này', {}, 403);
  }
}

/** Gọi lại đúng đường xem của màn hình, đủ bước xét quyền của người đang hỏi, để số ở chỗ khác luôn bằng số trên màn. */
export function goiXem<T>(nc: NguCanh, duong: string, hoi: Record<string, unknown> = {}): T {
  const x = moiXem.get(duong);
  if (!x) throw new Error(`Không có ${duong}`);
  kiemQuyen(nc.nguoi, x.quyen);
  return x.lam(nc, x.hoi.parse(hoi)) as T;
}

/** Kiểm tra dữ liệu, chạy việc, rồi mới xét lỗi ô, cảnh báo và việc phải chờ duyệt. Gọi bên trong giao dịch. */
export function chayViec(v: Viec, nc: NguCanh, dl: unknown): unknown {
  const kq = (typeof v.schema === 'function' ? v.schema(nc) : v.schema).safeParse(dl);
  if (!kq.success) throw new LoiO(loiTheoO(kq.error));
  const ra = v.lam(nc, kq.data);
  nc.dungNeuLoi();
  if (nc.kiemTra) return ra;
  const chuaXacNhan = nc.dsCanhBao.filter((c) => !(c.ma in nc.xacNhan) || (c.canLyDo && String(nc.xacNhan[c.ma]).trim().length < 5));
  if (chuaXacNhan.length) throw new LoiNghiepVu('CAN_XAC_NHAN', chuaXacNhan[0]?.noiDung ?? '', { canhBao: chuaXacNhan });
  if (nc.dsCanDuyet.length) throw new LoiNghiepVu('CAN_DUYET', nc.dsCanDuyet.join(' '), { canDuyet: nc.dsCanDuyet }, 403);
  for (const c of nc.dsCanhBao) {
    const lyDo = nc.xacNhan[c.ma];
    nc.ghi(`Vẫn làm tiếp: ${c.tieuDe}`, { truocSau: c.noiDung, lyDo: typeof lyDo === 'string' ? lyDo : null });
  }
  if (!nc.daGhi) nc.ghi(v.ten);
  return ra;
}

class ChiThu extends Error {}

function xuLyViec(ht: HeThong, v: Viec, req: FastifyRequest): unknown {
  const { nguoi, bam } = nguoiTuYeuCau(ht, req);
  kiemQuyen(nguoi, v.quyen);
  const pb = PhongBi.parse(req.body ?? {});
  const kiemTra = req.headers['x-kiem-tra'] === '1';
  const khoa = req.headers['x-khoa-yeu-cau'];
  // Đếm số lần sai mật khẩu phải nằm ngoài giao dịch, vì giao dịch lỗi thì bị trả lại.
  const nguoiDuyet = !kiemTra && pb.duyet?.matKhau !== undefined ? matKhauChuGara(ht, pb.duyet.matKhau) : null;
  const nc = new NguCanh({ ht, nguoi, nguoiDuyet, xacNhan: pb.xacNhan, kiemTra, phienBam: bam });
  if (!kiemTra) nc.truoc = v.truoc?.(ht, pb.dl);
  const { db, sqlite } = ht.duLieu;

  let ketQua: unknown;
  try {
    sqlite.transaction(() => {
      if (typeof khoa === 'string' && !kiemTra) {
        const cu = db.select().from(yeuCauDaLam).where(eq(yeuCauDaLam.khoa, khoa)).get();
        if (cu) {
          if (cu.nguoiId !== nguoi.id || cu.duong !== v.duong) throw new LoiNghiepVu('TRUNG_KHOA', 'Yêu cầu này đã được dùng cho việc khác');
          ketQua = cu.ketQua;
          return;
        }
      }
      ketQua = chayViec(v, nc, pb.dl);
      if (kiemTra) throw new ChiThu();
      if (typeof khoa === 'string') db.insert(yeuCauDaLam).values({ khoa, nguoiId: nguoi.id, duong: v.duong, ketQua: ketQua ?? null, luc: nc.luc }).run();
    }).immediate();
  } catch (e) {
    if (kiemTra) {
      if (e instanceof ChiThu) return { loi: {}, canhBao: nc.dsCanhBao, canDuyet: nc.dsCanDuyet, xem: ketQua ?? null };
      if (e instanceof LoiO) return { loi: e.o, canhBao: nc.dsCanhBao, canDuyet: nc.dsCanDuyet, xem: null };
      if (e instanceof LoiNghiepVu) return { loi: { '': e.message }, canhBao: nc.dsCanhBao, canDuyet: nc.dsCanDuyet, xem: null };
    }
    if (e instanceof LoiNghiepVu && e.ma === 'CAN_DUYET' && pb.duyet?.cho) return guiChoDuyet(nc, v, pb.dl, pb.xacNhan, e.message, typeof khoa === 'string' ? khoa : null);
    throw e;
  }
  v.sau?.(ht);
  return ketQua ?? {};
}

/** Mật khẩu đã xét xong trước khi chờ duyệt, nên không cất theo việc. */
const boMatKhau = (dl: unknown): unknown => (dl !== null && typeof dl === 'object' && 'matKhau' in dl ? { ...dl, matKhau: null } : dl);

function guiChoDuyet(nc: NguCanh, v: Viec, dl: unknown, xacNhan: Record<string, unknown>, moTa: string, khoa: string | null) {
  return nc.ht.duLieu.sqlite.transaction(() => {
    const r = nc.db.insert(yeuCauDuyet).values({ luc: nc.luc, nguoiId: nc.nguoi.id, duong: v.duong, duLieu: boMatKhau(dl), xacNhan, moTa }).returning().get();
    nc.ghi('Gửi chủ gara duyệt', { loai: 'yeu_cau_duyet', id: r.id, truocSau: moTa });
    const ketQua = { choDuyet: r.id };
    if (khoa) nc.db.insert(yeuCauDaLam).values({ khoa, nguoiId: nc.nguoi.id, duong: v.duong, ketQua, luc: nc.luc }).run();
    return ketQua;
  })();
}

export function traLoi(tra: FastifyReply, e: unknown) {
  if (e instanceof LoiNghiepVu) return tra.code(e.http).send({ ma: e.ma, thongBao: e.message, ...e.them });
  if (e instanceof z.ZodError) return tra.code(400).send({ ma: 'SAI_DANG', thongBao: 'Dữ liệu gửi lên không đúng dạng' });
  const l = e as { code?: string; statusCode?: number };
  if (l.code === 'SQLITE_FULL' || l.code === 'ENOSPC') return tra.code(507).send({ ma: 'DAY_DIA', thongBao: 'Ổ đĩa của máy chủ đã đầy. Kho và quỹ chưa thay đổi. Nội dung bạn nhập vẫn còn trên màn hình.' });
  if (l.statusCode && l.statusCode < 500) return tra.code(l.statusCode).send({ ma: 'SAI_DANG', thongBao: l.statusCode === 413 ? 'File quá lớn' : 'Dữ liệu gửi lên không đúng dạng' });
  console.error(e);
  return tra.code(500).send({ ma: 'LOI_MAY_CHU', thongBao: 'Máy chủ gặp lỗi, chưa ghi gì vào sổ. Thử lưu lại.' });
}

export function dangKyDuong(app: FastifyInstance, ht: HeThong): void {
  for (const v of moiViec.values()) app.post(`/api${v.duong}`, v.toiDa ? { bodyLimit: v.toiDa } : {}, async (req) => xuLyViec(ht, v, req));
  for (const x of moiXem.values()) {
    app.get(`/api${x.duong}`, async (req) => {
      const { nguoi, bam } = nguoiTuYeuCau(ht, req);
      kiemQuyen(nguoi, x.quyen);
      const hoi = x.hoi.safeParse(req.query);
      if (!hoi.success) throw new LoiO(loiTheoO(hoi.error));
      return x.lam(new NguCanh({ ht, nguoi, phienBam: bam }), hoi.data) ?? null;
    });
  }
  for (const t of moiTaiVe.values()) {
    app.get(`/api${t.duong}`, async (req, tra) => {
      const { nguoi, bam } = nguoiTuYeuCau(ht, req);
      kiemQuyen(nguoi, t.quyen);
      const hoi = t.hoi.safeParse(req.query);
      if (!hoi.success) throw new LoiO(loiTheoO(hoi.error));
      const { ten, kieu, nd } = await t.lam(new NguCanh({ ht, nguoi, phienBam: bam }), hoi.data);
      return tra.type(kieu).header('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(ten)}`).send(nd);
    });
  }
}
