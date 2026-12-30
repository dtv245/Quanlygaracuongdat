import { z } from 'zod';
import { ma, maTuyChon } from './quyTac/chung.ts';

/** Các chế độ của trợ lý. Cùng một AI, chỉ khác lời dặn và các hàm được gọi. */
export const CHE_DO_TRO_LY = { tong_hop: 'Tổng hợp', ky_thuat: 'Kỹ thuật ô tô', bao_gia: 'Báo giá', kho: 'Kho phụ tùng', tai_chinh: 'Tài chính, quản lý' } as const;
export type CheDoTroLy = keyof typeof CHE_DO_TRO_LY;
const CHE_DO = Object.keys(CHE_DO_TRO_LY) as [CheDoTroLy, ...CheDoTroLy[]];

/** Người dùng đang làm việc với ai, xe nào, phiếu nào. Chỉ gửi mã, máy chủ tự đọc phần còn lại trong sổ. */
export const LOAI_NGU_CANH = { xe: 'Xe', khach: 'Khách', bao_gia: 'Báo giá', don_ban: 'Đơn bán' } as const;
export type LoaiNguCanh = keyof typeof LOAI_NGU_CANH;
const LOAI = Object.keys(LOAI_NGU_CANH) as [LoaiNguCanh, ...LoaiNguCanh[]];

/** Ảnh và PDF gửi kèm. Nhiều hơn nữa thì tràn bộ nhớ của mô hình chạy trên máy chính. */
export const TEP_HOI_TOI_DA = 4;
export const TIN_CUOC_TOI_DA = 100;
/** Mỗi người giữ chừng này cuộc trò chuyện gần nhất. */
export const CUOC_TOI_DA = 100;

/** Câu báo của màn trợ lý mà bản vẽ chưa có. */
export const CAU_TRO_LY = {
  loaiTep: 'Chỉ gửi được ảnh JPG, PNG, WebP hoặc file PDF cho trợ lý',
  tepWord: 'Không nhận file Word. Dùng ảnh hoặc PDF.',
  tepExcel: 'Không nhận file Excel. Dùng ảnh hoặc PDF.',
  tepLon: 'File lớn hơn 10 MB. Chọn file nhỏ hơn.',
  nhieuTep: `Mỗi câu gửi được ${TEP_HOI_TOI_DA} file`,
  motPdf: 'Mỗi câu chỉ gửi được 1 file PDF, không gửi kèm ảnh',
  pdfDai: 'File PDF dài quá 4 trang nên AI không đọc được. Gửi ảnh các trang cần hỏi.',
  daDung: 'Đã dừng câu này. Bấm Hỏi lại để hỏi tiếp.',
  cuocDai: 'Cuộc này đã dài. Bấm Cuộc trò chuyện mới để hỏi tiếp.',
  kyThuat: 'Phần mềm chưa có tài liệu kỹ thuật riêng, AI trả lời theo kiến thức chung. Thợ kiểm tra trên xe rồi mới kết luận.',
} as const;

const QtNguCanhTroLy = z.object({ loai: z.enum(LOAI), id: ma('Chọn khách hoặc xe') });
export type NguCanhGui = z.output<typeof QtNguCanhTroLy>;
const tepIds = z.array(z.number().int().positive()).max(TEP_HOI_TOI_DA, CAU_TRO_LY.nhieuTep);

export const QtHoiTroLy = z.object({
  tin: z.array(z.object({ vai: z.enum(['nguoi', 'tro_ly']), chu: z.string().min(1).max(4000), tepIds: tepIds.optional() })).min(1).max(30),
  cheDo: z.enum(CHE_DO).default('tong_hop'),
  nguCanh: QtNguCanhTroLy.nullish(),
  /** Mã trình duyệt tự đặt cho câu này, để hỏi máy chủ đang làm tới đâu. */
  ma: z.string().regex(/^[a-f0-9]{32}$/).optional(),
  /** Người dùng chưa vừa ý câu trả lời trước, nên lần này cho AI trả lời khác đi. */
  lamLai: z.boolean().default(false),
});
export type HoiTroLy = z.output<typeof QtHoiTroLy>;

