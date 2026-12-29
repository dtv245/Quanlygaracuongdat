import { CloseCircleFilled } from '@ant-design/icons';
import { dinhDangPhanTram, dinhDangSo, dinhDangSoLuong, docSoLuong, docTien, khopTim, loiTheoO } from '@garapro/core';
import { Flex, Input, Select, type SelectProps, Typography } from 'antd';
import { type CSSProperties, type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { z } from 'zod';
import { choTaiXong, conDangTai, LoiApi, thu } from './api.ts';
import { useGui } from './gui.tsx';
import { Cau, MAU } from './hienThi.tsx';
import { laNgaySai, ONgay } from './oNgay.tsx';

const { Text } = Typography;

// oxlint-disable-next-line typescript/no-explicit-any -- ô nhập nhận mọi kiểu giá trị, quy tắc Zod kiểm tra kiểu thật
type BatKy = any;

function layO(gt: unknown, o: string): unknown {
  return o.split('.').reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], gt);
}

function ganO<T>(gt: T, o: string, v: unknown): T {
  const [dau = '', ...con] = o.split('.');
  const moi = (Array.isArray(gt) ? [...gt] : { ...gt }) as Record<string, unknown>;
  moi[dau] = con.length ? ganO(moi[dau], con.join('.'), v) : v;
  return moi as T;
}

/** Màn hình tính toán theo giá trị form thì coi ngày gõ sai là chưa có. Không có gì sai thì trả lại đúng đối tượng cũ. */
function boNgaySai<T>(gt: T): T {
  if (laNgaySai(gt)) return null as T;
  if (gt === null || typeof gt !== 'object') return gt;
  const doi = Object.entries(gt).map(([k, v]) => [k, v, boNgaySai(v)] as const).filter(([, cu, moi]) => cu !== moi);
  if (!doi.length) return gt;
  const moi = (Array.isArray(gt) ? [...gt] : { ...gt }) as Record<string, unknown>;
  for (const [k, , v] of doi) moi[k] = v;
  return moi as T;
}

export type BieuMau<T = BatKy> = {
  ma: string;
  gt: T;
  /** Giá trị đúng như đang gõ, kể cả ngày không có thật. Chỉ ô nhập dùng. */
  goc: T;
  dat: (doi: Partial<T>) => void;
  datO: (o: string, v: unknown) => void;
  datLai: (gt: T) => void;
  cham: (o: string) => void;
  /** Lỗi đang hiện: chỉ của ô đã rời khỏi, hoặc mọi ô sau khi bấm Lưu. */
  loi: Record<string, string>;
  canhBao: Record<string, string>;
  /** Mọi lỗi, kể cả ô chưa chạm tới. */
  moiLoi: Record<string, string>;
  daBam: boolean;
  dangGui: boolean;
  gui: () => Promise<void>;
  xem: BatKy;
  nhan: Map<string, string>;
  daDoi: boolean;
  /** Nội dung đang nhập đã cất vào bản nháp, rời trang không mất. */
  daCat: () => void;
};

type ThietLap<S extends z.ZodType, KQ> = {
  schema: S;
  dau: z.input<S>;
  /** Đường gửi lên máy chủ. Để trống thì tự xử lý ở khiGui. */
  duong?: string;
  khiGui?: (dl: z.output<S>) => Promise<unknown>;
  xong?: (kq: KQ, dl: z.output<S>) => void;
  /** Hỏi máy chủ kiểm tra thử mỗi khi sửa xong một ô. */
  hoiMayChu?: boolean;
  kiemThem?: (gt: z.input<S>) => Record<string, string | undefined | false>;
  canhBaoThem?: (gt: z.input<S>) => Record<string, string | undefined | false>;
  /** Form đã điền sẵn từ hóa đơn thì hiện hết chỗ sai ngay khi mở, không chờ bấm Lưu. */
  hienLoiNgay?: boolean;
  /** Đổi giá trị trước khi gửi. */
  doi?: (dl: z.input<S>) => unknown;
};

let dangNhanChuot = false;
for (const [ten, v] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]] as const) window.addEventListener(ten, () => (dangNhanChuot = v), true);
/** Rời ô vì bấm sang nút khác thì chờ nhả chuột mới hiện lỗi. Hiện ngay thì nút bị đẩy xuống và mất cú bấm. */
function khiNhaChuot(lam: () => void) {
  if (dangNhanChuot) window.addEventListener('pointerup', () => setTimeout(lam), { once: true });
  else lam();
}

