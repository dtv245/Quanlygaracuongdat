import { z } from 'zod';
import { boDau } from '../chu.ts';
import { choSoLe, type MucDonVi } from '../danhMuc.ts';
import { dinhDangNgay } from '../ngay.ts';
import { dinhDangTien } from '../tien.ts';
import { chiSo, chu, chuTuyChon, KIEM_LUON, ma, maTuyChon, ngay, tien, tienDuong } from './chung.ts';
import { laSoTron, soLuongDuong } from './danhMuc.ts';
import { CAU_LUONG, QtPhuCap } from './luong.ts';

export const CAU_MUA = {
  trungHoaDon: (so: string, phieu: string) => `Hóa đơn ${so} đã nhập ở phiếu ${phieu}`,
  trungDong: (ten: string, dong: number) => `${ten} đã có ở dòng ${dong}, gộp lại`,
  soTron: (dvt: string) => `Tính theo ${dvt.toLowerCase()}, nhập số tròn`,
  thieuGia: (lanTruoc: number) => `Nhập giá, lần trước ${dinhDangTien(lanTruoc)}`,
  truocNgayDat: (ngayDat: string) => `Trước ngày đặt ${dinhDangNgay(ngayDat)}`,
  nhanThua: (cho: string, dvt: string, thua: string) => `Chỉ đặt ${cho} ${dvt.toLowerCase()}. Trả lại ${thua}, hoặc sửa phiếu mua.`,
  quyThieu: (con: number) => `Còn ${dinhDangTien(con)}. Chọn quỹ khác.`,
  traNccThieu: (quy: string, con: number) => `${quy} còn ${dinhDangTien(con)}, không đủ`,
  thieuMaGd: 'Nhập mã giao dịch chuyển khoản',
  trungMaGd: (phieu: string) => `Mã này đã ghi ở phiếu ${phieu}`,
  conThieu: (n: number) => `Còn thiếu ${dinhDangTien(n)}`,
  chiaThua: (n: number) => `Chia thừa ${dinhDangTien(n)}`,
  chuaChia: (n: number) => `Còn ${dinhDangTien(n)} chưa chia`,
  hetNo: (con: number) => `Phiếu này chỉ còn nợ ${dinhDangTien(con)}`,
  nhieuHonNo: (con: number) => `Nhiều hơn số đang nợ ${dinhDangTien(con)}`,
  chiNhap: (sl: string, dvt: string) => `Phiếu này chỉ nhập ${sl} ${dvt.toLowerCase()}`,
  truocNgayNhap: (n: string) => `Trước ngày nhập hàng ${dinhDangNgay(n)}`,
  thieuNoiNhanTien: 'Chọn quỹ nhận lại tiền, hoặc giữ làm tiền trả trước',
  khoThieu: (con: string, thieu: string) => `Kho còn ${con}, thiếu ${thieu}`,
  khoGiu: (con: string, giu: string) => `Kho còn ${con}, đang giữ ${giu} cho xe khác`,
  chiXuat: (sl: string, dvt: string) => `Phiếu chỉ xuất ${sl} ${dvt.toLowerCase()}`,
  thapHonVon: (von: number, thieuSo0: boolean) => `Thấp hơn giá vốn ${dinhDangTien(von)}.${thieuSo0 ? ' Thiếu số 0?' : ''}`,
  tuHomNay: 'Chọn từ hôm nay trở đi',
  lechPhaiCoLyDo: 'Lệch thì phải ghi lý do',
  chuaDem: 'Chưa đếm. Hết hàng thì nhập 0.',
  gap10: 'Gấp 10 lần số trên sổ. Gõ thừa số 0?',
  khongCho: 'Báo giá này không chờ món này',
};

export const ngayTuyChon = z.string().nullish().transform((v) => v || null).pipe(z.union([z.null(), ngay()], { error: 'Không có ngày này' }));
export const tepIds = z.array(z.number().int().positive()).max(20, 'Tối đa 20 ảnh').default([]);
export const maGiaoDich = chuTuyChon(60).transform((s) => s?.toUpperCase().replace(/\s/g, '') || null);

/** Cách trả: id của quỹ, ghi nợ, hoặc dùng tiền đã trả trước cho nhà cung cấp. */
export const cachTra = z.union([z.number().int().positive(), z.enum(['ghi_no', 'tra_truoc'])], { error: 'Chọn cách trả' });
export type CachTra = z.output<typeof cachTra>;

