import { DatePicker, type DatePickerProps } from 'antd';
import { laNgay } from '@garapro/core';
import dayjs from 'dayjs';
import { type FocusEvent, useEffect, useMemo, useRef, useState } from 'react';

type Chung = Omit<DatePickerProps, 'value' | 'onChange' | 'picker' | 'multiple' | 'format' | 'showTime' | 'defaultValue'>;

/**
 * Giữ nguyên một đối tượng ngày khi giá trị không đổi. Tạo mới mỗi lần vẽ thì bộ chọn ngày tưởng giá trị vừa đổi,
 * đưa ô về ngày cũ và làm mất ngày người dùng đang gõ dở.
 */
const useNgay = (s: string | null | undefined) => useMemo(() => (s ? dayjs(s) : null), [s]);

const DAU_SAI = '!';
/** Chữ người dùng gõ mà không phải ngày có thật, ví dụ 30/02. */
export const laNgaySai = (v: unknown): v is string => typeof v === 'string' && v.startsWith(DAU_SAI);
/** Đọc chữ trong ô ngày. Sai thì giữ nguyên chữ đã gõ, thêm dấu ở đầu, để form báo "Không có ngày này". */
function docChu(chu: string, gio: boolean | undefined): string | null {
  if (!chu) return null;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})(?:, (\d{2}:\d{2}))?$/.exec(chu);
  const ngay = m && `${m[3]}-${m[2]}-${m[1]}`;
  if (!ngay || !laNgay(ngay) || Boolean(gio) !== Boolean(m[4]) || (m[4] && !/^([01]\d|2[0-3]):[0-5]\d$/.test(m[4]))) return `${DAU_SAI}${chu}`;
  return gio ? `${ngay}T${m[4]}` : ngay;
}

/**
 * Ô ngày, hoặc ngày kèm giờ. Giá trị là chữ "2026-12-31" hoặc "2026-12-31T17:00".
 * Gõ ngày không có thật thì chữ vẫn nằm trong ô và form báo sai, không lặng lẽ quay về ngày cũ.
 */
export function ONgay({ giaTri, doi, gio, onBlur, ...p }: Omit<Chung, 'onBlur'> & { giaTri: string | null | undefined; doi: (v: string | null) => void; gio?: boolean; onBlur?: () => void }) {
  const [dung, datDung] = useState(laNgaySai(giaTri) ? null : giaTri);
  if (!laNgaySai(giaTri) && giaTri !== dung) datDung(giaTri);
  const value = useNgay(dung);
  const cuoi = useRef(giaTri ?? null);
  useEffect(() => void (cuoi.current = giaTri ?? null), [giaTri]);
  const dat = (v: string | null) => {
    if (v === cuoi.current) return;
    cuoi.current = v;
    doi(v);
  };
  return (
    <DatePicker needConfirm={false} {...p} preserveInvalidOnBlur value={value} format={gio ? 'DD/MM/YYYY, HH:mm' : 'DD/MM/YYYY'} showTime={gio ? { format: 'HH:mm' } : false}
      onChange={(d) => dat(d ? d.format(gio ? 'YYYY-MM-DDTHH:mm' : 'YYYY-MM-DD') : null)}
      onBlur={(e: FocusEvent<HTMLElement>) => { dat(docChu((e.target as HTMLInputElement).value.trim(), gio)); onBlur?.(); }} />
  );
}

/** Ô chọn tháng. Giá trị là chữ "2026-12". */
export function OThang({ giaTri, doi, viet = '[Tháng] MM/YYYY', ...p }: Chung & { giaTri: string | null | undefined; doi: (v: string | null) => void; viet?: string }) {
  const value = useNgay(giaTri && `${giaTri}-01`);
  return <DatePicker aria-label="Tháng" {...p} picker="month" value={value} format={viet} onChange={(d) => doi(d ? d.format('YYYY-MM') : null)} />;
}

export type Ky = { tu: string; den: string };
/** Ô chọn khoảng ngày, luôn có đủ hai đầu. */
export function OKhoangNgay({ ky, doi, id, rong, nhan }: { ky: Ky; doi: (k: Ky) => void; id?: string; rong?: string | number; nhan?: string }) {
  const [tu, den] = [useNgay(ky.tu), useNgay(ky.den)];
  const value = useMemo(() => [tu, den] as [typeof tu, typeof den], [tu, den]);
  return (
    <DatePicker.RangePicker {...(id ? { id } : {})} {...(nhan ? { 'aria-label': nhan } : {})} style={{ width: rong }} allowClear={false} format="DD/MM/YYYY" value={value}
      onChange={(v) => { if (v?.[0] && v[1]) doi({ tu: v[0].format('YYYY-MM-DD'), den: v[1].format('YYYY-MM-DD') }); }} />
  );
}