const boTrong = (d: Record<string, string | undefined | false>) => Object.fromEntries(Object.entries(d).filter((x): x is [string, string] => Boolean(x[1])));

export function useBieuMau<S extends z.ZodType, KQ extends object = Record<string, never>>(tl: ThietLap<S, KQ>): BieuMau<z.input<S>> {
  type T = z.input<S>;
  const [goc, datGt] = useState<T>(tl.dau);
  const gt = useMemo(() => boNgaySai(goc), [goc]);
  const [daCham, datCham] = useState<ReadonlySet<string>>(new Set());
  const [daBam, datBam] = useState(tl.hienLoiNgay ?? false);
  const [dangGui, datDangGui] = useState(false);
  const [lanTaiXong, datLanTaiXong] = useState(0);
  const [loiMay, datLoiMay] = useState<Record<string, string>>({});
  const [cbMay, datCbMay] = useState<Record<string, string>>({});
  const [xem, datXem] = useState<unknown>(null);
  const [daDoi, datDaDoi] = useState(false);
  const ma = useId();
  const [nhan] = useState(() => new Map<string, string>());
  const khoa = useRef<string | undefined>(undefined);
  const guiLen = useGui();
  const { schema, kiemThem, canhBaoThem, duong, hoiMayChu } = tl;

  const loiO = useMemo(() => {
    const kq = schema.safeParse(goc);
    return { ...(kq.success ? {} : loiTheoO(kq.error)), ...(kiemThem ? boTrong(kiemThem(gt)) : {}) };
  }, [schema, goc, gt, kiemThem]);
  const moiLoi = useMemo(() => ({ ...loiMay, ...loiO }), [loiMay, loiO]);
  const loi = useMemo(() => (daBam ? moiLoi : Object.fromEntries(Object.entries(moiLoi).filter(([o]) => daCham.has(o)))), [moiLoi, daBam, daCham]);
  const canhBao = useMemo(() => ({ ...cbMay, ...(canhBaoThem ? boTrong(canhBaoThem(gt)) : {}) }), [cbMay, canhBaoThem, gt]);

  const sua = useCallback((moi: (cu: T) => T, cacO: string[]) => {
    datGt(moi);
    datDaDoi(true);
    // Sửa ô nào thì lỗi máy chủ báo ở ô đó mất ngay.
    const bo = (cu: Record<string, string>) => {
      const con = Object.entries(cu).filter(([k]) => k !== '' && !cacO.some((o) => k === o || k.startsWith(`${o}.`)));
      return con.length === Object.keys(cu).length ? cu : Object.fromEntries(con);
    };
    datLoiMay(bo);
    datCbMay(bo);
  }, []);

  const guiNgay = async () => {
    datBam(true);
    const kq = schema.safeParse(goc);
    if (!kq.success || Object.keys(loiO).length) {
      datDangGui(false);
      return void setTimeout(() => nhayDen(ma, xepTheoForm(Object.keys(loiO), nhan)[0] ?? ''));
    }
    datDangGui(true);
    try {
      // Cùng một form bấm hai lần thì cùng một khóa, máy chủ chỉ ghi một lần.
      khoa.current ??= Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
      const than = tl.doi ? tl.doi(gt) : gt;
      const tra = duong ? await guiLen<object>(duong, than, { khoa: khoa.current }) : ((await tl.khiGui?.(kq.data)) ?? {});
      if (tra !== undefined) {
        khoa.current = undefined;
        datDaDoi(false);
        tl.xong?.(tra as KQ, kq.data);
      }
    } catch (e) {
      khoa.current = undefined;
      if (!(e instanceof LoiApi)) throw e;
      const l = e.nd.loi ?? { '': e.message };
      datLoiMay(l);
      setTimeout(() => nhayDen(ma, xepTheoForm(Object.keys(l), nhan)[0] ?? ''));
    } finally {
      datDangGui(false);
    }
  };

  const f: BieuMau<T> = {
    ma,
    gt,
    goc,
    loi,
    canhBao,
    moiLoi,
    daBam,
    dangGui,
    xem,
    nhan,
    daDoi,
    daCat: () => datDaDoi(false),
    dat: (doi) => sua((cu) => ({ ...(cu as object), ...doi }) as T, Object.keys(doi)),
    datO: (o, v) => sua((cu) => ganO(cu, o, v), [o]),
    datLai: (moi) => {
      datGt(moi);
      datCham(new Set());
      datBam(false);
      datLoiMay({});
      datCbMay({});
      datDaDoi(false);
      khoa.current = undefined;
    },
    cham: (o) => khiNhaChuot(() => datCham((cu) => (cu.has(o) ? cu : new Set(cu).add(o)))),
    gui: async () => {
      if (dangGui) return;
      if (!conDangTai()) return guiNgay();
      // Ảnh còn đang tải thì chờ. Tải hỏng thì dừng, để người dùng tự quyết định lưu không ảnh.
      datDangGui(true);
      if (await choTaiXong()) datLanTaiXong((x) => x + 1);
      else datDangGui(false);
    },
  };
  const guiMoiNhat = useRef(guiNgay);
  useEffect(() => void (guiMoiNhat.current = guiNgay));
  // Gửi ở lần vẽ sau khi ảnh đã vào form, để phiếu có đủ ảnh vừa tải.
  useEffect(() => {
    if (lanTaiXong) void guiMoiNhat.current();
  }, [lanTaiXong]);

  // Kiểm tra thử với máy chủ khi các ô đã đúng dạng.
  const hopLe = Object.keys(loiO).length === 0;
  const than = hoiMayChu ? JSON.stringify(tl.doi ? tl.doi(gt) : gt) : '';
  useEffect(() => {
    if (!hoiMayChu || !duong || !daDoi) return;
    let bo = false;
    const hen = setTimeout(async () => {
      if (!hopLe) return datXem(null);
      try {
        const r = await thu(duong, JSON.parse(than));
        if (bo) return;
        datLoiMay(r.loi);
        datCbMay(Object.fromEntries(r.canhBao.filter((c) => c.o).map((c) => [c.o as string, c.ngan ?? c.noiDung])));
        datXem(r.xem);
      } catch {
        /* Mất mạng thì bấm Lưu sẽ báo. */
      }
    }, 350);
    return () => {
      bo = true;
      clearTimeout(hen);
    };
  }, [than, hopLe, hoiMayChu, duong, daDoi]);

  return f;
}

