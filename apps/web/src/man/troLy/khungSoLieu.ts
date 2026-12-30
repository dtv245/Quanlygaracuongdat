import type { DuLieuHam } from './kieu.ts';

/**
 * Biến kết quả nguyên vẹn của từng hàm tra sổ thành khung số liệu để vẽ. Tiền, số lượng đã được máy chủ viết sẵn thành chữ,
 * ở đây chỉ xếp chỗ, không cộng trừ gì.
 */
type O = string | number | boolean | null | undefined;
type DongDl = Record<string, unknown>;
export type CotSl = { o: string; ten: string; phai?: boolean; dam?: boolean };
export type BangSl = { ten?: string; cot: CotSl[]; dong: Record<string, string>[]; /** Số dòng thật trong sổ, khi hàm chỉ trả về một phần. */ tong: number };
export type KhungSl = { ten: string; bienSo?: string | null; phu?: string; so: { ten: string; gt: string; chinh?: boolean }[]; bang: BangSl[]; viec?: string[]; trong?: string; ghiChu?: string };

const chu = (v: unknown): string => (v === null || v === undefined || v === '' ? '' : v === true ? 'Có' : v === false ? 'Không' : String(v as O));
const lay = (d: unknown, o: string): unknown => o.split('.').reduce<unknown>((x, k) => (x && typeof x === 'object' ? (x as DongDl)[k] : undefined), d);
const ds = (v: unknown): DongDl[] => (Array.isArray(v) ? (v as DongDl[]) : []);
const cot = (...c: [o: string, ten: string, kieu?: 'phai' | 'dam'][]): CotSl[] => c.map(([o, ten, k]) => ({ o, ten, ...(k ? { phai: true } : {}), ...(k === 'dam' ? { dam: true } : {}) }));
const bang = (dong: DongDl[], c: CotSl[], them: { ten?: string; tong?: unknown } = {}): BangSl[] =>
  dong.length ? [{ ...(them.ten ? { ten: them.ten } : {}), cot: c, dong: dong.map((d) => Object.fromEntries(c.map((x) => [x.o, chu(lay(d, x.o))]))), tong: typeof them.tong === 'number' ? them.tong : dong.length }] : [];
const so = (kq: unknown, ...m: [o: string, ten: string, chinh?: true][]) => m.flatMap(([o, ten, chinh]) => { const gt = chu(lay(kq, o)); return gt ? [{ ten, gt, ...(chinh ? { chinh } : {}) }] : []; });

const NO = (nhan: string) => cot(['ten', nhan], ['bien_so', 'Biển số'], ['phieu', 'Phiếu'], ['han_tra', 'Hạn trả'], ['qua_han', 'Quá hạn'], ['con_no', 'Còn nợ', 'dam']);
const dongNo = (kq: unknown) => ds(lay(kq, 'dong')).map((d) => ({ ...d, qua_han: d.qua_han_ngay ? `${chu(d.qua_han_ngay)} ngày` : '' }));
const THANG2 = (nhan: string, o: string) => cot([o, nhan], ['thang_nay', 'Tháng này', 'dam'], ['thang_truoc', 'Tháng trước', 'phai'], ['tang_giam', 'Tăng giảm', 'phai']);

