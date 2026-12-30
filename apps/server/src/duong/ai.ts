import { boDau, dinhDangNgayNgan, dinhDangTien, loiTheoO, QtCaiDatAi, QtCauPhieu, QtGoiYHangMuc, QtHoiTroLy, QtSoanTin, QtXemNguCanh } from '@garapro/core';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { HeThong } from '../app.ts';
import { cauHinhAi, ketNoiAi, thuKhoaGemini, thuMayAi, tinhTrangAi } from '../khung/ai.ts';
import { LoiO } from '../khung/loi.ts';
import { NguCanh } from '../khung/nguCanh.ts';
import { kiemQuyen, xem } from '../khung/viec.ts';
import { docBienSo } from '../nghiepVu/docBienSo.ts';
import { dienPhieu, goiYBaoGia, soanTin } from '../nghiepVu/nhoAi.ts';
import { dangLamViec } from '../nghiepVu/nguCanhTroLy.ts';
import { nguoiTuYeuCau } from '../nghiepVu/phien.ts';
import { hoiTroLy, xemTienTrinh } from '../nghiepVu/troLy.ts';

xem({ duong: '/ai/tinh-trang', quyen: 'ca_hai', hoi: z.object({}), lam: ({ db, ht }) => ({ tinhTrang: tinhTrangAi(db), nguon: cauHinhAi(ht).nguon }) });
/** Khách, xe, phiếu đang chọn trên màn trợ lý. AI cũng nhận đúng phần này. */
xem({ duong: '/ai/ngu-canh', quyen: 'ca_hai', hoi: QtXemNguCanh, lam: (nc, { loai, id }) => dangLamViec(nc, loai, id) });
xem({ duong: '/ai/tien-trinh', quyen: 'ca_hai', hoi: z.object({ ma: z.string().max(40) }), lam: (nc, { ma }) => xemTienTrinh(nc, ma) });
xem({ duong: '/ai/ket-noi', quyen: 'ca_hai', hoi: z.object({}), lam: ({ ht }) => ketNoiAi(ht) });

/** Tìm nhanh ở đầu trang: biển số, khách, điện thoại, mã phiếu, số hóa đơn, mã hàng. Không cần AI, không cần mạng. */
xem({
  duong: '/tim',
  quyen: 'ca_hai',
  hoi: z.object({ q: z.string().max(100) }),
  lam: ({ db }, { q }) => {
    const gon = (s: string | null) => boDau(s ?? '').replace(/[^a-z0-9]/g, '');
    const g = gon(q);
    if (g.length < 2) return [];
    const all = <T>(sql: string) => db.$client.prepare(sql).all() as T[];
    const kq: { loai: string; ten: string; phu: string; duong: string; dung: boolean }[] = [];
    const them = (loai: string, ten: string, phu: (string | null | false)[], duong: string, tim: (string | null)[]) => {
      if (tim.some((t) => gon(t).includes(g))) kq.push({ loai, ten, phu: phu.filter(Boolean).join(', '), duong, dung: tim.some((t) => gon(t) === g) });
    };
    for (const x of all<{ id: number; bienSo: string; dongXe: string; khach: string; dt: string | null }>('SELECT x.id, x.bien_so bienSo, x.dong_xe dongXe, k.ten khach, k.dien_thoai dt FROM xe x JOIN khach k ON k.id = x.khach_id')) them('Xe', x.bienSo, [x.dongXe, x.khach], `/khach-xe/xe/${x.id}`, [x.bienSo, x.khach, x.dt]);
    for (const x of all<{ id: number; ten: string; dt: string | null }>('SELECT id, ten, dien_thoai dt FROM khach WHERE gop_vao_id IS NULL AND id NOT IN (SELECT khach_id FROM xe)')) them('Khách', x.ten, [x.dt], `/cong-no/khach/${x.id}`, [x.ten, x.dt]);
    const phieu = (loai: string, sql: string, duong: (id: number) => string) => {
      for (const x of all<{ id: number; so: string; ngay: string; ten: string | null; tong: number | null; khac: string | null }>(sql)) them(loai, x.so, [dinhDangNgayNgan(x.ngay), x.ten, x.tong !== null && dinhDangTien(x.tong), x.khac && `hóa đơn ${x.khac}`], duong(x.id), [x.so, x.khac]);
    };
    // Mã phiếu phải có chữ số. Gõ toàn chữ thì chỉ tìm khách và hàng.
    if (/\d/.test(g)) {
      phieu('Đơn bán', 'SELECT d.id, d.so, d.ngay, k.ten, d.tong, NULL khac FROM don_ban d JOIN khach k ON k.id = d.khach_id ORDER BY d.id DESC', (id) => `/ban-hang/${id}`);
      phieu('Báo giá', 'SELECT b.id, b.so, b.ngay, k.ten, NULL tong, NULL khac FROM bao_gia b JOIN xe x ON x.id = b.xe_id JOIN khach k ON k.id = x.khach_id ORDER BY b.id DESC', (id) => `/bao-gia/${id}`);
      phieu('Phiếu mua', 'SELECT p.id, p.so, p.ngay_dat ngay, n.ten, NULL tong, p.so_hoa_don khac FROM phieu_mua p JOIN nha_cung_cap n ON n.id = p.ncc_id ORDER BY p.id DESC', (id) => `/mua-hang/${id}`);
      phieu('Phiếu thu chi', 'SELECT id, so, ngay, dien_giai ten, so_tien tong, NULL khac FROM phieu_thu_chi ORDER BY id DESC', (id) => `/quy-tien/thu-chi?phieu=${id}`);
    }
    for (const x of all<{ id: number; ma: string; ten: string }>('SELECT id, ma, ten FROM mat_hang WHERE hoat_dong = 1')) them('Hàng', x.ma, [x.ten], `/kho?the=${x.id}`, [x.ma, x.ten]);
    for (const x of all<{ id: number; ten: string }>('SELECT id, ten FROM nha_cung_cap')) them('Nhà cung cấp', x.ten, [], `/nha-cung-cap/${x.id}`, [x.ten]);
    return kq.toSorted((a, b) => Number(b.dung) - Number(a.dung)).slice(0, 12).map(({ loai, ten, phu, duong }) => ({ loai, ten, phu, duong }));
  },
});

