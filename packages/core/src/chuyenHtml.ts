import { chuanBienSo, DON_VI } from './danhMuc.ts';
import { boDau } from './chu.ts';
import { gonTenHang } from './hoaDon.ts';
import { laNgay } from './ngay.ts';
import { dinhDangSoLuong, dinhDangTien, HE_SO_SL } from './tien.ts';

/** Cách xử lý một dòng lỗi của file cũ, người dùng chọn ngay trên màn. */
export const CACH_SUA_HTML = { bo: 'Bỏ dòng này', giu: 'Giữ dòng này, bỏ dòng trước', cong: 'Cộng hai dòng làm một', tao: 'Tạo mã này trong kho', doi: 'Đổi sang mã mới' } as const;
export type CachSuaHtml = keyof typeof CACH_SUA_HTML;
export type SuaHtml = Record<string, CachSuaHtml>;
export type LoiHtml = { khoa: string; cau: string; cach: CachSuaHtml[] };
export type MucHtml = { ma: 'quy' | 'kho' | 'ban' | 'mua' | 'no' | 'nhan_vien' | 'bao_gia'; ten: string; soDong: number; docDuoc: number; loi: LoiHtml[] };
export type PhieuCu = { loai: 'quy' | 'mua' | 'ban' | 'bao_gia'; so: string; ngay: string | null; doiTuong: string; noiDung: string; soTien: number; thanhToan: string; chiTiet: string[] };
export type NoHtml = { so: string; ngay: string | null; ten: string; bienSo: string | null; laBaoHiem: boolean; soTien: number; noiDung: string };
export type HangHtml = { ma: string; maCu: string; ten: string; kho: 'phu_tung' | 'son_go'; dvt: string; ton: number; giaVon: number; giaBan: number | null };
export type KetQuaHtml = {
  muc: MucHtml[];
  quy: { ten: string; loai: 'tien_mat' | 'ngan_hang'; soDu: number }[];
  hang: HangHtml[];
  phaiThu: NoHtml[];
  phaiTra: NoHtml[];
  ncc: string[];
  xe: { bienSo: string; dongXe: string; ten: string }[];
  nhanVien: { ten: string; viTri: string | null; dienThoai: string | null; tamUng: number }[];
  phieu: PhieuCu[];
};

type Dong = Record<string, unknown>;
const chu = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const so = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null);
const ngayCua = (v: unknown): string | null => { const n = chu(v).slice(0, 10); return laNgay(n) ? n : null; };
const ds = (v: unknown): Dong[] => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? (x as Dong) : {})) : []);
const khoCua = (v: unknown): HangHtml['kho'] => (/son/.test(boDau(chu(v))) ? 'son_go' : 'phu_tung');
const dvtCua = (v: unknown): string => Object.keys(DON_VI).find((d) => boDau(d) === boDau(chu(v))) ?? (chu(v).slice(0, 20) || 'Cái');
const HONG = 'Sửa ở bản cũ rồi sao lưu lại.';

/** "89A-345.67 (A. Thắng)", "A. Thắng (89A-345.67)" hoặc chỉ có tên: tách tên và biển số. */
export function tachKhach(s: string): { ten: string; bienSo: string | null } {
  const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(s.trim());
  const phan = (m ? [m[1] ?? '', m[2] ?? ''] : [s]).map((x) => x.trim()).filter(Boolean);
  const bien = phan.map((x) => chuanBienSo(x)).find(Boolean) ?? null;
  const ten = phan.find((x) => !chuanBienSo(x));
  return { ten: ten ?? bien ?? 'Khách chưa rõ tên', bienSo: bien };
}

/**
 * Đọc file .json do nút Sao lưu của bản HTML cũ tạo ra. Trả null khi không đúng cấu trúc.
 * Chỉ lấy số cuối: quỹ còn bao nhiêu, kho còn bao nhiêu, ai còn nợ. Phiếu cũ giữ lại để tra cứu, không tính vào báo cáo mới.
 */