type Ve = (kq: unknown) => Omit<KhungSl, 'ten'> & { ten?: string };
const VE: Record<string, { ten: string; ve: Ve | ((kq: unknown) => (Omit<KhungSl, 'ten'> & { ten?: string })[]) }> = {
  khach_con_no: { ten: 'Khách còn nợ', ve: (kq) => ({ so: so(kq, ['tong_con_no', 'Tổng còn nợ', true], ['tong_qua_han', 'Quá hạn']), bang: bang(dongNo(kq), NO('Khách'), { tong: lay(kq, 'so_dong') }), trong: 'Không có khách nào còn nợ' }) },
  gara_no_nha_cung_cap: { ten: 'Gara nợ nhà cung cấp', ve: (kq) => ({ so: so(kq, ['tong_con_no', 'Tổng còn nợ', true], ['tong_qua_han', 'Quá hạn']), bang: bang(dongNo(kq), NO('Nhà cung cấp').filter((c) => c.o !== 'bien_so'), { tong: lay(kq, 'so_dong') }), trong: 'Gara không nợ nhà cung cấp nào' }) },
  doanh_thu: {
    ten: 'Doanh thu và dòng tiền',
    ve: (kq) => ({
      phu: `${chu(lay(kq, 'tu'))} đến ${chu(lay(kq, 'den'))}`, so: so(kq, ['doanh_thu', 'Doanh thu', true], ['tien_thu_vao', 'Tiền thu vào'], ['tien_chi_ra', 'Tiền chi ra'], ['so_don', 'Số đơn']),
      bang: bang([['Dịch vụ', 'dich_vu'], ['Phụ tùng', 'phu_tung'], ['Tổng quỹ cuối kỳ', 'cuoi_ky.tong_quy'], ['Khách còn nợ cuối kỳ', 'cuoi_ky.khach_con_no'], ['Gara nợ nhà cung cấp cuối kỳ', 'cuoi_ky.gara_no_nha_cung_cap']].map(([ten, o]) => ({ ten, tien: lay(kq, o as string) })), cot(['ten', 'Mục'], ['tien', 'Số tiền', 'dam'])),
    }),
  },
  don_ban: { ten: 'Đơn bán', ve: (kq) => ({ so: so(kq, ['tong_tien_don', 'Tổng tiền đơn', true], ['da_thu', 'Đã thu'], ['con_no', 'Còn nợ']), bang: bang(ds(lay(kq, 'dong')), cot(['don', 'Đơn'], ['ngay', 'Ngày'], ['khach', 'Khách'], ['bien_so', 'Biển số'], ['tong', 'Tổng', 'dam'], ['da_thu', 'Đã thu', 'phai'], ['con_no', 'Còn nợ', 'phai']), { tong: lay(kq, 'so_dong') }), trong: 'Không có đơn bán nào trong khoảng ngày này' }) },
  so_quy: { ten: 'Quỹ tiền', ve: (kq) => ({ so: so(kq, ['tong', 'Tổng quỹ', true]), bang: bang(ds(lay(kq, 'quy')), cot(['ten', 'Quỹ'], ['loai', 'Loại'], ['con', 'Đang có', 'dam'])), trong: 'Chưa khai quỹ tiền nào' }) },
  thu_chi: {
    ten: 'Phiếu thu chi',
    ve: (kq) => ({
      so: so(kq, ['tong_thu', 'Tổng thu', true], ['tong_chi', 'Tổng chi', true]),
      bang: [
        ...bang([...ds(lay(kq, 'thu_theo_nhom')).map((d) => ({ ...d, loai: 'Thu' })), ...ds(lay(kq, 'chi_theo_nhom')).map((d) => ({ ...d, loai: 'Chi' }))], cot(['loai', 'Loại'], ['nhom', 'Nhóm'], ['so_phieu', 'Số phiếu', 'phai'], ['tien', 'Số tiền', 'dam']), { ten: 'Theo nhóm' }),
        ...bang(ds(lay(kq, 'dong')), cot(['phieu', 'Phiếu'], ['ngay', 'Ngày'], ['nhom', 'Nhóm'], ['noi_dung', 'Nội dung'], ['quy', 'Quỹ'], ['tien', 'Số tiền', 'dam']), { ten: 'Từng phiếu', tong: lay(kq, 'so_dong') }),
      ],
      trong: 'Không có phiếu thu chi nào khớp',
    }),
  },
  ton_kho: { ten: 'Tồn kho', ve: (kq) => ({ so: [], bang: bang(ds(lay(kq, 'dong')).map((d) => ({ ...d, con_dvt: `${chu(d.con)} ${chu(d.don_vi).toLowerCase()}`, sap: d.sap_het ? 'Sắp hết' : '' })), cot(['ma', 'Mã'], ['ten', 'Tên hàng'], ['con_dvt', 'Còn', 'dam'], ['toi_thieu', 'Tối thiểu', 'phai'], ['sap', 'Tình trạng'], ['gia_ban', 'Giá bán', 'phai']), { tong: lay(kq, 'so_dong') }), trong: 'Không có món nào khớp trong kho' }) },
  lich_su_kho: {
    ten: 'Thẻ kho',
    ve: (kq) => (ds(lay(kq, 'mon')).length ? ds(lay(kq, 'mon')).map((m) => ({
      ten: `${chu(m.ma)}, ${chu(m.ten)}`, so: [{ ten: 'Đang còn', gt: `${chu(m.dang_con)} ${chu(m.don_vi).toLowerCase()}`, chinh: true }],
      bang: bang(ds(m.gan_nhat), cot(['ngay', 'Ngày'], ['phieu', 'Phiếu'], ['noi_dung', 'Nội dung'], ['nhap', 'Nhập', 'phai'], ['xuat', 'Xuất', 'phai'], ['con_lai', 'Còn lại', 'dam']), { tong: m.so_lan }), trong: 'Món này chưa nhập, xuất lần nào',
    })) : [{ so: [], bang: [], trong: 'Không có món nào khớp trong kho' }]),
  },
  bang_gia_cong: { ten: 'Bảng giá công', ve: (kq) => ({ so: [], bang: bang(ds(lay(kq, 'dong')), cot(['viec', 'Công việc'], ['nhom', 'Nhóm'], ['don_gia', 'Đơn giá', 'dam'], ['bao_hanh', 'Bảo hành']), { tong: lay(kq, 'so_dong') }), trong: 'Không có công việc nào khớp trong bảng giá' }) },
  xe_trong_gara: { ten: 'Xe trong gara', ve: (kq) => ({ so: so(kq, ['so_dong', 'Số xe', true]), bang: bang(ds(lay(kq, 'dong')), cot(['bien_so', 'Biển số'], ['xe', 'Xe'], ['khach', 'Khách'], ['vao_luc', 'Vào lúc'], ['dang_ra_tam', 'Đang ra tạm'], ['no_cu', 'Nợ cũ', 'phai']), { tong: lay(kq, 'so_dong') }), trong: 'Không có xe nào khớp trong gara' }) },
  bao_gia: { ten: 'Báo giá', ve: (kq) => ({ so: [], bang: bang(ds(lay(kq, 'dong')), cot(['bao_gia', 'Báo giá'], ['ngay', 'Ngày'], ['khach', 'Khách'], ['bien_so', 'Biển số'], ['tinh_trang', 'Tình trạng'], ['tong', 'Tổng', 'dam']), { tong: lay(kq, 'so_dong') }), viec: Array.isArray(lay(kq, 'can_nhac')) ? (lay(kq, 'can_nhac') as unknown[]).map(chu) : [], trong: 'Không có báo giá nào trong tháng này' }) },
  tim_xe_khach: {
    ten: 'Khách và xe',
    ve: (kq) => (ds(kq).length ? ds(kq).map((k) => ({
      ten: chu(k.khach), bienSo: chu(k.bien_so) || null, phu: [chu(k.xe), k.so_km ? `${Number(k.so_km).toLocaleString('vi-VN')} km` : ''].filter(Boolean).join(', '), so: [],
      bang: [...bang(ds(k.don), cot(['don', 'Đơn'], ['ngay', 'Ngày'], ['tong', 'Tổng', 'dam'], ['con_no', 'Còn nợ', 'phai'])), ...bang(ds(k.bao_gia), cot(['bao_gia', 'Báo giá'], ['ngay', 'Ngày'], ['tinh_trang', 'Tình trạng']))], trong: 'Chưa có đơn bán hay báo giá nào',
    })) : [{ so: [], bang: [], trong: 'Không tìm thấy khách hay xe nào khớp' }]),
  },
  cham_cong: { ten: 'Chấm công', ve: (kq) => ({ phu: chu(lay(kq, 'thang')), so: [], bang: bang(ds(lay(kq, 'nguoi')), cot(['ten', 'Nhân viên'], ['so_cong', 'Số công', 'dam'], ['ca_ngay', 'Cả ngày', 'phai'], ['nua_ngay', 'Nửa ngày', 'phai'], ['nghi', 'Nghỉ', 'phai'])), trong: 'Chưa có ai trong bảng công tháng này' }) },
  bang_luong: { ten: 'Bảng lương', ve: (kq) => ({ phu: chu(lay(kq, 'thang')), so: so(kq, ['tong_con_nhan', 'Tổng còn nhận', true], ['tong_da_ung', 'Đã ứng'], ['chua_tra.tien', 'Chưa trả']), bang: bang(ds(lay(kq, 'nguoi')), cot(['ten', 'Nhân viên'], ['so_cong', 'Số công', 'phai'], ['luong_theo_cong', 'Lương theo công', 'phai'], ['da_ung', 'Đã ứng', 'phai'], ['con_nhan', 'Còn nhận', 'dam'], ['da_tra_ngay', 'Đã trả ngày'])), trong: 'Chưa có ai trong bảng lương tháng này' }) },
  lai_lo: { ten: 'Báo cáo lãi lỗ', ve: (kq) => ({ phu: `${chu(lay(kq, 'thang'))}, so với ${chu(lay(kq, 'so_voi')).toLowerCase()}`, so: [], bang: bang(ds(lay(kq, 'dong')), THANG2('Mục', 'muc')) }) },
  bao_cao_thu_chi: { ten: 'Báo cáo thu chi', ve: (kq) => ({ phu: chu(lay(kq, 'thang')), so: so(kq, ['dau_ky', 'Đầu kỳ'], ['tong_thu', 'Tổng thu', true], ['tong_chi', 'Tổng chi', true], ['cuoi_ky', 'Cuối kỳ']), bang: [...bang(ds(lay(kq, 'thu')), THANG2('Thu theo nhóm', 'nhom')), ...bang(ds(lay(kq, 'chi')), THANG2('Chi theo nhóm', 'nhom'))], trong: 'Tháng này chưa có thu chi' }) },
  viec_can_lam: { ten: 'Việc cần làm', ve: (kq) => { const v = lay(kq, 'viec'); return { so: [], bang: [], viec: Array.isArray(v) ? v.map(chu) : [], trong: 'Không có việc nào đang nhắc' }; } },
};
/** Các hàm có khung riêng. Kiểm thử so với danh sách hàm của máy chủ để không hàm nào bị bỏ sót. */
export const HAM_CO_KHUNG = Object.keys(VE);

export function khungSoLieu(d: Pick<DuLieuHam, 'ten' | 'kq'>): KhungSl[] {
  const v = VE[d.ten];
  if (!v || !d.kq || typeof d.kq !== 'object') return [];
  const kq = v.ve(d.kq);
  const ghiChu = chu(lay(d.kq, 'ghi_chu'));
  return (Array.isArray(kq) ? kq : [kq]).map((k, i) => ({ ...k, ten: k.ten ?? v.ten, ...(ghiChu && !i ? { ghiChu } : {}) }));
}
