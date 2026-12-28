import type { ThongTinGara, VaiTro } from '@garapro/core';
import { useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';
import { lay } from './api.ts';

export type HeThong = {
  phienBan: string;
  homNay: string;
  /** Chưa đăng nhập thì chỉ có tên và địa chỉ. */
  gara: (Pick<ThongTinGara, 'ten' | 'diaChi'> & Partial<ThongTinGara>) | null;
  chuaCaiDat: boolean;
  nguoi: { id: number; ten: string; vaiTro: VaiTro } | null;
  /** Đồng hồ của máy chính. */
  luc: number;
};
/** Máy đang mở có thể chạy lệch giờ, nên giờ nào cũng tính theo đồng hồ của máy chính. */
let lechGio = 0;
export const bayGio = (): number => Date.now() + lechGio;

export const useHeThong = () => useQuery({ queryKey: ['he-thong'], queryFn: async () => { const { luc, ...d } = await lay<HeThong>('/he-thong'); lechGio = luc - Date.now(); return d; }, refetchInterval: 60_000 });

type Phien = Omit<HeThong, 'nguoi' | 'luc'> & { nguoi: NonNullable<HeThong['nguoi']>; laChu: boolean };
export const NguCanhPhien = createContext<Phien | null>(null);

/** Người đang đăng nhập và ngày hôm nay theo đồng hồ của máy chính. */
export function usePhien(): Phien {
  const p = useContext(NguCanhPhien);
  if (!p) throw new Error('Chưa đăng nhập');
  return p;
}