export function docHtml(goc: unknown, sua: SuaHtml = {}): KetQuaHtml | null {
  if (!goc || typeof goc !== 'object') return null;
  const g = goc as Dong;
  if (!Array.isArray(g.soquy) || !Array.isArray(g.kho)) return null;
  const phieu: PhieuCu[] = [];
  const muc = (ma: MucHtml['ma'], ten: string, soDong: number, loi: LoiHtml[]): MucHtml => {
    const con = loi.filter((l) => !(sua[l.khoa] && l.cach.includes(sua[l.khoa] as CachSuaHtml)));
    return { ma, ten, soDong, docDuoc: Math.max(0, soDong - con.length), loi: con };
  };

  // ---------- Quỹ: cộng thu trừ chi theo từng nguồn tiền, đúng cách bản cũ hiện số dư.
  const loiQuy: LoiHtml[] = [];
  const quy = new Map<string, number>();
  const cacQuy = ds(g.soquy);
  cacQuy.forEach((d, i) => {
    const [ten, loai, tien] = [chu(d.kenh), chu(d.loai), so(d.tien)];
    if (!ten || !['Thu', 'Chi'].includes(loai) || tien === null || tien < 0) return void loiQuy.push({ khoa: `quy:${i}`, cau: `Dòng ${i + 1}: ${tien === null || tien < 0 ? 'số tiền không đúng' : 'thiếu nguồn tiền hoặc loại thu chi'}.`, cach: ['bo'] });
    quy.set(ten, (quy.get(ten) ?? 0) + (loai === 'Thu' ? tien : -tien));
    phieu.push({ loai: 'quy', so: '', ngay: ngayCua(d.ngay), doiTuong: ten, noiDung: chu(d.lydo), soTien: loai === 'Thu' ? Math.round(tien) : -Math.round(tien), thanhToan: ten, chiTiet: [] });
  });
  for (const [ten, du] of quy) if (Math.round(du) < 0) loiQuy.push({ khoa: `quy:am:${ten}`, cau: `${ten} đang âm ${dinhDangTien(-Math.round(du))}. ${HONG}`, cach: [] });

  // ---------- Kho
  const loiKho: LoiHtml[] = [];
  const hang: HangHtml[] = [];
  const cacHang = ds(g.kho);
  const maTiep = (kho: HangHtml['kho']): string => {
    const dau = kho === 'son_go' ? 'SN' : 'PT';
    const lon = Math.max(0, ...[...cacHang.map((d) => chu(d.ma).toUpperCase()), ...hang.map((h) => h.ma)].flatMap((m) => { const x = new RegExp(`^${dau}-(\\d{1,6})$`).exec(m); return x ? [Number(x[1])] : []; }));
    return `${dau}-${String(lon + 1).padStart(2, '0')}`;
  };
  cacHang.forEach((d, i) => {
    const khoa = `kho:${i}`;
    const maCu = chu(d.ma).toUpperCase();
    const [ton, gia] = [so(d.ton), so(d.dongia)];
    if (ton === null || ton < 0 || gia === null || gia < 0) return void loiKho.push({ khoa: `${khoa}:hong`, cau: `Dòng ${i + 1}: ${maCu || 'mặt hàng'} ${ton !== null && ton < 0 ? `đang âm ${dinhDangSoLuong(Math.round(-ton * HE_SO_SL))}` : 'thiếu số tồn hoặc giá'}. ${HONG}`, cach: [] });
    const h: HangHtml = { ma: maCu, maCu, ten: chu(d.ten).slice(0, 120) || maCu, kho: khoCua(d.kho), dvt: dvtCua(d.dvt), ton: Math.round(ton * HE_SO_SL), giaVon: Math.round(gia), giaBan: null };
    const cu = hang.findIndex((x) => x.maCu === maCu);
    if (cu >= 0) {
      loiKho.push({ khoa, cau: `Dòng ${i + 1}: mã ${maCu} bị trùng. Chọn dòng giữ lại.`, cach: ['bo', 'giu', 'cong'] });
      if (sua[khoa] === 'giu') hang[cu] = { ...h, ma: (hang[cu] as HangHtml).ma };
      else if (sua[khoa] === 'cong') hang[cu] = { ...(hang[cu] as HangHtml), ton: (hang[cu] as HangHtml).ton + h.ton, giaVon: h.giaVon };
      return;
    }
    if (!/^[A-Z]{2}-\d{1,6}$/.test(maCu)) {
      const moi = maTiep(h.kho);
      loiKho.push({ khoa: `${khoa}:ma`, cau: `Dòng ${i + 1}: mã ${maCu || 'trống'} không đúng dạng hai chữ cái, gạch, số. Đổi thành ${moi}?`, cach: ['doi'] });
      h.ma = moi;
    }
    hang.push(h);
  });

  // ---------- Bán hàng, mua hàng, công nợ
  const loiBan: LoiHtml[] = [];
  const loiMua: LoiHtml[] = [];
  const phaiThu: NoHtml[] = [];
  const phaiTra: NoHtml[] = [];
  const cacBan = ds(g.banhang);
  const cacMua = ds(g.muahang);
  cacBan.forEach((d, i) => {
    const khoa = `ban:${i}`;
    const [tong, no] = [so(d.tong), chu(d.tt) === 'Ghi nợ'];
    if (tong === null || tong < 0) return void loiBan.push({ khoa, cau: `Dòng ${i + 1}: đơn ${chu(d.id)} thiếu số tiền.${no ? ` ${HONG}` : ''}`, cach: no ? [] : ['bo'] });
    const ma = chu(d.maHangKho).toUpperCase();
    if (chu(d.loai) === 'Hàng hóa' && ma && !hang.some((h) => h.maCu === ma)) {
      // Đơn ghi nợ thì không cho bỏ, vì bỏ là mất luôn khoản nợ.
      loiBan.push({ khoa, cau: `Dòng ${i + 1}: bán ${ma} nhưng kho không có mã này. ${no ? 'Tạo mã.' : 'Tạo mã, hoặc bỏ dòng.'}`, cach: no ? ['tao'] : ['tao', 'bo'] });
      if (sua[khoa] === 'bo' && !no) return;
      if (sua[khoa] === 'tao') hang.push({ ma: /^[A-Z]{2}-\d{1,6}$/.test(ma) ? ma : maTiep('phu_tung'), maCu: ma, ten: chu(d.ten) || ma, kho: 'phu_tung', dvt: 'Cái', ton: 0, giaVon: 0, giaBan: Math.round(so(d.dongia) ?? 0) });
    }
    const k = tachKhach(chu(d.khach));
    const p: PhieuCu = { loai: 'ban', so: chu(d.id), ngay: ngayCua(d.ngay), doiTuong: chu(d.khach), noiDung: chu(d.ten), soTien: Math.round(tong), thanhToan: chu(d.tt), chiTiet: [`${chu(d.ten)}: ${so(d.sl) ?? 1} x ${dinhDangTien(Math.round(so(d.dongia) ?? 0))}`] };
    phieu.push(p);
    if (no && p.soTien > 0) phaiThu.push({ so: p.so, ngay: p.ngay, ...k, laBaoHiem: /bao hiem/.test(boDau(chu(d.doituong))), soTien: p.soTien, noiDung: p.noiDung });
  });
  cacMua.forEach((d, i) => {
    const [tong, no] = [so(d.tong), chu(d.tt) === 'Ghi nợ'];
    if (tong === null || tong < 0 || !chu(d.nhacc)) return void loiMua.push({ khoa: `mua:${i}`, cau: `Dòng ${i + 1}: phiếu ${chu(d.id)} thiếu ${chu(d.nhacc) ? 'số tiền' : 'nhà cung cấp'}.${no ? ` ${HONG}` : ''}`, cach: no ? [] : ['bo'] });
    const mon = ds(d.items);
    const p: PhieuCu = { loai: 'mua', so: chu(d.id), ngay: ngayCua(d.ngay), doiTuong: chu(d.nhacc), noiDung: mon.map((m) => chu(m.ten)).filter(Boolean).join(', '), soTien: Math.round(tong), thanhToan: chu(d.tt), chiTiet: mon.map((m) => `${chu(m.ma)} ${chu(m.ten)}: ${so(m.sl) ?? 0} x ${dinhDangTien(Math.round(so(m.dongia) ?? 0))}`.trim()) };
    phieu.push(p);
    if (no && p.soTien > 0) phaiTra.push({ so: p.so, ngay: p.ngay, ten: p.doiTuong, bienSo: null, laBaoHiem: false, soTien: p.soTien, noiDung: p.noiDung });
  });
  const cacBg = ds(g.baogia);
  for (const d of cacBg) phieu.push({ loai: 'bao_gia', so: chu(d.id), ngay: ngayCua(d.ngay), doiTuong: [chu(d.bienso), chu(d.khach)].filter(Boolean).join(', '), noiDung: ds(d.items).map((m) => chu(m.ten)).join(', '), soTien: Math.round(so(d.tong) ?? 0), thanhToan: '', chiTiet: ds(d.items).map((m) => `${chu(m.ten)}: ${so(m.sl) ?? 1} x ${dinhDangTien(Math.round(so(m.dongia) ?? 0))}`) });

  // Xe lấy từ báo giá vì ở đó có đời xe, và từ khách lẻ còn nợ. Bảo hiểm đứng tên thì không biết chủ xe là ai.
  const xe = new Map<string, { bienSo: string; dongXe: string; ten: string }>();
  for (const d of cacBg) {
    const bien = chuanBienSo(chu(d.bienso)) ?? tachKhach(chu(d.khach)).bienSo;
    if (bien && !xe.has(bien)) xe.set(bien, { bienSo: bien, dongXe: chu(d.xe) || 'Chưa rõ', ten: tachKhach(chu(d.khach)).ten });
  }
  for (const n of phaiThu) if (!n.laBaoHiem && n.bienSo && !xe.has(n.bienSo)) xe.set(n.bienSo, { bienSo: n.bienSo, dongXe: 'Chưa rõ', ten: n.ten });

  // ---------- Nhân viên. Lương tháng nhập mới, vì bản cũ tính theo giờ.
  const cacNv = ds(g.nhanvien);
  const loiNv = cacNv.flatMap((d, i): LoiHtml[] => (chu(d.ten) ? [] : [{ khoa: `nhan_vien:${i}`, cau: `Dòng ${i + 1}: thiếu tên.`, cach: ['bo'] }]));
  const nhanVien = cacNv.filter((d) => chu(d.ten)).map((d) => {
    const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(chu(d.ten));
    const dt = chu(d.sdt).replace(/\D/g, '');
    return { ten: m?.[1] || chu(d.ten), viTri: m?.[2] ? m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase() : null, dienThoai: /^0\d{9}$/.test(dt) ? dt : null, tamUng: Math.round(so(d.tamUng) ?? 0) };
  });

  return {
    muc: [
      muc('quy', 'Quỹ tiền', cacQuy.length, loiQuy), muc('kho', 'Kho', cacHang.length, loiKho), muc('ban', 'Bán hàng', cacBan.length, loiBan), muc('mua', 'Mua hàng', cacMua.length, loiMua),
      muc('no', 'Công nợ', phaiThu.length + phaiTra.length, []), muc('bao_gia', 'Báo giá', cacBg.length, []), muc('nhan_vien', 'Nhân viên', cacNv.length, loiNv),
    ],
    quy: [...quy].map(([ten, du]) => ({ ten, loai: boDau(ten) === 'tien mat' ? ('tien_mat' as const) : ('ngan_hang' as const), soDu: Math.round(du) })),
    hang, phaiThu, phaiTra, ncc: [...new Map(phieu.filter((p) => p.loai === 'mua').map((p) => [gonTenHang(p.doiTuong), p.doiTuong])).values()], xe: [...xe.values()], nhanVien, phieu,
  };
}

