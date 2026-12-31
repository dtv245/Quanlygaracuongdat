import { CAU_AI } from '@garapro/core';
import { Button, Flex, Spin, Typography } from 'antd';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { guiAnh } from '../../chung/api.ts';
import { BienSo, MAU } from '../../chung/hienThi.tsx';
import { thuNho } from './khoAnh.ts';
import { useMayAnh } from './MayAnh.tsx';

const { Text } = Typography;
/** Máy chủ đọc biển rồi so luôn với sổ. `gan` là xe có biển chỉ khác một ký tự, phải hỏi lại người quét. */
export type KqQuet = { bienSo: string; gan: { bienSo: string; khach: string } | null; trongSo: { tiepNhanId: number; raTam: boolean } | null; lanTruoc: string | null; moLai: number | null };
type AnhQuet = { id: number; tep: File; url: string; tt: 'cho' | 'hoi' | 'co' | 've' | 'la' | 'loi'; kq?: KqQuet; bien?: string; loi?: string };

/**
 * Quét biển số cả bãi: camera mở liên tục, chụp xe nào thì xếp hàng đọc xe đó, người quét cứ đi tiếp không phải chờ.
 * Đọc lần lượt từng ảnh để máy chính không bị dồn. Đọc xong thì báo lại bằng `thay`, không tự ghi gì vào sổ.
 */
export function useQuetBien({ thay }: { thay: (bien: string, trongSo: KqQuet['trongSo']) => void }) {
  const [ds, datDs] = useState<AnhQuet[]>([]);
  const so = useRef(0);
  const hang = useRef<Promise<void>>(Promise.resolve());
  const conMo = useRef(true);
  const url = useRef(new Set<string>());
  const thayMoi = useRef(thay);
  useEffect(() => void (thayMoi.current = thay));
  useEffect(() => { const u = url.current; conMo.current = true; return () => { conMo.current = false; u.forEach((x) => URL.revokeObjectURL(x)); }; }, []);
  const sua = useCallback((id: number, moi: Partial<AnhQuet>) => datDs((cu) => cu.map((x) => (x.id === id ? { ...x, ...moi } : x))), []);
  const nhan = useCallback((id: number, bien: string, trongSo: KqQuet['trongSo']) => {
    thayMoi.current(bien, trongSo);
    sua(id, { tt: trongSo ? (trongSo.raTam ? 've' : 'co') : 'la', bien });
  }, [sua]);
  const doc = useCallback((id: number, tep: File) => {
    hang.current = hang.current.then(async () => {
      if (!conMo.current) return;
      try {
        const kq = await guiAnh<KqQuet>('/chup/bien-so', await thuNho(tep));
        if (kq.gan) sua(id, { tt: 'hoi', kq });
        else nhan(id, kq.bienSo, kq.trongSo);
      } catch (e) {
        sua(id, { tt: 'loi', loi: (e as Error).message || CAU_AI.khongBien });
      }
    });
  }, [nhan, sua]);
  const them = (teps: File[]) => {
    for (const tep of teps) {
      const id = ++so.current;
      const u = URL.createObjectURL(tep);
      url.current.add(u);
      datDs((cu) => [{ id, tep, url: u, tt: 'cho' }, ...cu]);
      doc(id, tep);
    }
  };
  const bo = (id: number) => datDs((cu) => cu.filter((x) => x.id !== id));
  const docLai = (x: AnhQuet) => { sua(x.id, { tt: 'cho' }); doc(x.id, x.tep); };
  const chup = useRef<HTMLInputElement>(null);
  const chon = useRef<HTMLInputElement>(null);
  const dangDoc = ds.filter((x) => x.tt === 'cho').length;
  const canXem = ds.filter((x) => x.tt === 'hoi' || x.tt === 'loi');
  const gan = (d: AnhQuet, tim: (bien: string) => KqQuet['trongSo']): ReactNode => <TheQuet key={d.id} x={d} la={(b) => nhan(d.id, b, tim(b))} docLai={() => docLai(d)} bo={() => bo(d.id)} />;
  const moi = ds[0];
  // Trong khung camera chỉ hiện xe vừa quét. Chỗ này cao cố định: cao thấp thay đổi thì hình camera co lại, máy tưởng đã sang xe khác rồi chụp lại xe cũ.
  const { mo, khung } = useMayAnh({
    loai: 'bien_so', lienTuc: true, xong: them, mayCuaMay: () => chup.current?.click(), coSan: () => chon.current?.click(),
    ke: <div aria-live="polite" style={{ height: 104, overflow: 'auto' }}>{moi ? <TheQuet x={moi} /> : <Text type="secondary">Đưa máy tới từng xe. Chụp xong xe nào thì đi tiếp xe sau, không phải chờ đọc.</Text>}{canXem.length + dangDoc > 1 && <Text type="secondary" style={{ fontSize: 13 }}>{[dangDoc > 0 && `${dangDoc} ảnh đang đọc`, canXem.length > 0 && `${canXem.length} ảnh cần xem lại`].filter(Boolean).join(', ')}</Text>}</div>,
  });
  const nhanFile = (e: React.ChangeEvent<HTMLInputElement>) => { const t = [...(e.target.files ?? [])]; e.target.value = ''; them(t); };
  return {
    mo, dangDoc, canXem, xoa: () => datDs([]), the: gan,
    o: <>{khung}<input ref={chup} type="file" hidden accept="image/*" capture="environment" aria-label="Quét biển số" onChange={nhanFile} /><input ref={chon} type="file" hidden multiple accept="image/*" aria-label="Ảnh biển số có sẵn" onChange={nhanFile} /></>,
  };
}

