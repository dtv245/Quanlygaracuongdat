import { z } from 'zod';
import { tienDongHoaDon } from '../hoaDon.ts';
import { cong, dinhDangSo, dinhDangTien } from '../tien.ts';
import { chiSo, chuTuyChon, KIEM_LUON, ma, ngay, tienDuong } from './chung.ts';
import { type MucDonVi } from '../danhMuc.ts';
import { cachTra, hanTraTuNgay, maGiaoDich, ngayTuyChon, taoDongMua } from './muaKho.ts';

/** Câu báo của trang 7. */
export const CAU_HOA_DON = {
  maSoThue: (n: number) => `Mới có ${n} số. Mã số thuế công ty có 10 số, chi nhánh có 13 số.`,
  maSoThueThua: (n: number) => `Đang có ${n} số. Mã số thuế công ty có 10 số, chi nhánh có 13 số.`,
  chuaCoMa: 'Chưa có trong kho. Ghép mã hoặc tạo mới',
  dongLech: (tien: number) => `Hóa đơn ghi ${dinhDangSo(tien)}`,
  tongLech: (hoaDon: number, dang: number) => `Hóa đơn ghi ${dinhDangTien(hoaDon)}, đang ${dang < hoaDon ? 'thiếu' : 'thừa'} ${dinhDangTien(Math.abs(hoaDon - dang))}.`,
  daNhap: (so: string, n: string) => `Hóa đơn ${so} đã được nhập ngày ${n}`,
  khongLuuTrung: 'Cùng nhà cung cấp, cùng ký hiệu và cùng số hóa đơn. Lưu thêm lần nữa sẽ cộng kho và công nợ hai lần, nên phần mềm không cho lưu.',
};

/** AI chạy bằng phần mềm Ollama trên máy chính. Bản instruct trả lời ngay, bản thường suy nghĩ dài dòng nên chậm hơn nhiều khi không có card đồ họa. */
export const DIA_CHI_AI = 'http://127.0.0.1:11434';
export const MO_HINH_AI = 'qwen3-vl:4b-instruct';
/** Gemini của Google, chỉ dùng khi chủ gara chọn và nhập khóa. Bản Flash-Lite có mức dùng miễn phí và rẻ nhất trong các bản đọc được ảnh. */
export const MO_HINH_GEMINI = 'gemini-3.5-flash-lite';
export const NGUON_AI = { ollama: 'Ollama trên máy chính', gemini: 'Google Gemini, cần internet' } as const;
export const CAU_THIEU_KHOA = 'Nhập khóa API của Gemini';
/** Nhiều trang hơn thì tràn bộ nhớ của mô hình. */
export const TRANG_AI_TOI_DA = 4;
/** Địa chỉ có nằm ngay trên máy này không. Ảnh hóa đơn và số liệu của gara không được gửi đi máy khác. */
export function laMayNay(diaChi: string): boolean {
  const m = /^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::(\d{1,5}))?\/?$/.exec(diaChi);
  return m !== null && Number(m[1] ?? 80) <= 65_535;
}

