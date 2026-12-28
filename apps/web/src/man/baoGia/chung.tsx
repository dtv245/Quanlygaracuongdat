import {
  type AiTra, type CachXacNhan, CAU_BAN, dinhDangSo, dinhDangSoLuong, giaSauGiam, lechGia, type LoaiDong, TEN_AI_TRA, TEN_LOAI_DONG, tienDongBan, TRANG_THAI_BG, type TrangThaiBg, type TrangThaiDon, type TrangThaiViec,
} from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { AutoComplete, Tag } from 'antd';
import { z } from 'zod';
import { lay, type Tep } from '../../chung/api.ts';
import { BangNhap } from '../../chung/bangNhap.tsx';
import { type BieuMau, O } from '../../chung/bieuMau.tsx';
import { OChonHang } from '../../chung/chonHang.tsx';
import { type CongTho, type DanhMuc, type DongGoi, type Khach, type MatHang, tuBang, tuDs, type Xe } from '../../chung/danhMuc.ts';

export type LoaiKhachBan = 'le' | 'cong_ty' | 'bao_hiem';
export type BaoGiaTom = {
  id: number; so: string; ngay: string; xeId: number; bienSo: string; dongXe: string; namSx: number | null; khach: string; dienThoai: string | null; nguoiTra: string; loaiKhach: LoaiKhachBan; tong: number; trangThai: TrangThaiBg; ban: number;
  guiLuc: number | null; hieuLuc: string; henXong: string; hetHan: boolean; phatSinhCho: boolean; coc: number; thieu: number; don: { id: number; so: string } | null; tiepNhanId: number | null;
};
export type DongBg = {
  id: number; banId: number; gocId: number | null; loai: LoaiDong; congThoId: number | null; matHangId: number | null; ten: string; dvt: string; soLuong: number; donGia: number; giam: number; aiTra: AiTra; thoId: number | null; baoHanhThang: number; ghiChuTho: string | null;
  dongY: boolean | null; lyDoBo: string | null; ma: string | null; giaVon: number | null; hang: { ton: number; giuXeKhac: number; dungDuoc: number } | null;
};
type TienBan = { congTho: number; phuTung: number; tienHang: number; chietKhau: number; tong: number };
export type BanBg = {
  id: number; loai: 'chinh' | 'phat_sinh'; ban: number; trangThai: 'nhap' | 'cho_duyet' | 'da_duyet' | 'tu_choi' | 'thay_the'; chietKhau: number; lyDo: string | null; ghiChuKhach: string | null; guiLuc: number | null; traLoiLuc: number | null; cach: CachXacNhan | null; nguoiDongY: string | null;
  moTa: string | null; henXong: string | null; luc: number; dong: DongBg[]; tien: TienBan; nguoiPhatHien: string | null; tep: Tep[];
};
export type NhatKyDong = { id: number; luc: number; nguoi: string; viec: string; truocSau: string | null; lyDo: string | null };
export type ViecXem = { id: number; xeId: number; bienSo: string; dongXe: string; baoGiaId: number | null; baoGiaDongId: number | null; baoGia: string | null; viec: string; ghiChu: string | null; thoId: number | null; tho: string | null; henXong: string | null; trangThai: TrangThaiViec; xongLuc: number | null };
export type Coc = { id: number; khoanId: number; khiBo: 'tra_het' | 'tru_phu_tung' | 'khong_tra' | null; phieuId: number; so: string; ngay: string; soTien: number; trangThai: string; con: number };
export type HangThieu = { matHangId: number; can: number; con: number; thieu: number; ma: string; ten: string; dvt: string; ncc: { nccId: number; donGia: number } | null };
export type ChiTietBg = Omit<BaoGiaTom, 'thieu'> & {
  baoGia: { id: number; so: string; ngay: string; tiepNhanId: number | null; xeId: number; khachId: number; loaiKhach: LoaiKhachBan; soKm: number; hieuLuc: string; henXong: string; ghiChuNoiBo: string | null; nhacKm: number | null; trangThai: string; lyDoTuChoi: string | null; luc: number; huyLuc: number | null; huyNguoi: string | null; huyLyDo: string | null };
  xe: Xe; chuXe: Khach; hoSo: { congTyId: number; soHoSo: string; mucTuTra: number; giamDinh: string | null; dienThoaiGiamDinh: string | null; congTy: string; dienThoaiCongTy: string | null } | null; nguoiLap: string; cacBan: BanBg[];
  tien: TienBan & { chia: ChiaTien | null }; tep: { hong: Tep[]; baoLanh: Tep[]; dongY: Tep[] }; viec: ViecXem[]; hangThieu: HangThieu[]; cacCoc: Coc[];
  donBan: { id: number; so: string; trangThai: TrangThaiDon } | null; donCu: { id: number; so: string }[]; tiepNhan: { id: number; so: string; trangThai: string } | null; hanMoi: string; nhatKy: NhatKyDong[];
};
export type ChiaTien = { tong: number; khongTra: number; phanBaoHiem: number; tuTra: number; baoHiem: number; khach: number };

