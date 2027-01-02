import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Flex } from 'antd';
import type { ReactNode } from 'react';
import type { BieuMau } from './bieuMau.tsx';
import { Cau } from './hienThi.tsx';

export type CotNhap = { ten: string; rong?: number; phai?: boolean; o: (i: number) => ReactNode };
type Props = { f: BieuMau; o?: string; cot: CotNhap[]; dongMoi?: () => unknown; nutThem?: string; nutKhac?: ReactNode; toiThieu?: number; /** Nút thêm dòng đã nằm ở đầu khối thì giấu nút dưới bảng. */ anNut?: boolean; /** Bảng nhiều cột: thu lề giữa các ô cho vừa màn hình. */ gon?: boolean };

/** Bảng có nhiều dòng nhập. Mỗi ô tự báo lỗi ngay trong ô. */
export function BangNhap({ f, o = 'dong', cot, dongMoi, nutThem = 'Thêm dòng', nutKhac, toiThieu = 1, anNut, gon }: Props) {
  const ds = (f.gt[o] ?? []) as unknown[];
  return (
    <div>
      <div style={{ overflowX: 'auto' }}>
        <table className={gon ? 'bang-nhap gon' : 'bang-nhap'}>
          <thead>
            <tr>
              {cot.map((c) => <th key={c.ten} style={{ width: c.rong, minWidth: c.rong, textAlign: c.phai ? 'right' : 'left' }}>{c.ten}</th>)}
              {dongMoi && <th aria-label="Xóa dòng" style={{ width: 40 }} />}
            </tr>
          </thead>
          <tbody>
            {ds.map((_, i) => (
              // oxlint-disable-next-line react/no-array-index-key -- dòng nhập chỉ có thứ tự, chưa có mã
              <tr key={i}>
                {cot.map((c) => <td key={c.ten} style={{ textAlign: c.phai ? 'right' : 'left' }}>{c.o(i)}</td>)}
                {dongMoi && (
                  <td>
                    <Button type="text" icon={<DeleteOutlined aria-hidden />} aria-label={`Xóa dòng ${i + 1}`} disabled={ds.length <= toiThieu} onClick={() => f.datO(o, ds.filter((__, j) => j !== i))} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {f.loi[o] && <Cau>{f.loi[o]}</Cau>}
      {!anNut && (dongMoi || nutKhac) && (
        <Flex gap={8} wrap style={{ marginTop: 12 }}>
          {dongMoi && <Button icon={<PlusOutlined aria-hidden />} onClick={() => f.datO(o, [...ds, dongMoi()])}>{nutThem}</Button>}
          {nutKhac}
        </Flex>
      )}
    </div>
  );
}