/** Câu báo khi AI không dùng được. Trang 9 mục 4. */
export const CAU_AI = {
  tat: 'AI đang tắt. Vẫn nhập tay bình thường. Bật lại ở Cài đặt, mục Trợ lý AI.',
  matMang: 'Phần mềm Ollama trên máy chính chưa chạy, AI tạm dừng. Vẫn nhập tay, bán hàng, thu tiền bình thường.',
  matMangAnh: 'Phần mềm Ollama trên máy chính chưa chạy, AI tạm dừng. Ảnh hóa đơn đã lưu, AI sẽ đọc khi Ollama chạy lại.',
  thieuMoHinh: 'Máy chính chưa tải mô hình AI. Vẫn nhập tay bình thường. Chủ gara xem cách tải ở Cài đặt, mục Trợ lý AI.',
  matInternet: 'Không có internet, AI tạm dừng. Vẫn nhập tay, bán hàng, thu tiền bình thường.',
  matInternetAnh: 'Không có internet, AI tạm dừng. Ảnh hóa đơn đã lưu, AI sẽ đọc khi có mạng lại.',
  saiKhoa: 'Khóa API Gemini không đúng, hết hạn hoặc bị Google chặn. Vẫn nhập tay bình thường. Chủ gara xem lại ở Cài đặt, mục Trợ lý AI.',
  hetTien: 'Tài khoản Google hết tiền. Nạp thêm rồi thử lại. Trong lúc đó vẫn nhập tay bình thường.',
  hetLuot: 'Đã hết lượt dùng Gemini, hoặc gọi quá nhanh. Thử lại sau ít phút hoặc sang ngày mai, trong lúc đó vẫn nhập tay.',
  saiMoHinh: 'Google không có mô hình Gemini này. Vẫn nhập tay bình thường. Chủ gara xem lại tên mô hình ở Cài đặt, mục Trợ lý AI.',
  tuChoi: 'Gemini không nhận yêu cầu này. Thử lại, hoặc nhập tay. Bị nhiều lần thì chủ gara đổi mô hình ở Cài đặt, mục Trợ lý AI.',
  banQua: 'AI đang bận. Thử lại sau ít phút, hoặc nhập tay.',
  quaLau: 'AI làm lâu quá nên phần mềm đã dừng. Thử lại sau, hoặc nhập tay.',
  khongDoc: 'Không đọc được ảnh này. Chụp lại, hoặc nhập tay.',
  pdfHong: 'Không mở được file PDF này. Chụp ảnh hóa đơn, dùng file XML, hoặc nhập tay.',
  nhieuTrang: `Hóa đơn dài quá ${TRANG_AI_TOI_DA} trang nên AI không đọc được. Dùng file XML, hoặc nhập tay.`,
  khongPhaiHoaDon: 'Ảnh này không giống hóa đơn mua hàng. Chụp lại, hoặc nhập tay.',
  khongBien: 'Không đọc được biển số trong ảnh này. Chụp gần và thẳng hơn, hoặc gõ biển số.',
  soLaiBien: 'AI đọc từ ảnh, xe này chưa có hồ sơ. So lại với biển trên xe.',
  bienGan: (g: { bienSo: string; khach: string }) => `Gần giống ${g.bienSo} của ${g.khach}. So lại với biển trên xe.`,
  heicBien: 'Ảnh HEIC của iPhone chưa đọc được trên máy này. Dùng ảnh JPG, hoặc gõ biển số.',
  daDung: 'Người dùng đã dừng câu hỏi này.',
  heic: 'Ảnh HEIC của iPhone chưa đọc được trên máy này. Gửi bằng mã QR từ điện thoại, hoặc nhập tay.',
};

const maSoThueHoaDon = z.string().nullish().transform((s) => chiSo(s ?? '') || null).superRefine((s, nc) => {
  if (s === null || /^(\d{10}|\d{13})$/.test(s)) return;
  nc.addIssue({ code: 'custom', message: !/^\d+$/.test(s) ? 'Chỉ gồm chữ số' : s.length > 13 || s.length === 11 || s.length === 12 ? CAU_HOA_DON.maSoThueThua(s.length) : CAU_HOA_DON.maSoThue(s.length) });
});

const taoDongHoaDon = (donVi?: readonly MucDonVi[]) =>
  taoDongMua(donVi).and(z.object({
    /** Tên và thành tiền đúng như trên giấy, để so và để nhớ cho lần sau. */
    tenHoaDon: chuTuyChon(300),
    tienHoaDon: z.number({ error: 'Chỉ nhập số' }).int('Chỉ nhập số').min(0, 'Chỉ nhập số').nullish().transform((v) => v ?? null),
    nho: z.boolean().default(true),
  }));

export const taoQtHoaDonVao = (donVi?: readonly MucDonVi[]) =>
  z
    .object({
      id: ma('Chọn hóa đơn'),
      nccId: ma('Chọn nhà cung cấp, hoặc thêm mới'),
      maSoThue: maSoThueHoaDon,
      kyHieu: z.string({ error: 'Nhập ký hiệu hóa đơn' }).transform((s) => s.toUpperCase().replace(/\s/g, '')).pipe(z.string().min(1, 'Nhập ký hiệu hóa đơn').max(20, 'Dài quá 20 chữ cái')),
      soHoaDon: z.string({ error: 'Nhập số hóa đơn' }).trim().min(1, 'Nhập số hóa đơn').max(20, 'Dài quá 20 chữ cái'),
      ngayHoaDon: ngay(),
      tongHoaDon: tienDuong('Nhập tổng tiền ghi trên hóa đơn'),
      cachTra,
      hanTra: ngayTuyChon,
      maGiaoDich,
      dong: z.array(taoDongHoaDon(donVi)).min(1, 'Thêm ít nhất 1 mặt hàng'),
    })
    .superRefine((d, nc) => {
      hanTraTuNgay(d, nc);
      if (!Array.isArray(d.dong)) return;
      // Từng dòng phải bằng thành tiền trên giấy. Sai số lượng hay sai đơn giá đều lộ ở đây.
      d.dong.forEach((x, i) => {
        if (typeof x?.soLuong !== 'number' || typeof x.donGia !== 'number' || x.tienHoaDon == null || x.soLuong <= 0) return;
        if (tienDongHoaDon(x).lech) nc.addIssue({ code: 'custom', path: ['dong', i, oSaiCuaDong(x as { donGia: number; tienHoaDon: number })], message: CAU_HOA_DON.dongLech(x.tienHoaDon) });
      });
    }, KIEM_LUON);
