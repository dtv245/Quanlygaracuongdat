import { FileExcelOutlined } from '@ant-design/icons';
import type { OExcel } from '@garapro/core';
import { App, Button } from 'antd';
import { useRef, useState } from 'react';
import { guiAnh, LoiApi } from './api.ts';

export type BangExcel = { trang: string; bang: OExcel[][] };

/** Chọn một file .xlsx, máy chủ đọc ra bảng rồi bỏ file. Chưa ghi gì vào kho. */
export function NutExcel({ nhan, xong, chinh }: { nhan: string; xong: (b: BangExcel, tenTep: string) => void; chinh?: boolean }) {
  const { notification } = App.useApp();
  const o = useRef<HTMLInputElement>(null);
  const [dang, datDang] = useState(false);
  const doc = async (t: File) => {
    datDang(true);
    try {
      xong(await guiAnh<BangExcel>('/kho/doc-excel', t), t.name);
    } catch (e) {
      if (!(e instanceof LoiApi)) throw e;
      notification.error({ title: `Chưa đọc được ${t.name}`, description: e.http === 413 ? 'File lớn hơn 10 MB. Chia nhỏ rồi nhập từng phần.' : e.message });
    } finally {
      datDang(false);
    }
  };
  return (
    <>
      <Button icon={<FileExcelOutlined aria-hidden />} type={chinh ? 'primary' : 'default'} ghost={Boolean(chinh)} loading={dang} onClick={() => o.current?.click()}>{nhan}</Button>
      <input ref={o} type="file" hidden accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label={nhan} onChange={(e) => { const t = e.target.files?.[0]; e.target.value = ''; if (t) void doc(t); }} />
    </>
  );
}
