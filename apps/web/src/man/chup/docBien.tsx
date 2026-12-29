import { CAU_AI } from '@garapro/core';
import { CameraOutlined } from '@ant-design/icons';
import { App, Button } from 'antd';
import { type ReactNode, useRef, useState } from 'react';
import { guiAnh, LoiApi } from '../../chung/api.ts';
import { useTinhTrangAi } from '../../chung/oAi.tsx';
import { thuNho } from './khoAnh.ts';

export type BienDoc = { bienSo: string; gan: { bienSo: string; khach: string } | null };

/** Chụp hoặc chọn ảnh biển số rồi để AI đọc. Người dùng so lại rồi mới dùng, AI không tự ghi gì vào sổ. */
export function useDocBien({ duong = '/ai/doc-bien-so', truoc, xong }: { duong?: string; truoc?: (anh: File) => void; xong: (kq: BienDoc) => void }): { dang: boolean; mo: () => void; o: ReactNode } {
  const { message } = App.useApp();
  const [dang, datDang] = useState(false);
  const chon = useRef<HTMLInputElement>(null);
  const doc = async (tep: File) => {
    truoc?.(tep);
    datDang(true);
    try {
      xong(await guiAnh<BienDoc>(duong, await thuNho(tep)));
    } catch (e) {
      void message.error(e instanceof LoiApi ? e.message : CAU_AI.khongBien, 8);
    } finally {
      datDang(false);
    }
  };
  return {
    dang,
    mo: () => chon.current?.click(),
    o: <input ref={chon} type="file" hidden accept="image/*" aria-label="Ảnh biển số" onChange={(e) => { const t = e.target.files?.[0]; e.target.value = ''; if (t) void doc(t); }} />,
  };
}

/** Nút Chụp biển số đứng cạnh ô gõ biển. Đang tắt AI thì không hiện. */
export function NutChupBien({ xong }: { xong: (bienSo: string) => void }) {
  const san = useTinhTrangAi() === 'san_sang';
  const { dang, mo, o } = useDocBien({ xong: (kq) => xong(kq.bienSo) });
  return san && <><Button icon={<CameraOutlined aria-hidden />} loading={dang} onClick={mo}>{dang ? 'Đang đọc biển số' : 'Chụp biển số'}</Button>{o}</>;
}
