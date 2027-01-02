import { z } from 'zod';
import { boDau } from '../chu.ts';
import { choSoLe, chuanBienSo, type MucDonVi, thuongDau } from '../danhMuc.ts';
import { dinhDangNgayNgan } from '../ngay.ts';
import { dinhDangTien, HE_SO_SL } from '../tien.ts';
import { chu, chuTuyChon, dienThoai, email, KIEM_LUON, ma, maSoThue, matKhauDoiNgay, maTuyChon, ngay, tien, tienDuong } from './chung.ts';

export const CAU = {
  soLeSaiDvt: 'Cái, bộ, hộp là số tròn',
  bienSo: 'Thiếu số. Ví dụ đúng: 89C-112.99',
  maHang: 'Mã gồm 2 chữ, gạch ngang, số. Ví dụ: PT-12',
  chuaToi: 'Ngày này chưa tới',
  trungSoDt: (ten: string) => `Số này đang là của ${ten}. Mở hồ sơ đã có.`,
  trungBien: (ten: string) => `Biển này đang thuộc ${ten}. Mở hồ sơ hoặc đổi chủ xe.`,
  trungMst: (ten: string) => `Mã này đang là của ${ten}`,
  trungMa: (m: { ma: string; ten: string }) => `${m.ma} đang là ${thuongDau(m.ten)}`,
  ganGiong: (m: { ma: string; ten: string }) => `Gần giống ${m.ma}, ${m.ten}`,
  banLo: 'Thấp hơn giá vốn, bán sẽ lỗ',
  trungViec: (gia: number) => `Đã có việc này, giá ${dinhDangTien(gia)}`,
  trungGoi: 'Đã có gói này',
  trungNhom: 'Đã có nhóm này',
  trungQuy: (ten: string) => `Tên này đã có. Ví dụ: ${ten} 2`,
  thieuTien: (ten: string, con: number, can: number) => `${ten} còn ${dinhDangTien(con)}, thiếu ${dinhDangTien(can - con)}`,
  khacChuCu: 'Phải khác chủ cũ',
  khacDvt: 'Phải khác đơn vị trong kho',
  giaMot: (mot: number, dvt: string, cu: number) => `Tính ra ${dinhDangTien(mot)} một ${dvt.toLowerCase()}, lần trước ${dinhDangTien(cu)}`,
  khongCoMa: (ma: string, gan?: string) => `Không có mã ${ma}.${gan ? ` Có phải ${gan}?` : ''}`,
};

const emailTuyChon = z.string().trim().nullish().transform((v) => v || null).pipe(z.union([z.null(), email], { error: 'Thiếu dấu @. Ví dụ: ten@gmail.com' }));
const chuSo = (s: string | null) => s === null || /^\d+$/.test(s);
const soTaiKhoan = chuTuyChon(30).transform((s) => s?.replace(/\s/g, '') || null).refine(chuSo, 'Chỉ gồm chữ số');

/** Số lượng lớn hơn 0, nhân 1.000. */
export const soLuongDuong = (thongBao = 'Phải lớn hơn 0') => z.number({ error: thongBao }).int(thongBao).positive(thongBao).max(1e10, 'Số lượng quá lớn');
export const laSoTron = (sl: number) => sl % HE_SO_SL === 0;

// ---------- Nhà cung cấp
export const QtNcc = z
  .object({
    id: maTuyChon,
    ten: chu('Nhập tên nhà cung cấp', 2, 120),
    maSoThue,
    dienThoai,
    email: emailTuyChon,
    nhomHang: z.array(z.string(), { error: 'Chọn ít nhất 1 nhóm' }).min(1, 'Chọn ít nhất 1 nhóm'),
    soNgayNo: z.number({ error: 'Nhập từ 0 đến 180 ngày' }).int('Nhập từ 0 đến 180 ngày').min(0, 'Nhập từ 0 đến 180 ngày').max(180, 'Nhập từ 0 đến 180 ngày'),
    hanMucNo: tien('Nhập hạn mức nợ', 'Không được âm').nullish().transform((v) => v ?? null),
    nganHang: chuTuyChon(60),
    soTaiKhoan,
    hoatDong: z.boolean().default(true),
  })
  .superRefine((d, nc) => {
    if (d.nganHang && !d.soTaiKhoan) nc.addIssue({ code: 'custom', path: ['soTaiKhoan'], message: 'Nhập số tài khoản' });
  }, KIEM_LUON);

