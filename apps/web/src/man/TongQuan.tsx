import { Trang } from '../khung/Trang.tsx';
import { ChoDuyet } from './ChoDuyet.tsx';
import { NhacDinhKy } from './thuChi/DinhKy.tsx';

export function TongQuan() {
  return <Trang ten="Tổng quan"><ChoDuyet /><NhacDinhKy ten="Khoản chi sắp đến hạn" /></Trang>;
}
