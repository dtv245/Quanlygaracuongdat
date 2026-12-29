import { Button, Flex, Result, Spin } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { guiTho, lay, type LoiApi } from '../../chung/api.ts';
import { ChupHoaDon } from './ChupHoaDon.tsx';
import { KiemXeDienThoai } from './KiemXeDienThoai.tsx';
import { KhungDt, type Toi } from './khungDienThoai.tsx';

/** Trang trên điện thoại, mở bằng mã QR. Không cần tài khoản, chỉ làm được đúng việc của mã đã quét. */
export function DienThoai() {
  const [toi, datToi] = useState<Toi | null>(null);
  const [loi, datLoi] = useState<string | null>(null);
  const taiToi = useCallback(async () => datToi(await lay<Toi>('/chup/toi')), []);
  useEffect(() => {
    const ma = window.location.pathname.split('/')[2] ?? '';
    // Quét mã mới thì nối bằng mã đó. Mở lại trang cũ thì dùng lần nối trước.
    guiTho('/chup/noi', { ma }).catch(async (e: LoiApi) => { if (e.http === 0) throw e; await lay('/chup/toi').catch(() => { throw e; }); }).then(taiToi).catch((e: Error) => datLoi(e.message));
  }, [taiToi]);
  if (loi) return <KhungDt tieuDe="Nối điện thoại"><Result status="warning" title="Chưa nối được" subTitle={loi} extra={<Button size="large" onClick={() => window.location.reload()}>Thử lại</Button>} /></KhungDt>;
  if (!toi) return <KhungDt tieuDe="Nối điện thoại"><Flex justify="center" style={{ padding: 80 }}><Spin size="large" /></Flex></KhungDt>;
  return toi.viec === 'kiem_xe' ? <KiemXeDienThoai toi={toi} /> : <ChupHoaDon toi={toi} taiToi={taiToi} />;
}
