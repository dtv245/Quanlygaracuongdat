import type { CheDoTroLy, LoaiChi, LoaiNguCanh, NguCanhGui } from '@garapro/core';
import type { Tep } from '../../chung/api.ts';

export type PhieuDien = { chieu: 'thu' | 'chi'; loaiChi: LoaiChi; soTien: number | null; quyId: number | null; quy: string | null; nhomId: number | null; nhom: string | null; nguoiNhan: string; lyDo: string; ngay: string; xemLai: string[]; thieu: string[] };
export type Nguon = { ten: string; duong: string };
export type DuLieuHam = { ten: string; nguon: Nguon; kq: unknown };
export type TraLoi = { chu: string; nguon: Nguon[]; phieu: PhieuDien | null; canhBao: string | null; duLieu: DuLieuHam[] };
export type HangGoiY = { loai: 'cong' | 'hang'; id: number; soLuong: number; viSao: string };
export type GoiYAi = { hangMuc: HangGoiY[]; canThem: string[]; luuY: string | null };

export type TinNguoi = { vai: 'nguoi'; chu: string; luc: number; cheDo: CheDoTroLy; tep?: Tep[]; /** Khách, xe, phiếu gửi kèm câu này. */ kem?: string; /** Câu bấm từ nút Gợi ý hạng mục, đi đường riêng của báo giá. */ hangMuc?: boolean };
export type TinTroLy = Partial<Omit<TraLoi, 'chu'>> & {
  vai: 'tro_ly'; chu: string; luc: number; cheDo: CheDoTroLy; matMs?: number;
  /** Câu báo của phần mềm, không phải lời AI. */
  loi?: boolean; danhGia?: 'dung' | 'sai'; goiY?: GoiYAi; bienSo?: string | null; /** Lúc người dùng mở phiếu xem trước này. */ moPhieuLuc?: number;
};
export type Tin = TinNguoi | TinTroLy;
export type NguCanhChon = NguCanhGui & { ten: string };
/** `khoa` do trình duyệt đặt, để câu trả lời về đúng cuộc kể cả khi người dùng đã sang cuộc khác. */
export type Cuoc = { khoa: string; id: number | null; ten: string; cheDo: CheDoTroLy; nguCanh: NguCanhChon | null; tin: Tin[] };

export type NguCanhXem = {
  loai: LoaiNguCanh; id: number; ten: string;
  khach: { id: number; ten: string; loai: string; dienThoai: string | null; dangNo: number; soXe: number } | null;
  xe: { id: number; bienSo: string; dongXe: string; soKhung: string | null; soKm: number | null } | null;
  phieu: { loai: 'tiep_nhan' | 'bao_gia' | 'don_ban'; id: number; so: string; ngay: string; nhan: { so: string; ngay: string } | null; trangThai: string; hangMuc: { ten: string; soLuong: number; dvt: string; tien: number | null }[]; tong: number | null; conNo: number | null; duong: string } | null;
  lichSu: { id: number; so: string; ngay: string; tong: number; viec: string[] }[];
};

const TOI_DA_GUI = 20;
/**
 * Phần hội thoại gửi lại cho AI. Bỏ câu báo lỗi của phần mềm, câu chưa có trả lời, và câu trả lời người dùng đã đánh dấu
 * chưa đúng, để AI không dựa tiếp vào đó.
 */
export function tinGui(tin: readonly Tin[]): { vai: 'nguoi' | 'tro_ly'; chu: string; tepIds?: number[] }[] {
  const cuoi = tin.at(-1);
  if (cuoi?.vai !== 'nguoi') return [];
  const cap = tin.slice(0, -1).flatMap((t, i): Tin[] => {
    const sau = tin[i + 1];
    return t.vai === 'nguoi' && sau?.vai === 'tro_ly' && !sau.loi && sau.danhGia !== 'sai' && sau.chu ? [t, sau] : [];
  });
  return [...cap.slice(-(TOI_DA_GUI - 2)), cuoi].map((t) => ({ vai: t.vai, chu: t.chu.slice(0, 4000), ...(t.vai === 'nguoi' && t.tep?.length ? { tepIds: t.tep.map((x) => x.id) } : {}) }));
}

/** Tên cuộc lấy từ câu hỏi đầu, cắt ở chỗ hết chữ. */
export function tenTuCau(chu: string): string {
  const gon = chu.replace(/\s+/g, ' ').trim();
  if (gon.length <= 60) return gon || 'Cuộc trò chuyện mới';
  const cat = gon.slice(0, 60);
  return `${cat.slice(0, Math.max(cat.lastIndexOf(' '), 30))}…`;
}

const TOI_DA_LUU = 1_000_000;
/** Bảng số liệu của các câu cũ chiếm nhiều chỗ nhất. Cuộc dài quá thì bỏ bớt bảng từ câu cũ nhất, chữ trả lời vẫn giữ đủ. */
export function gonDeLuu(tin: readonly Tin[], toiDa = TOI_DA_LUU): Tin[] {
  const ra = [...tin];
  let con = JSON.stringify(ra).length;
  for (let i = 0; i < ra.length && con > toiDa; i++) {
    const t = ra[i];
    if (t?.vai !== 'tro_ly' || !t.duLieu?.length) continue;
    con -= JSON.stringify(t.duLieu).length;
    ra[i] = { ...t, duLieu: [] };
  }
  return ra;
}

/** Màn chi tiết đang mở là khách, xe hay phiếu nào, để mời người dùng hỏi kèm. */
export function nguCanhCuaDuong(duong: string): NguCanhGui | null {
  for (const [mau, loai] of [[/^\/khach-xe\/xe\/(\d+)$/, 'xe'], [/^\/cong-no\/khach\/(\d+)$/, 'khach'], [/^\/bao-gia\/(\d+)$/, 'bao_gia'], [/^\/ban-hang\/(\d+)$/, 'don_ban']] as const) {
    const m = mau.exec(duong);
    if (m) return { loai, id: Number(m[1]) };
  }
  return null;
}
