import { CAU_AI } from '@garapro/core';
import { LoiNghiepVu } from './loi.ts';

type MaLoiAi = 'tat' | 'matMang' | 'banQua' | 'quaLau' | 'khongDoc' | 'thieuMoHinh' | 'pdfHong' | 'nhieuTrang' | 'matInternet' | 'saiKhoa' | 'hetTien' | 'hetLuot' | 'saiMoHinh' | 'tuChoi' | 'daDung';
/** AI không dùng được. Câu báo luôn nói rõ vẫn nhập tay được. */
export class LoiAi extends LoiNghiepVu {
  readonly loai: MaLoiAi;
  constructor(loai: MaLoiAi) {
    super('AI', CAU_AI[loai], { loaiAi: loai }, 503);
    this.loai = loai;
  }
  /** Lỗi sẽ hết khi có mạng lại hoặc chủ gara sửa cài đặt, nên giữ ảnh lại và đọc sau. Đọc quá lâu thì đọc lại cũng lâu như vậy, nên không tự thử lại. */
  get docSau(): boolean {
    return ['tat', 'matMang', 'banQua', 'thieuMoHinh', 'matInternet', 'saiKhoa', 'hetTien', 'hetLuot', 'saiMoHinh'].includes(this.loai);
  }
}

/** `id` chỉ có ở Gemini, để ghép kết quả với đúng lần gọi hàm. */
export type GoiHam = { id?: string; function: { name: string; arguments: unknown } };
export type TinAi = {
  role: 'system' | 'user' | 'assistant' | 'tool'; content: string; images?: string[]; tool_name?: string; tool_call_id?: string | undefined; tool_calls?: GoiHam[];
  /** Nguyên văn các bước Gemini trả về. Lần hỏi sau phải gửi lại đúng như vậy. */
  buoc?: unknown[] | undefined;
};
export type TraAi = { chu: string; /** Dài quá nên bị cắt giữa chừng. */ cut: boolean; ham: GoiHam[]; dung: { vao: number; ra: number }; moHinh: string; buoc?: unknown[] };
export type CachHoi = { tools?: { function: { name: string; description: string; parameters: object } }[]; format?: unknown; toiDa: number; han?: number; nhietDo?: number; /** Người hỏi bấm Dừng hoặc đóng trang thì ngắt luôn, để AI không chạy tiếp cho không ai xem. */ dung?: AbortSignal | undefined };