/** Các ô sai xếp theo thứ tự trên form. */
function xepTheoForm(cacO: string[], nhan: Map<string, string>): string[] {
  const viTri = new Map([...nhan.keys()].map((o, i) => [o, i]));
  return cacO.toSorted((a, b) => (viTri.get(a) ?? 1e6) - (viTri.get(b) ?? 1e6));
}

const idO = (ma: string, o: string) => `${ma}-${o}`;

export function nhayDen(ma: string, o: string): void {
  const el = document.getElementById(idO(ma, o));
  el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el?.focus();
}

/** Khung đỏ đầu form, gom mọi lỗi, bấm để nhảy đến ô sai. */
export function KhungLoi({ f, lam = 'lưu' }: { f: BieuMau; lam?: string }) {
  // Khung này vẽ trước các ô, nên tên ô vừa đổi thì vẽ lại một lần cho đúng tên mới.
  const [, datTen] = useState('');
  const { loi, nhan } = f;
  useEffect(() => {
    const h = requestAnimationFrame(() => datTen(Object.keys(loi).map((o) => nhan.get(o)).join('|')));
    return () => cancelAnimationFrame(h);
  }, [loi, nhan]);
  if (!f.daBam && !f.loi['']) return null;
  const ds = Object.entries(f.loi);
  if (!ds.length) return null;
  const chung = f.loi[''];
  const oSai = xepTheoForm(Object.keys(f.loi).filter(Boolean), f.nhan).map((o) => [o, f.loi[o] as string] as const);
  return (
    <div role="alert" className="khung-loi" style={{ background: '#fff2f0', border: '1px solid #ffccc7', borderRadius: 8, padding: '10px 14px' }}>
      <Flex gap={8}>
        <CloseCircleFilled style={{ color: MAU.do, marginTop: 4, alignSelf: 'flex-start' }} />
        <div>
          <Text strong>{oSai.length ? `Chưa ${lam} được, còn ${oSai.length} chỗ cần sửa` : `Chưa ${lam} được`}</Text>
          {chung && <div>{chung}</div>}
          <Flex gap="2px 14px" wrap>
            {oSai.map(([o, tb]) => (
              <a key={o} href={`#${idO(f.ma, o)}`} title={tb} onClick={(e) => { e.preventDefault(); nhayDen(f.ma, o); }}>{f.nhan.get(o) ?? tb}</a>
            ))}
          </Flex>
        </div>
      </Flex>
    </div>
  );
}