// ---------- Khách, xe
/** Số khung không bắt buộc. Có nhập thì phải đúng. */
export const soKhung = z
  .string()
  .nullish()
  .transform((s) => s?.toUpperCase().replace(/\s/g, '') || null)
  .superRefine((s, nc) => {
    if (s === null) return;
    if (s.length !== 17) nc.addIssue({ code: 'custom', message: `Số khung có 17 ký tự, mới nhập ${s.length}` });
    else if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(s)) nc.addIssue({ code: 'custom', message: 'Số khung không có chữ I, O, Q' });
  });

export const bienSo = z.string({ error: CAU.bienSo }).transform((s, nc) => {
  const b = chuanBienSo(s);
  if (b) return b;
  nc.addIssue({ code: 'custom', message: CAU.bienSo });
  return z.NEVER;
});

/** Số km không bắt buộc: lúc nhận xe không có người ở xưởng thì chưa đọc được đồng hồ. */
export const soKmTuyChon = z.number({ error: 'Nhập số km' }).int('Nhập số km').min(0, 'Không nhập số âm').max(5_000_000, 'Số km quá lớn').nullish().transform((v) => v ?? null);
/** Một xe chỉ có biển số, loại xe, số km và số khung. Tên, số điện thoại là của chủ xe. */
export const cotXe = { bienSo, dongXe: chu('Chọn loại xe', 2, 60), soKm: soKmTuyChon, soKhung };

/** Thêm khách kèm xe. Có khachId thì chỉ thêm xe cho khách đã có hồ sơ. */
export const QtKhachXe = z.object({ khachId: maTuyChon, ...cotXe, ten: chu('Nhập tên chủ xe', 2, 120), dienThoai });
export const QtKhach = z.object({ id: maTuyChon, ten: chu('Nhập tên khách', 2, 120), dienThoai, diaChi: chuTuyChon(200), maSoThue, ghiChu: chuTuyChon(500) });
export const QtXe = z.object({ id: ma('Chọn xe'), ...cotXe });

export const QtCongTyBh = z.object({
  id: maTuyChon,
  ten: chu('Nhập tên công ty bảo hiểm', 2, 120),
  dienThoai: z
    .string({ error: 'Số điện thoại cần đủ 10 hoặc 11 số' })
    .transform((s) => s.replace(/[\s.-]/g, ''))
    .refine((s) => /^0\d{9,10}$/.test(s), 'Số điện thoại cần đủ 10 hoặc 11 số'),
  diaChi: chuTuyChon(200),
  maSoThue,
});

export const QtDoiChu = z.object({
  xeId: ma('Chọn xe'),
  khachId: ma('Chọn khách, hoặc thêm khách mới'),
  tuNgay: ngay(),
  noCu: z.enum(['chu_cu', 'chu_moi'], { error: 'Chọn ai trả phần nợ cũ' }),
});

export const QtGopKhach = z
  .object({ giuId: ma('Chọn khách giữ lại'), gopId: ma('Chọn khách gộp vào'), dienThoai: z.string({ error: 'Chọn số điện thoại đúng' }).min(1, 'Chọn số điện thoại đúng'), diaChi: chuTuyChon(200) })
  .superRefine((d, nc) => {
    if (d.giuId && d.giuId === d.gopId) nc.addIssue({ code: 'custom', path: ['gopId'], message: 'Đang chọn cùng một khách' });
  }, KIEM_LUON);

// ---------- Mặt hàng
export const maHang = z
  .string({ error: CAU.maHang })
  .transform((s) => s.trim().toUpperCase())
  .refine((s) => /^[A-Z]{2}-\d{1,6}$/.test(s), CAU.maHang);

const kho = z.enum(['phu_tung', 'son_go'], { error: 'Chọn kho' });
const donViTinh = chu('Chọn đơn vị tính', 1, 20);

export const QtMatHang = z.object({
  id: maTuyChon,
  ma: maHang,
  ten: chu('Nhập tên hàng', 3, 120),
  kho,
  dvt: donViTinh,
  giaVon: tien('Nhập giá vốn, không biết thì nhập 0'),
  giaBan: tien('Nhập giá bán'),
  tonToiThieu: z.number().int().min(0, 'Không được âm').nullish().transform((v) => v ?? null),
  viTri: chuTuyChon(60),
  hoatDong: z.boolean().default(true),
});

