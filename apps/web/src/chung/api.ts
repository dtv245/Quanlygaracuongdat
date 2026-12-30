export type CanhBao = { ma: string; tieuDe: string; noiDung: string; o?: string; ngan?: string; nutTiep?: string; nutLui?: string; canLyDo?: boolean };
type NoiDungLoi = { ma?: string; thongBao?: string; loi?: Record<string, string>; canhBao?: CanhBao[]; canDuyet?: string[] } & Record<string, unknown>;

export class LoiApi extends Error {
  readonly http: number;
  readonly nd: NoiDungLoi;
  constructor(http: number, nd: NoiDungLoi) {
    super(nd.thongBao ?? 'Máy chủ không trả lời. Kiểm tra máy chính và mạng Wi-Fi.');
    this.http = http;
    this.nd = nd;
  }
}

async function goi<T>(duong: string, tc: RequestInit): Promise<T> {
  let tra: Response;
  try {
    tra = await fetch(`/api${duong}`, tc);
  } catch {
    throw new LoiApi(0, { ma: 'MAT_KET_NOI', thongBao: 'Không nối được tới máy chính. Nội dung bạn nhập vẫn còn trên màn hình.' });
  }
  const nd = (await tra.json().catch(() => ({}))) as NoiDungLoi;
  if (!tra.ok) throw new LoiApi(tra.status, nd);
  return nd as T;
}

export const lay = <T>(duong: string) => goi<T>(duong, { headers: { Accept: 'application/json' } });

export const guiTho = <T>(duong: string, than: unknown, dau: Record<string, string> = {}, ngat?: AbortSignal) =>
  goi<T>(duong, { method: 'POST', headers: { 'Content-Type': 'application/json', ...dau }, body: JSON.stringify(than), signal: ngat ?? null });

export type KetQuaThu<X = unknown> = { loi: Record<string, string>; canhBao: CanhBao[]; canDuyet: string[]; xem: X | null };
/** Gửi thử để máy chủ kiểm tra, không ghi gì. */
export const thu = <X>(duong: string, dl: unknown) => guiTho<KetQuaThu<X>>(duong, { dl }, { 'X-Kiem-Tra': '1' });

export type Tep = { id: number; ten: string; kieu: string };
export const taiLen = (tep: File, duong = '/tep') =>
  goi<Tep>(duong, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-Ten-Tep': encodeURIComponent(tep.name) }, body: tep });

/** Tải file lên và báo đã được bao nhiêu phần trăm. fetch không cho biết phần đã gửi nên phải dùng cách này. */
export function taiLenTheoDoi(nd: Blob, ten: string, tienDo: (phanTram: number) => void, ngat: AbortSignal): Promise<Tep> {
  return new Promise((xong, loi) => {
    const x = new XMLHttpRequest();
    x.open('POST', '/api/tep');
    x.setRequestHeader('Content-Type', 'application/octet-stream');
    x.setRequestHeader('X-Ten-Tep', encodeURIComponent(ten));
    x.upload.addEventListener('progress', (e) => { if (e.lengthComputable) tienDo(Math.round((e.loaded / e.total) * 100)); });
    x.addEventListener('load', () => {
      let tra: NoiDungLoi = {};
      try { tra = JSON.parse(x.responseText) as NoiDungLoi; } catch { /* Máy chủ trả về không phải JSON thì báo câu chung. */ }
      if (x.status === 200) xong(tra as unknown as Tep);
      else loi(new LoiApi(x.status, tra));
    });
    x.addEventListener('error', () => loi(new LoiApi(0, { ma: 'MAT_KET_NOI', thongBao: 'Không nối được tới máy chính. Nội dung bạn nhập vẫn còn trên màn hình.' })));
    x.addEventListener('abort', () => loi(new LoiApi(0, { ma: 'DA_BO' })));
    ngat.addEventListener('abort', () => x.abort(), { once: true });
    x.send(nd);
  });
}

/** Gửi thẳng nội dung ảnh, máy chủ đọc xong thì bỏ. */
export const guiAnh = <T>(duong: string, nd: Blob) => goi<T>(duong, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: nd });

/** Các lần tải file chưa xong. Bấm Lưu lúc này thì form phải chờ, nếu không phiếu lưu xong mà mất ảnh. */
const dangTai = new Set<Promise<boolean>>();
export const conDangTai = () => dangTai.size > 0;
/** Chờ mọi file tải xong. Trả false khi có file tải hỏng. */
export const choTaiXong = async (): Promise<boolean> => (await Promise.all(dangTai)).every(Boolean);
export function ghiDangTai(viec: Promise<boolean>): void {
  dangTai.add(viec);
  void viec.finally(() => dangTai.delete(viec));
}

/** Khóa cho mỗi lần bấm lưu. Không dùng randomUUID vì trình duyệt chỉ cho dùng khi có HTTPS. */
export function khoaMoi(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Ghép tham số vào đường dẫn, bỏ các ô trống. */
export function hoi(duong: string, ts: Record<string, string | number | boolean | null | undefined>): string {
  const q = new URLSearchParams(Object.entries(ts).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, String(v)]));
  return q.size ? `${duong}?${q}` : duong;
}