export const useBaoGia = (id: number | string | null | undefined) => useQuery({ queryKey: ['bao-gia', 'chi-tiet', String(id)], queryFn: () => lay<ChiTietBg>(`/bao-gia/chi-tiet?id=${id}`), enabled: Boolean(id) });
/** Bản chính đang dùng: bản mới nhất chưa bị thay. */
export const banChinh = (d: ChiTietBg): BanBg => d.cacBan.filter((b) => b.loai === 'chinh').toSorted((a, b) => b.ban - a.ban)[0] as BanBg;
export const banCho = (d: ChiTietBg): BanBg | undefined => d.cacBan.find((b) => b.loai === 'phat_sinh' && (b.trangThai === 'nhap' || b.trangThai === 'cho_duyet'));
/** Mọi hạng mục khách đã duyệt, kể cả phần phát sinh. */
export const dongDuyet = (d: ChiTietBg): DongBg[] => d.cacBan.filter((b) => b.trangThai === 'da_duyet').flatMap((b) => b.dong.filter((x) => x.dongY));

const MAU_BG: Record<TrangThaiBg, string> = { nhap: 'default', cho_duyet: 'gold', da_duyet: 'cyan', cho_hang: 'orange', dang_lam: 'blue', cho_thu: 'purple', da_xong: 'green', tu_choi: 'red', da_huy: 'default' };
export const TheBg = ({ t }: { t: TrangThaiBg }) => <Tag color={MAU_BG[t]} style={{ margin: 0 }}>{TRANG_THAI_BG[t]}</Tag>;
const MAU_DON: Record<TrangThaiDon, string> = { cho_thu: 'gold', con_no: 'orange', thu_du: 'green', da_huy: 'default' };
export const TheDon = ({ t, ten }: { t: TrangThaiDon; ten: string }) => <Tag color={MAU_DON[t]} style={{ margin: 0 }}>{ten}</Tag>;

// ---------- Bảng hạng mục đang nhập
export type DongForm = {
  gocId?: number | null; loai: LoaiDong; congThoId: number | null; matHangId: number | null; ten: string; dvt: string | null; soLuong: number | null; donGia: number | null; giam: number | null; aiTra: AiTra | null; thoId: number | null; baoHanhThang: number | null; ghiChuTho: string | null;
};
const TRONG = { gocId: null, congThoId: null, matHangId: null, ten: '', giam: 0, aiTra: null, thoId: null, baoHanhThang: 0, ghiChuTho: null, soLuong: 1000 } as const;
export const dongCong = (c: Partial<CongTho>, tc: Partial<DongForm> = {}): DongForm => ({ ...TRONG, loai: 'dich_vu', congThoId: c.id ?? null, ten: c.ten ?? '', dvt: 'Lần', donGia: c.donGia ?? null, baoHanhThang: c.baoHanhThang ?? 0, ...tc });
export const dongHang = (m: MatHang, tc: Partial<DongForm> = {}): DongForm => ({ ...TRONG, loai: 'hang_hoa', matHangId: m.id, ten: m.ten, dvt: m.dvt, donGia: m.giaBan || null, ...tc });
export const dongGoi = (dm: DanhMuc, g: DongGoi): DongForm | null => {
  if (g.loai === 'hang_hoa') {
    const m = dm.matHang.find((x) => x.id === g.matHangId);
    return m ? dongHang(m, { soLuong: g.soLuong, donGia: g.donGia || m.giaBan || null }) : null;
  }
  const c = dm.congTho.find((x) => x.id === g.congThoId);
  return dongCong(c ?? { ten: g.ten }, { soLuong: g.soLuong, donGia: g.donGia || c?.donGia || null });
};
export const dongCu = (d: DongBg): DongForm => ({ gocId: d.id, loai: d.loai, congThoId: d.congThoId, matHangId: d.matHangId, ten: d.ten, dvt: d.dvt, soLuong: d.soLuong, donGia: d.donGia, giam: d.giam, aiTra: d.aiTra, thoId: d.thoId, baoHanhThang: d.baoHanhThang, ghiChuTho: d.ghiChuTho });