export const QtQuyDoi = z.object({
  matHangId: ma('Chọn mặt hàng'),
  dvtMua: chu('Chọn đơn vị', 1, 20),
  heSo: soLuongDuong(),
  giaMua: tienDuong('Phải lớn hơn 0'),
});

export const taoQtTonDau = (donVi?: readonly MucDonVi[]) =>
  z
    .object({
      nhapId: maTuyChon,
      /** Ngày tính tồn. Để trống là hôm nay. */
      ngay: ngay().nullish().transform((v) => v ?? null),
      matKhau: matKhauDoiNgay,
      dong: z
        .array(
          z.object({
            ma: maHang,
            ten: chu('Nhập tên hàng', 3, 120),
            kho,
            dvt: donViTinh,
            soLuong: z.number({ error: 'Nhập số lượng, hết hàng thì nhập 0' }).int().min(0, 'Không nhập số âm').max(1e10, 'Số lượng quá lớn'),
            giaVon: tien('Nhập giá vốn, không biết thì nhập 0'),
          }),
        )
        .min(1, 'Thêm ít nhất 1 mặt hàng'),
    })
    .superRefine((d, nc) => {
      if (!Array.isArray(d.dong)) return;
      const thay = new Map<string, number>();
      d.dong.forEach((x, i) => {
        const m = typeof x?.ma === 'string' ? x.ma.trim().toUpperCase() : '';
        if (m) {
          const cu = thay.get(m);
          if (cu === undefined) thay.set(m, i);
          else nc.addIssue({ code: 'custom', path: ['dong', i, 'ma'], message: `Trùng dòng ${cu + 1}` });
        }
        if (typeof x?.soLuong === 'number' && typeof x?.dvt === 'string' && !choSoLe(x.dvt, donVi) && !laSoTron(x.soLuong)) nc.addIssue({ code: 'custom', path: ['dong', i, 'soLuong'], message: CAU.soLeSaiDvt });
      });
    }, KIEM_LUON);

export const QtTonDau = taoQtTonDau();

// ---------- Công thợ, gói mẫu
export const QtCongTho = z.object({
  id: maTuyChon,
  ten: chu('Ghi rõ hơn, ít nhất 5 chữ cái', 5, 120),
  nhom: z.enum(['go', 'son', 'may', 'dien', 'khac'], { error: 'Chọn nhóm' }),
  donGia: tienDuong('Phải lớn hơn 0'),
  baoHanhThang: z.number({ error: 'Nhập từ 0 đến 36 tháng' }).int('Nhập từ 0 đến 36 tháng').min(0, 'Nhập từ 0 đến 36 tháng').max(36, 'Nhập từ 0 đến 36 tháng').nullish().transform((v) => v ?? 0),
  hoatDong: z.boolean().default(true),
});

export const QtGoiMau = z.object({
  id: maTuyChon,
  ten: chu('Nhập tên gói', 2, 120),
  dongXe: chuTuyChon(60),
  nhacKm: z.number().int().min(0, 'Không được âm').nullish().transform((v) => v ?? null),
  hoatDong: z.boolean().default(true),
  dong: z
    .array(
      z
        .object({
          loai: z.enum(['dich_vu', 'hang_hoa']),
          congThoId: maTuyChon,
          matHangId: maTuyChon,
          ten: z.string().trim().max(120).default(''),
          soLuong: soLuongDuong(),
          donGia: tien('Nhập đơn giá'),
        })
        .superRefine((d, nc) => {
          if (d.loai === 'hang_hoa' && !d.matHangId) nc.addIssue({ code: 'custom', path: ['matHangId'], message: 'Chọn mã hàng' });
          if (d.loai === 'dich_vu' && !d.congThoId && (d.ten ?? '').length < 5) nc.addIssue({ code: 'custom', path: ['congThoId'], message: 'Nhập tên công việc' });
        }, KIEM_LUON),
    )
    .min(1, 'Thêm ít nhất 1 dòng'),
});

