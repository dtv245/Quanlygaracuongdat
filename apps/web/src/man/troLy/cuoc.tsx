import { CAU_TRO_LY, type CheDoTroLy, dinhDangSoLuong, type NguCanhGui, TIN_CUOC_TOI_DA } from '@garapro/core';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { guiTho, hoi, khoaMoi, lay, LoiApi, type Tep } from '../../chung/api.ts';
import { bayGio } from '../../chung/phien.tsx';
import { type Cuoc, type GoiYAi, gonDeLuu, type NguCanhChon, type NguCanhXem, tenTuCau, type Tin, tinGui, type TinNguoi, type TinTroLy, type TraLoi } from './kieu.ts';

const NHO = 'garapro-cuoc-tro-ly';
const cuocMoi = (): Cuoc => ({ khoa: khoaMoi(), id: null, ten: '', cheDo: 'tong_hop', nguCanh: null, tin: [] });
const viec = <T,>(duong: string, dl: unknown) => guiTho<T>(duong, { dl }, { 'X-Khoa-Yeu-Cau': khoaMoi() });
export const cauLoi = (e: unknown): string => (e instanceof LoiApi ? (Object.values(e.nd.loi ?? {})[0] ?? e.message) : 'Trợ lý chưa trả lời được. Thử lại.');
/** Khóa truy vấn của phần khách, xe, phiếu đang chọn, dùng chung cho khung bên phải và lúc hỏi. */
export const truyNguCanh = (n: NguCanhGui) => ({ queryKey: ['ai', 'ngu-canh', n.loai, n.id], queryFn: () => lay<NguCanhXem>(hoi('/ai/ngu-canh', { loai: n.loai, id: n.id })) });

export type DangHoi = { khoa: string; /** Mã cuộc trên máy chủ, có sau khi lưu lần đầu. */ id: number | null; ma: string; luc: number; hangMuc: boolean };
type NhapDo = { chu: string; tep: Tep[] };
type CachGui = { tep?: Tep[]; cheDo?: CheDoTroLy; hangMuc?: boolean; nguCanh?: NguCanhChon };
export type QuanCuoc = {
  cuoc: Cuoc; dang: DangHoi | null; dangMo: boolean; loiLuu: boolean;
  /** Trả false khi chưa gửi được, để ô nhập giữ nguyên chữ. */
  gui: (chu: string, tc?: CachGui) => boolean;
  dungLai: () => void; hoiLai: () => void; luuLai: () => void;
  moi: () => void; mo: (id: number) => Promise<void>; doiTen: (id: number, ten: string) => Promise<void>; xoa: (id: number) => Promise<void>;
  datCheDo: (c: CheDoTroLy) => void; datNguCanh: (n: NguCanhChon | null) => void; danhGia: (luc: number, v: 'dung' | 'sai') => void; daMoPhieu: (luc: number) => void;
  /** Đặt sẵn chữ vào ô nhập, ví dụ câu cần sửa lại. */
  soan: { chu: string; lan: number }; soanLai: (chu: string) => void;
  /** Chữ và file đang nhập dở, giữ lại khi chuyển giữa ngăn kéo và màn đầy đủ. */
  layNhapDo: () => NhapDo; giuNhapDo: (n: NhapDo) => void;
};
export const NguCanhCuoc = createContext<QuanCuoc | null>(null);
export function useCuoc(): QuanCuoc {
  const c = useContext(NguCanhCuoc);
  if (!c) throw new Error('Thiếu TroLyProvider');
  return c;
}

const cauGoiY = (g: GoiYAi): string => (g.hangMuc.length ? `AI chọn được ${dinhDangSoLuong(g.hangMuc.length * 1000)} hạng mục có trong bảng giá công và kho. Xem lại từng dòng trước khi đưa vào báo giá.` : 'Không tìm thấy hạng mục nào phù hợp trong bảng giá công và kho.');