// ---------- Phiếu mua
export const taoDongMua = (donVi?: readonly MucDonVi[]) =>
  z
    .object({
      matHangId: ma('Chọn mã hàng'),
      dvt: chu('Chọn đơn vị', 1, 20),
      soLuong: z.number({ error: 'Nhập số lượng' }).int('Nhập số lượng').max(1e10, 'Số lượng quá lớn'),
      donGia: tien('Nhập đơn giá'),
      giam: z.number({ error: 'Chỉ từ 0 đến 100%' }).int('Chỉ từ 0 đến 100%').min(0, 'Chỉ từ 0 đến 100%').max(10_000, 'Chỉ từ 0 đến 100%').nullish().transform((v) => v ?? 0),
      baoGiaId: maTuyChon,
    })
    .superRefine((d, nc) => {
      if (typeof d.soLuong !== 'number') return;
      const dvt = typeof d.dvt === 'string' ? d.dvt : '';
      const cau = d.soLuong <= 0 ? (dvt && choSoLe(dvt, donVi) ? 'Phải lớn hơn 0' : 'Phải từ 1 trở lên') : dvt && !choSoLe(dvt, donVi) && !laSoTron(d.soLuong) ? CAU_MUA.soTron(dvt) : null;
      if (cau) nc.addIssue({ code: 'custom', path: ['soLuong'], message: cau });
    }, KIEM_LUON);
export const DongMua = taoDongMua();

export const hanTraTuNgay = (d: { cachTra?: unknown; hanTra?: string | null; ngayHoaDon?: string | null; ngayDat?: string }, nc: z.RefinementCtx) => {
  if (d.cachTra !== 'ghi_no') return;
  if (!d.hanTra) nc.addIssue({ code: 'custom', path: ['hanTra'], message: 'Ghi nợ phải có hạn trả' });
  else if (d.ngayHoaDon && d.hanTra < d.ngayHoaDon) nc.addIssue({ code: 'custom', path: ['hanTra'], message: 'Hạn trả đang trước ngày hóa đơn' });
  else if (d.ngayDat && d.hanTra < d.ngayDat) nc.addIssue({ code: 'custom', path: ['hanTra'], message: 'Hạn trả đang trước ngày đặt' });
};

export const taoQtPhieuMua = (donVi?: readonly MucDonVi[]) =>
  z
    .object({
      id: maTuyChon,
      nhapId: maTuyChon,
      nccId: ma('Chọn nhà cung cấp, hoặc thêm mới'),
      ngayDat: ngay(),
      henGiao: ngay(),
      nguoiDatId: maTuyChon,
      kyHieu: chuTuyChon(20).transform((s) => s?.toUpperCase().replace(/\s/g, '') || null),
      soHoaDon: chuTuyChon(20),
      ngayHoaDon: ngayTuyChon,
      dong: z.array(taoDongMua(donVi)).min(1, 'Thêm ít nhất 1 mặt hàng'),
      cachTra,
      hanTra: ngayTuyChon,
      vanChuyen: tien('Nhập 0 nếu không có', 'Không được âm').nullish().transform((v) => v ?? 0),
      ghiChu: chuTuyChon(500),
      tepIds,
    })
    .superRefine((d, nc) => {
      if (d.ngayDat && d.henGiao && d.henGiao < d.ngayDat) nc.addIssue({ code: 'custom', path: ['henGiao'], message: `Phải từ ngày đặt ${dinhDangNgay(d.ngayDat)} trở đi` });
      if (d.soHoaDon && !d.ngayHoaDon) nc.addIssue({ code: 'custom', path: ['ngayHoaDon'], message: 'Nhập ngày hóa đơn' });
      if (d.kyHieu && !d.soHoaDon) nc.addIssue({ code: 'custom', path: ['soHoaDon'], message: 'Nhập số hóa đơn' });
      hanTraTuNgay(d, nc);
    }, KIEM_LUON);
export const QtPhieuMua = taoQtPhieuMua();

/** Hàng mua lẻ, đã cầm trên tay: vừa tạo phiếu vừa nhập kho. */
export const taoQtNhapNhanh = (donVi?: readonly MucDonVi[]) =>
  z
    .object({
      nhapId: maTuyChon,
      nccId: ma('Chọn nhà cung cấp, hoặc thêm mới'),
      ngayDat: ngay(),
      cachTra,
      hanTra: ngayTuyChon,
      maGiaoDich,
      dong: z.array(taoDongMua(donVi)).min(1, 'Thêm ít nhất 1 mặt hàng'),
      tepIds,
    })
    .superRefine(hanTraTuNgay, KIEM_LUON);
export const QtNhapNhanh = taoQtNhapNhanh();

