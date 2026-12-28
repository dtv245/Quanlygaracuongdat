import { LoiNghiepVu } from '../khung/loi.ts';
import type { Db } from '../db/mo.ts';

type Cot = string | [string, (v: never) => string];
const chuTrong = (v: unknown) => (v === null || v === undefined || v === '' ? 'để trống' : v === true ? 'có' : v === false ? 'không' : String(v));

/** Câu "trước và sau" cho nhật ký: "điện thoại 0912 thành 0913, vị trí để trống thành Kệ A3". */
export function doiThanh<T extends object>(cu: T, moi: Partial<T>, cot: Partial<Record<keyof T, Cot>>): string {
  return (Object.entries(cot) as [keyof T, Cot][])
    .filter(([k]) => k in moi && JSON.stringify(cu[k] ?? null) !== JSON.stringify(moi[k] ?? null))
    .map(([k, c]) => {
      const [ten, viet] = typeof c === 'string' ? [c, chuTrong] : [c[0], (v: unknown) => (v === null || v === undefined ? 'để trống' : (c[1] as (v: unknown) => string)(v))];
      return `${ten} ${viet(cu[k])} thành ${viet(moi[k])}`;
    })
    .join(', ');
}

type KhoaNgoai = { bang: string; cot: string };
const nho = new WeakMap<object, Map<string, KhoaNgoai[]>>();

/** Mọi cột trong cơ sở dữ liệu trỏ tới một bảng, đọc từ khóa ngoại. Thêm bảng mới thì tự có. */
export function troToi(db: Db, dich: string): KhoaNgoai[] {
  const s = db.$client;
  let m = nho.get(s);
  if (!m) {
    m = new Map();
    for (const { name } of s.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]) {
      for (const k of s.pragma(`foreign_key_list("${name}")`) as { table: string; from: string }[]) m.set(k.table, [...(m.get(k.table) ?? []), { bang: name, cot: k.from }]);
    }
    nho.set(s, m);
  }
  return m.get(dich) ?? [];
}

/** Mục danh mục này đã có chỗ nào dùng chưa. */
export const dangDung = (db: Db, bang: string, id: number, tru: string[] = []): boolean =>
  troToi(db, bang).some((k) => !tru.includes(k.bang) && db.$client.prepare(`SELECT 1 FROM "${k.bang}" WHERE "${k.cot}" = ? LIMIT 1`).get(id) !== undefined);

export function chanXoa(ten: string, vi: string, neu = 'Nếu không dùng nữa'): never {
  throw new LoiNghiepVu('CHUA_XOA_DUOC', `${vi} ${neu}, hãy chọn Ngừng dùng. Lịch sử vẫn được giữ.`, { tieuDe: `Chưa xóa được ${ten}` });
}
