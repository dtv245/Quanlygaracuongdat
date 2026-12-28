import { boDau, CAU } from '@garapro/core';
import { useState } from 'react';
import type { BieuMau } from './bieuMau.tsx';
import { O } from './bieuMau.tsx';
import { chonHang, type MatHang } from './danhMuc.ts';

/** Mã gần giống nhất với mã gõ sai: PT-55 gợi ý PT-05. */
export function maGan(ds: MatHang[], go: string): string | undefined {
  const g = boDau(go).replace(/\s/g, '');
  const khac = (ma: string) => {
    const m = boDau(ma);
    return Math.abs(m.length - g.length) + [...m].filter((c, i) => c !== g[i]).length;
  };
  const gan = ds.filter((m) => m.hoatDong).map((m) => ({ ma: m.ma, k: khac(m.ma) })).toSorted((a, b) => a.k - b.k)[0];
  return gan && gan.k <= 2 ? gan.ma : undefined;
}

type Props = { f: BieuMau; o: string; nhan: string; ds: MatHang[]; anNhan?: boolean; khiDoi?: (m: MatHang | undefined) => void; batBuoc?: boolean; goiY?: React.ReactNode };

/** Ô chọn hàng theo mã hoặc tên. Gõ mã không có thì chỉ ra mã gần giống. */
export function OChonHang({ ds, khiDoi, ...p }: Props) {
  const [go, datGo] = useState('');
  const laMa = /^[a-z]{2}-?\d+$/i.test(go.trim());
  return (
    <O {...p} kieu="chon" cho="Gõ mã hoặc tên hàng" luaChon={chonHang(ds)} khiDoi={(v) => khiDoi?.(ds.find((m) => m.id === v))}
      chon={{ onSearch: datGo, notFoundContent: laMa ? CAU.khongCoMa(go.trim().toUpperCase(), maGan(ds, go)) : 'Không tìm thấy' }} />
  );
}
