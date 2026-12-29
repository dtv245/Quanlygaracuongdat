import { dinhDangDienThoai } from '@garapro/core';
import { PrinterOutlined } from '@ant-design/icons';
import { Button, Flex, Result } from 'antd';
import { type CSSProperties, type ReactNode, useEffect } from 'react';
import { duongTep } from '../../chung/TaiTep.tsx';
import { usePhien } from '../../chung/phien.tsx';

export type Kho = 'A4' | 'A4N' | 'A5' | 'K80';
const RONG: Record<Kho, string> = { A4: '210mm', A4N: '297mm', A5: '148mm', K80: '80mm' };
const LE: Record<Kho, string> = { A4: '14mm', A4N: '10mm', A5: '10mm', K80: '4mm' };

const CO_GIAY: Record<Kho, string> = { A4: 'A4', A4N: 'A4 landscape', A5: 'A5', K80: '80mm auto' };

type ToProps = { kho: Kho; so?: string; ten: string; phu?: ReactNode; ky?: string[]; children: ReactNode };

/** Trang in: đầu trang của gara, tên phiếu, nội dung, chỗ ký. Bấm In thì chỉ in tờ giấy, không in nút. */
export const BanIn = ({ ngang, ...to }: ToProps & { ngang?: ReactNode }) => <KhungIn kho={to.kho} ten={[to.ten, to.so].filter(Boolean).join(' ')} ngang={ngang}><ToGiay {...to} /></KhungIn>;

/** Khung quanh các tờ giấy: nút In, nút Đóng và cỡ giấy. */
export function KhungIn({ kho, ten, ngang, le, children }: { kho: Kho; ten: string; ngang?: ReactNode; /** Lề giấy, không ghi thì lấy lề chung của khổ giấy. */ le?: string; children: ReactNode }) {
  useEffect(() => {
    document.title = ten;
  }, [ten]);
  return (
    <div className="nen-in">
      <style>{`@page { size: ${CO_GIAY[kho]}; margin: ${le ?? LE[kho]}; }`}</style>
      <Flex className="khong-in" gap={8} justify="center" align="center" wrap style={{ padding: 16 }}>
        <Button type="primary" icon={<PrinterOutlined aria-hidden />} onClick={() => window.print()}>In</Button>
        {ngang}
        <Button onClick={() => window.close()}>Đóng</Button>
      </Flex>
      {children}
    </div>
  );
}

/** Một tờ giấy. In nhiều tờ thì mỗi tờ sang trang mới. */
export function ToGiay({ kho, so, ten, phu, ky, children }: ToProps) {
  const { gara } = usePhien();
  return (
    <article className="to-giay" style={{ '--rong-giay': RONG[kho], '--le-giay': LE[kho] } as CSSProperties}>
      <Flex justify="space-between" gap={12} align="flex-start">
        <Flex gap={10} align="center">
          {gara?.logoId && <img src={duongTep(gara.logoId)} alt="" style={{ height: 44, maxWidth: 90, objectFit: 'contain' }} />}
          <div>
            <b style={{ textTransform: 'uppercase' }}>{gara?.ten}</b>
            <div>{gara?.diaChi}</div>
            {gara?.dienThoai && <div>Điện thoại {dinhDangDienThoai(gara.dienThoai)}</div>}
          </div>
        </Flex>
        {so && <b style={{ whiteSpace: 'nowrap' }}>Số {so}</b>}
      </Flex>
      <h1>{ten}</h1>
      {phu && <div style={{ textAlign: 'center', marginBottom: 12 }}>{phu}</div>}
      {children}
      {ky && (
        <div className="cho-ky">
          {ky.map((k) => <div key={k}><b>{k}</b><div>Ký, ghi rõ họ tên</div></div>)}
        </div>
      )}
    </article>
  );
}

export const HaiBen = ({ a, b, dam }: { a: ReactNode; b: ReactNode; dam?: boolean }) => (
  <Flex justify="space-between" gap={16} style={{ padding: '2px 0', ...(dam ? { fontWeight: 600, fontSize: '1.15em' } : {}) }}><span>{a}</span><span style={{ textAlign: 'right' }}>{b}</span></Flex>
);

export type CotIn<T> = { ten: string; phai?: boolean; o: (d: T, i: number) => ReactNode };
export function BangIn<T>({ cot, ds, cuoi }: { cot: CotIn<T>[]; ds: T[]; cuoi?: ReactNode }) {
  return (
    <table>
      <thead><tr>{cot.map((c) => <th key={c.ten} style={{ textAlign: c.phai ? 'right' : 'left' }}>{c.ten}</th>)}</tr></thead>
      <tbody>
        {/* oxlint-disable-next-line react/no-array-index-key -- bản in không thêm bớt dòng */}
        {ds.map((d, i) => <tr key={i}>{cot.map((c) => <td key={c.ten} style={{ textAlign: c.phai ? 'right' : 'left' }}>{c.o(d, i)}</td>)}</tr>)}
        {cuoi}
      </tbody>
    </table>
  );
}

/** Chờ dữ liệu, hoặc báo không có phiếu. */
export const ChoIn = ({ loi }: { loi?: Error | null | undefined }) => (loi ? <Result status="404" title={loi.message} /> : null);