/**
 * Trạng thái của các cuộc trò chuyện. Nằm ở khung phần mềm nên sang màn khác không mất, và chỉ những chỗ đọc nó mới vẽ lại.
 * Mỗi lúc chỉ có một câu đang hỏi. Người dùng sang cuộc khác thì câu trả lời vẫn về đúng cuộc đã hỏi.
 */
export function useQuanCuoc(): QuanCuoc {
  const kho = useQueryClient();
  const [cuoc, datCuoc] = useState(cuocMoi);
  const [dang, datDang] = useState<DangHoi | null>(null);
  const [dangMo, datDangMo] = useState(false);
  const [loiLuu, datLoiLuu] = useState(false);
  const [soan, datSoan] = useState({ chu: '', lan: 0 });
  const nhapDo = useRef<NhapDo>({ chu: '', tep: [] });
  const moiNhat = useRef(cuoc);
  /** Cuộc đang chờ trả lời mà người dùng đã rời đi. */
  const oNen = useRef<Cuoc | null>(null);
  const dangHoi = useRef<{ khoa: string; ngat: AbortController } | null>(null);
  const lanMo = useRef(0);

  const hien = useCallback((c: Cuoc) => { moiNhat.current = c; datCuoc(c); }, []);
  const sua = useCallback((khoa: string, f: (c: Cuoc) => Cuoc): Cuoc | null => {
    if (moiNhat.current.khoa === khoa) { hien(f(moiNhat.current)); return moiNhat.current; }
    if (oNen.current?.khoa === khoa) return (oNen.current = f(oNen.current));
    return null;
  }, [hien]);
  const doiCuoc = useCallback((c: Cuoc) => {
    if (dangHoi.current?.khoa === moiNhat.current.khoa) oNen.current = moiNhat.current;
    if (oNen.current?.khoa === c.khoa) oNen.current = null;
    hien(c);
    if (c.id) sessionStorage.setItem(NHO, String(c.id));
    else sessionStorage.removeItem(NHO);
  }, [hien]);

  // ---------- Lưu
  const chuaLuu = useRef(new Map<string, Cuoc>());
  const maSo = useRef(new Map<string, number>());
  const hangLuu = useRef<Promise<void>>(Promise.resolve());
  /** Lưu lần lượt từng lần một, để bản cũ không ghi đè bản mới và một cuộc không thành hai. */
  const luu = useCallback((c: Cuoc) => {
    chuaLuu.current.set(c.khoa, c);
    hangLuu.current = hangLuu.current.then(async () => {
      const b = chuaLuu.current.get(c.khoa);
      if (!b?.tin.length) return;
      chuaLuu.current.delete(b.khoa);
      const id = maSo.current.get(b.khoa) ?? null;
      try {
        const kq = await viec<{ id: number }>('/tro-ly/cuoc/luu', { id, ten: b.ten, cheDo: b.cheDo, nguCanh: b.nguCanh, tin: gonDeLuu(b.tin) });
        datLoiLuu(chuaLuu.current.size > 0);
        if (id === null) {
          maSo.current.set(b.khoa, kq.id);
          sua(b.khoa, (x) => ({ ...x, id: kq.id }));
          datDang((d) => (d?.khoa === b.khoa ? { ...d, id: kq.id } : d));
          if (moiNhat.current.khoa === b.khoa) sessionStorage.setItem(NHO, String(kq.id));
        }
        void kho.invalidateQueries({ queryKey: ['tro-ly', 'cuoc'] });
      } catch (e) {
        // Cuộc này vừa bị xóa ở máy khác thì lần sau lưu thành cuộc mới, chữ trên màn không mất.
        if (e instanceof LoiApi && e.http === 404) maSo.current.delete(b.khoa);
        if (!chuaLuu.current.has(b.khoa)) chuaLuu.current.set(b.khoa, b);
        datLoiLuu(true);
      }
    });
  }, [kho, sua]);

  // ---------- Hỏi
  const hoiMay = useCallback(async (c: Cuoc, lamLai: boolean) => {
    const cau = c.tin.at(-1) as TinNguoi;
    const [ma, dau, ngat] = [khoaMoi(), performance.now(), new AbortController()];
    dangHoi.current = { khoa: c.khoa, ngat };
    datDang({ khoa: c.khoa, id: c.id ?? maSo.current.get(c.khoa) ?? null, ma, luc: performance.now(), hangMuc: Boolean(cau.hangMuc) });
    let tra: Omit<TinTroLy, 'luc' | 'cheDo' | 'vai'>;
    try {
      if (cau.hangMuc) {
        const xe = c.nguCanh ? (await kho.fetchQuery({ ...truyNguCanh(c.nguCanh), staleTime: 10_000 })).xe : null;
        const goiY = await guiTho<GoiYAi>('/ai/goi-y-bao-gia', { moTa: cau.chu, dongXe: xe?.dongXe ?? null, tepIds: (cau.tep ?? []).filter((t) => t.kieu.startsWith('image/')).map((t) => t.id) }, {}, ngat.signal);
        tra = { chu: cauGoiY(goiY), goiY, bienSo: xe?.bienSo ?? null };
      } else {
        tra = await guiTho<TraLoi>('/ai/hoi', { tin: tinGui(c.tin), cheDo: cau.cheDo, nguCanh: c.nguCanh && { loai: c.nguCanh.loai, id: c.nguCanh.id }, ma, lamLai }, {}, ngat.signal);
      }
    } catch (e) {
      tra = { loi: true, chu: ngat.signal.aborted ? CAU_TRO_LY.daDung : cauLoi(e) };
    }
    const xong = sua(c.khoa, (x) => ({ ...x, tin: [...x.tin, { ...tra, vai: 'tro_ly', cheDo: cau.cheDo, luc: bayGio(), matMs: Math.round(performance.now() - dau) }] }));
    if (dangHoi.current?.ngat === ngat) { dangHoi.current = null; datDang(null); }
    if (xong) luu(xong);
    if (oNen.current?.khoa === c.khoa) oNen.current = null;
    void kho.invalidateQueries({ queryKey: ['ai', 'ket-noi'] });
  }, [kho, luu, sua]);

  const gui = useCallback((cau: string, tc: CachGui = {}): boolean => {
    const chu = cau.trim();
    const cu = moiNhat.current;
    if ((!chu && !tc.tep?.length) || dangHoi.current || cu.tin.length + 2 > TIN_CUOC_TOI_DA) return false;
    lanMo.current++;
    datDangMo(false);
    const nguCanh = tc.nguCanh ?? cu.nguCanh;
    const tin: Tin = { vai: 'nguoi', chu: chu || (tc.hangMuc ? 'Xem ảnh và gợi ý hạng mục' : 'Xem giúp file này'), luc: bayGio(), cheDo: tc.cheDo ?? cu.cheDo, ...(tc.tep?.length ? { tep: tc.tep } : {}), ...(nguCanh ? { kem: nguCanh.ten } : {}), ...(tc.hangMuc ? { hangMuc: true } : {}) };
    const c = { ...cu, nguCanh, ten: cu.tin.length ? cu.ten : tenTuCau(tin.chu), tin: [...cu.tin, tin] };
    hien(c);
    luu(c);
    void hoiMay(c, false);
    return true;
  }, [hien, hoiMay, luu]);

  const hoiLai = useCallback(() => {
    if (dangHoi.current) return;
    const cu = moiNhat.current;
    const cuoi = cu.tin.at(-1);
    const c = cuoi?.vai === 'tro_ly' ? { ...cu, tin: cu.tin.slice(0, -1) } : cu;
    if (c.tin.at(-1)?.vai !== 'nguoi') return;
    hien(c);
    void hoiMay(c, cuoi?.vai === 'tro_ly' && !cuoi.loi);
  }, [hien, hoiMay]);

  const dungLai = useCallback(() => dangHoi.current?.ngat.abort(), []);

  // ---------- Đổi cuộc
  const moi = useCallback(() => {
    lanMo.current++;
    datDangMo(false);
    doiCuoc({ ...cuocMoi(), cheDo: moiNhat.current.cheDo });
  }, [doiCuoc]);
  const mo = useCallback(async (id: number) => {
    const lan = ++lanMo.current;
    if (moiNhat.current.id === id) return;
    if (oNen.current?.id === id) return doiCuoc(oNen.current);
    datDangMo(true);
    try {
      await hangLuu.current;
      const { ten, cheDo, nguCanh, tin } = await lay<Omit<Cuoc, 'khoa'>>(hoi('/tro-ly/cuoc/chi-tiet', { id }));
      if (lan !== lanMo.current) return;
      const c = { khoa: khoaMoi(), id, ten, cheDo, nguCanh, tin };
      maSo.current.set(c.khoa, id);
      doiCuoc(c);
    } finally {
      if (lan === lanMo.current) datDangMo(false);
    }
  }, [doiCuoc]);
  const doiTen = useCallback(async (id: number, ten: string) => {
    await viec('/tro-ly/cuoc/doi-ten', { id, ten });
    if (moiNhat.current.id === id) hien({ ...moiNhat.current, ten });
    await kho.invalidateQueries({ queryKey: ['tro-ly', 'cuoc'] });
  }, [hien, kho]);
  const xoa = useCallback(async (id: number) => {
    await hangLuu.current;
    await viec('/tro-ly/cuoc/xoa', { id });
    if (oNen.current?.id === id) { oNen.current = null; dungLai(); }
    if (moiNhat.current.id === id) {
      if (dangHoi.current?.khoa === moiNhat.current.khoa) dungLai();
      chuaLuu.current.delete(moiNhat.current.khoa);
      hien({ ...cuocMoi(), cheDo: moiNhat.current.cheDo });
      sessionStorage.removeItem(NHO);
    }
    await kho.invalidateQueries({ queryKey: ['tro-ly', 'cuoc'] });
  }, [dungLai, hien, kho]);

  // Tải lại trang thì mở lại cuộc đang nói dở. Cuộc của người khác hoặc đã xóa thì thôi.
  useEffect(() => {
    const id = Number(sessionStorage.getItem(NHO));
    if (id) mo(id).catch(() => sessionStorage.removeItem(NHO));
    const ngat = dangHoi;
    return () => ngat.current?.ngat.abort();
  }, [mo]);

  // ---------- Sửa cuộc đang mở
  const suaHien = useCallback((f: (c: Cuoc) => Cuoc) => {
    hien(f(moiNhat.current));
    if (moiNhat.current.tin.length) luu(moiNhat.current);
  }, [hien, luu]);
  const suaTin = useCallback((luc: number, them: Partial<TinTroLy>) => suaHien((c) => ({ ...c, tin: c.tin.map((t) => (t.vai === 'tro_ly' && t.luc === luc ? { ...t, ...them } : t)) })), [suaHien]);
  const viecCuoc = useMemo(() => ({
    datCheDo: (cheDo: CheDoTroLy) => suaHien((c) => ({ ...c, cheDo })),
    datNguCanh: (nguCanh: NguCanhChon | null) => suaHien((c) => ({ ...c, nguCanh })),
    danhGia: (luc: number, v: 'dung' | 'sai') => suaTin(luc, { danhGia: v }),
    daMoPhieu: (luc: number) => suaTin(luc, { moPhieuLuc: bayGio() }),
    soanLai: (chu: string) => datSoan((s) => ({ chu, lan: s.lan + 1 })),
    layNhapDo: () => nhapDo.current,
    giuNhapDo: (n: NhapDo) => { nhapDo.current = n; },
    luuLai: () => { for (const c of chuaLuu.current.values()) luu(c); },
  }), [luu, suaHien, suaTin]);

  return useMemo(() => ({ cuoc, dang, dangMo, loiLuu, soan, gui, dungLai, hoiLai, moi, mo, doiTen, xoa, ...viecCuoc }), [cuoc, dang, dangMo, loiLuu, soan, gui, dungLai, hoiLai, moi, mo, doiTen, xoa, viecCuoc]);
}
