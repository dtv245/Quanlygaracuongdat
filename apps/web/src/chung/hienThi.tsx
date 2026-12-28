import { CheckCircleFilled, CloseCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { dinhDangTien } from '@garapro/core';
import { Card, Flex, Table, type TableProps, Typography } from 'antd';
import type { CSSProperties, ReactNode } from 'react';

const { Text } = Typography;
export const MAU = { do: '#cf1322', xanh: '#237804', cam: '#ad4e00', lam: '#0958d9', xam: '#595959' };

const KIEU = {
  loi: { I: CloseCircleFilled, mau: MAU.do },
  canhBao: { I: ExclamationCircleFilled, mau: MAU.cam },
  tot: { I: CheckCircleFilled, mau: MAU.xanh },
} as const;

/** Câu báo dưới ô nhập: đỏ là lỗi, cam là cảnh báo, xanh là đúng. */
export function Cau({ k = 'loi', children, id }: { k?: keyof typeof KIEU; children: ReactNode; id?: string }) {
  const { I, mau } = KIEU[k];
  return (
    <Flex gap={6} style={{ marginTop: 4 }} id={id}>
      <I style={{ color: mau, fontSize: 13, marginTop: 4, alignSelf: 'flex-start' }} />
      <span style={{ color: mau, fontSize: 13, lineHeight: '20px', textAlign: 'left' }}>{typeof children === 'string' ? children.replace(/(\d) đ/g, '$1\u00a0đ') : children}</span>
    </Flex>
  );
}

/** Một dòng tên và số, canh hai bên. */
export function Dong({ a, b, dam, mau, tien }: { a: ReactNode; b?: ReactNode; dam?: boolean; mau?: string; tien?: number }) {
  return (
    <Flex justify="space-between" gap={16} style={{ padding: '5px 0' }}>
      <Text strong={dam}>{a}</Text>
      <Text strong={dam} style={{ fontSize: dam ? 18 : 14, color: mau, whiteSpace: 'nowrap', textAlign: 'right' }}>{tien === undefined ? b : dinhDangTien(tien)}</Text>
    </Flex>
  );
}

/** Lưới ô nhập, trên điện thoại thì xếp một cột. */
export const Luoi = ({ cot = 2, children, style }: { cot?: number; children: ReactNode; style?: CSSProperties }) => (
  <div className="luoi" style={{ '--cot': cot, ...style } as CSSProperties}>{children}</div>
);

export const Vung = ({ ten, phai, children, style }: { ten?: ReactNode; phai?: ReactNode; children: ReactNode; style?: CSSProperties }) => (
  <Card title={ten} extra={phai} style={style}>{children}</Card>
);

/** Hai cột trên máy tính, một cột trên điện thoại. Cột phải rộng cố định. */
export const HaiCot = ({ trai, phai, rong = 380 }: { trai: ReactNode; phai: ReactNode; rong?: number }) => (
  <div className="hai-cot" style={{ '--rong': `${rong}px` } as CSSProperties}>
    <Flex vertical gap={16} style={{ minWidth: 0 }}>{trai}</Flex>
    <Flex vertical gap={16} style={{ minWidth: 0 }}>{phai}</Flex>
  </div>
);

export const BienSo = ({ so }: { so: string | null | undefined }) =>
  so ? <span style={{ border: '1px solid #434343', borderRadius: 4, padding: '1px 6px', fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', background: '#fff' }}>{so}</span> : null;

export function Bang<T extends object>(p: TableProps<T>) {
  return <Table<T> size="middle" pagination={false} scroll={{ x: 'max-content' }} rowKey="id" {...p} />;
}

/** Cột số tiền, canh phải. */
export const cotTien = <T extends object>(title: string, lay: (d: T) => number | null, mau?: (d: T) => string | undefined) => ({
  title,
  align: 'right' as const,
  key: title,
  render: (_: unknown, d: T) => {
    const v = lay(d);
    return v === null ? null : <span style={{ color: mau?.(d), whiteSpace: 'nowrap' }}>{dinhDangTien(v)}</span>;
  },
});

export const The = ({ ten, so, phu, mau }: { ten: ReactNode; so: ReactNode; phu?: ReactNode; mau?: string }) => (
  <Card size="small" styles={{ body: { padding: '16px 20px' } }}>
    <Text type="secondary">{ten}</Text>
    <div style={{ fontSize: 24, fontWeight: 600, color: mau, lineHeight: '36px' }}>{so}</div>
    {phu ? <Text type="secondary" style={{ fontSize: 13 }}>{phu}</Text> : null}
  </Card>
);

/** Khối kết quả cuối form: xanh là sẽ thay đổi như thế này, đỏ là số chưa khớp. */
export const KhoiKq = ({ sai, children }: { sai?: boolean; children: ReactNode }) => (
  <div style={{ background: sai ? '#fff2f0' : '#f6ffed', border: `1px solid ${sai ? '#ffccc7' : '#b7eb8f'}`, borderRadius: 8, padding: '8px 14px' }}>{children}</div>
);
