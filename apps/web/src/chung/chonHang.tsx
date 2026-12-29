import { boDau, CAU } from '@garapro/core';
import { useState } from 'react';
import type { BieuMau } from './bieuMau.tsx';
import { O } from './bieuMau.tsx';
import { chonHang, type MatHang } from './danhMuc.ts';

/** Số lần thêm, bớt, đổi một chữ để từ này thành từ kia. */
function khac(a: string, b: string): number {
  let hang = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const moi = [i];
    for (let j = 1; j <= b.length; j++) moi[j] = Math.min((hang[j] ?? 0) + 1, (moi[j - 1] ?? 0) + 1, (hang[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
    hang = moi;
  }
  return hang[b.length] ?? 0;
}

/** Mã gần giống nhất với mã gõ sai: PT-55 gợi ý PT-05, PT-2 gợi ý PT-02. */
export function maGan(ds: MatHang[], go: string): string | undefined {
  const chuan = (s: string) => boDau(s).replace(/\s/g, '');
  const boSo0 = (s: string) => s.replace(/\D0+(?=\d)/g, (x) => x[0] ?? '');
  const g = chuan(go);
  const gan = ds
    .filter((m) => m.hoatDong)
    .map((m) => ({ ma: m.ma, k: boSo0(chuan(m.ma)) === boSo0(g) ? 0 : khac(chuan(m.ma), g) }))
    .toSorted((a, b) => a.k - b.k)[0];
  return gan && gan.k <= 2 && gan.k < g.length - 1 ? gan.ma : undefined;
}

type Props = { f: BieuMau; o: string; nhan: string; nhanLoi?: string; ds: MatHang[]; anNhan?: boolean; khiDoi?: (m: MatHang | undefined) => void; batBuoc?: boolean; goiY?: React.ReactNode; tot?: React.ReactNode; cho?: string; /** Hiện khi gõ mã hoặc tên không có trong kho. */ khongCo?: (go: string) => React.ReactNode };

/** Ô chọn hàng theo mã hoặc tên. Gõ mã không có thì chỉ ra mã gần giống. */
export function OChonHang({ ds, khiDoi, khongCo, cho = 'Gõ mã hoặc tên hàng', ...p }: Props) {
  const [go, datGo] = useState('');
  const laMa = /^[a-z]{2}-?\d+$/i.test(go.trim());
  return (
    <O {...p} kieu="chon" cho={cho} luaChon={chonHang(ds)} khiDoi={(v) => khiDoi?.(ds.find((m) => m.id === v))}
      chon={{ onSearch: datGo, notFoundContent: khongCo && go.trim() ? khongCo(go.trim()) : laMa ? CAU.khongCoMa(go.trim().toUpperCase(), maGan(ds, go)) : 'Không tìm thấy' }} />
  );
}