// ---------- Ô số: gõ tới đâu thêm dấu chấm tới đó
type ONhapSo = { giaTri: number | null | undefined; doi: (v: number | null) => void; kieu: 'tien' | 'sl' | 'pt' | 'so' };
const DOC_VIET = {
  tien: { doc: docTien, viet: dinhDangSo },
  so: { doc: docTien, viet: (n: number) => String(n) },
  sl: { doc: docSoLuong, viet: dinhDangSoLuong },
  pt: { doc: (s: string) => { const n = docSoLuong(s); return n === null ? null : Math.round(n / 10); }, viet: dinhDangPhanTram },
};

export function useChuSo({ giaTri, doi, kieu }: ONhapSo) {
  const { doc, viet } = DOC_VIET[kieu];
  const [chu, datChu] = useState(giaTri == null ? '' : viet(giaTri));
  const cuoi = useRef(giaTri ?? null);
  useEffect(() => {
    if ((giaTri ?? null) !== cuoi.current) {
      cuoi.current = giaTri ?? null;
      datChu(giaTri == null ? '' : viet(giaTri));
    }
  }, [giaTri, viet]);
  return {
    value: chu,
    inputMode: (kieu === 'sl' || kieu === 'pt' ? 'decimal' : 'numeric') as 'decimal' | 'numeric',
    onChange: (e: { target: { value: string } }) => {
      let s = e.target.value;
      if (kieu === 'tien') {
        const am = s.trim().startsWith('-') ? '-' : '';
        const so = s.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15);
        s = so ? am + dinhDangSo(Number(so)) : am;
      } else s = s.replace(kieu === 'so' ? /[^\d-]/g : /[^\d.,-]/g, '');
      datChu(s);
      const v = s === '' ? null : doc(s);
      cuoi.current = v;
      doi(v);
    },
  };
}

export type LuaChon = { value: string | number; label: ReactNode; tim?: string; disabled?: boolean };

type OProps = {
  f: BieuMau;
  o: string;
  nhan: string;
  /** Tên ô trong khung lỗi, khi cần nói rõ hơn nhãn. Ví dụ "Hải, chưa chọn quỹ". */
  nhanLoi?: string | undefined;
  batBuoc?: boolean;
  /** Số dòng của ô nhập dài. */
  hang?: number;
  kieu?: 'chu' | 'dai' | 'matKhau' | 'tien' | 'sl' | 'pt' | 'so' | 'chon' | 'chonNhieu' | 'ngay' | 'ngayGio';
  luaChon?: LuaChon[];
  /** Chữ xám dưới ô. */
  goiY?: ReactNode;
  /** Chữ xanh dưới ô, hiện khi không có lỗi và cảnh báo. */
  tot?: ReactNode;
  canhBao?: ReactNode;
  hauTo?: ReactNode;
  cho?: string;
  khoa?: boolean;
  rong?: number;
  /** Cột quá hẹp thì chỉ tô đỏ ô, câu báo do cột bên cạnh hiện. */
  giauCau?: boolean;
  /** Giấu nhãn khi ô nằm trong bảng. */
  anNhan?: boolean;
  phai?: ReactNode;
  khiDoi?: (v: BatKy) => void;
  chon?: Partial<SelectProps>;
  tuDien?: string;
  tuDong?: boolean;
  /** Viết lại cho đúng dạng khi rời ô, ví dụ biển số. */
  chuan?: (s: string) => string;
  /** Thay ô nhập mặc định. */
  con?: (p: { id: string; value: BatKy; onChange: (v: unknown) => void; onBlur: () => void; status: '' | 'error' | 'warning' }) => ReactNode;
};