/** Tổng để so với bản cũ, và để hiện trước khi chuyển. */
export const tongHtml = (k: KetQuaHtml) => ({
  quy: k.quy.reduce((t, q) => t + q.soDu, 0),
  phaiThu: k.phaiThu.reduce((t, n) => t + n.soTien, 0),
  phaiTra: k.phaiTra.reduce((t, n) => t + n.soTien, 0),
  soMon: k.hang.filter((h) => h.ton > 0).length,
});

export type SoHienTai = { quy: { ten: string; soDu: number }[]; hang: { ma: string; ten: string; ton: number }[]; phaiThu: { ten: string; soTien: number }[]; phaiTra: { ten: string; soTien: number }[] };
export type DongSoSanh = { ten: string; cu: number; moi: number };
/** So bản HTML với phần mềm mới trong tuần chạy song song. Chỉ trả về chỗ lệch. */
export function soVoiHtml(k: KetQuaHtml, m: SoHienTai): Record<'quy' | 'kho' | 'phaiThu' | 'phaiTra', { cu: number; moi: number; lech: DongSoSanh[] }> {
  const so2 = (cu: { ten: string; khoa: string; so: number }[], moi: { ten: string; khoa: string; so: number }[]) => {
    const gop = (ds2: typeof cu) => { const kq = new Map<string, { ten: string; so: number }>(); for (const d of ds2) kq.set(d.khoa, { ten: kq.get(d.khoa)?.ten ?? d.ten, so: (kq.get(d.khoa)?.so ?? 0) + d.so }); return kq; };
    const [a, b] = [gop(cu), gop(moi)];
    const lech = [...new Set([...a.keys(), ...b.keys()])].map((x) => ({ ten: a.get(x)?.ten ?? b.get(x)?.ten ?? '', cu: a.get(x)?.so ?? 0, moi: b.get(x)?.so ?? 0 })).filter((d) => d.cu !== d.moi);
    const tong = (ds2: typeof cu) => ds2.reduce((t, d) => t + d.so, 0);
    return { cu: tong(cu), moi: tong(moi), lech };
  };
  return {
    quy: so2(k.quy.map((q) => ({ ten: q.ten, khoa: gonTenHang(q.ten), so: q.soDu })), m.quy.map((q) => ({ ten: q.ten, khoa: gonTenHang(q.ten), so: q.soDu }))),
    kho: so2(k.hang.map((h) => ({ ten: `${h.ma}, ${h.ten}`, khoa: h.ma, so: h.ton })), m.hang.map((h) => ({ ten: `${h.ma}, ${h.ten}`, khoa: h.ma, so: h.ton }))),
    phaiThu: so2(k.phaiThu.map((n) => ({ ten: n.ten, khoa: gonTenHang(n.ten), so: n.soTien })), m.phaiThu.map((n) => ({ ten: n.ten, khoa: gonTenHang(n.ten), so: n.soTien }))),
    phaiTra: so2(k.phaiTra.map((n) => ({ ten: n.ten, khoa: gonTenHang(n.ten), so: n.soTien })), m.phaiTra.map((n) => ({ ten: n.ten, khoa: gonTenHang(n.ten), so: n.soTien }))),
  };
}