/** Dòng trống hoàn toàn ở cuối bảng thì tự bỏ qua. */
const trong = (d: DongForm) => !d.ten.trim() && !d.matHangId && !d.donGia;
export const boDongTrong = (ds: DongForm[]): DongForm[] => ds.slice(0, ds.findLastIndex((d) => !trong(d)) + 1);
export const boTrongTruoc = <S extends z.ZodType>(schema: S): S => z.preprocess((v) => ({ ...(v as object), dong: boDongTrong((v as { dong: DongForm[] }).dong) }), schema) as unknown as S;

export const tienDong = (d: DongForm | undefined): number =>
  d && d.soLuong !== null && d.donGia !== null && d.soLuong > 0 && d.donGia >= 0 && (d.giam ?? 0) >= 0 && (d.giam ?? 0) <= 10_000 ? tienDongBan({ loai: d.loai, soLuong: d.soLuong, donGia: d.donGia, giam: d.giam ?? 0 }) : 0;
/** Các dòng đủ số để tính tổng. */
export const dongTinh = (ds: DongForm[]) => ds.filter((d) => tienDong(d) > 0).map((d) => ({ loai: d.loai, soLuong: d.soLuong as number, donGia: d.donGia as number, giam: d.giam ?? 0, aiTra: d.aiTra ?? ('khach' as const) }));

type GiaTruoc = { congThoId: number | null; matHangId: number | null; donGia: number }[];
export const useGiaTruoc = () => useQuery({ queryKey: ['bao-gia', 'gia-truoc'], queryFn: () => lay<GiaTruoc>('/bao-gia/gia-truoc'), staleTime: 60_000 }).data ?? [];
/** Giá lần báo gần nhất. Chưa báo lần nào thì lấy giá trong danh mục. */
export const giaTruoc = (dm: DanhMuc, gia: GiaTruoc, d: Pick<DongForm, 'congThoId' | 'matHangId'>): number | null =>
  d.matHangId ? (gia.find((g) => g.matHangId === d.matHangId)?.donGia ?? (dm.matHang.find((m) => m.id === d.matHangId)?.giaBan || null)) : d.congThoId ? (gia.find((g) => g.congThoId === d.congThoId)?.donGia ?? (dm.congTho.find((c) => c.id === d.congThoId)?.donGia || null)) : null;

export const loiGia = (dm: DanhMuc, gia: GiaTruoc, ds: DongForm[]): Record<string, string | undefined> =>
  Object.fromEntries(ds.map((d, i) => [`dong.${i}.donGia`, trong(d) || d.donGia ? undefined : CAU_BAN.thieuGia(giaTruoc(dm, gia, d))]));
export const cauLech = (dm: DanhMuc, moi: number, truoc: number | null) => (truoc ? lechGia(moi, truoc, dm.quyTac.lechGiaNhap)?.cau.replace(/^(Lần trước [\d.]+)\./, '$1 đ.') : undefined);
/** Bán dưới giá vốn, hoặc giá công lệch xa lần trước. */
export const canhBaoGiaBan = (dm: DanhMuc, gia: GiaTruoc, ds: DongForm[], chietKhau: number): Record<string, string | undefined> =>
  Object.fromEntries(ds.map((d, i) => {
    const m = d.matHangId ? dm.matHang.find((x) => x.id === d.matHangId) : undefined;
    if (!d.donGia) return [`dong.${i}.donGia`, undefined];
    if (m && giaSauGiam(d.donGia, d.giam ?? 0, chietKhau) < m.giaVon) return [`dong.${i}.donGia`, CAU_BAN.duoiVon(m.giaVon)];
    return [`dong.${i}.donGia`, cauLech(dm, d.donGia, giaTruoc(dm, gia, d))];
  }));
/** Các dòng đang có lỗi, để nói vì sao tổng chưa đúng. */
export const dongSai = (f: BieuMau, ds: unknown[]) => ds.map((_, i) => i).filter((i) => Object.keys(f.loi).some((o) => o.startsWith(`dong.${i}.`) && !o.endsWith('.aiTra')));
export const cauDongSai = (sai: number[]) => `Tổng chưa đúng vì ${sai.map((i) => `dòng ${i + 1}`).join(' và ')} đang sai. Sửa xong phần mềm tính lại.`;

const sl = dinhDangSoLuong;
export function hangThe(m: MatHang, can: number): { tot?: string; canhBao?: string } {
  const con = Math.max(0, m.ton - m.giu);
  const giu = m.giu > 0 ? `, giữ cho xe khác ${sl(m.giu)}` : '';
  if (can <= con) return { tot: `Kho còn ${sl(con)}${giu}, đủ` };
  return { canhBao: con <= 0 ? `Hết hàng${giu}. Vẫn báo giá được, cần mua thêm.` : `Kho còn ${sl(con)}${giu}, thiếu ${sl(can - con)}. Vẫn báo giá được.` };
}