// ---------- Nhận hàng
export const QtNhanHang = z.object({
  phieuMuaId: ma('Chọn phiếu mua'),
  nhapId: maTuyChon,
  ngay: ngay(),
  nguoiNhanId: ma('Chọn người đã đếm hàng'),
  nguoiGiao: chuTuyChon(60),
  xuLyLoi: z.enum(['doi', 'tra']).default('doi'),
  dong: z
    .array(
      z
        .object({
          dongId: ma('Chọn mã hàng'),
          thucNhan: z.number({ error: 'Nhập số thực nhận' }).int('Nhập số thực nhận').min(0, 'Không nhập số âm').max(1e10, 'Số lượng quá lớn'),
          loi: z.number().int().min(0, 'Không nhập số âm').nullish().transform((v) => v ?? 0),
          loiGi: chuTuyChon(120),
          donGia: tien('Nhập đơn giá'),
        })
        .superRefine((d, nc) => {
          if (typeof d.loi !== 'number' || d.loi <= 0) return;
          if (typeof d.thucNhan === 'number' && d.loi > d.thucNhan) nc.addIssue({ code: 'custom', path: ['loi'], message: 'Nhiều hơn số thực nhận' });
          if (!d.loiGi) nc.addIssue({ code: 'custom', path: ['loiGi'], message: 'Ghi lỗi để đổi hàng với nhà cung cấp' });
        }, KIEM_LUON),
    )
    .min(1),
  tra: z
    .object({ kieu: z.enum(['tra_ngay', 'mot_phan', 'ghi_no'], { error: 'Chọn cách trả' }), cach: cachTra.nullish(), soTien: z.number().int().nullish(), maGiaoDich, hanTra: ngayTuyChon })
    .superRefine((d, nc) => {
      if (d.kieu !== 'ghi_no' && (!d.cach || d.cach === 'ghi_no')) nc.addIssue({ code: 'custom', path: ['cach'], message: 'Chọn cách trả' });
      if (d.kieu === 'mot_phan' && !(typeof d.soTien === 'number' && d.soTien > 0)) nc.addIssue({ code: 'custom', path: ['soTien'], message: 'Số tiền phải lớn hơn 0' });
      if (d.kieu !== 'tra_ngay' && !d.hanTra) nc.addIssue({ code: 'custom', path: ['hanTra'], message: 'Ghi nợ phải có hạn trả' });
    }, KIEM_LUON),
  tepIds,
});

// ---------- Trả tiền
export const QtTraPhieuMua = z.object({
  phieuMuaId: ma('Chọn phiếu mua'),
  dong: z
    .array(
      z.object({ cach: cachTra, soTien: tienDuong(), maGiaoDich, hanTra: ngayTuyChon }).superRefine((d, nc) => {
        if (d.cach === 'ghi_no' && !d.hanTra) nc.addIssue({ code: 'custom', path: ['hanTra'], message: 'Ghi nợ phải có hạn trả' });
      }, KIEM_LUON),
    )
    .min(1, 'Chọn cách trả'),
});

export const QtTraNcc = z.object({
  nccId: ma('Chọn nhà cung cấp, hoặc thêm mới'),
  soTien: tienDuong(),
  quyId: ma('Chọn quỹ trả tiền'),
  ngay: ngay(),
  maGiaoDich,
  chia: z.array(z.object({ khoanId: ma('Chọn phiếu'), soTien: z.number().int().min(0, 'Không nhập số âm').nullish().transform((v) => v ?? 0) })),
  tepIds,
});

// ---------- Trả hàng, hủy phiếu
export const LY_DO_TRA_NCC = ['Hàng lỗi', 'Sai mã', 'Giao thừa', 'Khác'];
export const CACH_TRA_NCC = { doi: 'Đổi hàng', tru_no: 'Trừ vào nợ', nhan_tien: 'Nhận lại tiền' } as const;
export const QtTraHangNcc = z
  .object({
    phieuMuaId: ma('Chọn phiếu mua'),
    dongId: ma('Chọn hàng cần trả'),
    soLuong: soLuongDuong(),
    lyDo: chu('Chọn lý do trả', 2, 120),
    ghiChu: chuTuyChon(200),
    cachXuLy: z.enum(['doi', 'tru_no', 'nhan_tien'], { error: 'Chọn đổi hàng, trừ nợ hoặc nhận lại tiền' }),
    quyId: maTuyChon,
    ngay: ngay(),
    tepIds,
  })
  .superRefine((d, nc) => {
    if (d.cachXuLy === 'nhan_tien' && !d.quyId) nc.addIssue({ code: 'custom', path: ['quyId'], message: 'Chọn quỹ nhận tiền' });
  }, KIEM_LUON);

export const LY_DO_HUY_MUA = ['Nhập nhầm nhà cung cấp', 'Nhập nhầm hàng, giá', 'Nhập trùng', 'Không mua nữa', 'Khác'];
export const QtHuyPhieuMua = z.object({
  id: ma('Chọn phiếu mua'),
  lyDo: chu('Chọn lý do hủy', 3, 200),
  tienDaTra: z.union([z.number().int().positive(), z.literal('tra_truoc')]).nullish().transform((v) => v ?? null),
  ghiChu: chuTuyChon(300),
});

