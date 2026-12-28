import { Breadcrumb, Flex, Typography } from 'antd';
import type { ReactNode } from 'react';

type Props = { ten: string; phu?: ReactNode; duong?: ReactNode[]; nut?: ReactNode; children?: ReactNode };

/** Đầu mỗi màn: đường dẫn, tên màn, dòng phụ và các nút chính. */
export function Trang({ ten, phu, duong = [], nut, children }: Props) {
  return (
    <Flex vertical gap={16}>
      <Flex vertical gap={6}>
        <Breadcrumb items={[...duong, ten].map((title) => ({ title }))} />
        <Flex justify="space-between" align="center" gap={16} wrap>
          <Flex vertical gap={2}>
            <Typography.Title level={3} style={{ margin: 0 }}>{ten}</Typography.Title>
            {phu ? <Typography.Text type="secondary">{phu}</Typography.Text> : null}
          </Flex>
          <Flex gap={8} align="center" wrap>{nut}</Flex>
        </Flex>
      </Flex>
      {children}
    </Flex>
  );
}