/** Bảng công thợ và phụ tùng của báo giá, phát sinh. */
export function BangHangMuc({ f, dm, baoHiem = false, banLe }: { f: BieuMau; dm: DanhMuc; baoHiem?: boolean; /** Bán lẻ trừ kho ngay, không có cột giảm giá. */ banLe?: boolean }) {
  const ds = f.gt.dong as DongForm[];
  const o = (i: number, cot: string, ten: string) => ({ f, o: `dong.${i}.${cot}`, nhan: `Dòng ${i + 1}, ${ten}`, anNhan: true });
  const dat = (i: number, doi: Partial<DongForm>) => f.datO(`dong.${i}`, { ...ds[i], ...doi });
  const hang = (i: number) => dm.matHang.find((m) => m.id === ds[i]?.matHangId);
  const cong = dm.congTho.filter((c) => c.hoatDong);
  return (
    <BangNhap f={f} anNut toiThieu={0} dongMoi={() => dongCong({})}
      cot={[
        { ten: 'Loại', rong: 120, o: (i) => <O {...o(i, 'loai', 'loại')} kieu="chon" luaChon={tuBang(TEN_LOAI_DONG)} khiDoi={(v) => dat(i, { ...dongCong({}), loai: v, dvt: v === 'dich_vu' ? 'Lần' : null, aiTra: ds[i]?.aiTra ?? null })} /> },
        {
          ten: 'Việc hoặc hàng', rong: 260,
          o: (i) => {
            const d = ds[i];
            const m = hang(i);
            if (d?.loai === 'hang_hoa') return <OChonHang {...o(i, 'matHangId', 'mặt hàng')} ds={dm.matHang} khiDoi={(x) => x && f.datO(`dong.${i}`, dongHang(x, { aiTra: d.aiTra, gocId: d.gocId ?? null, soLuong: d.soLuong ?? 1000 }))} {...(m && !banLe ? hangThe(m, d.soLuong ?? 0) : {})} />;
            const c = cong.find((x) => x.id === d?.congThoId);
            return (
              <O {...o(i, 'ten', 'tên việc')} goiY={c && `Trong danh mục công${c.baoHanhThang ? `, bảo hành ${c.baoHanhThang} tháng` : ''}`}
                con={(p) => (
                  <AutoComplete id={p.id} aria-label={`Dòng ${i + 1}, tên việc`} style={{ width: '100%' }} status={p.status} value={p.value ?? ''} placeholder="Chưa nhập" onBlur={p.onBlur}
                    options={cong.map((x) => ({ value: x.ten, label: `${x.ten}, ${dinhDangSo(x.donGia)} đ` }))} showSearch={{ filterOption: (tim, x) => String(x?.value).toLowerCase().includes(tim.toLowerCase()) }}
                    onChange={(v) => {
                      const x = cong.find((y) => y.ten === v);
                      dat(i, x ? { ten: x.ten, congThoId: x.id, donGia: x.donGia, baoHanhThang: x.baoHanhThang } : { ten: v ?? '', congThoId: null });
                    }} />
                )} />
            );
          },
        },
        { ten: 'ĐVT', rong: 86, o: (i) => (ds[i]?.loai === 'hang_hoa' ? hang(i)?.dvt : <O {...o(i, 'dvt', 'đơn vị')} kieu="chon" cho="" luaChon={tuDs(['Lần', 'Cái', 'Bộ', 'Giờ'])} />) },
        { ten: 'SL', rong: 86, phai: true, o: (i) => { const m = banLe ? hang(i) : undefined; return <O {...o(i, 'soLuong', 'số lượng')} kieu="sl" goiY={m && `Kho còn ${sl(Math.max(0, m.ton - m.giu))}`} />; } },
        { ten: 'Đơn giá', rong: 140, phai: true, o: (i) => <O {...o(i, 'donGia', 'đơn giá')} kieu="tien" hauTo="" /> },
        ...(banLe ? [] : [{ ten: 'Giảm', rong: 80, phai: true, o: (i: number) => <O {...o(i, 'giam', 'giảm giá')} kieu="pt" /> }]),
        { ten: 'Thành tiền', rong: 105, phai: true, o: (i) => <b>{dinhDangSo(tienDong(ds[i]))}</b> },
        ...(baoHiem ? [{ ten: 'Ai trả', rong: 120, o: (i: number) => <O {...o(i, 'aiTra', 'ai trả')} kieu="chon" luaChon={tuBang(TEN_AI_TRA)} /> }] : []),
      ]} />
  );
}
