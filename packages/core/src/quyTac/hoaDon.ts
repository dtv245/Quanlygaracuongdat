import { z } from 'zod';
import { tienDongHoaDon } from '../hoaDon.ts';
import { cong, dinhDangSo, dinhDangTien } from '../tien.ts';
import { chiSo, chuTuyChon, KIEM_LUON, ma, maTuyChon, ngay, tienDuong } from './chung.ts';
import { cachTra, DongMua, hanTraTuNgay, maGiaoDich, ngayTuyChon } from './muaKho.ts';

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

/** Câu báo khi AI không dùng được. Trang 9 mục 4. */
export const CAU_AI = {
  tat: 'AI đang tắt. Vẫn nhập tay bình thường. Bật lại ở Cài đặt, mục Trợ lý AI.',
  thieuKhoa: 'Chưa có khóa API nên AI chưa dùng được. Vẫn nhập tay bình thường. Chủ gara nhập khóa ở Cài đặt, mục Trợ lý AI.',
  matMang: 'Không có internet, AI tạm dừng. Vẫn nhập tay, bán hàng, thu tiền bình thường.',
  matMangAnh: 'Không có internet, AI tạm dừng. Ảnh hóa đơn đã lưu, AI sẽ đọc khi có mạng lại.',
  saiKhoa: 'Khóa API không đúng hoặc đã hết hạn. Chủ gara nhập lại ở Cài đặt, mục Trợ lý AI.',
  hetTien: 'Tài khoản Anthropic hết tiền hoặc vượt giới hạn. Nạp thêm rồi thử lại. Trong lúc đó vẫn nhập tay bình thường.',
  banQua: 'AI đang bận. Thử lại sau ít phút, hoặc nhập tay.',
  khongDoc: 'Không đọc được ảnh này. Chụp lại, hoặc nhập tay.',
  khongPhaiHoaDon: 'Ảnh này không giống hóa đơn mua hàng. Chụp lại, hoặc nhập tay.',
  heic: 'Ảnh HEIC của iPhone chưa đọc được trên máy này. Gửi bằng mã QR từ điện thoại, hoặc nhập tay.',
};

const maSoThueHoaDon = z.string().nullish().transform((s) => chiSo(s ?? '') || null).superRefine((s, nc) => {
  if (s === null || /^(\d{10}|\d{13})$/.test(s)) return;
  nc.addIssue({ code: 'custom', message: !/^\d+$/.test(s) ? 'Chỉ gồm chữ số' : s.length > 13 || s.length === 11 || s.length === 12 ? CAU_HOA_DON.maSoThueThua(s.length) : CAU_HOA_DON.maSoThue(s.length) });
});

const DongHoaDon = DongMua.and(z.object({
  /** Tên và thành tiền đúng như trên giấy, để so và để nhớ cho lần sau. */
  tenHoaDon: chuTuyChon(300),
  tienHoaDon: z.number({ error: 'Chỉ nhập số' }).int('Chỉ nhập số').min(0, 'Chỉ nhập số').nullish().transform((v) => v ?? null),
  nho: z.boolean().default(true),
}));

export const QtHoaDonVao = z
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
    dong: z.array(DongHoaDon).min(1, 'Thêm ít nhất 1 mặt hàng'),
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
export const QtCaiDatAi = z.object({ bat: z.boolean(), /** Để trống là giữ khóa đã lưu. */ khoa: chuTuyChon(300) });

// ---------- Nhờ AI điền, soạn
export const QtCauPhieu = z.object({ cau: z.string({ error: 'Viết một câu, ví dụ: chiều nay trả tiền cơm thợ 350k tiền mặt' }).trim().min(5, 'Viết một câu, ví dụ: chiều nay trả tiền cơm thợ 350k tiền mặt').max(500, 'Dài quá 500 chữ cái') });
export const QtGoiYHangMuc = z.object({ moTa: chuTuyChon(1000), dongXe: chuTuyChon(100), tepIds: z.array(z.number().int().positive()).max(5, 'Tối đa 5 ảnh').default([]) }).refine((d) => Boolean(d.moTa) || d.tepIds.length > 0, { path: ['moTa'], message: 'Ghi chỗ hư hỏng, hoặc thêm ảnh' });
export const GIONG_TIN = { lich_su: 'Lịch sự', dut_khoat: 'Dứt khoát' } as const;
export type GiongTin = keyof typeof GIONG_TIN;
export const QtSoanTin = z.object({ khoanIds: z.array(z.number().int().positive()).min(1, 'Chọn ít nhất 1 đơn'), giong: z.enum(['lich_su', 'dut_khoat']), nganHon: z.boolean().default(false), hienTai: chuTuyChon(2000) });
export const QtHoiTroLy = z.object({ tin: z.array(z.object({ vai: z.enum(['nguoi', 'tro_ly']), chu: z.string().min(1).max(4000) })).min(1).max(30), man: maTuyChon.optional() });