// ---------- Quỹ
export const QtQuy = z
  .object({
    loai: z.enum(['tien_mat', 'ngan_hang'], { error: 'Chọn loại quỹ' }),
    ten: chu('Nhập tên quỹ', 2, 60),
    nganHang: chuTuyChon(60),
    soTaiKhoan,
    chuTaiKhoan: chuTuyChon(60).transform((s) => (s ? boDau(s).toUpperCase() : null)),
    soDuDau: tien('Nhập 0 nếu tài khoản mới mở', 'Không được âm'),
    tuNgay: ngay(),
  })
  .superRefine((d, nc) => canTaiKhoan(d, nc), KIEM_LUON);

function canTaiKhoan(d: { loai?: unknown; nganHang?: unknown; soTaiKhoan?: unknown; chuTaiKhoan?: unknown }, nc: z.RefinementCtx) {
  if (d.loai !== 'ngan_hang') return;
  if (!d.nganHang) nc.addIssue({ code: 'custom', path: ['nganHang'], message: 'Chọn ngân hàng' });
  if (!d.soTaiKhoan) nc.addIssue({ code: 'custom', path: ['soTaiKhoan'], message: 'Chỉ gồm chữ số' });
  if (!d.chuTaiKhoan) nc.addIssue({ code: 'custom', path: ['chuTaiKhoan'], message: 'Nhập tên để in trên mã QR' });
}

export const QtSuaQuy = z
  .object({ id: ma('Chọn quỹ'), loai: z.enum(['tien_mat', 'ngan_hang']), ten: chu('Nhập tên quỹ', 2, 60), nganHang: chuTuyChon(60), soTaiKhoan, chuTaiKhoan: chuTuyChon(60).transform((s) => (s ? boDau(s).toUpperCase() : null)), hoatDong: z.boolean() })
  .superRefine((d, nc) => canTaiKhoan(d, nc), KIEM_LUON);

export const CAU_SO_DU = {
  dinhDang: 'Nhập mật khẩu đúng 6 chữ số',
  khongKhop: 'Hai lần nhập mật khẩu 6 số không giống nhau',
  chuaDat: 'Chưa đặt mật khẩu 6 số. Chủ gara đặt ở Cài đặt.',
  saiMatKhau: 'Mật khẩu 6 số chưa đúng',
  saiMatKhauCu: 'Mật khẩu 6 số cũ chưa đúng',
  saiMatKhauDangNhap: 'Mật khẩu đăng nhập chủ gara chưa đúng',
  khongDoi: 'Số dư mới đang bằng số dư hiện tại',
} as const;

/** Câu báo khi chọn file Excel. */
export const CAU_EXCEL = {
  saiLoai: 'Chỉ nhận file Excel có đuôi .xlsx',
  xlsCu: 'File .xls đời cũ. Mở bằng Excel, bấm Lưu thành, chọn loại .xlsx rồi chọn lại.',
  hong: 'Không mở được file này. File bị hỏng hoặc có đặt mật khẩu.',
  trong: 'File không có dòng dữ liệu nào',
  nhieuDong: 'File có hơn 5.000 dòng. Chia nhỏ rồi nhập từng phần.',
  khongCoHang: 'Không thấy dòng hàng nào. File cần có cột Mã hàng và Tên hàng.',
  khongCoDem: 'Không thấy số đếm. File cần có cột Mã hàng và cột Số đếm được.',
  nhapThang: 'Nhập thẳng vào kho thì phải có mật khẩu này',
};

/** Câu báo khi đổi giờ xe vào và ngày thu tiền. */
export const CAU_DOI_NGAY = {
  nhuCu: 'Đang bằng ngày giờ cũ',
  dangOGara: (so: string) => `Lúc đó xe đang ở gara theo phiếu ${so}`,
  sauGioRa: (luc: string) => `Xe ra lúc ${luc}, giờ vào phải trước đó`,
  truocNhanCoc: (n: string) => `Tiền cọc nhận ngày ${dinhDangNgayNgan(n)}, ngày thu phải từ hôm đó trở đi`,
  sauKhiDung: (n: string) => `Tiền này đã dùng hoặc hoàn lại ngày ${dinhDangNgayNgan(n)}, ngày thu phải từ hôm đó trở về trước`,
  chiPhieuThu: 'Chỉ đổi ngày của phiếu thu tiền khách và thu khác.',
  nhapMatKhau: 'Đổi ngày giờ thì phải nhập mật khẩu này',
};

const matKhau6So = z
  .string({ error: CAU_SO_DU.dinhDang })
  .trim()
  .refine((s) => /^\d{6}$/.test(s), CAU_SO_DU.dinhDang);