const tenCuoc = z.string({ error: 'Nhập tên cuộc trò chuyện' }).trim().min(1, 'Nhập tên cuộc trò chuyện').max(80, 'Dài quá 80 chữ cái');
/** Nội dung từng tin chỉ hiện lại cho chính người đã hỏi, nên máy chủ chỉ kiểm phần cần để tìm và để xếp. */
export const QtLuuCuoc = z.object({
  id: maTuyChon,
  ten: tenCuoc,
  cheDo: z.enum(CHE_DO),
  nguCanh: QtNguCanhTroLy.extend({ ten: z.string().max(200) }).nullable(),
  tin: z.array(z.looseObject({ vai: z.enum(['nguoi', 'tro_ly']), chu: z.string().max(20_000), luc: z.number().int() })).min(1).max(TIN_CUOC_TOI_DA),
});
export const QtTenCuoc = z.object({ id: ma('Chọn cuộc trò chuyện'), ten: tenCuoc });
export const QtTimCuoc = z.object({ tim: z.string().max(100).optional() });
export const QtXemNguCanh = z.object({ loai: z.enum(LOAI), id: z.coerce.number().int().positive() });

// ---------- Chữ AI viết
export type DoanChu = { chu: string; kieu?: 'dam' | 'ma' };
export type KhoiChu = { loai: 'doan'; chu: DoanChu[] } | { loai: 'tieu_de'; chu: DoanChu[] } | { loai: 'ds'; so: boolean; muc: DoanChu[][] } | { loai: 'bang'; dau: DoanChu[][]; dong: DoanChu[][][] } | { loai: 'ma'; chu: string };

/** Chữ đậm và chữ mã trong một dòng. Đường dẫn AI viết ra chỉ hiện thành chữ, để không ai bấm nhầm vào chỗ lạ. */
function tachDoan(dong: string): DoanChu[] {
  const ra: DoanChu[] = [];
  const s = dong.replace(/!?\[([^\]]*)\]\(([^)]*)\)/g, (_, ten: string, duong: string) => ten || duong);
  let dau = 0;
  for (const m of s.matchAll(/\*\*(.+?)\*\*|__(.+?)__|`([^`]+)`/g)) {
    if (m.index > dau) ra.push({ chu: s.slice(dau, m.index) });
    ra.push(m[3] !== undefined ? { chu: m[3], kieu: 'ma' } : { chu: m[1] ?? m[2] ?? '', kieu: 'dam' });
    dau = m.index + m[0].length;
  }
  if (dau < s.length) ra.push({ chu: s.slice(dau) });
  return ra;
}
const oBang = (dong: string) => dong.trim().replace(/^\||\|$/g, '').split('|').map((o) => tachDoan(o.trim()));

/** Tách phần Markdown hay gặp: tiêu đề, gạch đầu dòng, đánh số, bảng, chữ đậm, khối mã. Thứ khác thì giữ nguyên chữ. */
export function tachVanBan(chu: string): KhoiChu[] {
  const dong = chu.replaceAll('\r', '').split('\n');
  const ra: KhoiChu[] = [];
  for (let i = 0; i < dong.length; i++) {
    const d = dong[i] as string;
    if (!d.trim()) continue;
    if (/^\s*```/.test(d)) {
      const ma: string[] = [];
      while (++i < dong.length && !/^\s*```/.test(dong[i] as string)) ma.push(dong[i] as string);
      ra.push({ loai: 'ma', chu: ma.join('\n') });
      continue;
    }
    if (d.includes('|') && /^\s*\|?\s*:?-{2,}[\s|:-]*$/.test(dong[i + 1] ?? '')) {
      const dau = oBang(d);
      const than: DoanChu[][][] = [];
      for (i += 2; i < dong.length && (dong[i] as string).includes('|'); i++) than.push(dau.map((_, k) => oBang(dong[i] as string)[k] ?? []));
      i--;
      ra.push({ loai: 'bang', dau, dong: than });
      continue;
    }
    const tieuDe = /^\s*#{1,6}\s+(.+?)\s*#*$/.exec(d);
    if (tieuDe) { ra.push({ loai: 'tieu_de', chu: tachDoan(tieuDe[1] as string) }); continue; }
    const muc = /^\s*(?:[-*•]|(\d{1,3})[.)])\s+(.+)$/.exec(d);
    const cuoi = ra.at(-1);
    if (muc) {
      const so = muc[1] !== undefined;
      const m = tachDoan(muc[2] as string);
      if (cuoi?.loai === 'ds' && cuoi.so === so && dong[i - 1]?.trim()) cuoi.muc.push(m);
      else ra.push({ loai: 'ds', so, muc: [m] });
      continue;
    }
    ra.push({ loai: 'doan', chu: tachDoan(d.trim()) });
  }
  return ra;
}
