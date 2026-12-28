import { DatePicker, type DatePickerProps } from 'antd';
import dayjs from 'dayjs';
import { useMemo } from 'react';

type Chung = Omit<DatePickerProps, 'value' | 'onChange' | 'picker' | 'multiple' | 'format' | 'showTime' | 'defaultValue'>;

/**
 * Giữ nguyên một đối tượng ngày khi giá trị không đổi. Tạo mới mỗi lần vẽ thì bộ chọn ngày tưởng giá trị vừa đổi,
 * đưa ô về ngày cũ và làm mất ngày người dùng đang gõ dở.
 */
const useNgay = (s: string | null | undefined) => useMemo(() => (s ? dayjs(s) : null), [s]);

/** Ô ngày, hoặc ngày kèm giờ. Giá trị là chữ "2026-12-31" hoặc "2026-12-31T17:00". */
export function ONgay({ giaTri, doi, gio, ...p }: Chung & { giaTri: string | null | undefined; doi: (v: string | null) => void; gio?: boolean }) {
  const value = useNgay(giaTri);
  return <DatePicker needConfirm={false} {...p} value={value} format={gio ? 'DD/MM/YYYY, HH:mm' : 'DD/MM/YYYY'} showTime={gio ? { format: 'HH:mm' } : false} onChange={(d) => doi(d ? d.format(gio ? 'YYYY-MM-DDTHH:mm' : 'YYYY-MM-DD') : null)} />;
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
