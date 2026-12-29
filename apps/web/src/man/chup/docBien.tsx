import { CAU_AI } from '@garapro/core';
import { CameraOutlined } from '@ant-design/icons';
import { App, Button, Image } from 'antd';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { guiAnh, LoiApi } from '../../chung/api.ts';
import { useTinhTrangAi } from '../../chung/oAi.tsx';
import { thuNho } from './khoAnh.ts';
import { useMayAnh } from './MayAnh.tsx';

export type BienDoc = { bienSo: string; gan: { bienSo: string; khach: string } | null };

/**
 * Chụp hoặc chọn ảnh biển số rồi để AI đọc. Người dùng so lại rồi mới dùng, AI không tự ghi gì vào sổ.
 * `anh` là ảnh vừa chụp để so lại, `o` là ô chọn file và khung camera.
 */
export function useDocBien({ duong = '/ai/doc-bien-so', truoc, xong }: { duong?: string; truoc?: (anh: File) => void; xong: (kq: BienDoc) => void }): { dang: boolean; mo: () => void; anh: ReactNode; o: ReactNode } {
  const { message } = App.useApp();
  const [dang, datDang] = useState(false);
  const chon = useRef<HTMLInputElement>(null);
  const [url, datUrl] = useState<string | null>(null);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const doc = async (tep: File) => {
    truoc?.(tep);
    datUrl(URL.createObjectURL(tep));
    datDang(true);
    try {
      xong(await guiAnh<BienDoc>(duong, await thuNho(tep)));
    } catch (e) {
      void message.error(e instanceof LoiApi ? e.message : CAU_AI.khongBien, 8);
    } finally {
      datDang(false);
    }
  };
  const chonFile = () => chon.current?.click();
  const { mo, khung } = useMayAnh({ loai: 'bien_so', xong: ([a]) => { if (a) void doc(a); }, mayCuaMay: chonFile, coSan: chonFile });
  return {
    dang,
    mo,
    anh: url && <Image src={url} alt="Ảnh biển số vừa chụp" height={24} width={40} style={{ objectFit: 'cover', borderRadius: 4 }} />,
    o: <>{khung}<input ref={chon} type="file" hidden accept="image/*" aria-label="Ảnh biển số" onChange={(e) => { const t = e.target.files?.[0]; e.target.value = ''; if (t) void doc(t); }} /></>,
  };
}

/** Nút Chụp biển số đứng cạnh ô gõ biển. Đang tắt AI thì không hiện. */
export function NutChupBien({ xong }: { xong: (bienSo: string) => void }) {
  const san = useTinhTrangAi() === 'san_sang';
  const { dang, mo, anh, o } = useDocBien({ xong: (kq) => xong(kq.bienSo) });
  return san && <><Button icon={<CameraOutlined aria-hidden />} loading={dang} onClick={mo}>{dang ? 'Đang đọc biển số' : 'Chụp biển số'}</Button>{anh}{o}</>;
}