export const QtDatMatKhauSoDu = z
  .object({
    matKhauCu: z.string().trim().nullish().transform((v) => v || null),
    matKhauDangNhap: z.string().nullish().transform((v) => v || null),
    matKhauMoi: matKhau6So,
    nhapLai: z.string({ error: 'Nhập lại mật khẩu 6 số' }).trim(),
  })
  .superRefine((d, nc) => {
    if (d.matKhauMoi && d.nhapLai !== d.matKhauMoi) nc.addIssue({ code: 'custom', path: ['nhapLai'], message: CAU_SO_DU.khongKhop });
  }, KIEM_LUON);

export const QtSuaSoDu = z.object({
  id: ma('Chọn quỹ'),
  soDuMoi: tien('Nhập số dư mới', 'Số dư không được âm'),
  lyDo: chu('Ghi rõ lý do sửa số dư, ít nhất 5 chữ cái', 5, 200),
  matKhau: matKhau6So,
});

export const QtChuyenQuy = z
  .object({
    tuQuyId: ma('Chọn quỹ chuyển đi'),
    denQuyId: ma('Chọn quỹ nhận tiền'),
    soTien: tienDuong('Số tiền phải lớn hơn 0'),
    phi: tien('Phí không được âm', 'Phí không được âm').nullish().transform((v) => v ?? 0),
    lyDo: chu('Nhập lý do chuyển', 5, 200),
  })
  .superRefine((d, nc) => {
    if (d.tuQuyId && d.tuQuyId === d.denQuyId) nc.addIssue({ code: 'custom', path: ['denQuyId'], message: 'Phải khác quỹ chuyển đi' });
  }, KIEM_LUON);

export const QtNhom = z
  .object({
    id: maTuyChon,
    ten: chu('Nhập tên nhóm', 2, 60),
    chieu: z.enum(['thu', 'chi'], { error: 'Chọn thu hay chi' }),
    mucBaoCao: z.enum(['chi_phi', 'thu_khac', 'khong'], { error: 'Chọn dòng báo cáo' }),
    viDu: chuTuyChon(200),
    hoatDong: z.boolean().default(true),
  })
  .superRefine((d, nc) => {
    if ((d.chieu === 'thu' && d.mucBaoCao === 'chi_phi') || (d.chieu === 'chi' && d.mucBaoCao === 'thu_khac')) nc.addIssue({ code: 'custom', path: ['mucBaoCao'], message: 'Chọn dòng báo cáo' });
  }, KIEM_LUON);

// ---------- Nợ cũ
export const QtNoDau = z
  .object({
    ben: z.enum(['khach', 'ncc'], { error: 'Chọn khách nợ gara hay gara nợ nhà cung cấp' }),
    khachId: maTuyChon,
    nccId: maTuyChon,
    soTien: tienDuong('Phải lớn hơn 0'),
    ngay: ngay(),
    hanTra: ngay('Ghi nợ phải có hạn trả'),
    xeId: maTuyChon,
    ghiChu: chuTuyChon(200),
  })
  .superRefine((d, nc) => {
    if (d.ben === 'ncc' ? !d.nccId : !d.khachId) nc.addIssue({ code: 'custom', path: [d.ben === 'ncc' ? 'nccId' : 'khachId'], message: d.ben === 'ncc' ? 'Chọn nhà cung cấp, hoặc thêm mới' : 'Chọn khách, hoặc thêm khách mới' });
    if (d.ngay && d.hanTra && d.hanTra < d.ngay) nc.addIssue({ code: 'custom', path: ['hanTra'], message: 'Trước ngày bắt đầu nợ' });
  }, KIEM_LUON);

export const LY_DO_HUY = ['Ghi nhầm số tiền', 'Ghi nhầm quỹ', 'Ghi trùng', 'Khách đổi ý', 'Khác'];
export const QtHuy = z.object({ id: ma('Chọn phiếu'), lyDo: chu('Chọn lý do hủy', 3, 200), ghiChu: chuTuyChon(300) });
export const QtNhap = z.object({ id: maTuyChon, loai: chu('Thiếu loại nháp', 2, 40), ten: chu('Thiếu tên nháp', 1, 200), duLieu: z.record(z.string(), z.unknown()) });
export const QtId = z.object({ id: ma('Chọn dòng cần làm') });
export const QtIdHoi = z.object({ id: z.coerce.number().int().positive() });
