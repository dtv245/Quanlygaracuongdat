/** Lỗi nghiệp vụ, câu chữ hiện thẳng cho người dùng. */
export class LoiNghiepVu extends Error {
  readonly ma: string;
  readonly http: number;
  readonly them: Record<string, unknown>;
  constructor(ma: string, thongBao: string, them: Record<string, unknown> = {}, http = 409) {
    super(thongBao);
    this.ma = ma;
    this.http = http;
    this.them = them;
  }
}

/** Lỗi ở từng ô nhập: { "soTien": "Số tiền phải lớn hơn 0" } */
export class LoiO extends LoiNghiepVu {
  readonly o: Record<string, string>;
  constructor(o: Record<string, string>) {
    super('LOI_O', Object.values(o)[0] ?? 'Chưa lưu được', { loi: o }, 422);
    this.o = o;
  }
}

export const khongCo = (cai: string) => new LoiNghiepVu('KHONG_CO', `Không tìm thấy ${cai}`, {}, 404);
