import { type VaiTro, ngayCua } from '@garapro/core';
import type { HeThong } from '../app.ts';
import type { Db } from '../db/mo.ts';
import { nhatKy } from '../db/bang.ts';
import { LoiO } from './loi.ts';

export type Nguoi = { id: number; ten: string; vaiTro: VaiTro };

export type CanhBao = {
  ma: string;
  tieuDe: string;
  noiDung: string;
  /** Ô nhập liên quan, để hiện chữ cam ngay dưới ô đó. */
  o?: string;
  /** Câu ngắn hiện dưới ô nhập, không có thì lấy noiDung. */
  ngan?: string;
  nutTiep?: string;
  nutLui?: string;
  canLyDo?: boolean;
};

export type ThongTinGhi = { loai?: string; id?: number; truocSau?: string; lyDo?: string | null };

/** Mọi thứ một việc cần biết khi chạy: ai làm, lúc nào, đang thử hay lưu thật. */
export class NguCanh {
  readonly ht: HeThong;
  readonly db: Db;
  readonly nguoi: Nguoi;
  /** Chủ gara đã đồng ý cho lần làm này, bằng mật khẩu hoặc bằng nút Duyệt. */
  readonly nguoiDuyet: Nguoi | null;
  readonly luc: number;
  readonly homNay: string;
  /** Các cảnh báo người dùng đã bấm làm tiếp, kèm lý do nếu có. */
  readonly xacNhan: Record<string, string | true>;
  readonly kiemTra: boolean;
  readonly phienBam: string;

  readonly loiO: Record<string, string> = {};
  readonly dsCanhBao: CanhBao[] = [];
  readonly dsCanDuyet: string[] = [];
  daGhi = 0;
  /** Kết quả của phần chạy trước giao dịch, ví dụ khóa ký mở bằng mật khẩu chốt sổ. */
  truoc: unknown = undefined;

  constructor(tt: { ht: HeThong; nguoi: Nguoi; nguoiDuyet?: Nguoi | null; xacNhan?: Record<string, string | true>; kiemTra?: boolean; luc?: number; phienBam?: string }) {
    this.ht = tt.ht;
    this.db = tt.ht.duLieu.db;
    this.nguoi = tt.nguoi;
    this.nguoiDuyet = tt.nguoiDuyet ?? null;
    this.luc = tt.luc ?? tt.ht.dongHo();
    this.homNay = ngayCua(this.luc);
    this.xacNhan = tt.xacNhan ?? {};
    this.kiemTra = tt.kiemTra ?? false;
    this.phienBam = tt.phienBam ?? '';
  }

  /** Ghi nhật ký. */
  ghi(viec: string, tt: ThongTinGhi = {}): void {
    this.daGhi++;
    const duyet = this.nguoiDuyet && this.nguoiDuyet.id !== this.nguoi.id ? `${this.nguoiDuyet.ten} duyệt` : null;
    this.db
      .insert(nhatKy)
      .values({
        luc: this.luc,
        ngay: this.homNay,
        nguoiId: this.nguoi.id,
        nguoi: this.nguoi.ten,
        viec,
        loai: tt.loai ?? null,
        doiTuongId: tt.id ?? null,
        truocSau: tt.truocSau ?? null,
        lyDo: [tt.lyDo, duyet].filter(Boolean).join('. ') || null,
      })
      .run();
  }

  /** Ghi nhận một ô sai. Gom nhiều ô rồi báo một lần. */
  loi(o: string, thongBao: string): void {
    this.loiO[o] ??= thongBao;
  }

  dungNeuLoi(): void {
    if (Object.keys(this.loiO).length) throw new LoiO({ ...this.loiO });
  }

  /** Cảnh báo, người dùng xác nhận rồi vẫn làm được. */
  canhBao(cb: CanhBao): void {
    this.dsCanhBao.push(cb);
  }

  /** Việc kế toán làm thì phải chờ chủ gara duyệt. */
  canDuyet(moTa: string): void {
    if (this.nguoi.vaiTro !== 'chu_gara' && !this.nguoiDuyet) this.dsCanDuyet.push(moTa);
  }
}