// ---------- Kho nội bộ
/** "chung", "xe:12" hoặc "bg:142" */
export const dungCho = z.string({ error: 'Chọn xe, hoặc chọn Dùng chung' }).regex(/^(chung|(xe|bg):\d+)$/, 'Chọn xe, hoặc chọn Dùng chung');
export const QtXuatKho = z.object({
  nguoiNhanId: ma('Chọn người nhận'),
  dungCho,
  ngay: ngay(),
  ghiChu: chuTuyChon(200),
  dong: z.array(z.object({ matHangId: ma('Chọn mặt hàng'), soLuong: soLuongDuong('Nhập số lớn hơn 0, hoặc xóa dòng') })).min(1, 'Thêm ít nhất 1 mặt hàng'),
});

export const TINH_TRANG_TRA = { dung_duoc: 'Còn dùng được', hong: 'Đã hỏng' } as const;
export const QtTraXuong = z.object({
  xuatKhoId: ma('Chọn phiếu xuất'),
  dongId: ma('Chọn món trả lại'),
  soLuong: soLuongDuong(),
  tinhTrang: z.enum(['dung_duoc', 'hong'], { error: 'Chọn còn dùng được hay đã hỏng' }),
  nguoiTraId: ma('Chọn người trả'),
});

export const QtChuyenKho = z
  .object({
    tuKho: z.enum(['phu_tung', 'son_go'], { error: 'Chọn kho chuyển đi' }),
    denKho: z.enum(['phu_tung', 'son_go'], { error: 'Chọn kho' }),
    matHangId: ma('Chọn mặt hàng'),
    soLuong: soLuongDuong(),
    nguoiChuyenId: ma('Chọn người chuyển'),
    ghiChu: chuTuyChon(200),
  })
  .superRefine((d, nc) => {
    if (d.tuKho && d.tuKho === d.denKho) nc.addIssue({ code: 'custom', path: ['denKho'], message: 'Phải khác kho chuyển đi' });
  }, KIEM_LUON);

export const QtGiaBan = z.object({ matHangId: ma('Chọn mặt hàng'), giaMoi: tienDuong('Phải lớn hơn 0'), tuNgay: ngay(CAU_MUA.tuHomNay), lyDo: chuTuyChon(200) });

// ---------- Kiểm kê
export const QtKiemKe = z
  .object({
    kho: z.enum(['ca_hai', 'phu_tung', 'son_go'], { error: 'Chọn kho' }),
    demGi: z.enum(['tat_ca', 'chon']).default('tat_ca'),
    hang: z.array(z.number().int().positive()).default([]),
    ngay: ngay(),
    nguoiDemId: ma('Chọn người đếm'),
    anSo: z.boolean({ error: 'Chọn ẩn hoặc hiện' }),
  })
  .superRefine((d, nc) => {
    if (d.demGi === 'chon' && !d.hang?.length) nc.addIssue({ code: 'custom', path: ['hang'], message: 'Chọn ít nhất 1 món' });
  }, KIEM_LUON);
export const QtDem = z.object({
  id: ma('Chọn đợt kiểm kê'),
  dong: z.array(z.object({ id: ma('Chọn mặt hàng'), demDuoc: z.number().int().min(0, 'Không nhập số âm').max(1e10, 'Số lượng quá lớn').nullish().transform((v) => v ?? null), lyDo: chuTuyChon(200) })),
});

// ---------- Nhân viên
export const NHAN_LUONG_QUA = { tien_mat: 'Tiền mặt', chuyen_khoan: 'Chuyển khoản' } as const;
export const VI_TRI = ['Thợ gò', 'Thợ sơn', 'Thợ máy', 'Thợ điện', 'Thợ phụ', 'Kế toán'];
export const QtNhanVien = z.object({
  id: maTuyChon,
  ten: chu('Nhập tên nhân viên', 2, 80),
  dienThoai: z.string().nullish().transform((s) => chiSo(s ?? '') || null).refine((s) => s === null || /^0\d{9}$/.test(s), 'Thiếu số, cần đủ 10 số'),
  viTri: chuTuyChon(60),
  ngayVao: ngayTuyChon,
  luongThang: tien('Nhập lương tháng', 'Không được âm'),
  nhanQua: z.enum(['tien_mat', 'chuyen_khoan']).default('tien_mat'),
  /** Không gửi lên thì giữ nguyên phụ cấp đang có. */
  phuCap: z
    .array(QtPhuCap)
    .max(20, 'Tối đa 20 khoản')
    .superRefine((ds, nc) => ds.forEach((k, i) => {
      if (k?.ten && ds.findIndex((x) => boDau(String(x?.ten ?? '')) === boDau(k.ten)) !== i) nc.addIssue({ code: 'custom', path: [i, 'ten'], message: CAU_LUONG.trungKhoan(k.ten) });
    }), KIEM_LUON)
    .optional(),
});