/** Một ảnh vừa quét. Có các nút khi phải hỏi lại hoặc đọc không ra. */
function TheQuet({ x, la, docLai, bo }: { x: AnhQuet; la?: (bien: string) => void; docLai?: () => void; bo?: () => void }) {
  const cau: Record<AnhQuet['tt'], ReactNode> = {
    cho: <Flex gap={8} align="center"><Spin size="small" /><Text>Đang đọc biển số</Text></Flex>,
    co: <Text style={{ color: MAU.xanh }}>Có trong sổ, đã đánh dấu Có xe</Text>,
    ve: <Text style={{ color: MAU.xanh }}>Xe ra tạm đã về, đã đánh dấu Có xe</Text>,
    la: <Text style={{ color: MAU.do }}>Chưa có trong sổ, là xe mới vào</Text>,
    hoi: <Text>Đọc được {x.kq?.bienSo}. Trong sổ có {x.kq?.gan?.bienSo}, {x.kq?.gan?.khach}. Nhìn lại biển rồi chọn.</Text>,
    loi: <Text style={{ color: MAU.do }}>{x.loi}</Text>,
  };
  return (
    <Flex gap={12} align="flex-start" style={{ padding: '8px 0' }}>
      <img src={x.url} alt="Ảnh biển số vừa quét" style={{ width: 76, height: 56, objectFit: 'cover', borderRadius: 6, background: '#f5f5f5' }} />
      <Flex vertical gap={6} align="flex-start" style={{ minWidth: 0, flex: 1 }}>
        {x.bien && <BienSo so={x.bien} />}
        {cau[x.tt]}
        {la && x.tt === 'hoi' && x.kq?.gan && <Flex gap={8} wrap><Button type="primary" onClick={() => la(x.kq?.gan?.bienSo as string)}>Là xe {x.kq.gan.bienSo}</Button><Button onClick={() => la(x.kq?.bienSo as string)}>Đúng là {x.kq.bienSo}</Button></Flex>}
        {bo && x.tt === 'loi' && <Flex gap={8} wrap><Button onClick={docLai}>Đọc lại</Button><Button onClick={bo}>Bỏ ảnh này</Button></Flex>}
      </Flex>
    </Flex>
  );
}