/** Một ô nhập có nhãn, dấu bắt buộc, và câu báo ngay bên dưới. */
export function O(p: OProps) {
  const { f, o, nhan, kieu = 'chu', cho, khoa } = p;
  // Ghi lại theo thứ tự vẽ, để khung lỗi liệt kê từ trên xuống dưới.
  f.nhan.delete(o);
  f.nhan.set(o, p.nhanLoi ?? nhan);
  const loi = f.loi[o];
  const cb = p.canhBao || f.canhBao[o];
  const status = loi ? 'error' : cb ? 'warning' : '';
  const id = idO(f.ma, o);
  const gt = layO(f.goc, o) as BatKy;
  const doi = (v: unknown) => {
    f.datO(o, v);
    p.khiDoi?.(v);
  };
  const roi = () => {
    f.cham(o);
    if (p.chuan && typeof gt === 'string' && p.chuan(gt) !== gt) doi(p.chuan(gt));
  };
  const chung = { id, disabled: khoa, 'aria-label': p.anNhan ? nhan : undefined, 'aria-invalid': loi ? true : undefined, 'aria-describedby': loi || cb ? `${id}-cau` : undefined } as const;
  const day: CSSProperties = { width: '100%' };

  let oNhap: ReactNode;
  if (p.con) oNhap = p.con({ id, value: gt, onChange: doi, onBlur: roi, status });
  else if (kieu === 'chon' || kieu === 'chonNhieu')
    oNhap = (
      <Select<BatKy, BatKy> {...chung} style={day} status={status} value={gt ?? undefined} placeholder={cho ?? 'Chọn'} options={p.luaChon as BatKy} mode={kieu === 'chonNhieu' ? 'multiple' : undefined}
        showSearch={{ filterOption: (tim: string, d: BatKy) => khopTim(String(d?.tim ?? d?.label ?? ''), tim) }}
        onChange={(v) => { doi(v ?? null); roi(); }} onBlur={roi} {...p.chon} />
    );
  else if (kieu === 'ngay' || kieu === 'ngayGio') oNhap = <ONgay {...chung} style={day} status={status} placeholder={cho ?? 'Chưa nhập'} giaTri={gt} gio={kieu === 'ngayGio'} doi={(v) => { doi(v); roi(); }} onBlur={roi} />;
  else if (kieu === 'dai') oNhap = <Input.TextArea {...chung} rows={p.hang ?? 2} status={status} value={gt ?? ''} placeholder={cho} onChange={(e) => doi(e.target.value)} onBlur={roi} />;
  else if (kieu === 'matKhau') oNhap = <Input.Password {...chung} status={status} value={gt ?? ''} autoComplete={p.tuDien ?? 'new-password'} onChange={(e) => doi(e.target.value)} onBlur={roi} />;
  else if (kieu === 'chu') oNhap = <Input {...chung} status={status} value={gt ?? ''} placeholder={cho} suffix={p.hauTo} autoComplete={p.tuDien ?? 'off'} autoFocus={p.tuDong} onChange={(e) => doi(e.target.value)} onBlur={roi} />;
  else oNhap = <OSo {...chung} kieu={kieu} status={status} giaTri={gt} doi={doi} placeholder={cho} suffix={p.hauTo ?? (kieu === 'tien' ? 'đ' : kieu === 'pt' ? '%' : undefined)} onBlur={roi} canPhai={p.anNhan} />;

  return (
    <div style={{ gridColumn: p.rong ? `span ${p.rong}` : undefined, minWidth: 0 }}>
      {!p.anNhan && (
        <Flex gap={6} align="center" style={{ height: 22, marginBottom: 6 }}>
          <label htmlFor={id}>{nhan}</label>
          {p.batBuoc && <span aria-hidden style={{ color: MAU.do }}>*</span>}
          {p.phai && <span style={{ marginLeft: 'auto' }}>{p.phai}</span>}
        </Flex>
      )}
      {oNhap}
      {loi && p.giauCau ? <span id={`${id}-cau`} hidden>{loi}</span> : loi ? <Cau id={`${id}-cau`}>{loi}</Cau> : cb ? <Cau k="canhBao" id={`${id}-cau`}>{cb}</Cau> : p.tot ? <Cau k="tot">{p.tot}</Cau> : p.goiY ? <Text type="secondary" style={{ fontSize: 13, display: 'block', marginTop: 4 }}>{p.goiY}</Text> : null}
    </div>
  );
}

function OSo({ giaTri, doi, kieu, canPhai, ...p }: ONhapSo & { canPhai?: boolean; id: string; disabled?: boolean; status: '' | 'error' | 'warning'; placeholder?: string; suffix?: ReactNode; onBlur: () => void }) {
  const so = useChuSo({ giaTri, doi, kieu });
  return <Input {...p} {...so} autoComplete="off" styles={canPhai ? { input: { textAlign: 'right' } } : undefined} />;
}
