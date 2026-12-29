import { congNgay, dinhDangLuc, dinhDangTien, gioCua, lucCua } from '@garapro/core';
import type { DongRa, DongVao } from './chung.tsx';

export const cauConNo = (r: DongRa): string => (r.lyDo === 'Ra tạm' ? (r.dangRaTam ? 'Xe còn quay lại' : `Đã về lúc ${gioCua(r.veLuc ?? 0)}`) : r.conNo > 0 ? dinhDangTien(r.conNo) : r.don ? 'Đã trả đủ' : 'Không phải thu');
/** "Đã ra lúc 16:35", ra hôm khác thì thêm ngày. */
export const bayGioODau = (r: DongVao, ngay: string): string => (r.raLuc === null ? (r.dangRaTam ? 'Đang ra tạm' : 'Còn trong gara') : `Đã ra lúc ${r.raLuc >= lucCua(ngay) && r.raLuc < lucCua(congNgay(ngay, 1)) ? gioCua(r.raLuc) : dinhDangLuc(r.raLuc)}`);