export const QtHoaDonVao = taoQtHoaDonVao();

/** Thành tiền chia hết cho đơn giá thì đơn giá đúng, số lượng sai. */
export const oSaiCuaDong = (d: { donGia: number; tienHoaDon: number }): 'soLuong' | 'donGia' => (d.donGia > 0 && d.tienHoaDon % d.donGia === 0 ? 'soLuong' : 'donGia');

/** Tổng các dòng so với tổng trên hóa đơn. Lệch quá mức trong Cài đặt thì không cho lưu. */
export function lechTongHoaDon(dong: readonly { soLuong?: number | null; donGia?: number | null; giam?: number | null; tienHoaDon?: number | null }[], tongHoaDon: number | null | undefined, lechToiDa: number): { tong: number; cau: string | null } {
  const tong = cong(dong, (d) => tienDongHoaDon(d).tien);
  return { tong, cau: tongHoaDon && Math.abs(tong - tongHoaDon) > lechToiDa ? CAU_HOA_DON.tongLech(tongHoaDon, tong) : null };
}

export const QtNhapHoaDon = z.object({ id: ma('Chọn hóa đơn'), form: z.record(z.string(), z.unknown()) });
export const QtBoHoaDon = z.object({ id: ma('Chọn hóa đơn') });
export const QtThayAnh = z.object({ phieuMuaId: ma('Chọn phiếu mua'), tepIds: z.array(z.number().int().positive()).min(1, 'Chọn ảnh mới').max(10, 'Tối đa 10 file một lần') });
export const QtNhanTep = z.object({ tepIds: z.array(z.number().int().positive()).min(1, 'Chọn ít nhất 1 file').max(10, 'Tối đa 10 file một lần'), gop: z.boolean().default(false) });

// ---------- Cài đặt AI
export const QtCaiDatAi = z.object({
  bat: z.boolean(),
  diaChi: z.string().trim().refine(laMayNay, 'Chỉ dùng được Ollama trên máy chính, ví dụ http://127.0.0.1:11434').default(DIA_CHI_AI),
  moHinh: z.string().trim().min(1, 'Nhập tên mô hình').max(120, 'Tối đa 120 chữ cái').default(MO_HINH_AI),
  nguon: z.enum(['ollama', 'gemini'], { error: 'Chọn nơi chạy AI' }).default('ollama'),
  moHinhGemini: z.string().trim().regex(/^gemini-[a-z0-9.-]{1,80}$/, `Tên mô hình bắt đầu bằng gemini-, ví dụ ${MO_HINH_GEMINI}`).default(MO_HINH_GEMINI),
  /** Để trống là giữ khóa đang có. */
  khoaGemini: z.string().nullish().transform((s) => s?.replace(/\s/g, '') || null).pipe(z.string().regex(/^[\w.-]{20,200}$/, 'Khóa chưa đúng. Chép nguyên khóa từ trang của Google').nullable()),
});

// ---------- Nhờ AI điền, soạn
export const QtCauPhieu = z.object({ cau: z.string({ error: 'Viết một câu, ví dụ: chiều nay trả tiền cơm thợ 350k tiền mặt' }).trim().min(5, 'Viết một câu, ví dụ: chiều nay trả tiền cơm thợ 350k tiền mặt').max(500, 'Dài quá 500 chữ cái') });
export const QtGoiYHangMuc = z.object({ moTa: chuTuyChon(1000), dongXe: chuTuyChon(100), tepIds: z.array(z.number().int().positive()).max(5, 'Tối đa 5 ảnh').default([]) }).refine((d) => Boolean(d.moTa) || d.tepIds.length > 0, { path: ['moTa'], message: 'Ghi chỗ hư hỏng, hoặc thêm ảnh' });
export const GIONG_TIN = { lich_su: 'Lịch sự', dut_khoat: 'Dứt khoát' } as const;
export type GiongTin = keyof typeof GIONG_TIN;
export const QtSoanTin = z.object({ khoanIds: z.array(z.number().int().positive()).min(1, 'Chọn ít nhất 1 đơn'), giong: z.enum(['lich_su', 'dut_khoat']), nganHon: z.boolean().default(false), hienTai: chuTuyChon(2000) });
