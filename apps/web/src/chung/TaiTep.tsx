import { CameraOutlined, DeleteOutlined, FileOutlined, FilePdfOutlined } from '@ant-design/icons';
import { App, Button, Flex, Image, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useMayAnh } from '../man/chup/MayAnh.tsx';
import { ghiDangTai, LoiApi, taiLen, type Tep } from './api.ts';

type Props = { id?: string; ds: Tep[]; doi: (ds: Tep[]) => void; nhieu?: boolean; nhan?: string; nhanFile?: string; /** Ảnh xe: trên điện thoại thì mở khung camera chụp được nhiều tấm. */ anhXe?: boolean; khoa?: boolean };

export const duongTep = (id: number) => `/api/tep/${id}`;

/** Chọn hoặc chụp ảnh, file. Tải lên ngay, form chỉ giữ mã file. */
export function TaiTep({ id, ds, doi, nhieu = true, nhan = 'Thêm ảnh', nhanFile = 'image/*,application/pdf', anhXe, khoa }: Props) {
  const o = useRef<HTMLInputElement>(null);
  const [dangTai, datDangTai] = useState(false);
  const { message } = App.useApp();
  // Ảnh tải xong sau vài giây, lúc đó danh sách có thể đã khác lúc bấm chọn.
  const moiNhat = useRef({ ds, doi });
  useEffect(() => void (moiNhat.current = { ds, doi }));
  const them = async (files: File[]): Promise<boolean> => {
    datDangTai(true);
    const moi: Tep[] = [];
    let duoc = true;
    try {
      for (const t of files) moi.push(await taiLen(t));
    } catch (e) {
      duoc = false;
      void message.error(e instanceof LoiApi ? e.message : 'Chưa tải được file');
    } finally {
      datDangTai(false);
      if (moi.length) {
        // Hai lượt tải xong cùng lúc thì màn hình chưa kịp vẽ lại, nên tự nhớ danh sách mới để lượt sau không ghi đè mất ảnh của lượt trước.
        moiNhat.current.ds = nhieu ? [...moiNhat.current.ds, ...moi] : moi.slice(-1);
        moiNhat.current.doi(moiNhat.current.ds);
      }
    }
    return duoc;
  };
  const chonFile = () => o.current?.click();
  const { mo, khung } = useMayAnh({ loai: 'anh_xe', xong: (a) => ghiDangTai(them(a)), mayCuaMay: chonFile, coSan: chonFile });
  const camTay = window.matchMedia('(pointer: coarse)').matches;
  return (
    <Flex gap={8} wrap align="center">
      {ds.map((t) => (
        <Flex key={t.id} vertical align="center" gap={2} style={{ width: 88 }}>
          <XemTep tep={t} />
          {!khoa && <Button type="text" size="small" icon={<DeleteOutlined aria-hidden />} aria-label={`Bỏ ${t.ten}`} onClick={() => doi(ds.filter((x) => x.id !== t.id))} />}
        </Flex>
      ))}
      {!khoa && <Button id={id} icon={<CameraOutlined aria-hidden />} loading={dangTai} onClick={anhXe && camTay ? mo : chonFile}>{nhan}</Button>}
      <input ref={o} type="file" hidden multiple={nhieu} accept={nhanFile} aria-label={nhan} onChange={(e) => { const chon = [...(e.target.files ?? [])]; e.target.value = ''; if (chon.length) ghiDangTai(them(chon)); }} />
      {khung}
    </Flex>
  );
}

export function XemTep({ tep, rong = 80 }: { tep: Tep; rong?: number }) {
  if (tep.kieu.startsWith('image/') && tep.kieu !== 'image/heic') return <Image src={duongTep(tep.id)} alt={tep.ten} width={rong} height={rong} style={{ objectFit: 'cover', borderRadius: 6 }} />;
  return (
    <a href={duongTep(tep.id)} target="_blank" rel="noreferrer" style={{ width: rong, textAlign: 'center' }}>
      {tep.kieu === 'application/pdf' ? <FilePdfOutlined style={{ fontSize: 28 }} /> : <FileOutlined style={{ fontSize: 28 }} />}
      <Typography.Text ellipsis style={{ display: 'block', fontSize: 12 }}>{tep.ten}</Typography.Text>
    </a>
  );
}