/** Các đường phải chờ AI trả lời. Không đường nào ghi vào sổ, chỉ trả về chữ và số để người dùng xem. */
export function duongAi(app: FastifyInstance, ht: HeThong): void {
  const duong = <S extends z.ZodType>(ten: string, schema: S, lam: (nc: NguCanh, dl: z.output<S>, dung: AbortSignal) => Promise<unknown>) =>
    app.post(`/api/ai/${ten}`, async (req: FastifyRequest, tra: FastifyReply) => {
      const { nguoi } = nguoiTuYeuCau(ht, req);
      const kq = schema.safeParse(req.body);
      if (!kq.success) throw new LoiO(loiTheoO(kq.error));
      // Người dùng bấm Dừng hoặc đóng trang thì ngắt luôn lần gọi AI, để máy không chạy tiếp cho không ai xem.
      const ngat = new AbortController();
      tra.raw.once('close', () => { if (!tra.raw.writableFinished) ngat.abort(); });
      return lam(new NguCanh({ ht, nguoi }), kq.data, ngat.signal);
    });
  duong('hoi', QtHoiTroLy, hoiTroLy);
  duong('dien-phieu', QtCauPhieu, (nc, { cau }) => dienPhieu(nc, cau));
  duong('goi-y-bao-gia', QtGoiYHangMuc, goiYBaoGia);
  duong('soan-tin', QtSoanTin, (nc, dl) => soanTin(nc, dl));
  /** Ảnh biển số gửi thẳng lên để đọc rồi bỏ, không lưu thành file. */
  app.post('/api/ai/doc-bien-so', async (req) => {
    const { nguoi } = nguoiTuYeuCau(ht, req);
    return docBienSo(new NguCanh({ ht, nguoi }), req.body);
  });
  /** Thử xem Ollama đã chạy và đã có mô hình chưa, hoặc khóa Gemini có dùng được không. */
  app.post('/api/ai/thu-may', async (req) => {
    const { nguoi } = nguoiTuYeuCau(ht, req);
    kiemQuyen(nguoi, 'chu_gara');
    const kq = QtCaiDatAi.omit({ bat: true }).safeParse(req.body);
    if (!kq.success) throw new LoiO(loiTheoO(kq.error));
    if (kq.data.nguon === 'gemini') await thuKhoaGemini(ht, kq.data.moHinhGemini, kq.data.khoaGemini);
    else await thuMayAi(ht.aiDiaChi ?? kq.data.diaChi, kq.data.moHinh);
    return { duoc: true };
  });
}
